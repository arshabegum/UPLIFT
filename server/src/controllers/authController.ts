import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { ChatbotPreference } from '../models/ChatbotPreference';
import { Employee } from '../models/Employee';
import { LearningStreak } from '../models/LearningStreak';
import { isSmtpConfigured, sendPasswordResetEmail } from '../services/emailService';
import { deleteStoredImage, uploadAvatarImageFile } from '../services/imageStorageService';
import { AppError } from '../utils/AppError';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from '../validators/authValidators';

const BCRYPT_ROUNDS = 12;

function signAuthToken(employeeId: string, email: string): string {
  return jwt.sign({ sub: employeeId, email }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

function formatEmployeeProfile(emp: {
  _id: unknown;
  firstName?: string;
  lastName?: string;
  name: string;
  email: string;
  jobTitle: string;
  department: string;
  bio: string;
  avatarUrl: string;
  createdAt: Date;
}) {
  const nameParts = (emp.name || '').trim().split(/\s+/).filter(Boolean);
  const firstName = emp.firstName || nameParts[0] || '';
  const lastName = emp.lastName || nameParts.slice(1).join(' ') || '';
  const fullName = emp.name || `${firstName} ${lastName}`.trim();

  return {
    id: String(emp._id),
    firstName,
    lastName,
    name: fullName,
    email: emp.email,
    jobTitle: emp.jobTitle,
    department: emp.department,
    bio: emp.bio,
    avatarUrl: emp.avatarUrl,
    createdAt: emp.createdAt,
  };
}

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = registerSchema.parse(req.body);

    const existing = await Employee.findOne({ email: parsed.email });
    if (existing) {
      throw new AppError('An employee account with this email already exists.', 409);
    }

    const passwordHash = await bcrypt.hash(parsed.password, BCRYPT_ROUNDS);
    const fullName = `${parsed.firstName} ${parsed.lastName}`.trim();
    const employee = await Employee.create({
      firstName: parsed.firstName,
      lastName: parsed.lastName,
      name: fullName,
      email: parsed.email,
      passwordHash,
    });

    await Promise.all([
      LearningStreak.create({ employeeId: employee._id }),
      ChatbotPreference.create({ employeeId: employee._id, botName: 'Nova', tone: 'balanced' }),
    ]);

    const token = signAuthToken(String(employee._id), employee.email);

    res.status(201).json({
      success: true,
      message: 'Employee account registered successfully.',
      data: {
        token,
        employee: formatEmployeeProfile(employee),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = loginSchema.parse(req.body);

    const employee = await Employee.findOne({ email: parsed.email }).select('+passwordHash');
    if (!employee) {
      throw new AppError('Invalid email or password.', 401);
    }

    const isValid = await bcrypt.compare(parsed.password, employee.passwordHash);
    if (!isValid) {
      throw new AppError('Invalid email or password.', 401);
    }

    const token = signAuthToken(String(employee._id), employee.email);

    res.json({
      success: true,
      message: 'Login successful.',
      data: {
        token,
        employee: formatEmployeeProfile(employee),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = forgotPasswordSchema.parse(req.body);
    const employee = await Employee.findOne({ email: parsed.email });

    if (!employee) {
      // Return generic success to prevent account enumeration
      res.json({
        success: true,
        message: 'If an account exists for that email, a password reset token has been generated.',
      });
      return;
    }

    const rawToken = crypto.randomBytes(16).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    employee.passwordResetTokenHash = tokenHash;
    employee.passwordResetExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await employee.save();

    const emailSent = await sendPasswordResetEmail(employee.email, employee.name, rawToken);

    res.json({
      success: true,
      message: emailSent
        ? 'A password reset token has been sent to your email address.'
        : 'Password reset token generated. Enter the verification token below to reset your password.',
      // In non-production when SMTP is not configured, return token so local verification works end-to-end
      data:
        !emailSent && env.NODE_ENV !== 'production'
          ? { devResetToken: rawToken, smtpConfigured: isSmtpConfigured() }
          : { smtpConfigured: isSmtpConfigured() },
    });
  } catch (err) {
    next(err);
  }
}

export async function resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = resetPasswordSchema.parse(req.body);
    const tokenHash = crypto.createHash('sha256').update(parsed.token).digest('hex');

    const employee = await Employee.findOne({
      email: parsed.email,
      passwordResetTokenHash: tokenHash,
      passwordResetExpiresAt: { $gt: new Date() },
    }).select('+passwordHash +passwordResetTokenHash +passwordResetExpiresAt');

    if (!employee) {
      throw new AppError('Invalid or expired password reset token.', 400);
    }

    employee.passwordHash = await bcrypt.hash(parsed.newPassword, BCRYPT_ROUNDS);
    employee.passwordResetTokenHash = null;
    employee.passwordResetExpiresAt = null;
    await employee.save();

    res.json({
      success: true,
      message: 'Password has been reset successfully. You can now log in with your new password.',
    });
  } catch (err) {
    next(err);
  }
}

export async function getProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const employee = await Employee.findById(req.employeeId);
    if (!employee) {
      throw new AppError('Employee profile not found.', 404);
    }
    res.json({
      success: true,
      data: formatEmployeeProfile(employee),
    });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = updateProfileSchema.parse(req.body);
    const employee = await Employee.findByIdAndUpdate(
      req.employeeId,
      { $set: parsed },
      { new: true, runValidators: true }
    );

    if (!employee) {
      throw new AppError('Employee profile not found.', 404);
    }

    res.json({
      success: true,
      message: 'Profile updated successfully.',
      data: formatEmployeeProfile(employee),
    });
  } catch (err) {
    next(err);
  }
}

export async function uploadAvatar(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const file = req.file;
    if (!file) {
      throw new AppError('Please select an image file to upload.', 400);
    }

    const employee = await Employee.findById(req.employeeId);
    if (!employee) {
      throw new AppError('Employee profile not found.', 404);
    }

    if (employee.avatarPublicId && employee.avatarStorageProvider) {
      await deleteStoredImage(employee.avatarPublicId, employee.avatarStorageProvider);
    }

    const stored = await uploadAvatarImageFile(file, String(employee._id));
    employee.avatarUrl = stored.url;
    employee.avatarPublicId = stored.publicId;
    employee.avatarStorageProvider = stored.storageProvider;
    await employee.save();

    res.json({
      success: true,
      message: 'Profile picture updated successfully.',
      data: formatEmployeeProfile(employee),
    });
  } catch (err) {
    next(err);
  }
}

export async function removeAvatar(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const employee = await Employee.findById(req.employeeId);
    if (!employee) {
      throw new AppError('Employee profile not found.', 404);
    }

    if (employee.avatarPublicId && employee.avatarStorageProvider) {
      await deleteStoredImage(employee.avatarPublicId, employee.avatarStorageProvider);
    }

    employee.avatarUrl = '';
    employee.avatarPublicId = '';
    employee.avatarStorageProvider = '';
    await employee.save();

    res.json({
      success: true,
      message: 'Profile picture removed.',
      data: formatEmployeeProfile(employee),
    });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = changePasswordSchema.parse(req.body);
    const employee = await Employee.findById(req.employeeId).select('+passwordHash');
    if (!employee) {
      throw new AppError('Employee not found.', 404);
    }

    const matches = await bcrypt.compare(parsed.currentPassword, employee.passwordHash);
    if (!matches) {
      throw new AppError('Current password is incorrect.', 400);
    }

    employee.passwordHash = await bcrypt.hash(parsed.newPassword, BCRYPT_ROUNDS);
    await employee.save();

    res.json({
      success: true,
      message: 'Password changed successfully.',
    });
  } catch (err) {
    next(err);
  }
}
