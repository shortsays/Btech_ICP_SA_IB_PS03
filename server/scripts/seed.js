import { pathToFileURL } from 'node:url';
import mongoose from 'mongoose';
import { env } from '../src/config/env.js';
import { connectDB } from '../src/config/db.js';
import User from '../src/models/User.js';
import Text from '../src/models/Text.js';
import Result, { TEXT_MODES } from '../src/models/Result.js';
import KeyStat from '../src/models/KeyStat.js';
import { DEMO_USERS, SEED_TEXTS } from './seedData.js';

/**
 * Generates 150+ deterministic race results across today IST, weekly, and older windows,
 * including 2 flagged runs for anti-cheat review demos.
 *
 * @param {Array<{ _id: unknown, username: string, role: string }>} users
 * @param {Array<{ _id: unknown, body: string, mode: string, status: string }>} texts
 * @param {Date} [now]
 */
export function buildSeedResults(users, texts, now = new Date()) {
  const activeTexts = texts.filter((t) => t.status === 'ACTIVE');
  const racers = users.filter((u) => u.role === 'RACER');
  const qualifiedRacers = racers.filter(
    (u) => u.username !== 'NewRacer' && u.username !== 'ArjunBot',
  );
  const newbie = racers.find((u) => u.username === 'NewRacer');
  const bot = racers.find((u) => u.username === 'ArjunBot');

  const results = [];
  let seq = 1;

  // 6 qualified racers x 26 races each = 156 unflagged races across all 4 modes & timeframes
  for (let rIdx = 0; rIdx < qualifiedRacers.length; rIdx += 1) {
    const racer = qualifiedRacers[rIdx];
    const baseSpeed = 98 - rIdx * 6;

    for (let i = 0; i < 26; i += 1) {
      const mode = TEXT_MODES[i % TEXT_MODES.length];
      const modeTexts = activeTexts.filter((t) => t.mode === mode);
      const picked = modeTexts[i % modeTexts.length] || activeTexts[0];

      // Spread across today (first 8), this week (next 8), and older (last 10)
      const hoursAgo = i < 8 ? (i % 4) + 1 : i < 16 ? 36 + i * 6 : 240 + i * 12;
      const createdAt = new Date(now.getTime() - hoursAgo * 60 * 60 * 1000);
      const netWpm = Math.round((baseSpeed + ((i * 7 + rIdx * 3) % 19) - 6) * 10) / 10;
      const acc = Math.round((93.5 + ((i + rIdx) % 6) * 1.1) * 10) / 10;
      const timeMs = Math.max(12000, Math.round((picked.body.length / 5 / (netWpm / 60)) * 1000));

      results.push({
        raceId: `seed-race-${seq++}`,
        roomId: `seed-room-${(i % 4) + 1}`,
        textId: picked._id || null,
        text: picked.body,
        userId: String(racer._id),
        name: racer.username,
        mode,
        place: (i % 3) + 1,
        netWpm,
        grossWpm: Math.round((netWpm + 2.1) * 10) / 10,
        acc: Math.min(99.8, acc),
        timeMs,
        done: true,
        dnf: false,
        flagged: false,
        reasons: [],
        isPractice: false,
        createdAt,
      });
    }
  }

  // NewRacer has 6 races (< 10 lifetime rule, so excluded from leaderboard until 10)
  if (newbie) {
    for (let i = 0; i < 6; i += 1) {
      const picked = activeTexts[i % activeTexts.length];
      results.push({
        raceId: `seed-race-${seq++}`,
        roomId: 'seed-room-newbie',
        textId: picked._id || null,
        text: picked.body,
        userId: String(newbie._id),
        name: newbie.username,
        mode: picked.mode,
        place: 2,
        netWpm: 62 + i * 2,
        grossWpm: 65 + i * 2,
        acc: 94.5,
        timeMs: 32000,
        done: true,
        dnf: false,
        flagged: false,
        reasons: [],
        isPractice: false,
        createdAt: new Date(now.getTime() - (i + 1) * 3600 * 1000),
      });
    }
  }

  // 2 open flagged runs for ArjunBot (excluded from leaderboards & user stats)
  if (bot) {
    const sample = activeTexts[0];
    results.push(
      {
        raceId: `seed-race-${seq++}`,
        roomId: 'seed-room-flag-1',
        textId: sample._id || null,
        text: sample.body,
        userId: String(bot._id),
        name: bot.username,
        mode: 'QUOTE',
        place: 1,
        netWpm: 382.4,
        grossWpm: 382.4,
        acc: 100,
        timeMs: 3400,
        done: true,
        dnf: false,
        flagged: true,
        reasons: ['SPEED_CEILING', 'LOW_VARIANCE'],
        isPractice: false,
        createdAt: new Date(now.getTime() - 2 * 3600 * 1000),
      },
      {
        raceId: `seed-race-${seq++}`,
        roomId: 'seed-room-flag-2',
        textId: sample._id || null,
        text: sample.body,
        userId: String(bot._id),
        name: bot.username,
        mode: 'CODE',
        place: 1,
        netWpm: 295.0,
        grossWpm: 295.0,
        acc: 99.5,
        timeMs: 4900,
        done: true,
        dnf: false,
        flagged: true,
        reasons: ['PASTE', 'IMPOSSIBLE_FIRST_KEY'],
        isPractice: false,
        createdAt: new Date(now.getTime() - 5 * 3600 * 1000),
      },
    );
  }

  return results;
}

export function buildSeedKeyStats(users) {
  const keys = ['e', 't', 'a', 'o', 's', 'r', 'q', 'z', 'x', 'p', 'k', 'm'];
  const rows = [];
  for (const user of users.filter((u) => u.role === 'RACER')) {
    keys.forEach((key, idx) => {
      const presses = 40 + idx * 7;
      const errors = idx % 3 === 0 ? 7 : idx % 2 === 0 ? 3 : 1;
      rows.push({ userId: String(user._id), key, presses, errors });
    });
  }
  return rows;
}

export async function seedDatabase() {
  await connectDB(env.mongoUri);

  await Promise.all([
    User.deleteMany({}),
    Text.deleteMany({}),
    Result.deleteMany({}),
    KeyStat.deleteMany({}),
  ]);

  const userDocs = await Promise.all(
    DEMO_USERS.map(async (u) => ({
      username: u.username,
      email: u.email,
      passwordHash: await User.hashPassword(u.password),
      role: u.role,
      isBanned: u.isBanned,
    })),
  );
  const createdUsers = await User.insertMany(userDocs);

  const createdTexts = await Text.insertMany(
    SEED_TEXTS.map((t) => ({
      ...t,
      length: t.body.length,
      submittedBy: String(createdUsers[1]._id),
    })),
  );

  const resultDocs = buildSeedResults(createdUsers, createdTexts);
  await Result.insertMany(resultDocs);

  const keyStatDocs = buildSeedKeyStats(createdUsers);
  await KeyStat.insertMany(keyStatDocs);

  // Sync User.stats from unflagged seeded results
  for (const user of createdUsers) {
    const uid = String(user._id);
    const mine = resultDocs.filter((r) => r.userId === uid && !r.flagged && !r.isPractice && !r.dnf);
    if (mine.length > 0) {
      const bestWpm = Math.round(Math.max(...mine.map((r) => r.netWpm)) * 10) / 10;
      const avgWpm = Math.round((mine.reduce((s, r) => s + r.netWpm, 0) / mine.length) * 10) / 10;
      const avgAcc = Math.round((mine.reduce((s, r) => s + r.acc, 0) / mine.length) * 10) / 10;
      await User.findByIdAndUpdate(user._id, {
        $set: { stats: { races: mine.length, bestWpm, avgWpm, avgAcc } },
      });
    }
  }

  console.log(
    `Seeded ${createdUsers.length} users, ${createdTexts.length} texts, ${resultDocs.length} results, and ${keyStatDocs.length} keystats.`,
  );
  await mongoose.disconnect();
}

const isEntrypoint =
  process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;

if (isEntrypoint) {
  seedDatabase().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}
