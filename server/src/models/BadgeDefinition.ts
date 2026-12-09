import mongoose, { Document, Schema } from 'mongoose';

export type BadgeCategory =
  | 'consistency'
  | 'course_completion'
  | 'learning_activity'
  | 'monthly_achievement';

export type BadgeRequirementType =
  | 'streak_days'
  | 'courses_completed'
  | 'activities_completed'
  | 'monthly_activities';

export interface IBadgeDefinition extends Document {
  badgeId: string;
  name: string;
  description: string;
  category: BadgeCategory;
  requirementType: BadgeRequirementType;
  requirementValue: number;
  icon: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const badgeDefinitionSchema = new Schema<IBadgeDefinition>(
  {
    badgeId: { type: String, required: true, unique: true, trim: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, required: true, trim: true, maxlength: 260 },
    category: {
      type: String,
      enum: [
        'consistency',
        'course_completion',
        'learning_activity',
        'monthly_achievement',
      ],
      required: true,
      index: true,
    },
    requirementType: {
      type: String,
      enum: [
        'streak_days',
        'courses_completed',
        'activities_completed',
        'monthly_activities',
      ],
      required: true,
    },
    requirementValue: { type: Number, required: true, min: 1 },
    icon: { type: String, required: true, default: 'Award' },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const BadgeDefinition = mongoose.model<IBadgeDefinition>(
  'BadgeDefinition',
  badgeDefinitionSchema
);
