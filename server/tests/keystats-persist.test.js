import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import KeyStat from '../src/models/KeyStat.js';

describe('KeyStat Mongoose schema', () => {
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
});
