import { z } from 'zod';

export const createNoteSchema = z.object({
  title: z.string().trim().min(1, 'Note title is required').max(200),
  content: z.string().max(50000).optional(),
  tags: z.array(z.string().trim().min(1).max(32)).max(12).optional(),
  isPinned: z.boolean().optional(),
});

export const updateNoteSchema = createNoteSchema.partial();
