import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ICreditTransaction extends Document {
  employeeId: Types.ObjectId;
  activityId?: Types.ObjectId | null;
  amount: number;
  reason: string;
  category: 'learning_task' | 'assessment' | 'streak_bonus' | 'milestone';
  awardedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const creditTransactionSchema = new Schema<ICreditTransaction>(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
    activityId: { type: Schema.Types.ObjectId, ref: 'LearningActivity', default: null },
    amount: { type: Number, required: true, min: 1 },
    reason: { type: String, required: true, trim: true, maxlength: 200 },
    category: {
      type: String,
      enum: ['learning_task', 'assessment', 'streak_bonus', 'milestone'],
      default: 'learning_task',
    },
    awardedAt: { type: Date, default: () => new Date(), index: true },
  },
  { timestamps: true }
);

creditTransactionSchema.index({ employeeId: 1, awardedAt: -1 });

export const CreditTransaction = mongoose.model<ICreditTransaction>('CreditTransaction', creditTransactionSchema);
