import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ITodoTask extends Document {
  employeeId: Types.ObjectId;
  title: string;
  notes: string;
  dueDate: string; // YYYY-MM-DD
  priority: 'low' | 'medium' | 'high';
  completed: boolean;
  completedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const todoTaskSchema = new Schema<ITodoTask>(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    notes: { type: String, trim: true, default: '', maxlength: 500 },
    dueDate: { type: String, required: true, index: true },
    priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    completed: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

todoTaskSchema.index({ employeeId: 1, dueDate: 1, completed: 1 });

export const TodoTask = mongoose.model<ITodoTask>('TodoTask', todoTaskSchema);
