import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { signAccessToken } from '../src/middlewares/auth.js';
import {
  adminBanUserSchema,
  adminTextQuerySchema,
  adminUpdateTextSchema,
} from '../src/validators/admin.validator.js';

function createAdminTestModels() {
  const users = [
    { _id: 'admin-1', username: 'Admin', email: 'admin@demo.com', role: 'ADMIN', isBanned: false },
    { _id: 'racer-1', username: 'Neha', email: 'neha@demo.com', role: 'RACER', isBanned: false },
    { _id: 'racer-2', username: 'Arjun', email: 'arjun@demo.com', role: 'RACER', isBanned: false },
  ];

  const texts = [
    {
      _id: 'txt-1',
      body: 'Pending quote waiting for admin moderation approval before entering the active race rotation.',
      mode: 'QUOTE',
      difficulty: 'MEDIUM',
      status: 'PENDING',
      length: 93,
      createdAt: new Date('2026-12-03T09:00:00Z'),
    },
    {
      _id: 'txt-2',
      body: 'Active snippet already approved for multiplayer sprints and practice runs across all rooms.',
      mode: 'CODE',
      difficulty: 'EASY',
      status: 'ACTIVE',
      length: 91,
      createdAt: new Date('2026-12-03T08:00:00Z'),
    },
  ];

  const results = [
    {
      _id: 'res-1',
      raceId: 'race-1',
      userId: 'racer-1',
      name: 'Neha',
      netWpm: 72,
      acc: 96.5,
      flagged: false,
      reasons: [],
      createdAt: new Date('2026-12-03T09:30:00Z'),
    },
    {
      _id: 'res-2',
      raceId: 'race-2',
      userId: 'racer-2',
      name: 'Arjun',
      netWpm: 380,
      acc: 100,
      flagged: true,
      reasons: ['SPEED_CEILING', 'LOW_VARIANCE'],
      createdAt: new Date('2026-12-03T09:45:00Z'),
    },
  ];

  return {
    users,
    texts,
    results,
    getRoomStats: () => ({ activeRooms: 2, racersOnline: 5, rooms: [] }),
    ResultModel: {
      find(filter = {}) {
        const matched = results.filter((r) =>
          Object.entries(filter).every(([k, v]) => r[k] === v),
        );
        return {
          lean: async () => matched,
          then: (res, rej) => Promise.resolve(matched).then(res, rej),
        };
      },
    },
    UserModel: {
      async findById(id) {
        return users.find((u) => String(u._id) === String(id)) || null;
      },
      find(filter = {}) {
        const matched = users.filter((u) => {
          if (filter.$or) {
            return filter.$or.some((cond) => {
              const [field, spec] = Object.entries(cond)[0];
              const re = new RegExp(spec.$regex, spec.$options || '');
              return re.test(u[field] || '');
            });
          }
          return Object.entries(filter).every(([k, v]) => u[k] === v);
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
        return users[idx];
      },
    },
    TextModel: {
      find(filter = {}) {
        const matched = texts.filter((t) =>
          Object.entries(filter).every(([k, v]) => t[k] === v),
        );
        return {
          sort: () => ({ lean: async () => [...matched] }),
          then: (res, rej) => Promise.resolve([...matched]).then(res, rej),
        };
      },
      async findByIdAndUpdate(id, update) {
        const idx = texts.findIndex((t) => String(t._id) === String(id));
        if (idx === -1) return null;
        texts[idx] = { ...texts[idx], ...(update.$set || {}) };
        return texts[idx];
      },
    },
  };
}

describe('Admin Zod validators', () => {
  it('validates text status filter and update payload', () => {
    const q = adminTextQuerySchema.parse({ status: 'pending', page: '2' });
    assert.equal(q.status, 'PENDING');
    assert.equal(q.page, 2);

    const upd = adminUpdateTextSchema.parse({ status: 'active' });
    assert.equal(upd.status, 'ACTIVE');

    assert.throws(() => adminUpdateTextSchema.parse({}));
    assert.throws(() => adminUpdateTextSchema.parse({ status: 'INVALID' }));
  });

  it('requires boolean isBanned for user ban action', () => {
    assert.deepEqual(adminBanUserSchema.parse({ isBanned: true }), { isBanned: true });
    assert.throws(() => adminBanUserSchema.parse({ isBanned: 'yes' }));
  });
});

describe('Admin text moderation API', () => {
  let models;
  let app;
  let adminToken;
  let racerToken;

  beforeEach(() => {
    models = createAdminTestModels();
    app = createApp(models);
    adminToken = signAccessToken({ sub: 'admin-1', username: 'Admin', role: 'ADMIN' });
    racerToken = signAccessToken({ sub: 'racer-1', username: 'Neha', role: 'RACER' });
  });

  it('forbids non-admin callers with 403 FORBIDDEN', async () => {
    const res = await request(app)
      .get('/api/v1/admin/texts')
      .set('Authorization', `Bearer ${racerToken}`);
    assert.equal(res.status, 403);
    assert.equal(res.body.error.code, 'FORBIDDEN');
  });

  it('lists texts filtered by status and approves/disables a text', async () => {
    const listRes = await request(app)
      .get('/api/v1/admin/texts?status=PENDING')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.total, 1);
    assert.equal(listRes.body.data.items[0]._id, 'txt-1');

    const patchRes = await request(app)
      .patch('/api/v1/admin/texts/txt-1')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'ACTIVE' });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.body.data.text.status, 'ACTIVE');

    const missingRes = await request(app)
      .patch('/api/v1/admin/texts/missing-id')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'DISABLED' });
    assert.equal(missingRes.status, 404);
  });

  it('lists users and toggles ban/unban while preventing admin self-ban', async () => {
    const listRes = await request(app)
      .get('/api/v1/admin/users?search=arjun')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.total, 1);
    assert.equal(listRes.body.data.items[0].username, 'Arjun');

    const selfBan = await request(app)
      .patch('/api/v1/admin/users/admin-1')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isBanned: true });
    assert.equal(selfBan.status, 400);

    const banRes = await request(app)
      .patch('/api/v1/admin/users/racer-2')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isBanned: true });
    assert.equal(banRes.status, 200);
    assert.equal(banRes.body.data.user.isBanned, true);

    const bannedCallerRes = await request(app)
      .get('/api/v1/auth/me')
      .set(
        'Authorization',
        `Bearer ${signAccessToken({ sub: 'racer-2', username: 'Arjun', role: 'RACER' })}`,
      );
    assert.equal(bannedCallerRes.status, 403);
    assert.equal(bannedCallerRes.body.error.code, 'ACCOUNT_BANNED');
  });

  it('returns aggregated DB and live room metrics on GET /api/v1/admin/metrics', async () => {
    const res = await request(app)
      .get('/api/v1/admin/metrics')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.usersCount, 3);
    assert.equal(res.body.data.texts.pending, 1);
    assert.equal(res.body.data.texts.active, 1);
    assert.equal(res.body.data.resultsCount, 2);
    assert.equal(res.body.data.flaggedCount, 1);
    assert.equal(res.body.data.rooms.racersOnline, 5);
  });
});
