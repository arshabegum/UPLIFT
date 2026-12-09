export interface Employee {
  id: string;
  firstName?: string;
  lastName?: string;
  name: string;
  email: string;
  jobTitle: string;
  department: string;
  bio: string;
  avatarUrl: string;
  createdAt: string;
}

export interface AssignedWorkTask {
  _id: string;
  title: string;
  description: string;
  project: string;
  priority: 'low' | 'medium' | 'high';
  status: 'pending' | 'in_progress' | 'completed';
  progressPercent: number;
  dueDate?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type ActivityType = 'reading' | 'course' | 'practice' | 'assessment';

export interface LearningActivity {
  _id: string;
  title: string;
  description: string;
  skillName: string;
  category: string;
  activityType: ActivityType;
  targetMinutes: number;
  completedMinutes: number;
  passingScore?: number;
  score?: number | null;
  passed?: boolean | null;
  status: 'pending' | 'in_progress' | 'completed';
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LearningProgressSkill {
  _id: string;
  skillName: string;
  proficiencyPercent: number;
  activitiesCompleted: number;
  totalActivities: number;
  dailyTargetMinutes: number;
  lastActivityDate?: string | null;
}

export interface WeeklyCalendarDay {
  date: string;
  dayLabel: string;
  active: boolean;
  isToday: boolean;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  badge: string;
  target: number;
  current: number;
  unlocked: boolean;
  progressPercent: number;
}

export type BadgeCategory =
  | 'consistency'
  | 'course_completion'
  | 'learning_activity'
  | 'monthly_achievement';

export type EmployeeBadgeStatus = 'LOCKED' | 'UNCLAIMED' | 'CLAIMED';

export interface AchievementBadge {
  recordId: string;
  badgeId: string;
  name: string;
  description: string;
  category: BadgeCategory;
  requirementType: string;
  requirementValue: number;
  icon: string;
  status: EmployeeBadgeStatus;
  currentProgress: number;
  progressPercent: number;
  unlockedAt: string | null;
  claimedAt: string | null;
  achievementPeriod: string;
}

export interface BadgeStats {
  totalAvailable: number;
  totalEarned: number;
  totalClaimed: number;
  totalUnclaimed: number;
  totalLocked: number;
  currentMonthKey: string;
}

export interface LearningProgressCounters {
  coursesCompleted: number;
  activitiesCompleted: number;
  assessmentsPassed: number;
  currentStreak: number;
  longestStreak: number;
  monthlyActivitiesCompleted: number;
  currentMonthKey: string;
}

export interface BadgesOverviewResponse {
  badges: AchievementBadge[];
  monthlyHistory: AchievementBadge[];
  claimedBadges: AchievementBadge[];
  unclaimedBadges: AchievementBadge[];
  stats: BadgeStats;
  progress: LearningProgressCounters;
}

export interface TodoTask {
  _id: string;
  title: string;
  notes: string;
  dueDate: string;
  priority: 'low' | 'medium' | 'high';
  completed: boolean;
  completedAt?: string | null;
  createdAt: string;
}

export interface DailyMotivation {
  dateKey: string;
  quote: string;
  author: string;
}

export interface DashboardOverview {
  todayKey: string;
  motivation: DailyMotivation;
  workTasks: AssignedWorkTask[];
  learningActivities: LearningActivity[];
  todos: TodoTask[];
  summary: {
    totalLearningActivities: number;
    completedCount: number;
    pendingCount: number;
    coursesCompleted: number;
    assessmentsPassed: number;
    currentStreak: number;
    longestStreak: number;
    skillsInProgress: number;
    skillsMastered: number;
    totalSkills: number;
    dailyProgressPercent: number;
    minutesToday: number;
    dailyTargetMinutes: number;
    overallProgressPercent: number;
    monthlyProgressPercent: number;
    completedThisMonthCount: number;
    monthlyGoalActivities: number;
  };
  streak: {
    currentStreak: number;
    longestStreak: number;
    lastActiveDate?: string | null;
    weeklyCalendar: WeeklyCalendarDay[];
  };
  skills: LearningProgressSkill[];
  achievements: Achievement[];
  badgeSummary: {
    stats: BadgeStats;
    progress: LearningProgressCounters;
    recentClaimed: AchievementBadge[];
    unclaimedBadges: AchievementBadge[];
  };
  weeklyActivityChart: Array<{
    date: string;
    day: string;
    minutes: number;
    activities: number;
  }>;
}

export type DiaryCategory =
  | 'Appreciation'
  | 'Achievements'
  | 'Project Milestones'
  | 'Learning Experiences'
  | 'Personal Memories'
  | 'Other';

export interface DiaryImage {
  _id: string;
  url: string;
  publicId: string;
  storageProvider: 'cloudinary' | 'local';
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface DiaryEntry {
  _id: string;
  title: string;
  description: string;
  entryDate: string;
  category: DiaryCategory;
  images: DiaryImage[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkNote {
  _id: string;
  title: string;
  content: string;
  tags: string[];
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ChatbotPreference {
  _id: string;
  botName: string;
  tone: 'balanced' | 'warm' | 'concise';
}

export interface ChatConversation {
  _id: string;
  title: string;
  lastMessageAt: string;
  createdAt: string;
}

export interface ChatMessage {
  _id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  intentType: 'casual' | 'technical' | 'general';
  modelUsed?: string;
  createdAt: string;
}
