import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError';

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      details: err.details,
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      details: err.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      })),
    });
    return;
  }

  if (typeof err === 'object' && err !== null && 'name' in err) {
    const namedErr = err as { name: string; code?: number; message?: string };
    if (namedErr.name === 'CastError') {
      res.status(400).json({ success: false, message: 'Invalid resource ID format' });
      return;
    }
    if (namedErr.name === 'MulterError') {
      res.status(400).json({ success: false, message: namedErr.message || 'File upload error' });
      return;
    }
    if (namedErr.code === 11000) {
      res.status(409).json({ success: false, message: 'A record with this unique value already exists' });
      return;
    }
  }

  console.error('Unhandled server error:', err);
  res.status(500).json({
    success: false,
    message: 'An unexpected internal server error occurred',
  });
}
