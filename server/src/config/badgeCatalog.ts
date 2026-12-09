import {
  BadgeCategory,
  BadgeDefinition,
  BadgeRequirementType,
} from '../models/BadgeDefinition';
import { EmployeeBadge } from '../models/EmployeeBadge';

export interface BadgeSeedItem {
  badgeId: string;
  name: string;
  description: string;
  category: BadgeCategory;
  requirementType: BadgeRequirementType;
  requirementValue: number;
  icon: string;
  sortOrder: number;
}

export const BADGE_CATALOG: BadgeSeedItem[] = [
  // Category 1: Consistency Badges
  {
    badgeId: 'monthly_consistency',
    name: 'Monthly Consistency',
    description: 'Maintain 30 consecutive days of learning activity.',
    category: 'consistency',
    requirementType: 'streak_days',
    requirementValue: 30,
    icon: 'Flame',
    sortOrder: 1,
  },

  // Category 2: Course Completion Badges
  {
    badgeId: 'first_course',
    name: 'First Course',
    description: 'Successfully complete your first course.',
    category: 'course_completion',
    requirementType: 'courses_completed',
    requirementValue: 1,
    icon: 'GraduationCap',
    sortOrder: 2,
  },
  {
    badgeId: 'skill_explorer',
    name: 'Skill Explorer',
    description: 'Successfully complete 3 courses.',
    category: 'course_completion',
    requirementType: 'courses_completed',
    requirementValue: 3,
    icon: 'BookOpen',
    sortOrder: 3,
  },
  {
    badgeId: 'knowledge_seeker',
    name: 'Knowledge Seeker',
    description: 'Successfully complete 5 courses.',
    category: 'course_completion',
    requirementType: 'courses_completed',
    requirementValue: 5,
    icon: 'Award',
    sortOrder: 4,
  },
  {
    badgeId: 'learning_champion',
    name: 'Learning Champion',
    description: 'Successfully complete 10 courses.',
    category: 'course_completion',
    requirementType: 'courses_completed',
    requirementValue: 10,
    icon: 'Trophy',
    sortOrder: 5,
  },

  // Category 3: Learning Activity Badges
  {
    badgeId: 'active_learner',
    name: 'Active Learner',
    description: 'Complete 5 valid learning activities.',
    category: 'learning_activity',
    requirementType: 'activities_completed',
    requirementValue: 5,
    icon: 'Zap',
    sortOrder: 6,
  },
  {
    badgeId: 'quick_learner',
    name: 'Quick Learner',
    description: 'Complete 10 valid learning activities.',
    category: 'learning_activity',
    requirementType: 'activities_completed',
    requirementValue: 10,
    icon: 'CheckSquare',
    sortOrder: 7,
  },
  {
    badgeId: 'knowledge_master',
    name: 'Knowledge Master',
    description: 'Complete 25 valid learning activities.',
    category: 'learning_activity',
    requirementType: 'activities_completed',
    requirementValue: 25,
    icon: 'Star',
    sortOrder: 8,
  },
  {
    badgeId: 'dedicated_learner',
    name: 'Dedicated Learner',
    description: 'Complete 50 valid learning activities.',
    category: 'learning_activity',
    requirementType: 'activities_completed',
    requirementValue: 50,
    icon: 'Sparkles',
    sortOrder: 9,
  },

  // Category 4: Monthly Achievement Badges
  {
    badgeId: 'monthly_learner',
    name: 'Monthly Learner',
    description: 'Complete 5 learning activities in one calendar month.',
    category: 'monthly_achievement',
    requirementType: 'monthly_activities',
    requirementValue: 5,
    icon: 'CalendarCheck',
    sortOrder: 10,
  },
  {
    badgeId: 'monthly_achiever',
    name: 'Monthly Achiever',
    description: 'Complete 10 learning activities in one calendar month.',
    category: 'monthly_achievement',
    requirementType: 'monthly_activities',
    requirementValue: 10,
    icon: 'Crown',
    sortOrder: 11,
  },
  {
    badgeId: 'monthly_champion',
    name: 'Monthly Champion',
    description: 'Complete 15 learning activities in one calendar month.',
    category: 'monthly_achievement',
    requirementType: 'monthly_activities',
    requirementValue: 15,
    icon: 'Trophy',
    sortOrder: 12,
  },
];

export async function ensureBadgeDefinitions(): Promise<void> {
  const activeIds = BADGE_CATALOG.map((b) => b.badgeId);
  const existingCount = await BadgeDefinition.countDocuments();
  const matchingCount = await BadgeDefinition.countDocuments({ badgeId: { $in: activeIds } });

  if (existingCount === BADGE_CATALOG.length && matchingCount === BADGE_CATALOG.length) {
    return;
  }

  await Promise.all([
    BadgeDefinition.deleteMany({ badgeId: { $nin: activeIds } }),
    EmployeeBadge.deleteMany({ badgeId: { $nin: activeIds } }),
  ]);

  await Promise.all(
    BADGE_CATALOG.map((item) =>
      BadgeDefinition.findOneAndUpdate(
        { badgeId: item.badgeId },
        { $set: { ...item, isActive: true } },
        { upsert: true, new: true }
      )
    )
  );
}
