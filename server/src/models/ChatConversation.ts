import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IChatConversation extends Document {
  employeeId: Types.ObjectId;
  title: string;
  lastMessageAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const chatConversationSchema = new Schema<IChatConversation>(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
    title: { type: String, trim: true, default: 'New Conversation', maxlength: 140 },
    lastMessageAt: { type: Date, default: () => new Date(), index: true },
  },
  { timestamps: true }
);

chatConversationSchema.index({ employeeId: 1, lastMessageAt: -1 });

export const ChatConversation = mongoose.model<IChatConversation>('ChatConversation', chatConversationSchema);
