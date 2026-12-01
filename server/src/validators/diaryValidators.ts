import { z } from 'zod';
import { DIARY_CATEGORIES } from '../models/DiaryEntry';

export const createDiaryEntrySchema = z.object({
  title: z.string().trim().min(2, 'Entry title is required').max(180),
  description: z.string().trim().min(2, 'Entry description is required').max(10000),
  entryDate: z.string().min(1, 'Entry date is required'),
  category: z.enum(DIARY_CATEGORIES),
});

export const updateDiaryEntrySchema = createDiaryEntrySchema.partial();
