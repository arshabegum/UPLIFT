import mongoose, { Document, Schema, Types } from 'mongoose';

export const DIARY_CATEGORIES = [
  'Appreciation',
  'Achievements',
  'Project Milestones',
  'Learning Experiences',
  'Personal Memories',
  'Other',
] as const;

export type DiaryCategory = (typeof DIARY_CATEGORIES)[number];

export interface IDiaryEntry extends Document {
  employeeId: Types.ObjectId;
  title: string;
  description: string;
  entryDate: Date;
  category: DiaryCategory;
  createdAt: Date;
  updatedAt: Date;
}

const diaryEntrySchema = new Schema<IDiaryEntry>(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    description: { type: String, required: true, trim: true, maxlength: 10000 },
    entryDate: { type: Date, required: true, index: true },
    category: {
      type: String,
      enum: DIARY_CATEGORIES,
      required: true,
      default: 'Personal Memories',
    },
  },
  { timestamps: true }
);

diaryEntrySchema.index({ employeeId: 1, entryDate: -1, createdAt: -1 });

export const DiaryEntry = mongoose.model<IDiaryEntry>('DiaryEntry', diaryEntrySchema);
