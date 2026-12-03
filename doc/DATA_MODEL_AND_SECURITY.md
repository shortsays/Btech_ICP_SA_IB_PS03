# Data Model & Security

## 1. Implemented Mongoose Models

### `User` (`server/src/models/User.js`)
| Field | Type & Constraints |
|---|---|
| `username` | `String`, required, unique, trimmed, `3–24` chars, regex `/^[a-zA-Z0-9_-]+$/` |
| `email` | `String`, required, unique, lowercase, trimmed, email format |
| `passwordHash` | `String`, required, `select: false` (excluded by default & stripped in `toJSON`) |
| `role` | `String`, enum `['RACER', 'ADMIN']`, default `'RACER'` |
| `isBanned` | `Boolean`, default `false` |
| `settings` | `{ theme: String ('arcade-clean'), sound: Boolean (true) }` |
| `stats` | `{ races: Number, avgWpm: Number, bestWpm: Number, avgAcc: Number }` |
| `timestamps` | `createdAt`, `updatedAt` |

Static/instance methods: `User.hashPassword(plain)` (`bcryptjs`, 10 salt rounds), `user.comparePassword(plain)`.

### `Result` (`server/src/models/Result.js`)
| Field | Type & Constraints |
|---|---|
| `raceId` | `String`, required, trimmed |
| `roomId` | `String`, default `null` |
| `textId` | `ObjectId` ref `'Text'`, default `null` |
| `text` | `String`, default `null` |
| `userId` | `String`, required, trimmed |
| `name` | `String`, required, max `40` chars |
| `mode` | `String`, enum `['QUOTE', 'CODE', 'HINGLISH', 'NUMBERS']`, default `'QUOTE'` |
| `place` | `Number`, min `1`, default `null` (`null` for DNF) |
| `netWpm`, `grossWpm` | `Number`, min `0` |
| `acc` | `Number`, `0–100` |
| `timeMs` | `Number`, min `0` |
| `done`, `dnf`, `flagged`, `isPractice` | `Boolean` |
| `reasons` | `[String]` |
| `createdAt` | `Date`, default `Date.now` |

**Indexes on `Result`:**
- `{ raceId: 1, userId: 1 }` (`unique: true` — duplicate save protection)
- `{ mode: 1, createdAt: -1, netWpm: -1 }` (leaderboard queries)
- `{ userId: 1, createdAt: -1 }` (user stats & race history)

---

## 2. Planned Collections (from Team Brief / PDF)

Additional collections designed in the project brief for upcoming milestones:
- `texts` (`body`, `mode`, `source`, `length`, `difficulty`, `status: PENDING|ACTIVE|DISABLED`, `submittedBy`, `timesRaced`, `topRun`; index `mode + status`)
- `rooms` (`code`, `type`, `hostId`, `mode`, `maxPlayers`, `status`, `currentRaceId`; unique `code`, live state in memory)
- `races` (`roomId`, `textId`, `startAt`, `endedAt`, `participants[]`; index `participants.userId + startAt`)
- `keystrokes` (`raceId`, `userId`, `keys`, `checksum`, `expiresAt`; 30-day TTL except personal bests & open flags)
- `personalbests` (`userId`, `textId`, `netWpm`, `raceId`; unique `userId + textId`)
- `keystats` (`userId`, `key`, `presses`, `errors`; updated with `$inc`)
- `flags` (`raceId`, `userId`, `reasons`, `scores`, `status: OPEN|CONFIRMED|DISMISSED`, `reviewedBy`; index `status`)

---

## 3. Security & Middleware (`server/src/middlewares/` & `app.js`)

| Layer | Implementation | Purpose |
|---|---|---|
| HTTP headers | `helmet()` | Sets secure HTTP response headers |
| CORS | `cors({ origin, credentials: true })` | Allows only origins listed in `CLIENT_URL` |
| Body limit | `express.json({ limit: '100kb' })` | Bounds JSON payload size |
| NoSQL injection guard | `express-mongo-sanitize()` | Strips `$` and `.` operator keys from input |
| Auth rate limiting | `createAuthRateLimiter` (`express-rate-limit`) | Protects `/api/v1/auth/register`, `/login`, `/guest` |
| Input validation | `validate(schema, target)` (`zod`) | Rejects malformed body/query payloads with `400 VALIDATION_ERROR` |
| JWT auth & roles | `createAuthMiddleware`, `requireRole` | Verifies Bearer JWT, rejects banned users (`403 ACCOUNT_BANNED`), checks `GUEST`/`RACER`/`ADMIN` |
| Central error handler | `errorHandler`, `notFoundHandler` | Maps `AppError`, `ZodError`, Mongo `11000`, `CastError`, and JWT errors without leaking stack traces |
| Realtime input checks | `validateKeyBatch` (`server/src/realtime/typing.js`) | Enforces max `60` keys/batch, valid key names, and non-decreasing timestamps within server elapsed window |
