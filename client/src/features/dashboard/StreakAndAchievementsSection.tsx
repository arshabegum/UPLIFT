import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Flame, Sparkles, Target, Trophy } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useToast } from '../../context/ToastContext';
import { api, getApiErrorMessage } from '../../services/api';
import { AchievementBadge, DashboardOverview } from '../../types';
import { BadgeEmblem } from '../badges/BadgeIcon';

interface StreakAndAchievementsProps {
  streak: DashboardOverview['streak'];
  badgeSummary: DashboardOverview['badgeSummary'];
  weeklyActivityChart: DashboardOverview['weeklyActivityChart'];
  summary: DashboardOverview['summary'];
  onChanged: () => void;
}

export function StreakAndAchievementsSection({
  streak,
  badgeSummary,
  weeklyActivityChart,
  summary,
  onChanged,
}: StreakAndAchievementsProps) {
  const { showToast } = useToast();
  const [claimingId, setClaimingId] = useState<string | null>(null);

  const stats = badgeSummary?.stats || {
    totalAvailable: 12,
    totalEarned: 0,
    totalClaimed: 0,
    totalUnclaimed: 0,
    totalLocked: 12,
    currentMonthKey: '',
  };
  const unclaimedBadges = badgeSummary?.unclaimedBadges || [];
  const recentClaimed = badgeSummary?.recentClaimed || [];

  const handleQuickClaim = async (badge: AchievementBadge) => {
    setClaimingId(badge.recordId);
    try {
      const res = await api.post<{ success: boolean; message: string }>(
        `/badges/${badge.recordId}/claim`,
        { achievementPeriod: badge.achievementPeriod }
      );
      showToast(res.data.message || `Claimed "${badge.name}" badge!`);
      onChanged();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not claim badge.'), 'error');
    } finally {
      setClaimingId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Learning Streak & Weekly Chart (7 cols) */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-uplift-border p-6 shadow-card space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-uplift-navy flex items-center gap-2">
              <Flame className="h-5 w-5 text-amber-500" />
              <span>Learning Streak &amp; Weekly Activity</span>
            </h3>
            <p className="text-xs text-uplift-muted mt-0.5">
              Complete any valid learning activity daily to maintain your streak
            </p>
          </div>

          <div className="flex items-center gap-4 text-right">
            <div className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200">
              <p className="text-[11px] font-medium text-amber-800">Active Streak</p>
              <p className="text-lg font-bold text-amber-700">{streak.currentStreak}d</p>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-slate-50 border border-uplift-border">
              <p className="text-[11px] font-medium text-uplift-muted">Best</p>
              <p className="text-lg font-bold text-uplift-navy">{streak.longestStreak}d</p>
            </div>
          </div>
        </div>

        {/* 7-Day Weekly Activity Calendar */}
        <div className="grid grid-cols-7 gap-2">
          {streak.weeklyCalendar.map((day) => (
            <div
              key={day.date}
              className={`flex flex-col items-center justify-center py-2.5 px-1 rounded-xl border text-center transition ${
                day.active
                  ? 'bg-uplift-teal-soft border-uplift-teal/40 text-uplift-teal'
                  : day.isToday
                  ? 'bg-uplift-blue-soft/60 border-uplift-blue/30 text-uplift-navy'
                  : 'bg-slate-50 border-uplift-border text-uplift-muted'
              }`}
            >
              <span className="text-[11px] font-medium">{day.dayLabel}</span>
              <div
                className={`mt-1.5 h-7 w-7 rounded-full flex items-center justify-center text-xs font-semibold ${
                  day.active
                    ? 'bg-uplift-teal text-white'
                    : 'bg-white border border-uplift-border text-uplift-muted'
                }`}
              >
                {day.active ? <Check className="h-3.5 w-3.5" /> : day.date.slice(-2)}
              </div>
              {day.isToday && (
                <span className="mt-1 text-[10px] font-semibold text-uplift-blue">Today</span>
              )}
            </div>
          ))}
        </div>

        {/* Weekly Learning Minutes & Activities Recharts Visualization */}
        <div>
          <p className="text-xs font-semibold text-uplift-muted uppercase tracking-wide mb-3">
            Last 7 Days Learning Minutes &amp; Activities Completed
          </p>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyActivityChart} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 4px 12px rgba(15, 30, 54, 0.08)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="minutes" name="Minutes" fill="#0F1E36" radius={[6, 6, 0, 0]} />
                <Bar dataKey="activities" name="Activities" fill="#0D9488" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Achievement Summary, Unclaimed & Recent Badges + Learning Goals (5 cols) */}
      <div className="lg:col-span-5 bg-white rounded-2xl border border-uplift-border p-6 shadow-card flex flex-col justify-between space-y-5">
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-uplift-navy flex items-center gap-2">
                <Trophy className="h-5 w-5 text-uplift-teal" />
                <span>Achievement Summary</span>
              </h3>
              <p className="text-xs text-uplift-muted mt-0.5">
                {stats.totalEarned} earned • {stats.totalUnclaimed} unclaimed • {stats.totalClaimed} claimed
              </p>
            </div>
            <Link
              to="/badges"
              className="inline-flex items-center gap-1 text-xs font-semibold text-uplift-teal hover:underline shrink-0"
            >
              <span>All Badges</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Unclaimed Badges Ready to Claim */}
          {unclaimedBadges.length > 0 && (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold text-amber-800 uppercase tracking-wide flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                <span>Unlocked &amp; Ready to Claim</span>
              </p>
              <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                {unclaimedBadges.slice(0, 3).map((badge) => (
                  <div
                    key={`${badge.recordId}-${badge.achievementPeriod}`}
                    className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-amber-50/70 border border-amber-300"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <BadgeEmblem
                        icon={badge.icon}
                        category={badge.category}
                        status={badge.status}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-uplift-navy truncate">{badge.name}</p>
                        <p className="text-[11px] text-amber-900/80 truncate">{badge.description}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={claimingId === badge.recordId}
                      onClick={() => handleQuickClaim(badge)}
                      className="px-3 py-1.5 rounded-lg bg-uplift-teal text-white text-[11px] font-semibold hover:bg-uplift-teal/90 disabled:opacity-60 shrink-0"
                    >
                      {claimingId === badge.recordId ? 'Claiming...' : 'Claim Badge'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent Claimed Badges */}
          <div>
            <p className="text-xs font-semibold text-uplift-muted uppercase tracking-wide mb-2">
              Recent Claimed Badges
            </p>
            {recentClaimed.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-uplift-border text-center">
                <p className="text-xs font-medium text-uplift-navy">No claimed badges yet</p>
                <p className="text-[11px] text-uplift-muted mt-0.5">
                  Complete courses, activities, and assessments to unlock and claim badges.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {recentClaimed.slice(0, 3).map((badge) => (
                  <div
                    key={`${badge.recordId}-${badge.achievementPeriod}`}
                    className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-50 border border-uplift-border"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <BadgeEmblem
                        icon={badge.icon}
                        category={badge.category}
                        status={badge.status}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-uplift-navy truncate">
                          {badge.name}
                        </p>
                        <p className="text-[10px] text-uplift-muted">
                          Claimed{' '}
                          {badge.claimedAt
                            ? new Date(badge.claimedAt).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })
                            : ''}
                        </p>
                      </div>
                    </div>
                    {badge.achievementPeriod !== 'global' && (
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-uplift-blue-soft text-uplift-navy shrink-0">
                        {badge.achievementPeriod}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Learning Goals Summary */}
        <div>
          <p className="text-xs font-semibold text-uplift-muted uppercase tracking-wide mb-2.5 flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5 text-uplift-blue" />
            <span>Learning Goals</span>
          </p>
          <div className="space-y-2.5">
            <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-uplift-border">
              <div className="flex items-center justify-between text-xs font-medium text-uplift-navy">
                <span>Daily Focus Goal</span>
                <span className="font-semibold text-uplift-teal">
                  {summary.minutesToday} / {summary.dailyTargetMinutes} min
                </span>
              </div>
              <div className="mt-1.5 h-1.5 bg-white rounded-full overflow-hidden">
                <div
                  className="h-full bg-uplift-teal rounded-full transition-all duration-300"
                  style={{ width: `${summary.dailyProgressPercent}%` }}
                />
              </div>
            </div>

            <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-uplift-border">
              <div className="flex items-center justify-between text-xs font-medium text-uplift-navy">
                <span>Monthly Completion Goal</span>
                <span className="font-semibold text-uplift-blue">
                  {summary.completedThisMonthCount} / {summary.monthlyGoalActivities} activities
                </span>
              </div>
              <div className="mt-1.5 h-1.5 bg-white rounded-full overflow-hidden">
                <div
                  className="h-full bg-uplift-blue rounded-full transition-all duration-300"
                  style={{ width: `${summary.monthlyProgressPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
