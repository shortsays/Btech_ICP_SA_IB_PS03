import { Router } from 'express';
import Text from '../models/Text.js';
import User from '../models/User.js';
import { validate } from '../middlewares/validate.js';
import { createAuthMiddleware, requireRole } from '../middlewares/auth.js';
import { listTextsQuerySchema, submitTextSchema } from '../validators/text.validator.js';

function toJson(doc) {
  return typeof doc.toJSON === 'function' ? doc.toJSON() : doc;
}

/**
 * Builds the texts router (`/api/v1/texts`).
 *
 * @param {{ TextModel?: typeof Text, UserModel?: typeof User }} [options]
 * @returns {import('express').Router}
 */
export function createTextsRouter({ TextModel = Text, UserModel = User } = {}) {
  const router = Router();
  const { requireAuth, optionalAuth } = createAuthMiddleware({ UserModel });

  router.get(
    '/',
    optionalAuth,
    validate(listTextsQuerySchema, 'query'),
    async (req, res, next) => {
      try {
        const { mode, difficulty, search, page, limit } = req.query;
        const filter = { status: 'ACTIVE' };
        if (mode) filter.mode = mode;
        if (difficulty) filter.difficulty = difficulty;
        if (search) {
          filter.body = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
        }

        const query = TextModel.find(filter);
        const allMatches =
          typeof query?.sort === 'function'
            ? await query.sort({ createdAt: -1 }).lean()
            : await query;

        const filtered = Array.isArray(allMatches) ? allMatches : [];
        const total = filtered.length;
        const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
        const start = (page - 1) * limit;
        const items = filtered.slice(start, start + limit).map(toJson);

        res.json({
          success: true,
          data: {
            items,
            page,
            limit,
            total,
            totalPages,
          },
        });
      } catch (err) {
        next(err);
      }
    },
  );

  router.post(
    '/',
    requireAuth,
    requireRole('RACER', 'ADMIN'),
    validate(submitTextSchema),
    async (req, res, next) => {
      try {
        const { body, mode, difficulty, source } = req.body;
        const created = await TextModel.create({
          body,
          mode,
          difficulty,
          source,
          length: body.length,
          status: 'PENDING',
          submittedBy: req.user.id,
        });

        res.status(201).json({
          success: true,
          data: { text: toJson(created) },
          message: 'Text submitted for admin review',
        });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}

export default createTextsRouter();
