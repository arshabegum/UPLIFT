import { Types } from 'mongoose';
import { ensureBadgeDefinitions } from '../config/badgeCatalog';
import { BadgeCategory, BadgeDefinition, IBadgeDefinition } from '../models/BadgeDefinition';
import { EmployeeBadge, EmployeeBadgeStatus, IEmployeeBadge } from '../models/EmployeeBadge';
import { ILearningActivity, LearningActivity } from '../models/LearningActivity';
import { AppError } from '../utils/AppError';
import { getLocalDateKey, getMonthKey } from '../utils/dateUtils';
import { getSyncedStreak } from './streakService';

export interface LearningProgressCounters {
  coursesCompleted: number;
  activitiesCompleted: number;
  assessmentsPassed: number;
  currentStreak: number;
  longestStreak: number;
  monthlyActivitiesCompleted: number;
  currentMonthKey: string;
}

export interface EnrichedBadge {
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
  unlockedAt: Date | null;
  claimedAt: Date | null;
  achievementPeriod: string;
}

export function isValidCompletedActivity(activity: Pick<ILearningActivity, 'status' | 'activityType' | 'passed'>): boolean {
  if (activity.status !== 'completed') return false;
  if (activity.activityType === 'assessment' && activity.passed === false) {
    return false;
  }
  return true;
}

export async function computeEmployeeLearningMetrics(
  employeeId: Types.ObjectId,
  refDate: Date = new Date()
): Promise<LearningProgressCounters> {
  const currentMonthKey = getMonthKey(refDate);

  const [activities, streakInfo] = await Promise.all([
    LearningActivity.find({ employeeId }),
    getSyncedStreak(employeeId, refDate),
  ]);

  const validCompleted = activities.filter(isValidCompletedActivity);

  const coursesCompleted = validCompleted.filter(
    (a) => a.activityType === 'course'
  ).length;
  const activitiesCompleted = validCompleted.length;
  const assessmentsPassed = validCompleted.filter(
    (a) => a.activityType === 'assessment' && a.passed !== false
  ).length;

  const monthlyActivitiesCompleted = validCompleted.filter((a) => {
    const completedDate = a.completedAt ? new Date(a.completedAt) : null;
    if (!completedDate || Number.isNaN(completedDate.getTime())) return false;
    return getLocalDateKey(completedDate).slice(0, 7) === currentMonthKey;
  }).length;

  return {
    coursesCompleted,
    activitiesCompleted,
    assessmentsPassed,
    currentStreak: streakInfo.currentStreak,
    longestStreak: streakInfo.longestStreak,
    monthlyActivitiesCompleted,
    currentMonthKey,
  };
}

function getMetricValueForBadge(
  def: IBadgeDefinition,
  metrics: LearningProgressCounters
): number {
  switch (def.requirementType) {
    case 'streak_days':
      return metrics.currentStreak;
    case 'courses_completed':
      return metrics.coursesCompleted;
    case 'activities_completed':
      return metrics.activitiesCompleted;
    case 'monthly_activities':
      return metrics.monthlyActivitiesCompleted;
    default:
      return 0;
  }
}

export async function evaluateEmployeeBadges(
  employeeId: Types.ObjectId,
  refDate: Date = new Date()
): Promise<{
  newlyUnlockedBadges: EnrichedBadge[];
  metrics: LearningProgressCounters;
}> {
  await ensureBadgeDefinitions();

  const [definitions, metrics, existingRecords] = await Promise.all([
    BadgeDefinition.find({ isActive: true }).sort({ sortOrder: 1 }),
    computeEmployeeLearningMetrics(employeeId, refDate),
    EmployeeBadge.find({ employeeId }),
  ]);

  const recordMap = new Map<string, IEmployeeBadge>();
  for (const rec of existingRecords) {
    recordMap.set(`${rec.badgeId}::${rec.achievementPeriod}`, rec);
  }

  const newlyUnlockedBadges: EnrichedBadge[] = [];

  for (const def of definitions) {
    const achievementPeriod =
      def.category === 'monthly_achievement' ? metrics.currentMonthKey : 'global';
    const key = `${def.badgeId}::${achievementPeriod}`;
    const rawProgress = getMetricValueForBadge(def, metrics);
    const clampedProgress = Math.min(rawProgress, def.requirementValue);
    const isEligible = rawProgress >= def.requirementValue;

    let record = recordMap.get(key);

    if (!record) {
      const status: EmployeeBadgeStatus = isEligible ? 'UNCLAIMED' : 'LOCKED';
      const unlockedAt = isEligible ? refDate : null;

      try {
        record = await EmployeeBadge.create({
          employeeId,
          badgeId: def.badgeId,
          status,
          currentProgress: clampedProgress,
          unlockedAt,
          claimedAt: null,
          achievementPeriod,
        });

        if (isEligible) {
          newlyUnlockedBadges.push(toEnrichedBadge(def, record));
        }
      } catch (err) {
        // Handle concurrent creation race safely via unique index fallback
        if (typeof err === 'object' && err !== null && (err as { code?: number }).code === 11000) {
          const found = await EmployeeBadge.findOne({
            employeeId,
            badgeId: def.badgeId,
            achievementPeriod,
          });
          if (found) record = found;
        } else {
          throw err;
        }
      }
    } else if (record.status === 'LOCKED') {
      if (isEligible) {
        record.status = 'UNCLAIMED';
        record.currentProgress = def.requirementValue;
        record.unlockedAt = record.unlockedAt || refDate;
        await record.save();
        newlyUnlockedBadges.push(toEnrichedBadge(def, record));
      } else if (record.currentProgress !== clampedProgress) {
        record.currentProgress = clampedProgress;
        await record.save();
      }
    } else {
      // UNCLAIMED or CLAIMED badges remain permanently unlocked/claimed
      if (record.currentProgress < def.requirementValue) {
        record.currentProgress = def.requirementValue;
        await record.save();
      }
    }
  }

  return { newlyUnlockedBadges, metrics };
}

function toEnrichedBadge(def: IBadgeDefinition, rec: IEmployeeBadge): EnrichedBadge {
  const progress =
    rec.status === 'LOCKED'
      ? Math.min(rec.currentProgress, def.requirementValue)
      : def.requirementValue;
  const progressPercent = Math.min(
    100,
    Math.round((progress / def.requirementValue) * 100)
  );

  return {
    recordId: String(rec._id),
    badgeId: def.badgeId,
    name: def.name,
    description: def.description,
    category: def.category,
    requirementType: def.requirementType,
    requirementValue: def.requirementValue,
    icon: def.icon,
    status: rec.status,
    currentProgress: progress,
    progressPercent,
    unlockedAt: rec.unlockedAt ?? null,
    claimedAt: rec.claimedAt ?? null,
    achievementPeriod: rec.achievementPeriod,
  };
}

export async function getEmployeeBadgesOverview(
  employeeId: Types.ObjectId,
  refDate: Date = new Date()
) {
  const { metrics } = await evaluateEmployeeBadges(employeeId, refDate);

  const [definitions, allRecords] = await Promise.all([
    BadgeDefinition.find({ isActive: true }).sort({ sortOrder: 1 }),
    EmployeeBadge.find({ employeeId }).sort({ unlockedAt: -1, createdAt: -1 }),
  ]);

  const defMap = new Map<string, IBadgeDefinition>();
  for (const def of definitions) {
    defMap.set(def.badgeId, def);
  }

  const recordByKey = new Map<string, IEmployeeBadge>();
  for (const rec of allRecords) {
    recordByKey.set(`${rec.badgeId}::${rec.achievementPeriod}`, rec);
  }

  // Current cycle badges (all 12 global + 3 current calendar month)
  const badges: EnrichedBadge[] = [];
  for (const def of definitions) {
    const period =
      def.category === 'monthly_achievement' ? metrics.currentMonthKey : 'global';
    const rec = recordByKey.get(`${def.badgeId}::${period}`);
    if (rec) {
      badges.push(toEnrichedBadge(def, rec));
    }
  }

  // Historical monthly badges from previous calendar months (earned: UNCLAIMED or CLAIMED)
  const monthlyHistory: EnrichedBadge[] = [];
  for (const rec of allRecords) {
    if (
      rec.achievementPeriod !== 'global' &&
      rec.achievementPeriod !== metrics.currentMonthKey &&
      rec.status !== 'LOCKED'
    ) {
      const def = defMap.get(rec.badgeId);
      if (def) {
        monthlyHistory.push(toEnrichedBadge(def, rec));
      }
    }
  }
  monthlyHistory.sort((a, b) => b.achievementPeriod.localeCompare(a.achievementPeriod));

  const allEnrichedEarned: EnrichedBadge[] = [];
  for (const rec of allRecords) {
    if (rec.status !== 'LOCKED') {
      const def = defMap.get(rec.badgeId);
      if (def) {
        allEnrichedEarned.push(toEnrichedBadge(def, rec));
      }
    }
  }

  const claimedBadges = allEnrichedEarned
    .filter((b) => b.status === 'CLAIMED')
    .sort((a, b) => {
      const ta = a.claimedAt ? new Date(a.claimedAt).getTime() : 0;
      const tb = b.claimedAt ? new Date(b.claimedAt).getTime() : 0;
      return tb - ta;
    });

  const unclaimedBadges = allEnrichedEarned
    .filter((b) => b.status === 'UNCLAIMED')
    .sort((a, b) => {
      const ta = a.unlockedAt ? new Date(a.unlockedAt).getTime() : 0;
      const tb = b.unlockedAt ? new Date(b.unlockedAt).getTime() : 0;
      return tb - ta;
    });

  const totalLocked = badges.filter((b) => b.status === 'LOCKED').length;

  return {
    badges,
    monthlyHistory,
    claimedBadges,
    unclaimedBadges,
    stats: {
      totalAvailable: definitions.length,
      totalEarned: claimedBadges.length + unclaimedBadges.length,
      totalClaimed: claimedBadges.length,
      totalUnclaimed: unclaimedBadges.length,
      totalLocked,
      currentMonthKey: metrics.currentMonthKey,
    },
    progress: metrics,
  };
}

export async function claimEmployeeBadge(
  employeeId: Types.ObjectId,
  identifier: string,
  achievementPeriod?: string
): Promise<EnrichedBadge> {
  await ensureBadgeDefinitions();

  let target: IEmployeeBadge | null = null;
  if (Types.ObjectId.isValid(identifier)) {
    target = await EmployeeBadge.findOne({ _id: identifier, employeeId });
  }

  if (!target) {
    const def = await BadgeDefinition.findOne({ badgeId: identifier, isActive: true });
    if (!def) {
      throw new AppError('Achievement badge not found.', 404);
    }
    const period =
      achievementPeriod ||
      (def.category === 'monthly_achievement' ? getMonthKey() : 'global');
    target = await EmployeeBadge.findOne({
      employeeId,
      badgeId: def.badgeId,
      achievementPeriod: period,
    });
  }

  if (!target) {
    throw new AppError('Badge record not found for this employee.', 404);
  }

  if (target.status === 'CLAIMED') {
    throw new AppError('This achievement badge has already been claimed.', 409);
  }

  if (target.status === 'LOCKED') {
    throw new AppError('This badge is still locked. Complete its requirement before claiming.', 400);
  }

  const claimed = await EmployeeBadge.findOneAndUpdate(
    { _id: target._id, employeeId, status: 'UNCLAIMED' },
    { $set: { status: 'CLAIMED', claimedAt: new Date() } },
    { new: true }
  );

  if (!claimed) {
    throw new AppError('This badge could not be claimed or was already claimed.', 409);
  }

  const def = await BadgeDefinition.findOne({ badgeId: claimed.badgeId });
  if (!def) {
    throw new AppError('Badge definition not found.', 404);
  }

  return toEnrichedBadge(def, claimed);
}
