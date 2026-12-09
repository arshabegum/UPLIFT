import { NextFunction, Response } from 'express';
import { ActivityType } from '../config/learningConfig';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { AssignedWorkTask } from '../models/AssignedWorkTask';
import { LearningActivity } from '../models/LearningActivity';
import { TodoTask } from '../models/TodoTask';
import {
  getLearningStatsAndAchievements,
  recalculateSkillProgress,
  recordLearningCompletion,
} from '../services/learningService';
import { getDailyMotivationForEmployee } from '../services/motivationService';
import { AppError } from '../utils/AppError';
import { getLocalDateKey } from '../utils/dateUtils';
import {
  createLearningActivitySchema,
  createTodoSchema,
  createWorkTaskSchema,
  updateLearningActivitySchema,
  updateTodoSchema,
  updateWorkTaskSchema,
} from '../validators/dashboardValidators';

export async function getDashboardOverview(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const employeeId = req.employeeId!;
    const todayKey = getLocalDateKey();

    const [learningOverview, motivation, workTasks, activities, todos] = await Promise.all([
      getLearningStatsAndAchievements(employeeId),
      getDailyMotivationForEmployee(employeeId),
      AssignedWorkTask.find({ employeeId }).sort({ status: 1, dueDate: 1, createdAt: -1 }),
      LearningActivity.find({ employeeId }).sort({ status: 1, createdAt: -1 }),
      TodoTask.find({ employeeId }).sort({ dueDate: -1, completed: 1, createdAt: -1 }),
    ]);

    res.json({
      success: true,
      data: {
        todayKey,
        motivation,
        workTasks,
        learningActivities: activities,
        todos,
        ...learningOverview,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMotivation(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const motivation = await getDailyMotivationForEmployee(req.employeeId!);
    res.json({ success: true, data: motivation });
  } catch (err) {
    next(err);
  }
}

// --- Assigned Work Tasks ---
export async function createWorkTask(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = createWorkTaskSchema.parse(req.body);
    const status = parsed.status || 'pending';
    const progressPercent =
      status === 'completed' ? 100 : parsed.progressPercent ?? (status === 'in_progress' ? 40 : 0);

    const task = await AssignedWorkTask.create({
      employeeId: req.employeeId!,
      title: parsed.title,
      description: parsed.description || '',
      project: parsed.project || 'Core Initiative',
      priority: parsed.priority || 'medium',
      status,
      progressPercent,
      dueDate: parsed.dueDate ? new Date(parsed.dueDate) : null,
    });

    res.status(201).json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
}

export async function updateWorkTask(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = updateWorkTaskSchema.parse(req.body);
    const existing = await AssignedWorkTask.findOne({
      _id: req.params.id,
      employeeId: req.employeeId!,
    });
    if (!existing) {
      throw new AppError('Assigned work task not found.', 404);
    }

    if (parsed.title !== undefined) existing.title = parsed.title;
    if (parsed.description !== undefined) existing.description = parsed.description;
    if (parsed.project !== undefined) existing.project = parsed.project;
    if (parsed.priority !== undefined) existing.priority = parsed.priority;
    if (parsed.dueDate !== undefined) {
      existing.dueDate = parsed.dueDate ? new Date(parsed.dueDate) : null;
    }
    if (parsed.status !== undefined) {
      existing.status = parsed.status;
      if (parsed.status === 'completed') existing.progressPercent = 100;
      else if (parsed.status === 'pending' && parsed.progressPercent === undefined) {
        existing.progressPercent = 0;
      }
    }
    if (parsed.progressPercent !== undefined) {
      existing.progressPercent = parsed.progressPercent;
      if (parsed.progressPercent === 100) existing.status = 'completed';
    }

    await existing.save();
    res.json({ success: true, data: existing });
  } catch (err) {
    next(err);
  }
}

export async function deleteWorkTask(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const deleted = await AssignedWorkTask.findOneAndDelete({
      _id: req.params.id,
      employeeId: req.employeeId!,
    });
    if (!deleted) {
      throw new AppError('Assigned work task not found.', 404);
    }
    res.json({ success: true, message: 'Work task deleted.' });
  } catch (err) {
    next(err);
  }
}

// --- Learning Activities ---
export async function createLearningActivity(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = createLearningActivitySchema.parse(req.body);
    const activityType = (parsed.activityType || 'reading') as ActivityType;
    const status = parsed.status || 'pending';
    const targetMinutes = parsed.targetMinutes ?? 30;
    const passingScore = parsed.passingScore ?? 70;
    const score = parsed.score ?? null;
    const passed =
      activityType === 'assessment'
        ? score !== null
          ? score >= passingScore
          : parsed.passed ?? (status === 'completed' ? true : null)
        : null;

    const activity = await LearningActivity.create({
      employeeId: req.employeeId!,
      title: parsed.title,
      description: parsed.description || '',
      skillName: parsed.skillName,
      category: parsed.category || 'Technical',
      activityType,
      targetMinutes,
      completedMinutes:
        status === 'completed' ? targetMinutes : parsed.completedMinutes ?? 0,
      passingScore,
      score,
      passed,
      status,
      completedAt: status === 'completed' ? new Date() : null,
    });

    let completionResult = null;
    if (status === 'completed') {
      completionResult = await recordLearningCompletion(req.employeeId!, activity);
    } else {
      await recalculateSkillProgress(req.employeeId!, activity.skillName);
    }

    res.status(201).json({
      success: true,
      data: activity,
      newlyUnlockedBadges: completionResult?.newlyUnlockedBadges || [],
    });
  } catch (err) {
    next(err);
  }
}

export async function updateLearningActivity(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = updateLearningActivitySchema.parse(req.body);
    const activity = await LearningActivity.findOne({
      _id: req.params.id,
      employeeId: req.employeeId!,
    });
    if (!activity) {
      throw new AppError('Learning activity not found.', 404);
    }

    const wasValidCompleted =
      activity.status === 'completed' &&
      (activity.activityType !== 'assessment' || activity.passed !== false);
    const prevSkill = activity.skillName;

    if (parsed.title !== undefined) activity.title = parsed.title;
    if (parsed.description !== undefined) activity.description = parsed.description;
    if (parsed.skillName !== undefined) activity.skillName = parsed.skillName;
    if (parsed.category !== undefined) activity.category = parsed.category;
    if (parsed.activityType !== undefined) activity.activityType = parsed.activityType;
    if (parsed.targetMinutes !== undefined) activity.targetMinutes = parsed.targetMinutes;
    if (parsed.completedMinutes !== undefined) activity.completedMinutes = parsed.completedMinutes;
    if (parsed.passingScore !== undefined) activity.passingScore = parsed.passingScore;
    if (parsed.score !== undefined) activity.score = parsed.score;

    if (parsed.status !== undefined) {
      activity.status = parsed.status;
      if (parsed.status === 'completed') {
        activity.completedAt = activity.completedAt || new Date();
        activity.completedMinutes = Math.max(activity.completedMinutes, activity.targetMinutes);
      } else {
        activity.completedAt = null;
        if (activity.activityType === 'assessment' && parsed.score === undefined && parsed.passed === undefined) {
          activity.passed = null;
        }
      }
    }

    if (activity.activityType === 'assessment') {
      if (parsed.score !== undefined && parsed.score !== null) {
        activity.passed = parsed.score >= activity.passingScore;
      } else if (parsed.passed !== undefined) {
        activity.passed = parsed.passed;
      } else if (activity.status === 'completed' && activity.passed === null) {
        activity.passed = true;
      }
    }

    await activity.save();

    const isNowValidCompleted =
      activity.status === 'completed' &&
      (activity.activityType !== 'assessment' || activity.passed !== false);

    let streakUpdate = null;
    if (!wasValidCompleted && isNowValidCompleted) {
      streakUpdate = await recordLearningCompletion(req.employeeId!, activity);
    } else {
      await recalculateSkillProgress(req.employeeId!, activity.skillName);
      if (prevSkill !== activity.skillName) {
        await recalculateSkillProgress(req.employeeId!, prevSkill);
      }
    }

    res.json({
      success: true,
      data: activity,
      streakUpdate,
      newlyUnlockedBadges: streakUpdate?.newlyUnlockedBadges || [],
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteLearningActivity(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const deleted = await LearningActivity.findOneAndDelete({
      _id: req.params.id,
      employeeId: req.employeeId!,
    });
    if (!deleted) {
      throw new AppError('Learning activity not found.', 404);
    }
    await recalculateSkillProgress(req.employeeId!, deleted.skillName);
    res.json({ success: true, message: 'Learning activity deleted.' });
  } catch (err) {
    next(err);
  }
}

// --- Daily To-Do List ---
export async function getTodos(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const filter: Record<string, unknown> = { employeeId: req.employeeId! };
    if (typeof req.query.date === 'string' && req.query.date) {
      filter.dueDate = req.query.date;
    }
    const todos = await TodoTask.find(filter).sort({ completed: 1, createdAt: -1 });
    res.json({ success: true, data: todos });
  } catch (err) {
    next(err);
  }
}

export async function createTodo(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = createTodoSchema.parse(req.body);
    const todo = await TodoTask.create({
      employeeId: req.employeeId!,
      title: parsed.title,
      notes: parsed.notes || '',
      dueDate: parsed.dueDate || getLocalDateKey(),
      priority: parsed.priority || 'medium',
      completed: false,
    });
    res.status(201).json({ success: true, data: todo });
  } catch (err) {
    next(err);
  }
}

export async function updateTodo(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = updateTodoSchema.parse(req.body);
    const todo = await TodoTask.findOne({ _id: req.params.id, employeeId: req.employeeId! });
    if (!todo) {
      throw new AppError('To-do task not found.', 404);
    }

    if (parsed.title !== undefined) todo.title = parsed.title;
    if (parsed.notes !== undefined) todo.notes = parsed.notes;
    if (parsed.dueDate !== undefined) todo.dueDate = parsed.dueDate;
    if (parsed.priority !== undefined) todo.priority = parsed.priority;
    if (parsed.completed !== undefined) {
      todo.completed = parsed.completed;
      todo.completedAt = parsed.completed ? new Date() : null;
    }

    await todo.save();
    res.json({ success: true, data: todo });
  } catch (err) {
    next(err);
  }
}

export async function deleteTodo(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const deleted = await TodoTask.findOneAndDelete({
      _id: req.params.id,
      employeeId: req.employeeId!,
    });
    if (!deleted) {
      throw new AppError('To-do task not found.', 404);
    }
    res.json({ success: true, message: 'To-do task deleted.' });
  } catch (err) {
    next(err);
  }
}
