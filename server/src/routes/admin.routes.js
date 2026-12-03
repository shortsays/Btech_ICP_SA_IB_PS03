import { Router } from 'express';
import Text from '../models/Text.js';
import User from '../models/User.js';
import { AppError } from '../middlewares/errorHandler.js';
import { validate } from '../middlewares/validate.js';
import { createAuthMiddleware, requireRole } from '../middlewares/auth.js';
import {
  adminBanUserSchema,
  adminTextQuerySchema,
  adminUpdateTextSchema,
  adminUsersQuerySchema,
} from '../validators/admin.validator.js';

function toJson(doc) {
  return typeof doc?.toJSON === 'function' ? doc.toJSON() : doc;
}

function sanitizeUser(doc) {
  if (!doc) return null;
  if (typeof doc.toJSON === 'function') return doc.toJSON();
  const { passwordHash: _ignored, __v: _v, _id, ...rest } = doc;
  return { ...rest, id: String(rest.id || _id) };
}

/**
 * Builds the admin router (`/api/v1/admin`).
 *
 * @param {{ TextModel?: typeof Text, UserModel?: typeof User }} [options]
 * @returns {import('express').Router}
 */
export function createAdminRouter({ TextModel = Text, UserModel = User } = {}) {
  const router = Router();
  const { requireAuth } = createAuthMiddleware({ UserModel });

  router.use(requireAuth, requireRole('ADMIN'));

  router.get('/texts', validate(adminTextQuerySchema, 'query'), async (req, res, next) => {
    try {
      const { status, page, limit } = req.query;
      const filter = status ? { status } : {};

      const query = TextModel.find(filter);
      const rows =
        typeof query?.sort === 'function'
          ? await query.sort({ createdAt: -1 }).lean()
          : await query;

      const list = Array.isArray(rows) ? rows : [];
      const total = list.length;
      const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
      const start = (page - 1) * limit;

      res.json({
        success: true,
        data: {
          items: list.slice(start, start + limit).map(toJson),
          page,
          limit,
          total,
          totalPages,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/texts/:id', validate(adminUpdateTextSchema), async (req, res, next) => {
    try {
      const update = { ...req.body };
      if (update.body !== undefined) {
        update.length = update.body.length;
      }

      const updated = await TextModel.findByIdAndUpdate(
        req.params.id,
        { $set: update },
        { new: true, runValidators: true },
      );

      if (!updated) {
        throw new AppError(404, 'TEXT_NOT_FOUND', 'Text passage not found');
      }

      res.json({
        success: true,
        data: { text: toJson(updated) },
        message: 'Text updated',
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/users', validate(adminUsersQuerySchema, 'query'), async (req, res, next) => {
    try {
      const { search, page, limit } = req.query;
      const filter = search
        ? {
            $or: [
              { username: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } },
              { email: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } },
            ],
          }
        : {};

      const query = UserModel.find(filter);
      const rows =
        typeof query?.sort === 'function'
          ? await query.sort({ createdAt: -1 }).lean()
          : await query;

      const list = Array.isArray(rows) ? rows : [];
      const total = list.length;
      const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
      const start = (page - 1) * limit;

      res.json({
        success: true,
        data: {
          items: list.slice(start, start + limit).map(sanitizeUser),
          page,
          limit,
          total,
          totalPages,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/users/:id', validate(adminBanUserSchema), async (req, res, next) => {
    try {
      if (String(req.params.id) === String(req.user.id) && req.body.isBanned) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Admins cannot ban their own account');
      }

      const updated = await UserModel.findByIdAndUpdate(
        req.params.id,
        { $set: { isBanned: req.body.isBanned } },
        { new: true },
      );

      if (!updated) {
        throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
      }

      res.json({
        success: true,
        data: { user: sanitizeUser(updated) },
        message: req.body.isBanned ? 'User banned' : 'User unbanned',
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

export default createAdminRouter();
