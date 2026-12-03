import { Router } from 'express';
import User from '../models/User.js';
import Result from '../models/Result.js';
import KeyStat from '../models/KeyStat.js';
import { getUserProfileStats } from '../services/profile.service.js';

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
