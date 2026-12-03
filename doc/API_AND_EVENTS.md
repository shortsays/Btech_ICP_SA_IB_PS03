# API & Realtime Socket Reference

## 1. REST API (`/api/v1`)

All REST endpoints are mounted under `/api/v1` in `server/src/app.js`.

### Standard Response Envelopes

**Success:**
```json
{
  "success": true,
  "data": {},
  "message": "Optional message"
}
```

**Error (`server/src/middlewares/errorHandler.js`):**
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": [{ "field": "email", "message": "Please provide a valid email address" }]
  }
}
```

---

### Implemented Endpoints

#### Health
| Method & Path | Access | Description |
|---|---|---|
| `GET /api/v1/health` | Public | Returns `{ status: "ok", db: getDbStatus(), timestamp }` |

#### Authentication (`server/src/routes/auth.routes.js`)
Rate-limited via `createAuthRateLimiter`.

| Method & Path | Access | Request Body (Zod) | Response `200`/`201` Data |
|---|---|---|---|
| `POST /api/v1/auth/register` | Public | `{ username (3–24, [a-zA-Z0-9_-]), email, password (6–100) }` | `{ user, accessToken }` (`role: "RACER"`) |
| `POST /api/v1/auth/login` | Public | `{ email, password }` | `{ user, accessToken }` (rejects banned accounts with `403 ACCOUNT_BANNED`) |
| `POST /api/v1/auth/guest` | Public | `{ nickname (2–20, [a-zA-Z0-9 _-]) }` | `{ user: { id: "guest_<uuid8>", username, role: "GUEST" }, accessToken }` |
| `GET /api/v1/auth/me` | Signed in (`Bearer` JWT) | — | `{ user }` |

#### Leaderboard (`server/src/routes/leaderboard.routes.js`)
| Method & Path | Access | Query Parameters | Notes |
|---|---|---|---|
| `GET /api/v1/leaderboard` | Public (`optionalAuth`) | `period=daily\|weekly\|all-time` (default `daily`), `mode=all\|QUOTE\|CODE\|HINGLISH\|NUMBERS` (default `all`), `page>=1` (default `1`), `limit` `1..100` (default `20`) | Excludes flagged, practice, DNF, banned, admin, and users with `< 10` unflagged lifetime races. `daily` resets at `00:00 IST`. Includes `yourRank` when signed in as `RACER`. |

#### Texts (`server/src/routes/texts.routes.js`)
| Method & Path | Access | Payload / Query | Notes |
|---|---|---|---|
| `GET /api/v1/texts` | Public / Signed in | `?mode=&difficulty=&search=&page=&limit=` | Lists `ACTIVE` passages with pagination. |
| `POST /api/v1/texts` | `RACER`, `ADMIN` | `{ body (80-400 NFC standard keyboard chars), mode, difficulty, source? }` | Creates a `PENDING` passage for admin review. |

#### Users & Profile (`server/src/routes/users.routes.js`)
| Method & Path | Access | Description |
|---|---|---|
| `GET /api/v1/users/:username/stats` | Public | Returns KPIs (`avgWpm`, `bestWpm`, `avgAccuracy`, `racesCompleted`), chronological `wpmTrend`/`accTrend`, `weakKeys` error rates, and `recentRaces`. |
| `GET /api/v1/users/me/weak-keys` | `RACER`, `ADMIN` | Returns per-key `presses`, `errors`, and `errorRate` sorted weakest first. |

#### Admin (`server/src/routes/admin.routes.js`)
| Method & Path | Access | Description |
|---|---|---|
| `GET /api/v1/admin/texts` | `ADMIN` | Lists passages filterable by `status=PENDING\|ACTIVE\|DISABLED\|all`. |
| `PATCH /api/v1/admin/texts/:id` | `ADMIN` | Approves (`ACTIVE`), disables (`DISABLED`), or edits a text passage. |
| `GET /api/v1/admin/users` | `ADMIN` | Lists users with `?search=&page=&limit=`. |
| `PATCH /api/v1/admin/users/:id` | `ADMIN` | Bans or unbans a user (`{ isBanned: boolean }`). |
| `GET /api/v1/admin/metrics` | `ADMIN` | Returns user, text, result, flagged run counts, and live room summary. |

### Seed Demo Credentials (`cd server && npm run seed`)
- **Admin:** `admin@demo.com` / `Admin@123`
- **Racer:** `neha@demo.com` / `Racer@123`

---

### Planned Endpoints (Remaining Non-M4 Milestones)
Not yet implemented in `server/src/routes/`:
- `POST /api/v1/rooms`, `GET /api/v1/rooms/:code`
- `GET /api/v1/races/:id`, `GET /api/v1/races/:id/replay/:userId`
- `GET/PATCH /api/v1/admin/flags`

---

## 2. Socket.io Realtime Contract

Implemented in `server/src/realtime/index.js` and `server/src/realtime/roomManager.js`.  
Currently, `userId` equals `socket.id`.

### Implemented Client → Server Events

| Event | Payload | Validation & Behavior |
|---|---|---|
| `room:quick` | `{ name?: string }` | Sanitizes `name` (trimmed, max 24 chars, fallback `"Racer"`). Leaves any prior room, joins an open `WAITING` quick room (max 8 players) or creates a new one, starts 10s wait timer (or immediate `COUNTDOWN` at 8 players), broadcasts `room:state`. |
| `room:create` | `{ name?, maxPlayers?, timeLimitSec?, finishOnFirst? }`, `(ack)` | Creates a private 6-character room (`WAITING`) hosted by `socket.id` with optional `timeLimitSec` (`<= 600s`) and `finishOnFirst` flag. Invokes `ack({ roomId, racers, timeLimitSec, finishOnFirst })`. |
| `room:join` | `{ roomId: string, name?: string }`, `(ack)` | Joins (or re-syncs if already present) a private room by 6-char code and broadcasts/emits `room:state`. |
| `room:start` | `{ roomId?: string }` | Host starts the 5s countdown on a `WAITING` private room and broadcasts `room:state` (`COUNTDOWN`). |
| `room:rename` | `{ name: string }` | Updates the racer's display name while the room is `WAITING` or `COUNTDOWN` and broadcasts updated `room:state`. |
| `room:leave` | — | Leaves the current room, transfers private room host if needed, and broadcasts updated `room:state`. |
| `race:keys` | `{ keys: Array<{ k: string, t: number }> }` | Accepted only while room is `RUNNING` and racer is not `done`. Validates `1..60` keys per batch, `k` is `"Backspace"` or printable single character, `t >= 0` is finite, monotonic (`t >= lastKeyT`), and `<= elapsedMs + 2000`. Replays keys through `applyKey`. |
| `disconnect` | — | Removes racer from room, transfers host if needed, broadcasts updated `room:state`, deletes room & clears timers if empty, or finishes race if remaining racers are `done`. |

### Implemented Server → Client Events

| Event | Payload | When Emitted |
|---|---|---|
| `room:state` | `{ racers: [{ userId, name }], status: "WAITING"\|"COUNTDOWN"\|"RUNNING"\|"FINISHED", startAt: number\|null, serverNow: number, timeLimitSec?: number, finishOnFirst?: boolean }` | On join, create, rename, leave, countdown start, race start, and race finish. Never includes paragraph `text`. |
| `race:start` | `{ text: string, startAt: number }` | Emitted once when the 5s countdown finishes and `status` enters `RUNNING`. |
| `race:progress` | `Array<{ userId, pos, wpm, done }>` | Broadcast every `100 ms` (`10 Hz`) while `RUNNING` for racers whose state changed since the previous tick. |
| `race:result` | `Array<{ userId, name, place: number\|null, netWpm, acc, timeMs, flagged, reasons }>` | Emitted when all racers finish, when 1st finishes (`finishOnFirst: true`), when `timeLimitSec` expires, or `120 s` after the first finisher. Finishers receive `place` `1..N`; DNF racers receive `place: null`. |

### Planned Socket Events (from `SPEC.md` & Team Brief)
Defined in `SPEC.md` for future milestones (not yet wired in `server/src/realtime/`):
- `time:ping` / `time:pong` (`{ t0 }` / `{ t0, serverNow }` for 5-ping median clock sync)
- `room:kick`, `room:rejoin` (`{ roomId }` within `15 s`)
- `race:signal` (`{ raceId, type: "paste" | "blur" }`)
