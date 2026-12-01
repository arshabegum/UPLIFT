import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IChatbotPreference extends Document {
  employeeId: Types.ObjectId;
  botName: string;
  tone: 'balanced' | 'warm' | 'concise';
  createdAt: Date;
  updatedAt: Date;
}

const chatbotPreferenceSchema = new Schema<IChatbotPreference>(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true, unique: true, index: true },
    botName: { type: String, trim: true, default: 'Nova', minlength: 1, maxlength: 40 },
    tone: { type: String, enum: ['balanced', 'warm', 'concise'], default: 'balanced' },
  },
  { timestamps: true }
);

export const ChatbotPreference = mongoose.model<IChatbotPreference>('ChatbotPreference', chatbotPreferenceSchema);
