import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { signAccessToken } from '../src/middlewares/auth.js';
import Text from '../src/models/Text.js';

function createMemoryTextModel(initial = []) {
  const rows = [...initial];
  return {
    rows,
    find(filter = {}) {
      const matched = rows.filter((row) => {
        if (filter.status && row.status !== filter.status) return false;
        if (filter.mode && row.mode !== filter.mode) return false;
        if (filter.difficulty && row.difficulty !== filter.difficulty) return false;
        if (filter.body?.$regex) {
          const re = new RegExp(filter.body.$regex, filter.body.$options || '');
          if (!re.test(row.body)) return false;
        }
        return true;
      });
      return {
        sort() {
          return {
            lean: async () => [...matched].reverse(),
          };
        },
        then(resolve, reject) {
          return Promise.resolve([...matched]).then(resolve, reject);
        },
      };
    },
    async create(data) {
      const doc = {
        _id: crypto.randomUUID(),
        ...data,
        timesRaced: 0,
        createdAt: new Date(),
      };
      rows.push(doc);
      return {
        ...doc,
        toJSON() {
          const { _id, ...rest } = doc;
          return { ...rest, id: String(_id) };
        },
      };
    },
  };
}

function createMemoryUserModel() {
  const users = [
    { _id: 'u-racer', username: 'neha', role: 'RACER', isBanned: false },
  ];
  return {
    async findById(id) {
      return users.find((u) => String(u._id) === String(id)) || null;
    },
  };
}

describe('Text Mongoose schema & submission API', () => {
  let TextModel;
  let UserModel;
  let app;

  beforeEach(() => {
    TextModel = createMemoryTextModel([
      {
        _id: 't1',
        body: 'Practice makes progress when every keystroke stays deliberate, calm, and steady across the full paragraph.',
        mode: 'QUOTE',
        difficulty: 'MEDIUM',
        status: 'ACTIVE',
        length: 108,
      },
      {
        _id: 't2',
        body: 'This passage is still pending review and must not appear in the public active texts list yet.',
        mode: 'QUOTE',
        difficulty: 'EASY',
        status: 'PENDING',
        length: 93,
      },
    ]);
    UserModel = createMemoryUserModel();
    app = createApp({ TextModel, UserModel });
  });

  it('validates Text schema length bounds', () => {
    const shortDoc = new Text({ body: 'Too short', mode: 'QUOTE', length: 9 });
    const err = shortDoc.validateSync();
    assert.ok(err.errors.body);
    assert.ok(err.errors.length);
  });

  it('lists only ACTIVE texts with mode filtering', async () => {
    const res = await request(app).get('/api/v1/texts?mode=quotes');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.total, 1);
    assert.equal(res.body.data.items[0].status, 'ACTIVE');
  });

  it('allows Racer to submit valid NFC text (80-400 chars) as PENDING and rejects Guests', async () => {
    const validBody =
      'Consistency beats raw bursts of speed because clean rhythm prevents costly Backspace recoveries during sprints.';
    const guestToken = signAccessToken({ sub: 'guest_12', username: 'Guest', role: 'GUEST' });
    const guestRes = await request(app)
      .post('/api/v1/texts')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({ body: validBody, mode: 'QUOTE', difficulty: 'MEDIUM' });
    assert.equal(guestRes.status, 403);

    const racerToken = signAccessToken({ sub: 'u-racer', username: 'neha', role: 'RACER' });
    const okRes = await request(app)
      .post('/api/v1/texts')
      .set('Authorization', `Bearer ${racerToken}`)
      .send({ body: validBody.normalize('NFD'), mode: 'quotes', difficulty: 'hard' });

    assert.equal(okRes.status, 201);
    assert.equal(okRes.body.data.text.status, 'PENDING');
    assert.equal(okRes.body.data.text.mode, 'QUOTE');
    assert.equal(okRes.body.data.text.difficulty, 'HARD');
    assert.equal(okRes.body.data.text.submittedBy, 'u-racer');
  });

  it('rejects texts outside 80-400 chars or containing non-keyboard Unicode characters', async () => {
    const racerToken = signAccessToken({ sub: 'u-racer', username: 'neha', role: 'RACER' });

    const tooShort = await request(app)
      .post('/api/v1/texts')
      .set('Authorization', `Bearer ${racerToken}`)
      .send({ body: 'Way too short for a race.', mode: 'QUOTE' });
    assert.equal(tooShort.status, 400);
    assert.equal(tooShort.body.error.code, 'VALIDATION_ERROR');

    const weirdUnicode = await request(app)
      .post('/api/v1/texts')
      .set('Authorization', `Bearer ${racerToken}`)
      .send({
        body: 'Valid length start '.padEnd(85, 'a') + ' 🚀',
        mode: 'QUOTE',
      });
    assert.equal(weirdUnicode.status, 400);
    assert.equal(weirdUnicode.body.error.code, 'VALIDATION_ERROR');
  });
});
