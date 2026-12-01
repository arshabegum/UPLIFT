import { NextFunction, Response } from 'express';
import { Types } from 'mongoose';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { DIARY_CATEGORIES, DiaryEntry } from '../models/DiaryEntry';
import { DiaryImage } from '../models/DiaryImage';
import { deleteStoredImage, uploadDiaryImageFile } from '../services/imageStorageService';
import { AppError } from '../utils/AppError';
import { createDiaryEntrySchema, updateDiaryEntrySchema } from '../validators/diaryValidators';

async function attachImagesToEntries(employeeId: Types.ObjectId, entries: Array<Record<string, unknown>>) {
  if (entries.length === 0) return [];
  const entryIds = entries.map((e) => e._id);
  const images = await DiaryImage.find({
    employeeId,
    diaryEntryId: { $in: entryIds },
  }).sort({ createdAt: 1 });

  const imageMap = new Map<string, typeof images>();
  for (const img of images) {
    const key = String(img.diaryEntryId);
    const list = imageMap.get(key) || [];
    list.push(img);
    imageMap.set(key, list);
  }

  return entries.map((entry) => ({
    ...entry,
    images: imageMap.get(String(entry._id)) || [],
  }));
}

export async function listDiaryEntries(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const filter: Record<string, unknown> = { employeeId: req.employeeId! };
    const category = typeof req.query.category === 'string' ? req.query.category : '';
    if (category && category !== 'All' && (DIARY_CATEGORIES as readonly string[]).includes(category)) {
      filter.category = category;
    }

    const entries = await DiaryEntry.find(filter)
      .sort({ entryDate: -1, createdAt: -1 })
      .lean();

    const enriched = await attachImagesToEntries(req.employeeId!, entries as unknown as Array<Record<string, unknown>>);

    res.json({
      success: true,
      data: enriched,
      categories: DIARY_CATEGORIES,
    });
  } catch (err) {
    next(err);
  }
}

export async function getDiaryEntry(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const entry = await DiaryEntry.findOne({
      _id: req.params.id,
      employeeId: req.employeeId!,
    }).lean();

    if (!entry) {
      throw new AppError('Diary entry not found.', 404);
    }

    const images = await DiaryImage.find({
      employeeId: req.employeeId!,
      diaryEntryId: entry._id,
    }).sort({ createdAt: 1 });

    res.json({
      success: true,
      data: { ...entry, images },
    });
  } catch (err) {
    next(err);
  }
}

export async function createDiaryEntry(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = createDiaryEntrySchema.parse(req.body);
    const parsedDate = new Date(parsed.entryDate);
    if (Number.isNaN(parsedDate.getTime())) {
      throw new AppError('Invalid entry date.', 400);
    }

    const entry = await DiaryEntry.create({
      employeeId: req.employeeId!,
      title: parsed.title,
      description: parsed.description,
      entryDate: parsedDate,
      category: parsed.category,
    });

    const files = (req.files as Express.Multer.File[] | undefined) || [];
    const uploadedImages = [];

    for (const file of files) {
      const stored = await uploadDiaryImageFile(file, String(req.employeeId!));
      const imgDoc = await DiaryImage.create({
        employeeId: req.employeeId!,
        diaryEntryId: entry._id,
        url: stored.url,
        publicId: stored.publicId,
        storageProvider: stored.storageProvider,
        originalName: file.originalname,
        mimeType: file.mimetype,
        sizeBytes: file.size,
      });
      uploadedImages.push(imgDoc);
    }

    res.status(201).json({
      success: true,
      data: {
        ...entry.toObject(),
        images: uploadedImages,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateDiaryEntry(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = updateDiaryEntrySchema.parse(req.body);
    const entry = await DiaryEntry.findOne({
      _id: req.params.id,
      employeeId: req.employeeId!,
    });

    if (!entry) {
      throw new AppError('Diary entry not found.', 404);
    }

    if (parsed.title !== undefined) entry.title = parsed.title;
    if (parsed.description !== undefined) entry.description = parsed.description;
    if (parsed.category !== undefined) entry.category = parsed.category;
    if (parsed.entryDate !== undefined) {
      const d = new Date(parsed.entryDate);
      if (Number.isNaN(d.getTime())) {
        throw new AppError('Invalid entry date.', 400);
      }
      entry.entryDate = d;
    }

    await entry.save();

    // Handle optional image removals passed in multipart body as JSON string or array
    let removeIds: string[] = [];
    if (req.body.removeImageIds) {
      if (Array.isArray(req.body.removeImageIds)) {
        removeIds = req.body.removeImageIds;
      } else if (typeof req.body.removeImageIds === 'string') {
        try {
          const parsedIds = JSON.parse(req.body.removeImageIds);
          if (Array.isArray(parsedIds)) removeIds = parsedIds;
        } catch {
          removeIds = [req.body.removeImageIds];
        }
      }
    }

    if (removeIds.length > 0) {
      const toRemove = await DiaryImage.find({
        _id: { $in: removeIds },
        employeeId: req.employeeId!,
        diaryEntryId: entry._id,
      });
      for (const img of toRemove) {
        await deleteStoredImage(img.publicId, img.storageProvider);
        await img.deleteOne();
      }
    }

    const files = (req.files as Express.Multer.File[] | undefined) || [];
    for (const file of files) {
      const stored = await uploadDiaryImageFile(file, String(req.employeeId!));
      await DiaryImage.create({
        employeeId: req.employeeId!,
        diaryEntryId: entry._id,
        url: stored.url,
        publicId: stored.publicId,
        storageProvider: stored.storageProvider,
        originalName: file.originalname,
        mimeType: file.mimetype,
        sizeBytes: file.size,
      });
    }

    const images = await DiaryImage.find({
      employeeId: req.employeeId!,
      diaryEntryId: entry._id,
    }).sort({ createdAt: 1 });

    res.json({
      success: true,
      data: {
        ...entry.toObject(),
        images,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteDiaryImage(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const img = await DiaryImage.findOne({
      _id: req.params.imageId,
      diaryEntryId: req.params.id,
      employeeId: req.employeeId!,
    });

    if (!img) {
      throw new AppError('Diary image not found.', 404);
    }

    await deleteStoredImage(img.publicId, img.storageProvider);
    await img.deleteOne();

    res.json({ success: true, message: 'Image removed successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function deleteDiaryEntry(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const entry = await DiaryEntry.findOne({
      _id: req.params.id,
      employeeId: req.employeeId!,
    });

    if (!entry) {
      throw new AppError('Diary entry not found.', 404);
    }

    const images = await DiaryImage.find({
      employeeId: req.employeeId!,
      diaryEntryId: entry._id,
    });

    for (const img of images) {
      await deleteStoredImage(img.publicId, img.storageProvider);
      await img.deleteOne();
    }

    await entry.deleteOne();
    res.json({ success: true, message: 'Diary entry deleted.' });
  } catch (err) {
    next(err);
  }
}
