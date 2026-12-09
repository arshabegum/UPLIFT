import mongoose, { Document, Schema, Types } from 'mongoose';
import { ActivityType } from '../config/learningConfig';

export interface ILearningActivity extends Document {
  employeeId: Types.ObjectId;
  title: string;
  description: string;
  skillName: string;
  category: string;
  activityType: ActivityType;
  targetMinutes: number;
  completedMinutes: number;
  passingScore: number;
  score?: number | null;
  passed?: boolean | null;
  status: 'pending' | 'in_progress' | 'completed';
  completedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const learningActivitySchema = new Schema<ILearningActivity>(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, default: '', maxlength: 1000 },
    skillName: { type: String, required: true, trim: true, maxlength: 80 },
    category: { type: String, trim: true, default: 'Technical', maxlength: 80 },
    activityType: {
      type: String,
      enum: ['reading', 'course', 'practice', 'assessment'],
      default: 'reading',
    },
    targetMinutes: { type: Number, min: 5, max: 1000, default: 30 },
    completedMinutes: { type: Number, min: 0, max: 1000, default: 0 },
    passingScore: { type: Number, min: 0, max: 100, default: 70 },
    score: { type: Number, min: 0, max: 100, default: null },
    passed: { type: Boolean, default: null },
    status: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

learningActivitySchema.index({ employeeId: 1, status: 1, completedAt: -1 });

export const LearningActivity = mongoose.model<ILearningActivity>('LearningActivity', learningActivitySchema);
