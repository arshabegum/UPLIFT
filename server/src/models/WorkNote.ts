import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IWorkNote extends Document {
  employeeId: Types.ObjectId;
  title: string;
  content: string;
  tags: string[];
  isPinned: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const workNoteSchema = new Schema<IWorkNote>(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    content: { type: String, default: '', maxlength: 50000 },
    tags: { type: [String], default: [] },
    isPinned: { type: Boolean, default: false },
  },
  { timestamps: true }
);

workNoteSchema.index({ employeeId: 1, isPinned: -1, updatedAt: -1 });

export const WorkNote = mongoose.model<IWorkNote>('WorkNote', workNoteSchema);
