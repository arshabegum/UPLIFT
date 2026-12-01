import { v2 as cloudinary } from 'cloudinary';
import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { env } from '../config/env';

const LOCAL_UPLOAD_ROOT = path.resolve(process.cwd(), 'uploads', 'diary');

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
  );
}

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
  });
}

export interface StoredImageResult {
  url: string;
  publicId: string;
  storageProvider: 'cloudinary' | 'local';
}

export async function uploadDiaryImageFile(
  file: Express.Multer.File,
  employeeId: string
): Promise<StoredImageResult> {
  if (isCloudinaryConfigured()) {
    const result = await new Promise<{ secure_url: string; public_id: string }>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: `uplift/diary/${employeeId}`,
          resource_type: 'image',
        },
        (err, res) => {
          if (err || !res) {
            reject(err || new Error('Cloudinary upload failed'));
            return;
          }
          resolve({ secure_url: res.secure_url, public_id: res.public_id });
        }
      );
      uploadStream.end(file.buffer);
    });

    return {
      url: result.secure_url,
      publicId: result.public_id,
      storageProvider: 'cloudinary',
    };
  }

  // Clean local disk storage fallback
  const employeeDir = path.join(LOCAL_UPLOAD_ROOT, employeeId);
  await fs.mkdir(employeeDir, { recursive: true });

  const ext = path.extname(file.originalname) || '.jpg';
  const safeName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  const fullPath = path.join(employeeDir, safeName);
  await fs.writeFile(fullPath, file.buffer);

  return {
    url: `/uploads/diary/${employeeId}/${safeName}`,
    publicId: `${employeeId}/${safeName}`,
    storageProvider: 'local',
  };
}

export async function deleteStoredImage(
  publicId: string,
  storageProvider: 'cloudinary' | 'local'
): Promise<void> {
  if (storageProvider === 'cloudinary') {
    if (isCloudinaryConfigured()) {
      await cloudinary.uploader.destroy(publicId);
    }
    return;
  }

  const safeRelative = publicId.replace(/\.\./g, '');
  const fullPath = path.join(LOCAL_UPLOAD_ROOT, safeRelative);
  try {
    await fs.unlink(fullPath);
  } catch (err) {
    // Ignore ENOENT if file already removed
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw err;
    }
  }
}
