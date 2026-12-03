import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { signAccessToken } from '../src/middlewares/auth.js';
import { getUserProfileStats, getUserWeakKeys } from '../src/services/profile.service.js';

function makeModels({ users = [], results = [], keyStats = [] } = {}) {
  return {
    UserModel: {
      async findOne(filter) {
        return users.find((u) => u.username === filter.username) || null;
      },
      async findById(id) {
        return users.find((u) => String(u._id) === String(id)) || null;
      },
    },
    ResultModel: {
      async find(filter) {
        return results.filter((r) => String(r.userId) === String(filter.userId));
      },
    },
    KeyStatModel: {
      async find(filter) {
        return keyStats.filter((k) => String(k.userId) === String(filter.userId));
      },
    },
  };
}

describe('Profile service', () => {
  it('computes KPIs, chronological trends, and excludes flagged runs from averages', async () => {
    const models = makeModels({
      users: [{ _id: 'u1', username: 'Neha', role: 'RACER', isBanned: false }],
      results: [
        {
          raceId: 'r1',
          userId: 'u1',
          mode: 'QUOTE',
          netWpm: 60,
          acc: 95,
          timeMs: 30000,
          flagged: false,
          isPractice: false,
          dnf: false,
          createdAt: new Date('2026-12-01T10:00:00Z'),
        },
        {
          raceId: 'r2',
          userId: 'u1',
          mode: 'CODE',
          netWpm: 80,
          acc: 99,
          timeMs: 24000,
          flagged: false,
          isPractice: false,
          dnf: false,
          createdAt: new Date('2026-12-02T10:00:00Z'),
        },
        {
          raceId: 'r-flagged',
          userId: 'u1',
          mode: 'QUOTE',
          netWpm: 390,
          acc: 100,
          timeMs: 4000,
          flagged: true,
          isPractice: false,
          dnf: false,
          createdAt: new Date('2026-12-03T10:00:00Z'),
        },
      ],
      keyStats: [
        { userId: 'u1', key: 'Q', presses: 10, errors: 2 },
        { userId: 'u1', key: 'a', presses: 20, errors: 1 },
      ],
    });

    const profile = await getUserProfileStats('Neha', models);
    assert.equal(profile.stats.avgWpm, 70);
    assert.equal(profile.stats.bestWpm, 80);
    assert.equal(profile.stats.avgAccuracy, 97);
    assert.equal(profile.stats.racesCompleted, 2);
    assert.deepEqual(profile.wpmTrend, [60, 80]);
    assert.deepEqual(profile.accTrend, [95, 99]);
    assert.equal(profile.weakKeys.q, 20);
    assert.equal(profile.weakKeys.a, 5);
    assert.equal(profile.recentRaces.length, 3);
  });

  it('sorts weak keys by errorRate descending', async () => {
    const models = makeModels({
      keyStats: [
        { userId: 'u1', key: 'a', presses: 50, errors: 2 },
        { userId: 'u1', key: 'z', presses: 10, errors: 3 },
      ],
    });
    const weak = await getUserWeakKeys('u1', models);
    assert.equal(weak.items[0].key, 'z');
    assert.equal(weak.items[0].errorRate, 30);
    assert.equal(weak.items[1].key, 'a');
    assert.equal(weak.items[1].errorRate, 4);
  });

  it('GET /api/v1/users/:username/stats returns profile payload and 404 when missing', async () => {
    const models = makeModels({
      users: [{ _id: 'u1', username: 'Neha', role: 'RACER', isBanned: false }],
      results: [
        {
          raceId: 'r1',
          userId: 'u1',
          mode: 'QUOTE',
          netWpm: 72,
          acc: 96.5,
          timeMs: 25000,
          flagged: false,
          isPractice: false,
          dnf: false,
          createdAt: new Date('2026-12-03T10:00:00Z'),
        },
      ],
      keyStats: [{ userId: 'u1', key: 't', presses: 20, errors: 4 }],
    });
    const app = createApp(models);

    const ok = await request(app).get('/api/v1/users/Neha/stats');
    assert.equal(ok.status, 200);
    assert.equal(ok.body.success, true);
    assert.equal(ok.body.data.stats.bestWpm, 72);
    assert.equal(ok.body.data.weakKeys.t, 20);

    const missing = await request(app).get('/api/v1/users/nobody/stats');
    assert.equal(missing.status, 404);
    assert.equal(missing.body.error.code, 'USER_NOT_FOUND');
  });

  it('GET /api/v1/users/me/weak-keys requires Racer/Admin auth and rejects Guests', async () => {
    const models = makeModels({
      users: [{ _id: 'u1', username: 'Neha', role: 'RACER', isBanned: false }],
      keyStats: [
        { userId: 'u1', key: 'p', presses: 10, errors: 4 },
        { userId: 'u1', key: 'a', presses: 20, errors: 1 },
      ],
    });
    const app = createApp(models);

    const unauth = await request(app).get('/api/v1/users/me/weak-keys');
    assert.equal(unauth.status, 401);

    const guestToken = signAccessToken({ sub: 'guest_99', username: 'Guest', role: 'GUEST' });
    const guestRes = await request(app)
      .get('/api/v1/users/me/weak-keys')
      .set('Authorization', `Bearer ${guestToken}`);
    assert.equal(guestRes.status, 403);

    const racerToken = signAccessToken({ sub: 'u1', username: 'Neha', role: 'RACER' });
    const ok = await request(app)
      .get('/api/v1/users/me/weak-keys')
      .set('Authorization', `Bearer ${racerToken}`);
    assert.equal(ok.status, 200);
    assert.equal(ok.body.data.items[0].key, 'p');
    assert.equal(ok.body.data.items[0].errorRate, 40);
  });
});
