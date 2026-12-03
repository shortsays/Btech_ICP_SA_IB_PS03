import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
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
});
