import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';
import { api, getApiErrorMessage } from '../../services/api';
import { DashboardOverview } from '../../types';
import { MotivationBanner } from './MotivationBanner';
import { StatsSummaryCards } from './StatsSummaryCards';
import { StreakAndAchievementsSection } from './StreakAndAchievementsSection';
import { TodoListWidget } from './TodoListWidget';
import { WorkAndLearningSection } from './WorkAndLearningSection';

export function DashboardPage() {
  const { employee } = useAuth();
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchOverview = useCallback(async () => {
    try {
      setError('');
      const res = await api.get<{ success: boolean; data: DashboardOverview }>(
        '/dashboard/overview'
      );
      setData(res.data.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  if (loading) {
    return <LoadingSpinner label="Loading your UPLIFT dashboard..." />;
  }

  if (error || !data) {
    return (
      <div className="bg-white rounded-2xl border border-red-200 p-8 text-center">
        <p className="text-sm font-medium text-red-700">{error || 'Unable to load dashboard.'}</p>
        <button
          type="button"
          onClick={fetchOverview}
          className="mt-4 px-4 py-2 rounded-xl bg-uplift-navy text-white text-xs font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  const unclaimedCount = data.badgeSummary?.stats?.totalUnclaimed || 0;

  return (
    <div className="space-y-6">
      <MotivationBanner
        employeeName={employee?.name || 'Employee'}
        motivation={data.motivation}
      />

      {unclaimedCount > 0 && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl px-5 py-4 shadow-card flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-uplift-navy">
                Congratulations! You have {unclaimedCount} unlocked achievement badge
                {unclaimedCount === 1 ? '' : 's'} waiting to be claimed.
              </p>
              <p className="text-xs text-amber-900/80 mt-0.5">
                Claim your badge{unclaimedCount === 1 ? '' : 's'} below or visit your Achievement Badges collection.
              </p>
            </div>
          </div>
          <Link
            to="/badges"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-uplift-navy text-white text-xs font-semibold hover:bg-uplift-navy-light transition shrink-0"
          >
            <span>View &amp; Claim Badges</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      <StatsSummaryCards summary={data.summary} />

      <StreakAndAchievementsSection
        streak={data.streak}
        badgeSummary={data.badgeSummary}
        weeklyActivityChart={data.weeklyActivityChart}
        summary={data.summary}
        onChanged={fetchOverview}
      />

      <WorkAndLearningSection
        workTasks={data.workTasks}
        learningActivities={data.learningActivities}
        skills={data.skills}
        onChanged={fetchOverview}
      />

      <TodoListWidget
        todos={data.todos}
        todayKey={data.todayKey}
        onChanged={fetchOverview}
      />
    </div>
  );
}
