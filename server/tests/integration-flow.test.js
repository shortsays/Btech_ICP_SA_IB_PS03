import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { createApp } from '../src/app.js';
import User from '../src/models/User.js';
import { saveResult } from '../src/services/results.js';
import { computeResult } from '../src/services/scoring.js';
import { analyse } from '../src/services/anticheat.js';

function createIntegratedMemoryStore() {
  const users = [];
  const texts = [];
  const results = [];
  const keyStats = new Map();

  function wrapUser(row) {
    return {
      ...row,
      comparePassword: (plain) => bcrypt.compare(plain, row.passwordHash),
      toJSON: () => {
        const { passwordHash: _hidden, ...rest } = row;
        return { ...rest, id: String(row._id) };
      },
    };
  }

  const UserModel = {
    hashPassword: User.hashPassword,
    async create(data) {
      const doc = {
        _id: crypto.randomUUID(),
        username: data.username,
        email: data.email.toLowerCase(),
        passwordHash: data.passwordHash,
        role: data.role || 'RACER',
        isBanned: Boolean(data.isBanned),
        stats: { races: 0, avgWpm: 0, bestWpm: 0, avgAcc: 0 },
        createdAt: new Date(),
      };
      users.push(doc);
      return wrapUser(doc);
    },
    findOne(filter) {
      const match = users.find((u) => {
        if (filter.$or) {
          return filter.$or.some(
            (c) => (c.email && u.email === c.email) || (c.username && u.username === c.username),
          );
        }
        if (filter.email) return u.email === filter.email;
        if (filter.username) return u.username === filter.username;
        return false;
      });
      const wrapped = match ? wrapUser(match) : null;
      return {
        select: () => Promise.resolve(wrapped),
        lean: async () => match || null,
        then: (res, rej) => Promise.resolve(wrapped).then(res, rej),
      };
    },
    async findById(id) {
      const match = users.find((u) => String(u._id) === String(id));
      return match ? wrapUser(match) : null;
    },
    find(filter = {}) {
      const matched = users.filter((u) => {
        if (filter._id?.$in) return filter._id.$in.includes(String(u._id));
        if (filter.$or) {
          return filter.$or.some((cond) => {
            const [field, spec] = Object.entries(cond)[0];
            return new RegExp(spec.$regex, spec.$options || '').test(u[field] || '');
          });
        }
        return true;
      });
      return {
        sort: () => ({ lean: async () => [...matched] }),
        lean: async () => matched,
        then: (res, rej) => Promise.resolve(matched).then(res, rej),
      };
    },
    async findByIdAndUpdate(id, update) {
      const idx = users.findIndex((u) => String(u._id) === String(id));
      if (idx === -1) return null;
      users[idx] = { ...users[idx], ...(update.$set || {}) };
      return wrapUser(users[idx]);
    },
  };

  const TextModel = {
    async create(data) {
      const doc = { _id: crypto.randomUUID(), ...data, createdAt: new Date() };
      texts.push(doc);
      return { ...doc, toJSON: () => ({ ...doc, id: doc._id }) };
    },
    find(filter = {}) {
      const matched = texts.filter((t) =>
        Object.entries(filter).every(([k, v]) => t[k] === v),
      );
      return {
        sort: () => ({ lean: async () => [...matched] }),
        lean: async () => matched,
        then: (res, rej) => Promise.resolve(matched).then(res, rej),
      };
    },
    async findByIdAndUpdate(id, update) {
      const idx = texts.findIndex((t) => String(t._id) === String(id));
      if (idx === -1) return null;
      texts[idx] = { ...texts[idx], ...(update.$set || {}) };
      return texts[idx];
    },
  };

  const ResultModel = {
    async create(data) {
      const doc = { _id: crypto.randomUUID(), ...data };
      results.push(doc);
      return { ...doc, toJSON: () => ({ ...doc, id: doc._id }) };
    },
    async findOne(filter) {
      return results.find((r) => r.raceId === filter.raceId && r.userId === filter.userId) || null;
    },
    find(filter = {}) {
      const matched = results.filter((r) =>
        Object.entries(filter).every(([k, v]) => r[k] === v),
      );
      return {
        lean: async () => matched,
        then: (res, rej) => Promise.resolve(matched).then(res, rej),
      };
    },
  };

  const KeyStatModel = {
    async findOneAndUpdate(filter, update) {
      const k = `${filter.userId}:${filter.key}`;
      const cur = keyStats.get(k) || { userId: filter.userId, key: filter.key, presses: 0, errors: 0 };
      const next = {
        ...cur,
        presses: cur.presses + (update.$inc?.presses || 0),
        errors: cur.errors + (update.$inc?.errors || 0),
      };
      keyStats.set(k, next);
      return next;
    },
    find(filter = {}) {
      const matched = Array.from(keyStats.values()).filter(
        (row) => String(row.userId) === String(filter.userId),
      );
      return {
        lean: async () => matched,
        then: (res, rej) => Promise.resolve(matched).then(res, rej),
      };
    },
  };

  return { UserModel, TextModel, ResultModel, KeyStatModel };
}

describe('End-to-end M4 full-stack API integration', () => {
  it('connects auth, text submission/approval, M2 scoring/anticheat saveResult, leaderboard, profile, and admin ban', async () => {
    const models = createIntegratedMemoryStore();
    const app = createApp({ ...models, authRateLimitOptions: { windowMs: 60_000, max: 50 } });

    const adminUser = await models.UserModel.create({
      username: 'AdminOne',
      email: 'admin@demo.com',
      passwordHash: await User.hashPassword('Admin@123'),
      role: 'ADMIN',
    });

    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'admin@demo.com',
      password: 'Admin@123',
    });
    const adminToken = adminLogin.body.data.accessToken;

    const reg = await request(app).post('/api/v1/auth/register').send({
      username: 'NehaFast',
      email: 'neha@demo.com',
      password: 'Password123',
    });
    assert.equal(reg.status, 201);
    const nehaToken = reg.body.data.accessToken;
    const nehaId = reg.body.data.user.id;

    // Submit text -> PENDING -> admin approves -> visible in GET /texts
    const passage =
      'Real-time multiplayer typing races reward calm accuracy and consistent rhythm across every sprint.';
    const submitRes = await request(app)
      .post('/api/v1/texts')
      .set('Authorization', `Bearer ${nehaToken}`)
      .send({ body: passage, mode: 'QUOTE', difficulty: 'MEDIUM' });
    assert.equal(submitRes.status, 201);
    const textId = submitRes.body.data.text.id;

    const approveRes = await request(app)
      .patch(`/api/v1/admin/texts/${textId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'ACTIVE' });
    assert.equal(approveRes.status, 200);

    const activeTexts = await request(app).get('/api/v1/texts?mode=QUOTE');
    assert.equal(activeTexts.body.data.total, 1);

    // Simulate 10 human races + 1 bot cheat race using M2 computeResult + analyse
    const humanKeys = [];
    let t = 250;
    for (const ch of passage) {
      humanKeys.push({ k: ch, t });
      t += 135;
    }
    const humanScore = computeResult(passage, humanKeys);
    const humanCheck = analyse(humanKeys, humanScore);
    assert.equal(humanCheck.flagged, false);

    for (let i = 0; i < 10; i += 1) {
      await saveResult(
        {
          raceId: `int-race-${i}`,
          textId,
          text: passage,
          userId: nehaId,
          name: 'NehaFast',
          mode: 'QUOTE',
          place: 1,
          netWpm: humanScore.netWpm + i,
          grossWpm: humanScore.grossWpm + i,
          acc: humanScore.acc,
          timeMs: humanScore.timeMs,
          flagged: false,
          reasons: [],
          keys: humanKeys,
        },
        models,
      );
    }

    // Bot run at 30ms gaps -> flagged and excluded from leaderboard & profile stats
    const botKeys = passage.split('').map((k, idx) => ({ k, t: 30 + idx * 30 }));
    const botScore = computeResult(passage, botKeys);
    const botCheck = analyse(botKeys, botScore);
    assert.equal(botCheck.flagged, true);

    await saveResult(
      {
        raceId: 'int-race-bot',
        userId: nehaId,
        name: 'NehaFast',
        mode: 'QUOTE',
        netWpm: botScore.netWpm,
        acc: botScore.acc,
        timeMs: botScore.timeMs,
        flagged: botCheck.flagged,
        reasons: botCheck.reasons,
      },
      models,
    );

    const lbRes = await request(app)
      .get('/api/v1/leaderboard?period=daily&mode=quotes')
      .set('Authorization', `Bearer ${nehaToken}`);
    assert.equal(lbRes.status, 200);
    assert.equal(lbRes.body.data.total, 1);
    assert.equal(lbRes.body.data.items[0].username, 'NehaFast');
    assert.ok(lbRes.body.data.items[0].bestNetWpm < 200);
    assert.equal(lbRes.body.data.yourRank.rank, 1);

    const profileRes = await request(app).get('/api/v1/users/NehaFast/stats');
    assert.equal(profileRes.status, 200);
    assert.equal(profileRes.body.data.stats.racesCompleted, 10);

    const weakRes = await request(app)
      .get('/api/v1/users/me/weak-keys')
      .set('Authorization', `Bearer ${nehaToken}`);
    assert.equal(weakRes.status, 200);
    assert.ok(weakRes.body.data.items.length > 0);

    // Admin bans Neha -> immediately blocked from /auth/me and leaderboard
    const banRes = await request(app)
      .patch(`/api/v1/admin/users/${nehaId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isBanned: true });
    assert.equal(banRes.status, 200);

    const blockedMe = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${nehaToken}`);
    assert.equal(blockedMe.status, 403);

    const lbAfterBan = await request(app).get('/api/v1/leaderboard?period=daily&mode=quotes');
    assert.equal(lbAfterBan.body.data.total, 0);
    assert.ok(adminUser);
  });
});
