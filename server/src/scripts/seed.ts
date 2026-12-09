import bcrypt from 'bcrypt';
import { connectDatabase, disconnectDatabase } from '../config/database';
import { AssignedWorkTask } from '../models/AssignedWorkTask';
import { ChatbotPreference } from '../models/ChatbotPreference';
import { DiaryEntry } from '../models/DiaryEntry';
import { Employee } from '../models/Employee';
import { EmployeeBadge } from '../models/EmployeeBadge';
import { LearningActivity } from '../models/LearningActivity';
import { TodoTask } from '../models/TodoTask';
import { WorkNote } from '../models/WorkNote';
import { recalculateSkillProgress, recordLearningCompletion } from '../services/learningService';
import { getLocalDateKey, getOffsetDateKey } from '../utils/dateUtils';

async function runSeed() {
  await connectDatabase();

  const demoEmail = 'alex.mercer@uplift.dev';
  let employee = await Employee.findOne({ email: demoEmail });

  if (!employee) {
    const passwordHash = await bcrypt.hash('Uplift@2026', 12);
    employee = await Employee.create({
      firstName: 'Alex',
      lastName: 'Mercer',
      name: 'Alex Mercer',
      email: demoEmail,
      passwordHash,
      jobTitle: 'Senior Full-Stack Engineer',
      department: 'Platform Engineering',
      bio: 'Building resilient distributed services and mentoring junior engineers.',
    });
  }

  await ChatbotPreference.findOneAndUpdate(
    { employeeId: employee._id },
    { botName: 'Atlas', tone: 'balanced' },
    { upsert: true }
  );

  // Clear existing demo items for idempotent re-seeding
  await Promise.all([
    AssignedWorkTask.deleteMany({ employeeId: employee._id }),
    LearningActivity.deleteMany({ employeeId: employee._id }),
    EmployeeBadge.deleteMany({ employeeId: employee._id }),
    TodoTask.deleteMany({ employeeId: employee._id }),
    DiaryEntry.deleteMany({ employeeId: employee._id }),
    WorkNote.deleteMany({ employeeId: employee._id }),
  ]);

  await AssignedWorkTask.insertMany([
    {
      employeeId: employee._id,
      title: 'Implement OAuth2 Token Rotation Service',
      description: 'Add refresh token family tracking and automatic revocation on reuse.',
      project: 'Identity Core',
      priority: 'high',
      status: 'in_progress',
      progressPercent: 65,
      dueDate: new Date(Date.now() + 3 * 86400000),
    },
    {
      employeeId: employee._id,
      title: 'Optimize MongoDB Aggregation Pipeline for Analytics',
      description: 'Add compound indexes and reduce p95 latency below 120ms.',
      project: 'Telemetry Hub',
      priority: 'medium',
      status: 'pending',
      progressPercent: 15,
      dueDate: new Date(Date.now() + 6 * 86400000),
    },
    {
      employeeId: employee._id,
      title: 'Publish API Error Handling Guidelines',
      description: 'Document standard error envelope and Zod validation patterns.',
      project: 'Engineering Excellence',
      priority: 'low',
      status: 'completed',
      progressPercent: 100,
    },
  ]);

  const completedAct1 = await LearningActivity.create({
    employeeId: employee._id,
    title: 'TypeScript Generics Deep Dive',
    description: 'Master conditional types, mapped types, and inference.',
    skillName: 'TypeScript',
    category: 'Backend & Frontend',
    activityType: 'course',
    targetMinutes: 45,
    completedMinutes: 45,
    status: 'completed',
    completedAt: new Date(Date.now() - 86400000),
  });
  await recordLearningCompletion(employee._id, completedAct1, new Date(Date.now() - 86400000));

  const completedAct2 = await LearningActivity.create({
    employeeId: employee._id,
    title: 'MongoDB Indexing & Query Plans Assessment',
    description: 'Scored 95% on compound index selectivity quiz.',
    skillName: 'MongoDB',
    category: 'Databases',
    activityType: 'assessment',
    targetMinutes: 30,
    completedMinutes: 30,
    passingScore: 70,
    score: 95,
    passed: true,
    status: 'completed',
    completedAt: new Date(),
  });
  await recordLearningCompletion(employee._id, completedAct2, new Date());

  const pendingAct = await LearningActivity.create({
    employeeId: employee._id,
    title: 'React Concurrent Rendering Patterns',
    description: 'Explore useTransition and Suspense boundaries.',
    skillName: 'React',
    category: 'Frontend',
    activityType: 'reading',
    targetMinutes: 25,
    completedMinutes: 10,
    status: 'in_progress',
  });
  await recalculateSkillProgress(employee._id, pendingAct.skillName);

  const today = getLocalDateKey();
  await TodoTask.insertMany([
    {
      employeeId: employee._id,
      title: 'Review pull requests for Identity Core',
      dueDate: today,
      priority: 'high',
      completed: true,
      completedAt: new Date(),
    },
    {
      employeeId: employee._id,
      title: 'Prepare sprint retrospective highlights',
      dueDate: today,
      priority: 'medium',
      completed: false,
    },
    {
      employeeId: employee._id,
      title: 'Sync with design team on dashboard spacing',
      dueDate: getOffsetDateKey(1),
      priority: 'low',
      completed: false,
    },
  ]);

  await DiaryEntry.insertMany([
    {
      employeeId: employee._id,
      title: 'Shipped Zero-Downtime Auth Migration',
      description:
        'After two weeks of careful schema validation and dual-write testing, our team rolled out the new token validation flow without a single dropped request. Proud of how calmly everyone handled the rollout.',
      entryDate: new Date(),
      category: 'Project Milestones',
    },
    {
      employeeId: employee._id,
      title: 'Shoutout from Priya on Code Review',
      description:
        'Received a thoughtful note thanking me for breaking down the concurrency edge case during architecture review. Moments like this remind me why mentoring matters.',
      entryDate: new Date(Date.now() - 2 * 86400000),
      category: 'Appreciation',
    },
  ]);

  await WorkNote.insertMany([
    {
      employeeId: employee._id,
      title: 'Mongoose Compound Index Rules (ESR)',
      content:
        'Always order compound index fields using Equality -> Sort -> Range (ESR).\n\nExample:\ndb.tasks.createIndex({ employeeId: 1, status: 1, createdAt: -1 })\n\nVerify with .explain("executionStats") to ensure IXSCAN and zero in-memory sorts.',
      tags: ['mongodb', 'performance', 'backend'],
      isPinned: true,
    },
    {
      employeeId: employee._id,
      title: 'Express Error Middleware Pattern',
      content:
        'Use a custom AppError class with HTTP status codes and forward async errors via next(err). Centralize ZodError formatting in errorHandler so every endpoint responds with a consistent { success: false, message, details } shape.',
      tags: ['express', 'typescript', 'architecture'],
      isPinned: false,
    },
  ]);

  console.log('Seed completed for demo employee:', demoEmail, '/ password: Uplift@2026');
  await disconnectDatabase();
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
