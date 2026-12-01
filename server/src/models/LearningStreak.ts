import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ILearningStreak extends Document {
  employeeId: Types.ObjectId;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate?: string | null; // YYYY-MM-DD
  activeDates: string[]; // YYYY-MM-DD entries
  createdAt: Date;
  updatedAt: Date;
}

const learningStreakSchema = new Schema<ILearningStreak>(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true, unique: true, index: true },
    currentStreak: { type: Number, min: 0, default: 0 },
    longestStreak: { type: Number, min: 0, default: 0 },
    lastActiveDate: { type: String, default: null },
    activeDates: { type: [String], default: [] },
  },
  { timestamps: true }
);

export const LearningStreak = mongoose.model<ILearningStreak>('LearningStreak', learningStreakSchema);
