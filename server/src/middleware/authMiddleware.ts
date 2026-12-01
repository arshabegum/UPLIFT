import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import { env } from '../config/env';
import { Employee } from '../models/Employee';
import { AppError } from '../utils/AppError';

export interface AuthenticatedRequest extends Request {
  employeeId?: Types.ObjectId;
}

interface JwtPayload {
  sub: string;
  email: string;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication required. Please log in.', 401);
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError('Invalid authentication token.', 401);
    }

    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    if (!decoded?.sub || !Types.ObjectId.isValid(decoded.sub)) {
      throw new AppError('Invalid token payload.', 401);
    }

    const employee = await Employee.findById(decoded.sub).select('_id');
    if (!employee) {
      throw new AppError('Account associated with this session no longer exists.', 401);
    }

    // Always derive employeeId from verified JWT + DB record, never from client body/query
    req.employeeId = employee._id as Types.ObjectId;
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      next(new AppError('Your session has expired. Please log in again.', 401));
      return;
    }
    if (err instanceof jwt.JsonWebTokenError) {
      next(new AppError('Invalid authentication token.', 401));
      return;
    }
    next(err);
  }
}
