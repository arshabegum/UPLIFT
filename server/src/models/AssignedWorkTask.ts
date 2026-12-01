import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IAssignedWorkTask extends Document {
  employeeId: Types.ObjectId;
  title: string;
  description: string;
  project: string;
  priority: 'low' | 'medium' | 'high';
  status: 'pending' | 'in_progress' | 'completed';
  progressPercent: number;
  dueDate?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const assignedWorkTaskSchema = new Schema<IAssignedWorkTask>(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, default: '', maxlength: 1000 },
    project: { type: String, trim: true, default: 'Core Initiative', maxlength: 100 },
    priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    status: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
    progressPercent: { type: Number, min: 0, max: 100, default: 0 },
    dueDate: { type: Date, default: null },
  },
  { timestamps: true }
);

assignedWorkTaskSchema.index({ employeeId: 1, status: 1, createdAt: -1 });

export const AssignedWorkTask = mongoose.model<IAssignedWorkTask>('AssignedWorkTask', assignedWorkTaskSchema);
