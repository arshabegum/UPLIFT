import mongoose, { Document, Schema } from 'mongoose';

export interface IEmployee extends Document {
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  passwordHash: string;
  jobTitle: string;
  department: string;
  bio: string;
  avatarUrl: string;
  avatarPublicId: string;
  avatarStorageProvider: 'cloudinary' | 'local' | '';
  passwordResetTokenHash?: string | null;
  passwordResetExpiresAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const employeeSchema = new Schema<IEmployee>(
  {
    firstName: { type: String, trim: true, default: '', maxlength: 50 },
    lastName: { type: String, trim: true, default: '', maxlength: 50 },
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, required: true, select: false },
    jobTitle: { type: String, trim: true, default: '', maxlength: 100 },
    department: { type: String, trim: true, default: '', maxlength: 100 },
    bio: { type: String, trim: true, default: '', maxlength: 500 },
    avatarUrl: { type: String, trim: true, default: '' },
    avatarPublicId: { type: String, trim: true, default: '' },
    avatarStorageProvider: {
      type: String,
      enum: ['cloudinary', 'local', ''],
      default: '',
    },
    passwordResetTokenHash: { type: String, default: null, select: false },
    passwordResetExpiresAt: { type: Date, default: null, select: false },
  },
  { timestamps: true }
);

export const Employee = mongoose.model<IEmployee>('Employee', employeeSchema);
