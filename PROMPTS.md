# PROMPTS.md — Key AI Prompts Used

## Member 2: typing, scoring and anti-cheat (#3)

Task: build `shared/typing.js` (initialState, applyKey), `computeResult` in `scoring.js`, `analyse` in `anticheat.js`, tests for them, and `loadtest/bot.js` (a 400 WPM cheat bot).

Produced: pure typing logic, WPM/accuracy scoring, four cheat checks with their tests, and a socket.io bot (not yet run against a real server).

## Member 2: scoring improvements (#3)

Task: ignore malformed keystrokes, add `computeKeyStats`, add paste, blur and sequence signals to `analyse`, and write `docs/SCORING.md`.

Produced: input cleaning, per-key error stats, three new anti-cheat signals with tests, and the scoring document.

## Member 4: full-stack (auth, results, leaderboards, texts, profile, admin)

| # | Prompt Summary | Output Produced |
|---|----------------|-----------------|
| 1 | Scaffold shared SPEC.md, .gitignore, server/package.json, .env.example, and Express/Mongo foundation | Repo scaffolding, ES module config, DB connector, error handler, and health route |
| 2 | Implement User model with bcrypt hashing, Zod validators, JWT auth/role middleware, rate limiter, and `/api/v1/auth/*` routes | `User.js`, `auth.validator.js`, `auth.js`, `rateLimiter.js`, `auth.routes.js`, and integration tests |
| 3 | Implement Result model and `saveResult()` service with Zod validation, `(raceId, userId)` duplicate prevention, and stat exclusion for flagged/practice runs | `Result.js`, `results.js`, and unit tests compatible with M1 `roomManager.js` |
| 4 | Implement `GET /api/v1/leaderboard` excluding flagged results with IST midnight cutoffs, min-10 lifetime races rule, and pinned `yourRank` | `leaderboard.validator.js`, `leaderboard.routes.js`, `getLeaderboard()`, and tests |
| 5 | Implement `Text` model, NFC + standard keyboard validation (`80-400` chars), `/api/v1/texts`, `KeyStat` `$inc` persistence via M2 `computeKeyStats`, and `/api/v1/users/*` profile & weak-keys routes | `Text.js`, `KeyStat.js`, `profile.service.js`, `texts.routes.js`, `users.routes.js`, and tests |
| 6 | Implement admin text moderation, user ban/unban, and server/room metrics endpoints (`/api/v1/admin/*`) | `admin.validator.js`, `admin.routes.js`, and role-guarded tests |
| 7 | Create database seed script with 60+ original texts across 4 modes, 8+ demo users, 150+ results, and 2 flagged runs | `server/scripts/seedData.js`, `server/scripts/seed.js`, and seed validation tests |
| 8 | Build client auth context, Zod form validators, LoginPage, RegisterPage, LeaderboardPage, and wire SubmitTextPage, ProfilePage, and AdminPage to `/api/v1/*` | `AuthContext.jsx`, `LoginPage.jsx`, `RegisterPage.jsx`, `LeaderboardPage.jsx`, and full v1 API integration |
