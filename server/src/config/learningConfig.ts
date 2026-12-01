import { env } from './env';

export type ActivityType = 'reading' | 'course' | 'practice' | 'assessment';

export const LEARNING_CREDIT_DEFAULTS: Record<ActivityType, number> = {
  reading: env.CREDITS_LEARNING_TASK,
  course: env.CREDITS_COURSE,
  practice: env.CREDITS_PRACTICE,
  assessment: env.CREDITS_ASSESSMENT,
};

export function getDefaultCreditsForType(type: ActivityType): number {
  return LEARNING_CREDIT_DEFAULTS[type] ?? env.CREDITS_LEARNING_TASK;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  badge: string;
  target: number;
  metric: 'completedActivities' | 'totalCredits' | 'longestStreak' | 'skillsMastered';
}

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first_step',
    title: 'First Step',
    description: 'Complete your first learning activity',
    badge: 'Spark',
    target: 1,
    metric: 'completedActivities',
  },
  {
    id: 'dedicated_learner',
    title: 'Dedicated Learner',
    description: 'Complete 5 learning activities',
    badge: 'BookOpen',
    target: 5,
    metric: 'completedActivities',
  },
  {
    id: 'streak_starter',
    title: 'Streak Starter',
    description: 'Reach a 3-day learning streak',
    badge: 'Flame',
    target: 3,
    metric: 'longestStreak',
  },
  {
    id: 'week_warrior',
    title: 'Week Warrior',
    description: 'Maintain a 7-day learning streak',
    badge: 'Award',
    target: 7,
    metric: 'longestStreak',
  },
  {
    id: 'credit_collector',
    title: 'Credit Collector',
    description: 'Earn 100 learning credits',
    badge: 'Trophy',
    target: 100,
    metric: 'totalCredits',
  },
  {
    id: 'skill_builder',
    title: 'Skill Mastery',
    description: 'Reach 80%+ proficiency in a skill',
    badge: 'Target',
    target: 1,
    metric: 'skillsMastered',
  },
];
