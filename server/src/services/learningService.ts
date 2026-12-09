import { Types } from 'mongoose';
import { ACHIEVEMENTS } from '../config/learningConfig';
import { ILearningActivity, LearningActivity } from '../models/LearningActivity';
import { LearningProgress } from '../models/LearningProgress';
import { getLastNDates, getLocalDateKey } from '../utils/dateUtils';
import {
  EnrichedBadge,
  evaluateEmployeeBadges,
  getEmployeeBadgesOverview,
  isValidCompletedActivity,
} from './badgeService';
import { getSyncedStreak, updateStreakForCompletion } from './streakService';

export { getSyncedStreak };

export async function recalculateSkillProgress(
  employeeId: Types.ObjectId,
  skillName: string,
  activityDateKey?: string
): Promise<void> {
  const activities = await LearningActivity.find({ employeeId, skillName });
  const total = activities.length;
  const completed = activities.filter(isValidCompletedActivity).length;

  const proficiencyPercent =
    total === 0
      ? 0
      : Math.round(
          activities.reduce((acc, act) => {
            if (isValidCompletedActivity(act)) return acc + 100;
            if (act.status === 'in_progress') {
              const ratio =
                act.targetMinutes > 0
                  ? Math.min(1, act.completedMinutes / act.targetMinutes)
                  : 0.4;
              return acc + Math.max(25, Math.round(ratio * 100));
            }
            return acc;
          }, 0) / total
        );

  const existing = await LearningProgress.findOne({ employeeId, skillName });
  if (existing) {
    existing.totalActivities = total;
    existing.activitiesCompleted = completed;
    existing.proficiencyPercent = proficiencyPercent;
    if (activityDateKey) {
      existing.lastActivityDate = activityDateKey;
    }
    await existing.save();
  } else if (total > 0) {
    await LearningProgress.create({
      employeeId,
      skillName,
      totalActivities: total,
      activitiesCompleted: completed,
      proficiencyPercent,
      lastActivityDate: activityDateKey || null,
    });
  }
}

export async function recordLearningCompletion(
  employeeId: Types.ObjectId,
  activity: ILearningActivity,
  completionDate: Date = new Date()
): Promise<{ currentStreak: number; newlyUnlockedBadges: EnrichedBadge[] }> {
  const todayKey = getLocalDateKey(completionDate);

  let currentStreak: number;
  if (isValidCompletedActivity(activity)) {
    currentStreak = await updateStreakForCompletion(employeeId, completionDate);
  } else {
    const synced = await getSyncedStreak(employeeId, completionDate);
    currentStreak = synced.currentStreak;
  }

  await recalculateSkillProgress(employeeId, activity.skillName, todayKey);
  const { newlyUnlockedBadges } = await evaluateEmployeeBadges(employeeId, completionDate);

  return { currentStreak, newlyUnlockedBadges };
}

export async function getLearningStatsAndAchievements(
  employeeId: Types.ObjectId,
  refDate: Date = new Date()
) {
  const todayKey = getLocalDateKey(refDate);
  const monthPrefix = todayKey.slice(0, 7); // YYYY-MM

  const [activities, skills, streakInfo, badgeOverview] = await Promise.all([
    LearningActivity.find({ employeeId }).sort({ updatedAt: -1 }),
    LearningProgress.find({ employeeId }).sort({ proficiencyPercent: -1 }),
    getSyncedStreak(employeeId, refDate),
    getEmployeeBadgesOverview(employeeId, refDate),
  ]);

  const completedActivities = activities.filter(isValidCompletedActivity);
  const pendingActivities = activities.filter((a) => !isValidCompletedActivity(a));

  const completedToday = completedActivities.filter(
    (a) => a.completedAt && getLocalDateKey(new Date(a.completedAt)) === todayKey
  );
  const completedThisMonth = completedActivities.filter(
    (a) => a.completedAt && getLocalDateKey(new Date(a.completedAt)).startsWith(monthPrefix)
  );

  const dailyTargetMinutes = 45;
  const minutesToday = completedToday.reduce(
    (sum, a) => sum + (a.completedMinutes || a.targetMinutes),
    0
  );
  const dailyProgressPercent = Math.min(
    100,
    Math.round((minutesToday / dailyTargetMinutes) * 100)
  );

  const overallProgressPercent =
    activities.length === 0
      ? 0
      : Math.round((completedActivities.length / activities.length) * 100);

  const monthlyGoalActivities = Math.max(8, activities.length);
  const monthlyProgressPercent = Math.min(
    100,
    Math.round((completedThisMonth.length / monthlyGoalActivities) * 100)
  );

  const skillsMastered = skills.filter((s) => s.proficiencyPercent >= 80).length;
  const skillsInProgress = skills.filter((s) => s.proficiencyPercent < 100).length;

  const metricValues = {
    completedActivities: completedActivities.length,
    longestStreak: streakInfo.longestStreak,
    skillsMastered,
    totalSkills: skills.length,
  };

  const achievements = ACHIEVEMENTS.map((def) => {
    const current = metricValues[def.metric];
    return {
      ...def,
      current,
      unlocked: current >= def.target,
      progressPercent: Math.min(100, Math.round((current / def.target) * 100)),
    };
  });

  // 7-day learning activity chart data
  const last7Dates = getLastNDates(7, refDate);
  const weeklyActivityChart = last7Dates.map((dateKey) => {
    const dayCompleted = completedActivities.filter(
      (a) => a.completedAt && getLocalDateKey(new Date(a.completedAt)) === dateKey
    );
    const minutes = dayCompleted.reduce(
      (sum, a) => sum + (a.completedMinutes || a.targetMinutes),
      0
    );
    const label = new Date(`${dateKey}T12:00:00`).toLocaleDateString('en-US', {
      weekday: 'short',
    });
    return {
      date: dateKey,
      day: label,
      minutes,
      activities: dayCompleted.length,
    };
  });

  return {
    summary: {
      totalLearningActivities: activities.length,
      completedCount: completedActivities.length,
      pendingCount: pendingActivities.length,
      coursesCompleted: badgeOverview.progress.coursesCompleted,
      assessmentsPassed: badgeOverview.progress.assessmentsPassed,
      currentStreak: streakInfo.currentStreak,
      longestStreak: streakInfo.longestStreak,
      skillsInProgress,
      skillsMastered,
      totalSkills: skills.length,
      dailyProgressPercent,
      minutesToday,
      dailyTargetMinutes,
      overallProgressPercent,
      monthlyProgressPercent,
      completedThisMonthCount: completedThisMonth.length,
      monthlyGoalActivities,
    },
    streak: streakInfo,
    skills,
    achievements,
    badgeSummary: {
      stats: badgeOverview.stats,
      progress: badgeOverview.progress,
      recentClaimed: badgeOverview.claimedBadges.slice(0, 4),
      unclaimedBadges: badgeOverview.unclaimedBadges,
    },
    weeklyActivityChart,
  };
}
