import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  adminBanUserSchema,
  adminTextQuerySchema,
  adminUpdateTextSchema,
} from '../src/validators/admin.validator.js';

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
