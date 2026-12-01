import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app';
import { env } from '../config/env';
import { LearningActivity } from '../models/LearningActivity';
import { LearningStreak } from '../models/LearningStreak';
import { getSyncedStreak, recordLearningCompletion } from '../services/learningService';
import { getOffsetDateKey } from '../utils/dateUtils';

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

describe('UPLIFT Full-Stack API Integration Tests', () => {
  let tokenA = '';
  let employeeAId = '';
  let tokenB = '';

  it('registers employee A with firstName/lastName, validates inputs, rejects duplicate email, logs in, and supports password recovery', async () => {
    // Reject missing lastName or short password
    const invalidReg = await request(app).post('/api/auth/register').send({
      firstName: 'Alice',
      lastName: '',
      email: 'alice@uplift.test',
      password: 'short',
    });
    expect(invalidReg.status).toBe(400);

    const res = await request(app).post('/api/auth/register').send({
      firstName: 'Alice',
      lastName: 'Vance',
      email: 'alice@uplift.test',
      password: 'Password123',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.employee.firstName).toBe('Alice');
    expect(res.body.data.employee.lastName).toBe('Vance');
    expect(res.body.data.employee.name).toBe('Alice Vance');
    tokenA = res.body.data.token;
    employeeAId = res.body.data.employee.id;

    // Duplicate email rejected
    const dup = await request(app).post('/api/auth/register').send({
      firstName: 'Alice',
      lastName: 'Clone',
      email: 'alice@uplift.test',
      password: 'Password123',
    });
    expect(dup.status).toBe(409);

    // Register employee B for data isolation tests
    const resB = await request(app).post('/api/auth/register').send({
      firstName: 'Bob',
      lastName: 'Ross',
      email: 'bob@uplift.test',
      password: 'Password123',
    });
    expect(resB.status).toBe(201);
    tokenB = resB.body.data.token;

    // Forgot password + Reset password flow
    const fp = await request(app).post('/api/auth/forgot-password').send({
      email: 'alice@uplift.test',
    });
    expect(fp.status).toBe(200);
    const resetToken = fp.body.data?.devResetToken;
    expect(resetToken).toBeTruthy();

    const rp = await request(app).post('/api/auth/reset-password').send({
      email: 'alice@uplift.test',
      token: resetToken,
      newPassword: 'NewPassword456',
    });
    expect(rp.status).toBe(200);

    // Old password fails, new password succeeds
    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'alice@uplift.test',
      password: 'Password123',
    });
    expect(badLogin.status).toBe(401);

    const goodLogin = await request(app).post('/api/auth/login').send({
      email: 'alice@uplift.test',
      password: 'NewPassword456',
    });
    expect(goodLogin.status).toBe(200);
    tokenA = goodLogin.body.data.token;

    // Authenticated /me returns MongoDB employee firstName, lastName, email
    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(me.status).toBe(200);
    expect(me.body.data.firstName).toBe('Alice');
    expect(me.body.data.lastName).toBe('Vance');
    expect(me.body.data.email).toBe('alice@uplift.test');

    // Profile update cannot alter firstName, lastName, or email
    const prof = await request(app)
      .patch('/api/auth/profile')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        firstName: 'Hacked',
        lastName: 'Name',
        email: 'hacked@uplift.test',
        bio: 'Distributed systems enthusiast',
      });
    expect(prof.status).toBe(200);
    expect(prof.body.data.bio).toBe('Distributed systems enthusiast');
    expect(prof.body.data.firstName).toBe('Alice');
    expect(prof.body.data.lastName).toBe('Vance');
    expect(prof.body.data.email).toBe('alice@uplift.test');

    // Profile picture upload and removal
    const avatarPng = Buffer.from(
      '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
      'hex'
    );
    const upAvatar = await request(app)
      .post('/api/auth/avatar')
      .set('Authorization', `Bearer ${tokenA}`)
      .attach('avatar', avatarPng, { filename: 'avatar.png', contentType: 'image/png' });
    expect(upAvatar.status).toBe(200);
    expect(upAvatar.body.data.avatarUrl).toContain('/uploads/avatars/');

    const rmAvatar = await request(app)
      .delete('/api/auth/avatar')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(rmAvatar.status).toBe(200);
    expect(rmAvatar.body.data.avatarUrl).toBe('');
  });

  it('tracks learning progress, updates streaks and achievements, and maintains daily motivation', async () => {
    // Unauthenticated access blocked
    const unauth = await request(app).get('/api/dashboard/overview');
    expect(unauth.status).toBe(401);

    // Create learning activity
    const createAct = await request(app)
      .post('/api/dashboard/learning-activities')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'TypeScript Type Narrowing Assessment',
        skillName: 'TypeScript',
        activityType: 'assessment',
        targetMinutes: 30,
      });
    expect(createAct.status).toBe(201);
    expect(createAct.body.data.skillName).toBe('TypeScript');

    // Complete learning activity -> updates skill progress & starts 1-day streak
    const completeAct = await request(app)
      .patch(`/api/dashboard/learning-activities/${createAct.body.data._id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'completed' });
    expect(completeAct.status).toBe(200);
    expect(completeAct.body.streakUpdate.currentStreak).toBe(1);

    // Create & CRUD To-Do and Work Task
    const todoRes = await request(app)
      .post('/api/dashboard/todos')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Write integration tests', priority: 'high' });
    expect(todoRes.status).toBe(201);

    const workRes = await request(app)
      .post('/api/dashboard/work-tasks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'API Security Audit', project: 'Platform' });
    expect(workRes.status).toBe(201);

    // Daily motivation stays identical across refreshes on same day
    const overview1 = await request(app)
      .get('/api/dashboard/overview')
      .set('Authorization', `Bearer ${tokenA}`);
    const overview2 = await request(app)
      .get('/api/dashboard/overview')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(overview1.status).toBe(200);
    expect(overview1.body.data.summary.completedCount).toBe(1);
    expect(overview1.body.data.summary.currentStreak).toBe(1);
    expect(overview1.body.data.achievements.some((a: { id: string; unlocked: boolean }) => a.id === 'first_step' && a.unlocked)).toBe(true);
    expect(overview1.body.data.motivation.quote).toBe(overview2.body.data.motivation.quote);

    // Missed-day streak reset check
    const threeDaysAgo = getOffsetDateKey(-3);
    await LearningStreak.findOneAndUpdate(
      { employeeId: new mongoose.Types.ObjectId(employeeAId) },
      { currentStreak: 4, lastActiveDate: threeDaysAgo }
    );
    const synced = await getSyncedStreak(new mongoose.Types.ObjectId(employeeAId));
    expect(synced.currentStreak).toBe(0);

    // Consecutive-day streak check
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yestAct = await LearningActivity.create({
      employeeId: new mongoose.Types.ObjectId(employeeAId),
      title: 'Yesterday Study',
      skillName: 'Node.js',
      activityType: 'reading',
      status: 'completed',
      completedAt: yesterday,
    });
    await recordLearningCompletion(new mongoose.Types.ObjectId(employeeAId), yestAct, yesterday);
    const todayAct = await LearningActivity.create({
      employeeId: new mongoose.Types.ObjectId(employeeAId),
      title: 'Today Practice',
      skillName: 'Node.js',
      activityType: 'practice',
      status: 'completed',
      completedAt: new Date(),
    });
    const todayResult = await recordLearningCompletion(
      new mongoose.Types.ObjectId(employeeAId),
      todayAct,
      new Date()
    );
    expect(todayResult.currentStreak).toBe(2);
  });

  it('enforces diary CRUD, multi-image upload/removal, and strict employee isolation', async () => {
    const pngBuffer = Buffer.from(
      '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
      'hex'
    );

    const createDiary = await request(app)
      .post('/api/diary')
      .set('Authorization', `Bearer ${tokenA}`)
      .field('title', 'First Production Release')
      .field('description', 'Celebrated a smooth deployment with the team.')
      .field('entryDate', '2026-12-01')
      .field('category', 'Project Milestones')
      .attach('images', pngBuffer, { filename: 'release1.png', contentType: 'image/png' })
      .attach('images', pngBuffer, { filename: 'release2.png', contentType: 'image/png' });

    expect(createDiary.status).toBe(201);
    expect(createDiary.body.data.images).toHaveLength(2);
    const entryId = createDiary.body.data._id;
    const firstImageId = createDiary.body.data.images[0]._id;

    // Cross-account isolation: Bob cannot view, modify, or delete Alice's diary entry
    const bobGet = await request(app)
      .get(`/api/diary/${entryId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(bobGet.status).toBe(404);

    const bobDelete = await request(app)
      .delete(`/api/diary/${entryId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(bobDelete.status).toBe(404);

    // Remove single image
    const rmImg = await request(app)
      .delete(`/api/diary/${entryId}/images/${firstImageId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(rmImg.status).toBe(200);

    const afterImgDelete = await request(app)
      .get(`/api/diary/${entryId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(afterImgDelete.body.data.images).toHaveLength(1);

    // Delete entry
    const delEntry = await request(app)
      .delete(`/api/diary/${entryId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(delEntry.status).toBe(200);
  });

  it('supports technical work notes CRUD, search, and account isolation', async () => {
    const created = await request(app)
      .post('/api/notes')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'JWT Verification Checklist',
        content: 'Always verify signature, expiration, and subject ownership.',
        tags: ['security', 'auth'],
        isPinned: true,
      });
    expect(created.status).toBe(201);
    const noteId = created.body.data._id;

    const searchRes = await request(app)
      .get('/api/notes?q=ownership')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data).toHaveLength(1);

    // Bob should see zero notes
    const bobNotes = await request(app)
      .get('/api/notes')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(bobNotes.status).toBe(200);
    expect(bobNotes.body.data).toHaveLength(0);

    const updated = await request(app)
      .patch(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'JWT & Auth Checklist' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.title).toBe('JWT & Auth Checklist');
  });

  it('personalizes AI companion, preserves conversation context with LLM API, and handles missing API key cleanly', async () => {
    // Customize bot name
    const prefRes = await request(app)
      .patch('/api/companion/preferences')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ botName: 'Sage', tone: 'warm' });
    expect(prefRes.status).toBe(200);
    expect(prefRes.body.data.botName).toBe('Sage');

    // Create conversation
    const convRes = await request(app)
      .post('/api/companion/conversations')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({});
    expect(convRes.status).toBe(201);
    const convId = convRes.body.data._id;

    // Without API key configured, returns 503 cleanly (no hardcoded fake reply)
    const origKey = env.AI_API_KEY;
    env.AI_API_KEY = '';
    const unconfRes = await request(app)
      .post(`/api/companion/conversations/${convId}/messages`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ content: 'How do MongoDB indexes work?' });
    expect(unconfRes.status).toBe(503);

    // With configured API key and mocked upstream fetch to verify real request & history persistence
    env.AI_API_KEY = 'test-api-key';
    env.AI_PROVIDER = 'gemini';
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: 'MongoDB indexes store ordered field values in B-trees to speed up queries.',
                },
              ],
            },
          },
        ],
      }),
    } as Response);

    const chatRes = await request(app)
      .post(`/api/companion/conversations/${convId}/messages`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ content: 'How do MongoDB indexes work?' });

    expect(chatRes.status).toBe(201);
    expect(chatRes.body.data.userMessage.intentType).toBe('technical');
    expect(chatRes.body.data.assistantMessage.content).toContain('B-trees');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Verify conversation messages persisted & isolated from Bob
    const msgsRes = await request(app)
      .get(`/api/companion/conversations/${convId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(msgsRes.status).toBe(200);
    expect(msgsRes.body.data.messages).toHaveLength(2);

    const bobChat = await request(app)
      .get(`/api/companion/conversations/${convId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(bobChat.status).toBe(404);

    fetchMock.mockRestore();
    env.AI_API_KEY = origKey;
  });
});
