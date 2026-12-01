import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IDailyMotivation extends Document {
  employeeId: Types.ObjectId;
  dateKey: string; // YYYY-MM-DD
  quote: string;
  author: string;
  createdAt: Date;
  updatedAt: Date;
}

const dailyMotivationSchema = new Schema<IDailyMotivation>(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
    dateKey: { type: String, required: true },
    quote: { type: String, required: true },
    author: { type: String, required: true, default: 'Unknown' },
  },
  { timestamps: true }
);

dailyMotivationSchema.index({ employeeId: 1, dateKey: 1 }, { unique: true });

export const DailyMotivation = mongoose.model<IDailyMotivation>('DailyMotivation', dailyMotivationSchema);
