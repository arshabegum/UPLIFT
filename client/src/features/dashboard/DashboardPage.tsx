import { useCallback, useEffect, useState } from 'react';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';
import { api, getApiErrorMessage } from '../../services/api';
import { DashboardOverview } from '../../types';
import { MotivationBanner } from './MotivationBanner';
import { StatsSummaryCards } from './StatsSummaryCards';
import { StreakAndCreditsSection } from './StreakAndCreditsSection';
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

  return (
    <div className="space-y-6">
      <MotivationBanner
        employeeName={employee?.name || 'Employee'}
        motivation={data.motivation}
      />

      <StatsSummaryCards summary={data.summary} />

      <StreakAndCreditsSection
        streak={data.streak}
        recentCredits={data.recentCredits}
        achievements={data.achievements}
        weeklyActivityChart={data.weeklyActivityChart}
        totalCredits={data.summary.totalCredits}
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
