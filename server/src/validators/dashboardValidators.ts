import { z } from 'zod';

export const createWorkTaskSchema = z.object({
  title: z.string().trim().min(2, 'Task title is required').max(160),
  description: z.string().trim().max(1000).optional(),
  project: z.string().trim().max(100).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  status: z.enum(['pending', 'in_progress', 'completed']).optional(),
  progressPercent: z.number().min(0).max(100).optional(),
  dueDate: z.string().optional().nullable(),
});

export const updateWorkTaskSchema = createWorkTaskSchema.partial();

export const createLearningActivitySchema = z.object({
  title: z.string().trim().min(2, 'Activity title is required').max(160),
  description: z.string().trim().max(1000).optional(),
  skillName: z.string().trim().min(1, 'Skill name is required').max(80),
  category: z.string().trim().max(80).optional(),
  activityType: z.enum(['reading', 'course', 'practice', 'assessment']).optional(),
  targetMinutes: z.number().min(5).max(1000).optional(),
  completedMinutes: z.number().min(0).max(1000).optional(),
  passingScore: z.number().min(0).max(100).optional(),
  score: z.number().min(0).max(100).optional().nullable(),
  passed: z.boolean().optional().nullable(),
  status: z.enum(['pending', 'in_progress', 'completed']).optional(),
});

export const updateLearningActivitySchema = createLearningActivitySchema.partial();

export const createTodoSchema = z.object({
  title: z.string().trim().min(1, 'To-do title is required').max(200),
  notes: z.string().trim().max(500).optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD').optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
});

export const updateTodoSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  notes: z.string().trim().max(500).optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD').optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  completed: z.boolean().optional(),
});
