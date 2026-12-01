import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ILearningProgress extends Document {
  employeeId: Types.ObjectId;
  skillName: string;
  proficiencyPercent: number;
  activitiesCompleted: number;
  totalActivities: number;
  dailyTargetMinutes: number;
  lastActivityDate?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const learningProgressSchema = new Schema<ILearningProgress>(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
    skillName: { type: String, required: true, trim: true, maxlength: 80 },
    proficiencyPercent: { type: Number, min: 0, max: 100, default: 0 },
    activitiesCompleted: { type: Number, min: 0, default: 0 },
    totalActivities: { type: Number, min: 0, default: 0 },
    dailyTargetMinutes: { type: Number, min: 5, max: 480, default: 30 },
    lastActivityDate: { type: String, default: null },
  },
  { timestamps: true }
);

learningProgressSchema.index({ employeeId: 1, skillName: 1 }, { unique: true });

export const LearningProgress = mongoose.model<ILearningProgress>('LearningProgress', learningProgressSchema);
