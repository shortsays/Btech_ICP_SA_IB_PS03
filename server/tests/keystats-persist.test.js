import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import KeyStat from '../src/models/KeyStat.js';
import { saveResult } from '../src/services/results.js';

function createMemoryKeyStatModel() {
  const rows = new Map();
  return {
    rows,
    async findOneAndUpdate(filter, update) {
      const id = `${filter.userId}:${filter.key}`;
      const cur = rows.get(id) || { userId: filter.userId, key: filter.key, presses: 0, errors: 0 };
      const inc = update.$inc || {};
      const next = {
        ...cur,
        presses: cur.presses + (inc.presses || 0),
        errors: cur.errors + (inc.errors || 0),
      };
      rows.set(id, next);
      return next;
    },
  };
}

function createMemoryResultModel() {
  const rows = [];
  return {
    rows,
    async findOne(filter) {
      return rows.find((r) => r.raceId === filter.raceId && r.userId === filter.userId) || null;
    },
    async find(filter = {}) {
      return rows.filter((r) => Object.entries(filter).every(([k, v]) => r[k] === v));
    },
    async create(data) {
      const doc = { _id: `${rows.length + 1}`, ...data };
      rows.push(doc);
      return { ...doc, toJSON: () => ({ ...doc, id: doc._id }) };
    },
  };
}

describe('KeyStat Mongoose schema & saveResult persistence', () => {
  let KeyStatModel;
  let ResultModel;

  beforeEach(() => {
    KeyStatModel = createMemoryKeyStatModel();
    ResultModel = createMemoryResultModel();
  });

  it('validates required userId and key and enforces non-negative counts', () => {
    const invalid = new KeyStat({ presses: -1, errors: -2 });
    const err = invalid.validateSync();
    assert.ok(err.errors.userId);
    assert.ok(err.errors.key);
    assert.ok(err.errors.presses);
    assert.ok(err.errors.errors);

    const valid = new KeyStat({ userId: 'u1', key: 'e', presses: 25, errors: 3 });
    assert.equal(valid.validateSync(), undefined);
  });

  it('updates KeyStat via M2 computeKeyStats on unflagged saves and accumulates across races', async () => {
    const keys = [
      { k: 'a', t: 200 },
      { k: 'x', t: 350 },
      { k: 'Backspace', t: 450 },
      { k: 'b', t: 600 },
    ];

    await saveResult(
      {
        raceId: 'r1',
        userId: 'u1',
        name: 'Neha',
        text: 'ab',
        netWpm: 60,
        acc: 66.7,
        timeMs: 600,
        keys,
      },
      { ResultModel, UserModel: null, KeyStatModel },
    );

    assert.deepEqual(KeyStatModel.rows.get('u1:a'), {
      userId: 'u1',
      key: 'a',
      presses: 1,
      errors: 0,
    });
    assert.deepEqual(KeyStatModel.rows.get('u1:b'), {
      userId: 'u1',
      key: 'b',
      presses: 2,
      errors: 1,
    });

    await saveResult(
      {
        raceId: 'r2',
        userId: 'u1',
        name: 'Neha',
        text: 'ab',
        netWpm: 80,
        acc: 100,
        timeMs: 400,
        keys: [
          { k: 'a', t: 150 },
          { k: 'b', t: 300 },
        ],
      },
      { ResultModel, UserModel: null, KeyStatModel },
    );

    assert.equal(KeyStatModel.rows.get('u1:b').presses, 3);
    assert.equal(KeyStatModel.rows.get('u1:b').errors, 1);
  });

  it('does not update KeyStat when result is flagged', async () => {
    await saveResult(
      {
        raceId: 'r-flag',
        userId: 'u1',
        name: 'Bot',
        text: 'ab',
        netWpm: 350,
        acc: 100,
        timeMs: 100,
        flagged: true,
        reasons: ['SPEED_CEILING'],
        keys: [
          { k: 'a', t: 10 },
          { k: 'b', t: 20 },
        ],
      },
      { ResultModel, UserModel: null, KeyStatModel },
    );

    assert.equal(KeyStatModel.rows.size, 0);
  });
});
