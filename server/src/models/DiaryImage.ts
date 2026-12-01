import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IDiaryImage extends Document {
  employeeId: Types.ObjectId;
  diaryEntryId: Types.ObjectId;
  url: string;
  publicId: string;
  storageProvider: 'cloudinary' | 'local';
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: Date;
  updatedAt: Date;
}

const diaryImageSchema = new Schema<IDiaryImage>(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
    diaryEntryId: { type: Schema.Types.ObjectId, ref: 'DiaryEntry', required: true, index: true },
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    storageProvider: { type: String, enum: ['cloudinary', 'local'], required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
  },
  { timestamps: true }
);

diaryImageSchema.index({ employeeId: 1, diaryEntryId: 1 });

export const DiaryImage = mongoose.model<IDiaryImage>('DiaryImage', diaryImageSchema);
