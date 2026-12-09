import React, { useState } from 'react';
import {
  BookOpen,
  Briefcase,
  CheckCircle2,
  Clock,
  GraduationCap,
  Plus,
  Trash2,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { api, getApiErrorMessage } from '../../services/api';
import {
  AchievementBadge,
  ActivityType,
  AssignedWorkTask,
  LearningActivity,
  LearningProgressSkill,
} from '../../types';

interface WorkAndLearningSectionProps {
  workTasks: AssignedWorkTask[];
  learningActivities: LearningActivity[];
  skills: LearningProgressSkill[];
  onChanged: () => void;
}

export function WorkAndLearningSection({
  workTasks,
  learningActivities,
  skills,
  onChanged,
}: WorkAndLearningSectionProps) {
  const { showToast } = useToast();

  // Work task form state
  const [showWorkForm, setShowWorkForm] = useState(false);
  const [workTitle, setWorkTitle] = useState('');
  const [workProject, setWorkProject] = useState('');
  const [workPriority, setWorkPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [workDueDate, setWorkDueDate] = useState('');
  const [savingWork, setSavingWork] = useState(false);

  // Learning activity form state
  const [showLearningForm, setShowLearningForm] = useState(false);
  const [actTitle, setActTitle] = useState('');
  const [actSkill, setActSkill] = useState('');
  const [actType, setActType] = useState<ActivityType>('reading');
  const [actMinutes, setActMinutes] = useState(30);
  const [actPassingScore, setActPassingScore] = useState(70);
  const [assessmentScores, setAssessmentScores] = useState<Record<string, number>>({});
  const [savingAct, setSavingAct] = useState(false);
  const [learningFilter, setLearningFilter] = useState<'all' | 'pending' | 'completed'>('all');

  const handleCreateWorkTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workTitle.trim()) return;
    setSavingWork(true);
    try {
      await api.post('/dashboard/work-tasks', {
        title: workTitle.trim(),
        project: workProject.trim() || 'Core Initiative',
        priority: workPriority,
        dueDate: workDueDate || null,
      });
      setWorkTitle('');
      setWorkProject('');
      setWorkDueDate('');
      setShowWorkForm(false);
      showToast('Assigned work task added.');
      onChanged();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to create work task.'), 'error');
    } finally {
      setSavingWork(false);
    }
  };

  const handleWorkStatusChange = async (
    task: AssignedWorkTask,
    status: AssignedWorkTask['status']
  ) => {
    try {
      await api.patch(`/dashboard/work-tasks/${task._id}`, {
        status,
        progressPercent: status === 'completed' ? 100 : status === 'in_progress' ? 50 : 0,
      });
      onChanged();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update work task.'), 'error');
    }
  };

  const handleDeleteWorkTask = async (id: string) => {
    try {
      await api.delete(`/dashboard/work-tasks/${id}`);
      showToast('Work task removed.');
      onChanged();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete work task.'), 'error');
    }
  };

  const handleCreateLearningActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actTitle.trim() || !actSkill.trim()) return;
    setSavingAct(true);
    try {
      await api.post('/dashboard/learning-activities', {
        title: actTitle.trim(),
        skillName: actSkill.trim(),
        activityType: actType,
        targetMinutes: actMinutes,
        ...(actType === 'assessment' ? { passingScore: actPassingScore } : {}),
      });
      setActTitle('');
      setActSkill('');
      setShowLearningForm(false);
      showToast('Learning activity added.');
      onChanged();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to create learning activity.'), 'error');
    } finally {
      setSavingAct(false);
    }
  };

  const handleCompleteActivity = async (act: LearningActivity) => {
    try {
      const isAssessment = act.activityType === 'assessment';
      const isCurrentlyPassed =
        act.status === 'completed' && (!isAssessment || act.passed !== false);

      const nextStatus = isCurrentlyPassed ? 'pending' : 'completed';
      const submittedScore =
        isAssessment && nextStatus === 'completed'
          ? assessmentScores[act._id] ?? 85
          : undefined;

      const res = await api.patch<{
        success: boolean;
        data: LearningActivity;
        streakUpdate?: { currentStreak: number } | null;
        newlyUnlockedBadges?: AchievementBadge[];
      }>(`/dashboard/learning-activities/${act._id}`, {
        status: nextStatus,
        ...(submittedScore !== undefined ? { score: submittedScore } : {}),
      });

      const unlocked = res.data.newlyUnlockedBadges || [];
      if (unlocked.length > 0) {
        const names = unlocked.map((b) => b.name).join(', ');
        showToast(
          `Congratulations! You have unlocked a new achievement badge: ${names}.`
        );
      } else if (isAssessment && res.data.data.status === 'completed' && res.data.data.passed === false) {
        showToast(
          `Assessment score ${res.data.data.score}% is below passing (${res.data.data.passingScore ?? 70}%). Try again to pass.`,
          'error'
        );
      } else if (res.data.streakUpdate) {
        showToast(
          `Completed! ${res.data.streakUpdate.currentStreak}-day learning streak`
        );
      } else {
        showToast('Learning activity updated.');
      }
      onChanged();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update learning activity.'), 'error');
    }
  };

  const handleDeleteActivity = async (id: string) => {
    try {
      await api.delete(`/dashboard/learning-activities/${id}`);
      showToast('Learning activity removed.');
      onChanged();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete learning activity.'), 'error');
    }
  };

  const filteredActivities = learningActivities.filter((a) => {
    if (learningFilter === 'pending') return a.status !== 'completed';
    if (learningFilter === 'completed') return a.status === 'completed';
    return true;
  });

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Learning Activities & Skills Progress (7 cols) */}
      <div className="xl:col-span-7 bg-white rounded-2xl border border-uplift-border p-6 shadow-card space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-uplift-navy flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-uplift-teal" />
              <span>Continuous Learning &amp; Skills</span>
            </h3>
            <p className="text-xs text-uplift-muted mt-0.5">
              Track skills being explored and build daily learning momentum
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowLearningForm((s) => !s)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-uplift-teal text-white text-xs font-semibold hover:bg-uplift-teal/90 transition"
          >
            <Plus className="h-4 w-4" />
            <span>Add Learning Activity</span>
          </button>
        </div>

        {/* Add Learning Activity Form */}
        {showLearningForm && (
          <form
            onSubmit={handleCreateLearningActivity}
            className="p-4 rounded-xl bg-slate-50 border border-uplift-border space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={actTitle}
                onChange={(e) => setActTitle(e.target.value)}
                placeholder="Activity title (e.g., GraphQL Schema Design)"
                className="px-3 py-2 rounded-xl border border-uplift-border bg-white text-sm"
                required
              />
              <input
                type="text"
                value={actSkill}
                onChange={(e) => setActSkill(e.target.value)}
                placeholder="Skill (e.g., TypeScript, AWS, React)"
                className="px-3 py-2 rounded-xl border border-uplift-border bg-white text-sm"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={actType}
                onChange={(e) => setActType(e.target.value as ActivityType)}
                className="px-3 py-2 rounded-xl border border-uplift-border bg-white text-sm"
              >
                <option value="reading">Reading / Study</option>
                <option value="course">Course Module</option>
                <option value="practice">Hands-on Practice</option>
                <option value="assessment">Skill Assessment</option>
              </select>

              <div className="flex items-center gap-2 bg-white border border-uplift-border rounded-xl px-3 py-2">
                <span className="text-xs text-uplift-muted">Target Minutes:</span>
                <input
                  type="number"
                  min={5}
                  max={600}
                  value={actMinutes}
                  onChange={(e) => setActMinutes(Number(e.target.value))}
                  className="w-full text-sm focus:outline-none"
                />
              </div>

              {actType === 'assessment' && (
                <div className="flex items-center gap-2 bg-white border border-uplift-border rounded-xl px-3 py-2">
                  <span className="text-xs text-uplift-muted whitespace-nowrap">Pass %:</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={actPassingScore}
                    onChange={(e) => setActPassingScore(Number(e.target.value))}
                    className="w-full text-sm focus:outline-none"
                  />
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowLearningForm(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-uplift-muted hover:bg-slate-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingAct}
                className="px-4 py-1.5 rounded-lg bg-uplift-navy text-white text-xs font-semibold"
              >
                {savingAct ? 'Saving...' : 'Save Activity'}
              </button>
            </div>
          </form>
        )}

        {/* Skills Currently Being Explored */}
        <div>
          <p className="text-xs font-semibold text-uplift-muted uppercase tracking-wide mb-3">
            Skills Being Explored
          </p>
          {skills.length === 0 ? (
            <p className="text-xs text-uplift-muted py-4 text-center bg-slate-50 rounded-xl border border-dashed border-uplift-border">
              Add a learning activity to start tracking skill proficiency.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {skills.map((skill) => (
                <div
                  key={skill._id}
                  className="p-3.5 rounded-xl bg-slate-50 border border-uplift-border"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-uplift-navy">
                    <span>{skill.skillName}</span>
                    <span className="text-uplift-teal">{skill.proficiencyPercent}%</span>
                  </div>
                  <div className="mt-2 h-1.5 bg-white rounded-full overflow-hidden">
                    <div
                      className="h-full bg-uplift-teal rounded-full transition-all duration-300"
                      style={{ width: `${skill.proficiencyPercent}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-uplift-muted">
                    {skill.activitiesCompleted} of {skill.totalActivities} activities completed
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Learning Activities Filter & List */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-uplift-muted uppercase tracking-wide">
              Learning Activities
            </p>
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
              {(['all', 'pending', 'completed'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setLearningFilter(tab)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium capitalize transition ${
                    learningFilter === tab
                      ? 'bg-white text-uplift-navy shadow-xs'
                      : 'text-uplift-muted hover:text-uplift-navy'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {filteredActivities.length === 0 ? (
            <div className="py-7 text-center rounded-xl bg-slate-50 border border-dashed border-uplift-border">
              <BookOpen className="h-6 w-6 text-uplift-muted mx-auto mb-1.5" />
              <p className="text-sm font-medium text-uplift-navy">No learning activities found</p>
              <p className="text-xs text-uplift-muted mt-0.5">
                Click &ldquo;Add Learning Activity&rdquo; to schedule your next topic.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {filteredActivities.map((act) => {
                const isAssessment = act.activityType === 'assessment';
                const isFailedAssessment = isAssessment && act.status === 'completed' && act.passed === false;
                const isDone = act.status === 'completed' && !isFailedAssessment;
                const scoreDraft = assessmentScores[act._id] ?? act.score ?? 85;
                return (
                  <div
                    key={act._id}
                    className={`flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border transition ${
                      isDone
                        ? 'bg-uplift-teal-soft/35 border-uplift-teal/25'
                        : isFailedAssessment
                        ? 'bg-red-50/50 border-red-200'
                        : 'bg-white border-uplift-border hover:border-uplift-blue/40'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p
                          className={`text-sm font-semibold truncate ${
                            isDone ? 'text-uplift-muted line-through' : 'text-uplift-navy'
                          }`}
                        >
                          {act.title}
                        </p>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-uplift-blue-soft text-uplift-navy">
                          {act.skillName}
                        </span>
                        {isAssessment && act.status === 'completed' && act.score !== null && act.score !== undefined && (
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                              act.passed === false
                                ? 'bg-red-100 text-red-700'
                                : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {act.passed === false ? 'Failed' : 'Passed'} ({act.score}%)
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-uplift-muted mt-1 flex items-center gap-2">
                        <span className="capitalize">{act.activityType}</span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {act.targetMinutes} min
                        </span>
                        {isAssessment && (
                          <>
                            <span>•</span>
                            <span>Pass: {act.passingScore ?? 70}%</span>
                          </>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isAssessment && !isDone && (
                        <div className="flex items-center gap-1 bg-slate-50 border border-uplift-border rounded-lg px-2 py-1">
                          <span className="text-[10px] text-uplift-muted">Score</span>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={scoreDraft}
                            onChange={(e) =>
                              setAssessmentScores((prev) => ({
                                ...prev,
                                [act._id]: Number(e.target.value),
                              }))
                            }
                            className="w-11 text-xs font-semibold text-uplift-navy bg-transparent focus:outline-none text-right"
                            aria-label="Assessment score percentage"
                          />
                          <span className="text-[10px] text-uplift-muted">%</span>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => handleCompleteActivity(act)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                          isDone
                            ? 'bg-uplift-teal text-white'
                            : isFailedAssessment
                            ? 'bg-amber-100 text-amber-900 hover:bg-uplift-teal hover:text-white'
                            : 'bg-slate-100 text-uplift-navy hover:bg-uplift-teal hover:text-white'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>
                          {isDone ? 'Completed' : isAssessment ? (isFailedAssessment ? 'Retry' : 'Submit') : 'Complete'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteActivity(act._id)}
                        className="p-1.5 rounded-lg text-uplift-muted hover:text-red-600 hover:bg-red-50"
                        aria-label="Delete learning activity"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Assigned Work Tasks (5 cols) */}
      <div className="xl:col-span-5 bg-white rounded-2xl border border-uplift-border p-6 shadow-card space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-uplift-navy flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-uplift-blue" />
              <span>Assigned Work Tasks</span>
            </h3>
            <p className="text-xs text-uplift-muted mt-0.5">
              Track project deliverables and status
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowWorkForm((s) => !s)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-uplift-navy text-white text-xs font-semibold hover:bg-uplift-navy-light transition"
          >
            <Plus className="h-4 w-4" />
            <span>Add Work Task</span>
          </button>
        </div>

        {showWorkForm && (
          <form
            onSubmit={handleCreateWorkTask}
            className="p-4 rounded-xl bg-slate-50 border border-uplift-border space-y-3"
          >
            <input
              type="text"
              value={workTitle}
              onChange={(e) => setWorkTitle(e.target.value)}
              placeholder="Work task title..."
              className="w-full px-3 py-2 rounded-xl border border-uplift-border bg-white text-sm"
              required
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={workProject}
                onChange={(e) => setWorkProject(e.target.value)}
                placeholder="Project name"
                className="px-3 py-2 rounded-xl border border-uplift-border bg-white text-xs"
              />
              <select
                value={workPriority}
                onChange={(e) => setWorkPriority(e.target.value as 'low' | 'medium' | 'high')}
                className="px-3 py-2 rounded-xl border border-uplift-border bg-white text-xs"
              >
                <option value="high">High Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="low">Low Priority</option>
              </select>
              <input
                type="date"
                value={workDueDate}
                onChange={(e) => setWorkDueDate(e.target.value)}
                className="px-3 py-2 rounded-xl border border-uplift-border bg-white text-xs"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowWorkForm(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-uplift-muted"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingWork}
                className="px-4 py-1.5 rounded-lg bg-uplift-navy text-white text-xs font-semibold"
              >
                {savingWork ? 'Saving...' : 'Save Task'}
              </button>
            </div>
          </form>
        )}

        {workTasks.length === 0 ? (
          <div className="py-10 text-center rounded-xl bg-slate-50 border border-dashed border-uplift-border">
            <p className="text-sm font-medium text-uplift-navy">No assigned work tasks</p>
            <p className="text-xs text-uplift-muted mt-1">
              Add your sprint deliverables or assigned tasks to track progress here.
            </p>
          </div>
        ) : (
          <div className="space-y-3 max-h-[28rem] overflow-y-auto pr-1">
            {workTasks.map((task) => (
              <div
                key={task._id}
                className="p-4 rounded-xl border border-uplift-border hover:border-uplift-blue/40 transition space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-uplift-navy">{task.title}</p>
                    <p className="text-xs text-uplift-muted mt-0.5">
                      {task.project}
                      {task.dueDate ? ` • Due ${new Date(task.dueDate).toLocaleDateString()}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteWorkTask(task._id)}
                    className="p-1 rounded-lg text-uplift-muted hover:text-red-600 hover:bg-red-50 shrink-0"
                    aria-label="Delete work task"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        task.status === 'completed' ? 'bg-uplift-teal' : 'bg-uplift-blue'
                      }`}
                      style={{ width: `${task.progressPercent}%` }}
                    />
                  </div>
                  <select
                    value={task.status}
                    onChange={(e) =>
                      handleWorkStatusChange(task, e.target.value as AssignedWorkTask['status'])
                    }
                    className="px-2.5 py-1 rounded-lg border border-uplift-border bg-slate-50 text-xs font-medium text-uplift-navy"
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
