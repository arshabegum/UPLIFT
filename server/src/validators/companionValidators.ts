import { z } from 'zod';

export const updatePreferenceSchema = z.object({
  botName: z.string().trim().min(1, 'Assistant name is required').max(40),
  tone: z.enum(['balanced', 'warm', 'concise']).optional(),
});

export const createConversationSchema = z.object({
  title: z.string().trim().min(1).max(140).optional(),
});

export const sendMessageSchema = z.object({
  content: z.string().trim().min(1, 'Message cannot be empty').max(8000),
});
