import { Router } from 'express';
import User from '../models/User.js';
import Result from '../models/Result.js';
import KeyStat from '../models/KeyStat.js';
import { createAuthMiddleware, requireRole } from '../middlewares/auth.js';
import { getUserProfileStats, getUserWeakKeys } from '../services/profile.service.js';

/**
 * Builds the users router (`/api/v1/users`).
 *
 * @param {{ UserModel?: typeof User, ResultModel?: typeof Result, KeyStatModel?: typeof KeyStat }} [options]
 * @returns {import('express').Router}
 */
export function createUsersRouter({
  UserModel = User,
  ResultModel = Result,
  KeyStatModel = KeyStat,
} = {}) {
  const router = Router();
  const { requireAuth } = createAuthMiddleware({ UserModel });

  router.get(
    '/me/weak-keys',
    requireAuth,
    requireRole('RACER', 'ADMIN'),
    async (req, res, next) => {
      try {
        const data = await getUserWeakKeys(req.user.id, { KeyStatModel });
        res.json({ success: true, data });
      } catch (err) {
        next(err);
      }
    },
  );

  router.get('/:username/stats', async (req, res, next) => {
    try {
      const data = await getUserProfileStats(req.params.username, {
        UserModel,
        ResultModel,
        KeyStatModel,
      });
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

export default createUsersRouter();
