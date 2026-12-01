import dotenv from 'dotenv';
import path from 'path';

// Load from server/.env first, then root .env as fallback
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '../.env') });

export const env = {
  PORT: Number(process.env.PORT || 5000),
  NODE_ENV: process.env.NODE_ENV || 'development',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/uplift',
  JWT_SECRET: process.env.JWT_SECRET || 'uplift_dev_fallback_secret_change_in_production_123456',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  AI_PROVIDER: (process.env.AI_PROVIDER || 'gemini').toLowerCase(),
  AI_API_KEY: process.env.AI_API_KEY || '',
  AI_MODEL: process.env.AI_MODEL || 'gemini-2.5-flash',
  AI_BASE_URL: process.env.AI_BASE_URL || '',
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || '',
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || '',
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || '',
  SMTP_HOST: process.env.SMTP_HOST || '',
  SMTP_PORT: Number(process.env.SMTP_PORT || 587),
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASS: process.env.SMTP_PASS || '',
  SMTP_FROM: process.env.SMTP_FROM || 'UPLIFT Support <no-reply@uplift.local>',
  CREDITS_LEARNING_TASK: Number(process.env.CREDITS_LEARNING_TASK || 10),
  CREDITS_ASSESSMENT: Number(process.env.CREDITS_ASSESSMENT || 20),
  CREDITS_COURSE: Number(process.env.CREDITS_COURSE || 15),
  CREDITS_PRACTICE: Number(process.env.CREDITS_PRACTICE || 15),
};
