import { BookOpenCheck, Flame, Layers, TrendingUp } from 'lucide-react';
import { DashboardOverview } from '../../types';

export function StatsSummaryCards({ summary }: { summary: DashboardOverview['summary'] }) {
  const cards = [
    {
      label: 'Learning Activities Completed',
      value: `${summary.completedCount}/${summary.totalLearningActivities}`,
      sub: `${summary.pendingCount} pending`,
      icon: BookOpenCheck,
      iconBg: 'bg-uplift-blue-soft text-uplift-blue',
    },
    {
      label: 'Overall Learning Progress',
      value: `${summary.overallProgressPercent}%`,
      sub: `${summary.completedThisMonthCount} completed this month`,
      icon: TrendingUp,
      iconBg: 'bg-uplift-teal-soft text-uplift-teal',
    },
    {
      label: 'Current Learning Streak',
      value: `${summary.currentStreak} day${summary.currentStreak === 1 ? '' : 's'}`,
      sub: `Longest: ${summary.longestStreak} day${summary.longestStreak === 1 ? '' : 's'}`,
      icon: Flame,
      iconBg: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Skills Being Explored',
      value: String(summary.totalSkills),
      sub: `${summary.skillsMastered} mastered (80%+)`,
      icon: Layers,
      iconBg: 'bg-indigo-50 text-indigo-600',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-2xl border border-uplift-border p-5 shadow-card"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-uplift-muted uppercase tracking-wide">
                    {card.label}
                  </p>
                  <p className="mt-2 text-2xl font-bold text-uplift-navy">{card.value}</p>
                  <p className="mt-1 text-xs text-uplift-muted">{card.sub}</p>
                </div>
                <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${card.iconBg}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Daily, Monthly, and Overall Progress Bars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-uplift-border p-4 shadow-card">
          <div className="flex items-center justify-between text-xs font-semibold text-uplift-navy mb-2">
            <span>Daily Learning Progress</span>
            <span className="text-uplift-teal">
              {summary.minutesToday}/{summary.dailyTargetMinutes} min ({summary.dailyProgressPercent}%)
            </span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-uplift-teal rounded-full transition-all duration-300"
              style={{ width: `${summary.dailyProgressPercent}%` }}
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-uplift-border p-4 shadow-card">
          <div className="flex items-center justify-between text-xs font-semibold text-uplift-navy mb-2">
            <span>Monthly Learning Progress</span>
            <span className="text-uplift-blue">
              {summary.completedThisMonthCount}/{summary.monthlyGoalActivities} activities ({summary.monthlyProgressPercent}%)
            </span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-uplift-blue rounded-full transition-all duration-300"
              style={{ width: `${summary.monthlyProgressPercent}%` }}
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-uplift-border p-4 shadow-card">
          <div className="flex items-center justify-between text-xs font-semibold text-uplift-navy mb-2">
            <span>Overall Curriculum Progress</span>
            <span className="text-uplift-navy">{summary.overallProgressPercent}%</span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-uplift-navy rounded-full transition-all duration-300"
              style={{ width: `${summary.overallProgressPercent}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
