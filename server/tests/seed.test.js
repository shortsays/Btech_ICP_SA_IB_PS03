import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DEMO_USERS, SEED_TEXTS } from '../scripts/seedData.js';
import { buildSeedKeyStats, buildSeedResults } from '../scripts/seed.js';
import { submitTextSchema } from '../src/validators/text.validator.js';

describe('Seed data catalog & generator', () => {
  it('provides 60+ original texts across all 4 modes passing NFC and keyboard validation', () => {
    assert.ok(SEED_TEXTS.length >= 60, `Expected >= 60 texts, got ${SEED_TEXTS.length}`);
    const modes = new Set(SEED_TEXTS.map((t) => t.mode));
    assert.deepEqual([...modes].sort(), ['CODE', 'HINGLISH', 'NUMBERS', 'QUOTE']);

    for (const item of SEED_TEXTS) {
      const parsed = submitTextSchema.parse({
        body: item.body,
        mode: item.mode,
        difficulty: item.difficulty,
        source: item.source,
      });
      assert.ok(parsed.body.length >= 80 && parsed.body.length <= 400);
    }
  });

  it('includes 8+ users covering ADMIN and RACER demo credentials', () => {
    assert.ok(DEMO_USERS.length >= 8);
    assert.ok(DEMO_USERS.some((u) => u.role === 'ADMIN' && u.email === 'admin@demo.com'));
    assert.ok(DEMO_USERS.some((u) => u.role === 'RACER' && u.email === 'neha@demo.com'));
  });

  it('generates 150+ valid results including 2 flagged runs and per-key stats', () => {
    const fakeUsers = DEMO_USERS.map((u, idx) => ({ _id: `u-${idx + 1}`, ...u }));
    const fakeTexts = SEED_TEXTS.map((t, idx) => ({ _id: `t-${idx + 1}`, ...t }));

    const results = buildSeedResults(fakeUsers, fakeTexts, new Date('2026-12-03T12:00:00Z'));
    assert.ok(results.length >= 150, `Expected >= 150 results, got ${results.length}`);

    const flagged = results.filter((r) => r.flagged);
    assert.equal(flagged.length, 2);

    const keyStats = buildSeedKeyStats(fakeUsers);
    assert.ok(keyStats.length > 0);
  });
});
