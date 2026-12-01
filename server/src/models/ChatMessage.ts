import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IChatMessage extends Document {
  employeeId: Types.ObjectId;
  conversationId: Types.ObjectId;
  role: 'user' | 'assistant';
  content: string;
  intentType: 'casual' | 'technical' | 'general';
  modelUsed?: string;
  createdAt: Date;
  updatedAt: Date;
}

const chatMessageSchema = new Schema<IChatMessage>(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
    conversationId: { type: Schema.Types.ObjectId, ref: 'ChatConversation', required: true, index: true },
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true, maxlength: 30000 },
    intentType: { type: String, enum: ['casual', 'technical', 'general'], default: 'general' },
    modelUsed: { type: String, default: '' },
  },
  { timestamps: true }
);

chatMessageSchema.index({ employeeId: 1, conversationId: 1, createdAt: 1 });

export const ChatMessage = mongoose.model<IChatMessage>('ChatMessage', chatMessageSchema);
