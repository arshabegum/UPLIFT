import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { EmployeeBadge } from '../models/EmployeeBadge';
import { LearningActivity } from '../models/LearningActivity';
import { LearningStreak } from '../models/LearningStreak';
import {
  claimEmployeeBadge,
  evaluateEmployeeBadges,
  getEmployeeBadgesOverview,
} from '../services/badgeService';
import { recordLearningCompletion } from '../services/learningService';
import { getLocalDateKey, getOffsetDateKey } from '../utils/dateUtils';

let mongoServer: MongoMemoryServer;
const app = createApp();

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('UPLIFT Achievement Badge System Tests', () => {
  let tokenA = '';
  let employeeAId = '';
  let tokenB = '';
  let employeeBId = '';

  it('sets up two isolated employees and returns 12 badge definitions', async () => {
    const regA = await request(app).post('/api/auth/register').send({
      firstName: 'Badge',
      lastName: 'TesterA',
      email: 'badge.a@uplift.test',
      password: 'Password123',
    });
    expect(regA.status).toBe(201);
    tokenA = regA.body.data.token;
    employeeAId = regA.body.data.employee.id;

    const regB = await request(app).post('/api/auth/register').send({
      firstName: 'Badge',
      lastName: 'TesterB',
      email: 'badge.b@uplift.test',
      password: 'Password123',
    });
    expect(regB.status).toBe(201);
    tokenB = regB.body.data.token;
    employeeBId = regB.body.data.employee.id;

    const defsRes = await request(app)
      .get('/api/badges/definitions')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(defsRes.status).toBe(200);
    expect(defsRes.body.data).toHaveLength(12);
  });

  it('unlocks First Course on 1st course, handles failed/repeated assessments, and enforces manual claiming & isolation', async () => {
    // 1. Create & complete 1st course -> unlocks First Course as UNCLAIMED (not auto-claimed)
    const courseRes = await request(app)
      .post('/api/dashboard/learning-activities')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Clean Architecture Course',
        skillName: 'Architecture',
        activityType: 'course',
        targetMinutes: 45,
        status: 'completed',
      });
    expect(courseRes.status).toBe(201);
    expect(courseRes.body.newlyUnlockedBadges.some((b: { badgeId: string }) => b.badgeId === 'first_course')).toBe(true);

    // Verify LOCKED badge cannot be claimed
    const overview1 = await request(app)
      .get('/api/badges')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(overview1.status).toBe(200);
    const firstCourseBadge = overview1.body.data.badges.find(
      (b: { badgeId: string }) => b.badgeId === 'first_course'
    );
    const lockedBadge = overview1.body.data.badges.find(
      (b: { badgeId: string }) => b.badgeId === 'skill_explorer'
    );
    expect(firstCourseBadge.status).toBe('UNCLAIMED');
    expect(lockedBadge.status).toBe('LOCKED');

    const lockedClaimAttempt = await request(app)
      .post(`/api/badges/${lockedBadge.recordId}/claim`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({});
    expect(lockedClaimAttempt.status).toBe(400);

    // Verify Employee B cannot claim Employee A's unlocked badge
    const crossClaim = await request(app)
      .post(`/api/badges/${firstCourseBadge.recordId}/claim`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({});
    expect(crossClaim.status).toBe(404);

    // Employee A manually claims First Course
    const claimRes = await request(app)
      .post(`/api/badges/${firstCourseBadge.recordId}/claim`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({});
    expect(claimRes.status).toBe(200);
    expect(claimRes.body.data.status).toBe('CLAIMED');
    expect(claimRes.body.data.claimedAt).toBeTruthy();

    // Duplicate claim rejected with 409
    const dupClaim = await request(app)
      .post(`/api/badges/${firstCourseBadge.recordId}/claim`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({});
    expect(dupClaim.status).toBe(409);

    // Refreshing / checking again does not duplicate badges or progress
    const checkAgain = await request(app)
      .post('/api/badges/check')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({});
    expect(checkAgain.status).toBe(200);
    expect(checkAgain.body.data.newlyUnlockedBadges).toHaveLength(0);
    expect(checkAgain.body.data.stats.totalClaimed).toBe(1);

    // Failed assessment does NOT count as a valid activity or passed assessment
    const assessCreate = await request(app)
      .post('/api/dashboard/learning-activities')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Security Fundamentals Exam',
        skillName: 'Security',
        activityType: 'assessment',
        passingScore: 70,
      });
    expect(assessCreate.status).toBe(201);

    const failAttempt = await request(app)
      .patch(`/api/dashboard/learning-activities/${assessCreate.body.data._id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'completed', score: 50 });
    expect(failAttempt.status).toBe(200);
    expect(failAttempt.body.data.passed).toBe(false);
    expect(failAttempt.body.newlyUnlockedBadges).toHaveLength(0);

    // Pass the assessment -> counts once toward passed assessments and activities
    const passAttempt = await request(app)
      .patch(`/api/dashboard/learning-activities/${assessCreate.body.data._id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'completed', score: 90 });
    expect(passAttempt.status).toBe(200);
    expect(passAttempt.body.data.passed).toBe(true);

    // Repeated PATCH on the same assessment does NOT generate duplicate credit
    const repeatPass = await request(app)
      .patch(`/api/dashboard/learning-activities/${assessCreate.body.data._id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'completed', score: 95 });
    expect(repeatPass.status).toBe(200);
    expect(repeatPass.body.newlyUnlockedBadges).toHaveLength(0);

    const afterRepeat = await request(app)
      .get('/api/badges/stats')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(afterRepeat.body.data.progress.assessmentsPassed).toBe(1);
    expect(afterRepeat.body.data.progress.activitiesCompleted).toBe(2);

    // Employee B has zero earned badges (complete isolation)
    const bobOverview = await request(app)
      .get('/api/badges')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(bobOverview.body.data.stats.totalEarned).toBe(0);
  });

  it('unlocks course (3,5,10), activity (5,10,25,50), assessment (5,10), and monthly (5,10,15) badges including multi-milestone events', async () => {
    const empId = new mongoose.Types.ObjectId(employeeBId);
    const now = new Date();

    // Create 4 courses -> 4 activities total, 4 courses total
    const courses = Array.from({ length: 4 }, (_, idx) => ({
      employeeId: empId,
      title: `Course ${idx + 1}`,
      skillName: 'TypeScript',
      activityType: 'course' as const,
      status: 'completed' as const,
      completedAt: now,
    }));
    await LearningActivity.insertMany(courses);

    // Evaluate after 4 courses: first_course + skill_explorer (3) unlocked
    const eval4 = await evaluateEmployeeBadges(empId, now);
    const unlockedIds4 = eval4.newlyUnlockedBadges.map((b) => b.badgeId);
    expect(unlockedIds4).toContain('first_course');
    expect(unlockedIds4).toContain('skill_explorer');

    // 5th course triggers multiple milestones simultaneously:
    // knowledge_seeker (5 courses), active_learner (5 activities), monthly_learner (5 in month)!
    const course5 = await LearningActivity.create({
      employeeId: empId,
      title: 'Course 5 Multi-Milestone',
      skillName: 'TypeScript',
      activityType: 'course',
      status: 'completed',
      completedAt: now,
    });
    const res5 = await recordLearningCompletion(empId, course5, now);
    const multiIds = res5.newlyUnlockedBadges.map((b) => b.badgeId);
    expect(multiIds).toContain('knowledge_seeker');
    expect(multiIds).toContain('active_learner');
    expect(multiIds).toContain('monthly_learner');

    // Add 5 more courses (total 10 courses, 10 activities, 10 monthly)
    await LearningActivity.insertMany(
      Array.from({ length: 5 }, (_, idx) => ({
        employeeId: empId,
        title: `Course ${idx + 6}`,
        skillName: 'React',
        activityType: 'course' as const,
        status: 'completed' as const,
        completedAt: now,
      }))
    );
    const eval10 = await evaluateEmployeeBadges(empId, now);
    const ids10 = eval10.newlyUnlockedBadges.map((b) => b.badgeId);
    expect(ids10).toContain('learning_champion');
    expect(ids10).toContain('quick_learner');
    expect(ids10).toContain('monthly_achiever');

    // Add 10 passed assessments (total 20 activities, 10 assessments, 20 monthly)
    await LearningActivity.insertMany(
      Array.from({ length: 10 }, (_, idx) => ({
        employeeId: empId,
        title: `Assessment ${idx + 1}`,
        skillName: 'MongoDB',
        activityType: 'assessment' as const,
        passingScore: 70,
        score: 88,
        passed: true,
        status: 'completed' as const,
        completedAt: now,
      }))
    );
    const eval20 = await evaluateEmployeeBadges(empId, now);
    const ids20 = eval20.newlyUnlockedBadges.map((b) => b.badgeId);
    expect(ids20).toContain('monthly_champion');

    // Add 30 reading/practice activities (total 50 activities) -> unlocks 25 & 50 activity badges
    await LearningActivity.insertMany(
      Array.from({ length: 30 }, (_, idx) => ({
        employeeId: empId,
        title: `Practice ${idx + 1}`,
        skillName: 'Node.js',
        activityType: 'practice' as const,
        status: 'completed' as const,
        completedAt: now,
      }))
    );
    const eval50 = await evaluateEmployeeBadges(empId, now);
    const ids50 = eval50.newlyUnlockedBadges.map((b) => b.badgeId);
    expect(ids50).toContain('knowledge_master');
    expect(ids50).toContain('dedicated_learner');
  });

  it('tracks 30 consecutive days for Monthly Consistency, preserves streak on claim, resets streak on missed day, and isolates monthly resets', async () => {
    const regC = await request(app).post('/api/auth/register').send({
      firstName: 'Streak',
      lastName: 'Tester',
      email: 'streak.c@uplift.test',
      password: 'Password123',
    });
    expect(regC.status).toBe(201);
    const empCId = new mongoose.Types.ObjectId(regC.body.data.employee.id);

    // Simulate 30 consecutive learning days ending today
    const today = new Date();
    const dates: string[] = [];
    for (let i = 29; i >= 0; i--) {
      dates.push(getOffsetDateKey(-i, today));
    }
    await LearningStreak.findOneAndUpdate(
      { employeeId: empCId },
      {
        currentStreak: 30,
        longestStreak: 30,
        lastActiveDate: getLocalDateKey(today),
        activeDates: dates,
      },
      { upsert: true }
    );

    const evalStreak = await evaluateEmployeeBadges(empCId, today);
    expect(
      evalStreak.newlyUnlockedBadges.some((b) => b.badgeId === 'monthly_consistency')
    ).toBe(true);

    // Claim Monthly Consistency -> streak remains 30 (not reset!)
    const claimedConsistency = await claimEmployeeBadge(empCId, 'monthly_consistency');
    expect(claimedConsistency.status).toBe('CLAIMED');
    const streakAfterClaim = await LearningStreak.findOne({ employeeId: empCId });
    expect(streakAfterClaim?.currentStreak).toBe(30);

    // Missed day resets active streak
    await LearningStreak.findOneAndUpdate(
      { employeeId: empCId },
      { currentStreak: 5, lastActiveDate: getOffsetDateKey(-3, today) }
    );
    const overviewAfterMiss = await getEmployeeBadgesOverview(empCId, today);
    expect(overviewAfterMiss.progress.currentStreak).toBe(0);

    // Monthly badge reset across calendar months while preserving history
    const novDate = new Date(2026, 10, 15, 12, 0, 0); // Nov 15, 2026
    const decDate = new Date(2026, 11, 5, 12, 0, 0); // Dec 5, 2026

    await LearningActivity.insertMany(
      Array.from({ length: 5 }, (_, idx) => ({
        employeeId: empCId,
        title: `Nov Activity ${idx + 1}`,
        skillName: 'Testing',
        activityType: 'reading' as const,
        status: 'completed' as const,
        completedAt: novDate,
      }))
    );
    const novEval = await evaluateEmployeeBadges(empCId, novDate);
    expect(novEval.newlyUnlockedBadges.some((b) => b.badgeId === 'monthly_learner')).toBe(true);

    await claimEmployeeBadge(empCId, 'monthly_learner', '2026-11');

    // In December with 0 December activities, monthly progress resets to 0 and monthly_learner is LOCKED for 2026-12,
    // while 2026-11's claimed monthly_learner remains permanently in monthlyHistory & claimedBadges!
    const decOverview = await getEmployeeBadgesOverview(empCId, decDate);
    expect(decOverview.progress.monthlyActivitiesCompleted).toBe(0);
    const decMonthlyLearner = decOverview.badges.find((b) => b.badgeId === 'monthly_learner');
    expect(decMonthlyLearner?.status).toBe('LOCKED');
    expect(decMonthlyLearner?.achievementPeriod).toBe('2026-12');
    expect(
      decOverview.monthlyHistory.some(
        (b) => b.badgeId === 'monthly_learner' && b.achievementPeriod === '2026-11' && b.status === 'CLAIMED'
      )
    ).toBe(true);

    // Completing 5 activities in December allows earning Monthly Learner again for 2026-12 (no duplicate in same month)
    await LearningActivity.insertMany(
      Array.from({ length: 5 }, (_, idx) => ({
        employeeId: empCId,
        title: `Dec Activity ${idx + 1}`,
        skillName: 'Testing',
        activityType: 'reading' as const,
        status: 'completed' as const,
        completedAt: decDate,
      }))
    );
    const decEval = await evaluateEmployeeBadges(empCId, decDate);
    expect(decEval.newlyUnlockedBadges.some((b) => b.badgeId === 'monthly_learner')).toBe(true);

    const dupMonthlyCheck = await EmployeeBadge.find({
      employeeId: empCId,
      badgeId: 'monthly_learner',
      achievementPeriod: '2026-12',
    });
    expect(dupMonthlyCheck).toHaveLength(1);
  });
});
