export type ActivityType = 'reading' | 'course' | 'practice' | 'assessment';

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  badge: string;
  target: number;
  metric: 'completedActivities' | 'longestStreak' | 'skillsMastered' | 'totalSkills';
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
    id: 'skill_explorer',
    title: 'Skill Explorer',
    description: 'Explore 3 or more skills',
    badge: 'Compass',
    target: 3,
    metric: 'totalSkills',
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
