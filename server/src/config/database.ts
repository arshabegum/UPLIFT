import mongoose from 'mongoose';
import { env } from './env';

export async function connectDatabase(uri?: string): Promise<void> {
  const targetUri = uri || env.MONGODB_URI;
  mongoose.set('strictQuery', true);
  await mongoose.connect(targetUri);
  console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
