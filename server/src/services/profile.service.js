import User from '../models/User.js';
import Result from '../models/Result.js';
import KeyStat from '../models/KeyStat.js';
import { AppError } from '../middlewares/errorHandler.js';

function roundOne(value) {
  return Math.round(value * 10) / 10;
}

/**
 * Computes per-key error rates for a user from KeyStat documents.
 *
 * @param {string} userId
 * @param {{ KeyStatModel?: typeof KeyStat }} [deps]
 */
export async function getUserWeakKeys(userId, { KeyStatModel = KeyStat } = {}) {
  const query = KeyStatModel.find({ userId: String(userId) });
  const rows = typeof query?.lean === 'function' ? await query.lean() : await query;

  const items = (rows || [])
    .filter((row) => row.presses > 0)
    .map((row) => {
      const errorRate = roundOne((row.errors / row.presses) * 100);
      return {
        key: row.key,
        presses: row.presses,
        errors: row.errors,
        errorRate,
      };
    })
    .sort((a, b) => {
      if (b.errorRate !== a.errorRate) return b.errorRate - a.errorRate;
      return b.errors - a.errors;
    });

  const weakKeysMap = {};
  for (const item of items) {
    if (item.errors > 0) {
      weakKeysMap[item.key.toLowerCase()] = item.errorRate;
    }
  }

  return { items, weakKeysMap };
}

/**
 * Aggregates public profile KPIs, WPM/accuracy trends, weak-key heatmap, and recent races.
 *
 * @param {string} username
 * @param {{ UserModel?: typeof User, ResultModel?: typeof Result, KeyStatModel?: typeof KeyStat }} [deps]
 */
export async function getUserProfileStats(
  username,
  { UserModel = User, ResultModel = Result, KeyStatModel = KeyStat } = {},
) {
  const cleanName = String(username || '').trim();
  if (!cleanName) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Username is required');
  }

  const userQuery = UserModel.findOne({ username: cleanName });
  const user = typeof userQuery?.lean === 'function' ? await userQuery.lean() : await userQuery;
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', `User "${cleanName}" not found`);
  }

  const userId = String(user._id || user.id);
  const resultsQuery = ResultModel.find({ userId });
  const rawResults =
    typeof resultsQuery?.lean === 'function' ? await resultsQuery.lean() : await resultsQuery;

  const sortedDesc = [...(rawResults || [])].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  const unflaggedCompleted = sortedDesc.filter(
    (r) => !r.flagged && !r.isPractice && !r.dnf,
  );
  const racesCompleted = unflaggedCompleted.length;
  const bestWpm =
    racesCompleted > 0 ? roundOne(Math.max(...unflaggedCompleted.map((r) => r.netWpm))) : 0;
  const avgWpm =
    racesCompleted > 0
      ? roundOne(unflaggedCompleted.reduce((sum, r) => sum + r.netWpm, 0) / racesCompleted)
      : 0;
  const avgAccuracy =
    racesCompleted > 0
      ? roundOne(unflaggedCompleted.reduce((sum, r) => sum + r.acc, 0) / racesCompleted)
      : 0;

  const trendSlice = unflaggedCompleted.slice(0, 20).reverse();
  const wpmTrend = trendSlice.map((r) => r.netWpm);
  const accTrend = trendSlice.map((r) => r.acc);

  const { weakKeysMap } = await getUserWeakKeys(userId, { KeyStatModel });

  const recentRaces = sortedDesc.slice(0, 10).map((r) => ({
    id: String(r._id || r.id || r.raceId),
    raceId: r.raceId,
    mode: r.mode,
    place: r.place ?? null,
    netWpm: r.netWpm,
    acc: r.acc,
    timeMs: r.timeMs,
    flagged: Boolean(r.flagged),
    isPractice: Boolean(r.isPractice),
    date: new Date(r.createdAt).toISOString().slice(0, 10),
    createdAt: r.createdAt,
  }));

  return {
    user: {
      id: userId,
      username: user.username,
      role: user.role,
      isBanned: Boolean(user.isBanned),
    },
    stats: {
      avgWpm,
      bestWpm,
      avgAccuracy,
      racesCompleted,
    },
    wpmTrend,
    accTrend,
    weakKeys: weakKeysMap,
    recentRaces,
  };
}
