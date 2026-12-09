import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  BookOpenCheck,
  Calendar,
  CheckCircle2,
  Crown,
  Flame,
  GraduationCap,
  History,
  Lock,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { useToast } from '../../context/ToastContext';
import { api, getApiErrorMessage } from '../../services/api';
import {
  AchievementBadge,
  BadgeCategory,
  BadgesOverviewResponse,
  EmployeeBadgeStatus,
} from '../../types';
import { BadgeEmblem } from './BadgeIcon';

type FilterTab = 'ALL' | EmployeeBadgeStatus;

const CATEGORY_META: Array<{
  key: BadgeCategory;
  title: string;
  subtitle: string;
  icon: typeof Flame;
  accent: string;
}> = [
  {
    key: 'consistency',
    title: 'Consistency Badges',
    subtitle: 'Rewarding consecutive days of daily learning momentum.',
    icon: Flame,
    accent: 'text-amber-600',
  },
  {
    key: 'course_completion',
    title: 'Course Completion Badges',
    subtitle: 'Earned by completing full learning courses from start to finish.',
    icon: GraduationCap,
    accent: 'text-uplift-blue',
  },
  {
    key: 'learning_activity',
    title: 'Learning Activity Badges',
    subtitle: 'Milestone badges for completing valid learning activities.',
    icon: Zap,
    accent: 'text-uplift-teal',
  },
  {
    key: 'monthly_achievement',
    title: 'Monthly Achievement Badges',
    subtitle: 'Reset each calendar month while preserving all previously earned badges.',
    icon: Crown,
    accent: 'text-uplift-teal',
  },
];

function formatRequirementLabel(badge: AchievementBadge): string {
  switch (badge.requirementType) {
    case 'streak_days':
      return `${badge.requirementValue} consecutive learning days`;
    case 'courses_completed':
      return `Complete ${badge.requirementValue} course${badge.requirementValue === 1 ? '' : 's'}`;
    case 'activities_completed':
      return `Complete ${badge.requirementValue} learning activities`;
    case 'monthly_activities':
      return `${badge.requirementValue} activities in one calendar month`;
    default:
      return `${badge.requirementValue}`;
  }
}

export function BadgesPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<BadgesOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<FilterTab>('ALL');
  const [claimingId, setClaimingId] = useState<string | null>(null);

  const fetchBadges = useCallback(async () => {
    try {
      setError('');
      const res = await api.get<{ success: boolean; data: BadgesOverviewResponse }>('/badges');
      setData(res.data.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load achievement badges.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBadges();
  }, [fetchBadges]);

  const handleClaim = async (badge: AchievementBadge) => {
    setClaimingId(badge.recordId);
    try {
      const res = await api.post<{ success: boolean; message: string; data: AchievementBadge }>(
        `/badges/${badge.recordId}/claim`,
        { achievementPeriod: badge.achievementPeriod }
      );
      showToast(res.data.message || `Claimed "${badge.name}" badge!`);
      await fetchBadges();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Unable to claim badge.'), 'error');
    } finally {
      setClaimingId(null);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading your achievement badges..." />;
  }

  if (error || !data) {
    return (
      <div className="bg-white rounded-2xl border border-red-200 p-8 text-center">
        <p className="text-sm font-medium text-red-700">{error || 'Unable to load badges.'}</p>
        <button
          type="button"
          onClick={fetchBadges}
          className="mt-4 px-4 py-2 rounded-xl bg-uplift-navy text-white text-xs font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  const { badges, monthlyHistory, stats, progress } = data;

  const filterMatches = (badge: AchievementBadge) =>
    filter === 'ALL' ? true : badge.status === filter;

  const filteredHistory = monthlyHistory.filter(filterMatches);

  const tabItems: Array<{ key: FilterTab; label: string; count: number }> = [
    { key: 'ALL', label: 'All Badges', count: badges.length },
    { key: 'UNCLAIMED', label: 'Unclaimed', count: stats.totalUnclaimed },
    { key: 'CLAIMED', label: 'Claimed', count: stats.totalClaimed },
    { key: 'LOCKED', label: 'Locked', count: stats.totalLocked },
  ];

  const renderBadgeCard = (badge: AchievementBadge, showPeriodTag = false) => {
    const isClaiming = claimingId === badge.recordId;
    const isLocked = badge.status === 'LOCKED';
    const isUnclaimed = badge.status === 'UNCLAIMED';
    const isClaimed = badge.status === 'CLAIMED';

    return (
      <div
        key={`${badge.recordId}-${badge.achievementPeriod}`}
        className={`rounded-2xl border p-5 flex flex-col justify-between transition-all ${
          isUnclaimed
            ? 'bg-amber-50/40 border-amber-300 shadow-card ring-1 ring-amber-300/60 hover:shadow-card-hover'
            : isClaimed
            ? 'bg-white border-uplift-teal/40 shadow-card hover:shadow-card-hover'
            : 'bg-white/75 border-uplift-border opacity-80'
        }`}
      >
        <div>
          <div className="flex items-start justify-between gap-3">
            <BadgeEmblem
              icon={badge.icon}
              category={badge.category}
              status={badge.status}
              size="md"
            />
            <div className="flex flex-col items-end gap-1">
              {isLocked && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                  <Lock className="h-3 w-3" />
                  <span>Locked</span>
                </span>
              )}
              {isUnclaimed && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 border border-amber-300">
                  <Sparkles className="h-3 w-3" />
                  <span>Unlocked • Unclaimed</span>
                </span>
              )}
              {isClaimed && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-uplift-teal-soft text-uplift-teal border border-uplift-teal/30">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>Claimed</span>
                </span>
              )}
              {showPeriodTag && badge.achievementPeriod !== 'global' && (
                <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-uplift-blue-soft text-uplift-navy">
                  Period: {badge.achievementPeriod}
                </span>
              )}
            </div>
          </div>

          <h4 className="mt-4 text-base font-bold text-uplift-navy">{badge.name}</h4>
          <p className="mt-1 text-xs text-uplift-muted leading-relaxed">{badge.description}</p>

          <div className="mt-3 rounded-xl bg-slate-50 border border-uplift-border/80 px-3 py-2">
            <p className="text-[11px] font-medium text-uplift-muted">Requirement</p>
            <p className="text-xs font-semibold text-uplift-navy mt-0.5">
              {formatRequirementLabel(badge)}
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <div>
            <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
              <span className="text-uplift-muted">
                Progress: {badge.currentProgress} / {badge.requirementValue}
              </span>
              <span className={isClaimed || isUnclaimed ? 'text-uplift-teal' : 'text-uplift-navy'}>
                {badge.progressPercent}%
              </span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isUnclaimed
                    ? 'bg-amber-500'
                    : isClaimed
                    ? 'bg-uplift-teal'
                    : 'bg-uplift-blue/70'
                }`}
                style={{ width: `${badge.progressPercent}%` }}
              />
            </div>
          </div>

          {isUnclaimed && (
            <button
              type="button"
              disabled={isClaiming}
              onClick={() => handleClaim(badge)}
              className="w-full py-2.5 px-4 rounded-xl bg-uplift-teal text-white text-xs font-semibold hover:bg-uplift-teal/90 disabled:opacity-60 transition shadow-sm"
            >
              {isClaiming ? 'Claiming Badge...' : 'Claim Badge'}
            </button>
          )}

          {isClaimed && badge.claimedAt && (
            <p className="text-[11px] font-medium text-uplift-teal flex items-center gap-1.5 pt-1">
              <Calendar className="h-3.5 w-3.5" />
              <span>
                Claimed on{' '}
                {new Date(badge.claimedAt).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })}
              </span>
            </p>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-uplift-navy text-white rounded-2xl p-6 sm:p-8 shadow-card flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-200 bg-white/10 px-3 py-1 rounded-full">
            <Trophy className="h-3.5 w-3.5" />
            <span>Personal Achievement Collection</span>
          </div>
          <h2 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight">
            Achievement Badges
          </h2>
          <p className="mt-1 text-sm text-slate-300 max-w-2xl">
            Complete courses, learning activities, and assessments to unlock milestone badges, then claim them into your permanent collection.
          </p>
        </div>

        {stats.totalUnclaimed > 0 && (
          <div className="bg-amber-400/15 border border-amber-300/35 rounded-xl px-4 py-3 text-sm text-amber-100 flex items-center gap-3 shrink-0">
            <Sparkles className="h-5 w-5 text-amber-300 shrink-0" />
            <div>
              <p className="font-semibold">
                {stats.totalUnclaimed} badge{stats.totalUnclaimed === 1 ? '' : 's'} ready to claim!
              </p>
              <p className="text-xs text-amber-200/90">
                Click &ldquo;Claim Badge&rdquo; on your unlocked badges below.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Top Badge Statistics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-uplift-border p-5 shadow-card">
          <p className="text-xs font-medium text-uplift-muted uppercase tracking-wide">
            Total Badges Earned
          </p>
          <p className="mt-2 text-2xl font-bold text-uplift-navy">{stats.totalEarned}</p>
          <p className="mt-1 text-xs text-uplift-muted">Claimed &amp; unclaimed combined</p>
        </div>

        <div className="bg-white rounded-2xl border border-uplift-border p-5 shadow-card">
          <p className="text-xs font-medium text-uplift-muted uppercase tracking-wide">
            Total Badges Available
          </p>
          <p className="mt-2 text-2xl font-bold text-uplift-navy">{stats.totalAvailable}</p>
          <p className="mt-1 text-xs text-uplift-muted">Across 4 achievement categories</p>
        </div>

        <div
          className={`rounded-2xl border p-5 shadow-card ${
            stats.totalUnclaimed > 0
              ? 'bg-amber-50/70 border-amber-300'
              : 'bg-white border-uplift-border'
          }`}
        >
          <p className="text-xs font-medium text-uplift-muted uppercase tracking-wide">
            Unclaimed Badges
          </p>
          <p className="mt-2 text-2xl font-bold text-amber-700">{stats.totalUnclaimed}</p>
          <p className="mt-1 text-xs text-uplift-muted">Unlocked and waiting for claim</p>
        </div>

        <div className="bg-white rounded-2xl border border-uplift-border p-5 shadow-card">
          <p className="text-xs font-medium text-uplift-muted uppercase tracking-wide">
            Claimed Badges
          </p>
          <p className="mt-2 text-2xl font-bold text-uplift-teal">{stats.totalClaimed}</p>
          <p className="mt-1 text-xs text-uplift-muted">Saved in your collection</p>
        </div>
      </div>

      {/* Real-time Learning Progress Metrics Strip */}
      <div className="bg-white rounded-2xl border border-uplift-border p-4 sm:p-5 shadow-card grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="flex items-center gap-3">
          <Flame className="h-5 w-5 text-amber-500 shrink-0" />
          <div>
            <p className="text-[11px] text-uplift-muted font-medium">Active Streak</p>
            <p className="text-sm font-bold text-uplift-navy">{progress.currentStreak} days</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <GraduationCap className="h-5 w-5 text-uplift-blue shrink-0" />
          <div>
            <p className="text-[11px] text-uplift-muted font-medium">Courses Completed</p>
            <p className="text-sm font-bold text-uplift-navy">{progress.coursesCompleted}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <BookOpenCheck className="h-5 w-5 text-uplift-teal shrink-0" />
          <div>
            <p className="text-[11px] text-uplift-muted font-medium">Activities Completed</p>
            <p className="text-sm font-bold text-uplift-navy">{progress.activitiesCompleted}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Calendar className="h-5 w-5 text-uplift-teal shrink-0" />
          <div>
            <p className="text-[11px] text-uplift-muted font-medium">
              {progress.currentMonthKey} Activities
            </p>
            <p className="text-sm font-bold text-uplift-navy">
              {progress.monthlyActivitiesCompleted}
            </p>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {tabItems.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition ${
              filter === tab.key
                ? 'bg-uplift-navy text-white border-uplift-navy shadow-xs'
                : 'bg-white text-uplift-muted border-uplift-border hover:text-uplift-navy'
            }`}
          >
            <span>{tab.label}</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] ${
                filter === tab.key ? 'bg-white/20 text-white' : 'bg-slate-100 text-uplift-navy'
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* 5 Category Sections */}
      <div className="space-y-8">
        {CATEGORY_META.map((cat) => {
          const catBadges = badges.filter((b) => b.category === cat.key && filterMatches(b));
          const CatIcon = cat.icon;

          if (catBadges.length === 0 && !(cat.key === 'monthly_achievement' && filteredHistory.length > 0)) {
            return null;
          }

          return (
            <section key={cat.key} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold text-uplift-navy flex items-center gap-2">
                    <CatIcon className={`h-5 w-5 ${cat.accent}`} />
                    <span>{cat.title}</span>
                  </h3>
                  <p className="text-xs text-uplift-muted mt-0.5">{cat.subtitle}</p>
                </div>
                {cat.key === 'monthly_achievement' && (
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-uplift-teal-soft text-uplift-teal border border-uplift-teal/25">
                    Current Month ({progress.currentMonthKey}): {progress.monthlyActivitiesCompleted} activities
                  </span>
                )}
              </div>

              {catBadges.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                  {catBadges.map((badge) => renderBadgeCard(badge))}
                </div>
              )}

              {cat.key === 'monthly_achievement' && filteredHistory.length > 0 && (
                <div className="pt-3 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-uplift-muted uppercase tracking-wide">
                    <History className="h-4 w-4 text-uplift-teal" />
                    <span>Previous Monthly Badges Earned</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                    {filteredHistory.map((badge) => renderBadgeCard(badge, true))}
                  </div>
                </div>
              )}
            </section>
          );
        })}

        {badges.every((b) => !filterMatches(b)) && filteredHistory.length === 0 && (
          <div className="bg-white rounded-2xl border border-dashed border-uplift-border p-12 text-center">
            <Award className="h-10 w-10 text-uplift-muted mx-auto mb-2" />
            <p className="text-sm font-semibold text-uplift-navy">
              No badges match the &ldquo;{filter.toLowerCase()}&rdquo; filter yet
            </p>
            <p className="text-xs text-uplift-muted mt-1">
              Switch tabs or complete courses, activities, and assessments on your Dashboard to unlock badges.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
