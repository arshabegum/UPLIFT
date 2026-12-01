import { Check, Flame, Medal, Sparkles, Target, Trophy } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardOverview } from '../../types';

interface StreakAndAchievementsProps {
  streak: DashboardOverview['streak'];
  achievements: DashboardOverview['achievements'];
  weeklyActivityChart: DashboardOverview['weeklyActivityChart'];
  summary: DashboardOverview['summary'];
}

export function StreakAndAchievementsSection({
  streak,
  achievements,
  weeklyActivityChart,
  summary,
}: StreakAndAchievementsProps) {
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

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
              Complete any learning activity daily to maintain your streak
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

      {/* Learning Achievements & Goals (5 cols) */}
      <div className="lg:col-span-5 bg-white rounded-2xl border border-uplift-border p-6 shadow-card flex flex-col justify-between space-y-5">
        <div>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-uplift-navy flex items-center gap-2">
                <Trophy className="h-5 w-5 text-uplift-teal" />
                <span>Learning Achievements</span>
              </h3>
              <p className="text-xs text-uplift-muted mt-0.5">
                {unlockedCount} of {achievements.length} milestones unlocked
              </p>
            </div>
          </div>

          {/* Achievements Grid */}
          <div className="grid grid-cols-2 gap-2.5">
            {achievements.map((ach) => (
              <div
                key={ach.id}
                className={`p-3 rounded-xl border transition ${
                  ach.unlocked
                    ? 'bg-uplift-teal-soft/70 border-uplift-teal/30'
                    : 'bg-slate-50 border-uplift-border opacity-85'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-uplift-navy truncate">
                    {ach.title}
                  </span>
                  {ach.unlocked ? (
                    <Medal className="h-4 w-4 text-uplift-teal shrink-0" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-uplift-muted shrink-0" />
                  )}
                </div>
                <p className="text-[11px] text-uplift-muted mt-1 line-clamp-1">
                  {ach.description}
                </p>
                <div className="mt-2 h-1.5 bg-white rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      ach.unlocked ? 'bg-uplift-teal' : 'bg-uplift-blue/60'
                    }`}
                    style={{ width: `${ach.progressPercent}%` }}
                  />
                </div>
                <p className="mt-1 text-[10px] text-uplift-muted text-right">
                  {Math.min(ach.current, ach.target)}/{ach.target}
                </p>
              </div>
            ))}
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
