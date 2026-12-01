import { Types } from 'mongoose';
import { ACHIEVEMENTS } from '../config/learningConfig';
import { LearningActivity, ILearningActivity } from '../models/LearningActivity';
import { LearningProgress } from '../models/LearningProgress';
import { LearningStreak } from '../models/LearningStreak';
import { getLastNDates, getLocalDateKey, getOffsetDateKey } from '../utils/dateUtils';

export async function recalculateSkillProgress(
  employeeId: Types.ObjectId,
  skillName: string,
  activityDateKey?: string
): Promise<void> {
  const activities = await LearningActivity.find({ employeeId, skillName });
  const total = activities.length;
  const completed = activities.filter((a) => a.status === 'completed').length;

  const proficiencyPercent =
    total === 0
      ? 0
      : Math.round(
          activities.reduce((acc, act) => {
            if (act.status === 'completed') return acc + 100;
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
): Promise<{ currentStreak: number }> {
  const todayKey = getLocalDateKey(completionDate);
  const yesterdayKey = getOffsetDateKey(-1, completionDate);

  // 1. Update streak based on actual completion date
  let streak = await LearningStreak.findOne({ employeeId });
  if (!streak) {
    streak = new LearningStreak({
      employeeId,
      currentStreak: 0,
      longestStreak: 0,
      lastActiveDate: null,
      activeDates: [],
    });
  }

  if (!streak.activeDates.includes(todayKey)) {
    streak.activeDates.push(todayKey);
  }

  if (streak.lastActiveDate === todayKey) {
    if (streak.currentStreak === 0) streak.currentStreak = 1;
  } else if (streak.lastActiveDate === yesterdayKey) {
    streak.currentStreak += 1;
    streak.lastActiveDate = todayKey;
  } else {
    streak.currentStreak = 1;
    streak.lastActiveDate = todayKey;
  }

  if (streak.currentStreak > streak.longestStreak) {
    streak.longestStreak = streak.currentStreak;
  }
  await streak.save();

  // 2. Update skill progress
  await recalculateSkillProgress(employeeId, activity.skillName, todayKey);

  return { currentStreak: streak.currentStreak };
}

export async function getSyncedStreak(employeeId: Types.ObjectId, refDate: Date = new Date()) {
  const todayKey = getLocalDateKey(refDate);
  const yesterdayKey = getOffsetDateKey(-1, refDate);

  let streak = await LearningStreak.findOne({ employeeId });
  if (!streak) {
    streak = await LearningStreak.create({
      employeeId,
      currentStreak: 0,
      longestStreak: 0,
      lastActiveDate: null,
      activeDates: [],
    });
  }

  // If employee missed yesterday and hasn't done anything today, reset active currentStreak to 0
  if (
    streak.currentStreak > 0 &&
    streak.lastActiveDate &&
    streak.lastActiveDate !== todayKey &&
    streak.lastActiveDate !== yesterdayKey
  ) {
    streak.currentStreak = 0;
    await streak.save();
  }

  const last7Dates = getLastNDates(7, refDate);
  const activeSet = new Set(streak.activeDates);
  const weeklyCalendar = last7Dates.map((dateKey) => {
    const parsed = new Date(`${dateKey}T12:00:00`);
    const dayLabel = parsed.toLocaleDateString('en-US', { weekday: 'short' });
    return {
      date: dateKey,
      dayLabel,
      active: activeSet.has(dateKey),
      isToday: dateKey === todayKey,
    };
  });

  return {
    currentStreak: streak.currentStreak,
    longestStreak: streak.longestStreak,
    lastActiveDate: streak.lastActiveDate,
    activeDates: streak.activeDates,
    weeklyCalendar,
  };
}

export async function getLearningStatsAndAchievements(
  employeeId: Types.ObjectId,
  refDate: Date = new Date()
) {
  const todayKey = getLocalDateKey(refDate);
  const monthPrefix = todayKey.slice(0, 7); // YYYY-MM

  const [activities, skills, streakInfo] = await Promise.all([
    LearningActivity.find({ employeeId }).sort({ updatedAt: -1 }),
    LearningProgress.find({ employeeId }).sort({ proficiencyPercent: -1 }),
    getSyncedStreak(employeeId, refDate),
  ]);

  const completedActivities = activities.filter((a) => a.status === 'completed');
  const pendingActivities = activities.filter((a) => a.status !== 'completed');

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
    weeklyActivityChart,
  };
}
