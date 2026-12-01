import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { WorkNote } from '../models/WorkNote';
import { AppError } from '../utils/AppError';
import { createNoteSchema, updateNoteSchema } from '../validators/notesValidators';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listNotes(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const filter: Record<string, unknown> = { employeeId: req.employeeId! };

    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (q) {
      const regex = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ title: regex }, { content: regex }, { tags: regex }];
    }

    const tag = typeof req.query.tag === 'string' ? req.query.tag.trim() : '';
    if (tag && tag !== 'All') {
      filter.tags = tag;
    }

    const notes = await WorkNote.find(filter).sort({ isPinned: -1, updatedAt: -1 });
    res.json({ success: true, data: notes });
  } catch (err) {
    next(err);
  }
}

export async function getNote(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const note = await WorkNote.findOne({
      _id: req.params.id,
      employeeId: req.employeeId!,
    });
    if (!note) {
      throw new AppError('Work note not found.', 404);
    }
    res.json({ success: true, data: note });
  } catch (err) {
    next(err);
  }
}

export async function createNote(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = createNoteSchema.parse(req.body);
    const note = await WorkNote.create({
      employeeId: req.employeeId!,
      title: parsed.title,
      content: parsed.content || '',
      tags: parsed.tags || [],
      isPinned: parsed.isPinned ?? false,
    });
    res.status(201).json({ success: true, data: note });
  } catch (err) {
    next(err);
  }
}

export async function updateNote(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = updateNoteSchema.parse(req.body);
    const note = await WorkNote.findOneAndUpdate(
      { _id: req.params.id, employeeId: req.employeeId! },
      { $set: parsed },
      { new: true, runValidators: true }
    );
    if (!note) {
      throw new AppError('Work note not found.', 404);
    }
    res.json({ success: true, data: note });
  } catch (err) {
    next(err);
  }
}

export async function deleteNote(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const deleted = await WorkNote.findOneAndDelete({
      _id: req.params.id,
      employeeId: req.employeeId!,
    });
    if (!deleted) {
      throw new AppError('Work note not found.', 404);
    }
    res.json({ success: true, message: 'Work note deleted.' });
  } catch (err) {
    next(err);
  }
}
