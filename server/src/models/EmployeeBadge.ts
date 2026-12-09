import mongoose, { Document, Schema, Types } from 'mongoose';

export type EmployeeBadgeStatus = 'LOCKED' | 'UNCLAIMED' | 'CLAIMED';

export interface IEmployeeBadge extends Document {
  employeeId: Types.ObjectId;
  badgeId: string;
  status: EmployeeBadgeStatus;
  currentProgress: number;
  unlockedAt?: Date | null;
  claimedAt?: Date | null;
  achievementPeriod: string; // 'global' for lifetime badges, 'YYYY-MM' for monthly badges
  createdAt: Date;
  updatedAt: Date;
}

const employeeBadgeSchema = new Schema<IEmployeeBadge>(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
    badgeId: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['LOCKED', 'UNCLAIMED', 'CLAIMED'],
      default: 'LOCKED',
      required: true,
    },
    currentProgress: { type: Number, min: 0, default: 0 },
    unlockedAt: { type: Date, default: null },
    claimedAt: { type: Date, default: null },
    achievementPeriod: { type: String, required: true, default: 'global' },
  },
  { timestamps: true }
);

employeeBadgeSchema.index(
  { employeeId: 1, badgeId: 1, achievementPeriod: 1 },
  { unique: true }
);
employeeBadgeSchema.index({ employeeId: 1, status: 1 });

export const EmployeeBadge = mongoose.model<IEmployeeBadge>(
  'EmployeeBadge',
  employeeBadgeSchema
);
