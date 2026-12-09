import { Types } from 'mongoose';
import { LearningStreak } from '../models/LearningStreak';
import { getLastNDates, getLocalDateKey, getOffsetDateKey } from '../utils/dateUtils';

export async function updateStreakForCompletion(
  employeeId: Types.ObjectId,
  completionDate: Date = new Date()
): Promise<number> {
  const todayKey = getLocalDateKey(completionDate);
  const yesterdayKey = getOffsetDateKey(-1, completionDate);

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
  return streak.currentStreak;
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
