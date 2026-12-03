# TypeRace (PS-03) — Multiplayer Typing Arena

**TypeRace** is a real-time multiplayer typing game built with React (Vite), Node.js, Express, Socket.io and MongoDB. Up to **8 racers** type the same paragraph while the server validates keystrokes, rebuilds progress with a shared pure typing reducer, computes WPM and accuracy, and runs anti-cheat checks.

**Current state:** one playable Quick Race page, plus auth and leaderboard REST endpoints that the UI does not use yet. **Race results are not saved to the database.** See [Known Limitations](#known-limitations).

> **Full Documentation:** See the [`doc/`](./doc/README.md) folder for detailed guides on [Architecture](./doc/ARCHITECTURE.md), [API & Socket Events](./doc/API_AND_EVENTS.md), [Scoring & Anti-Cheat](./doc/SCORING_AND_ANTICHEAT.md), [Data Model & Security](./doc/DATA_MODEL_AND_SECURITY.md), and [Setup & Testing](./doc/SETUP_AND_TESTING.md).

---

## Team & Review Pairing

| Member | Name | Role | Reviews PRs Of |
|---|---|---|---|
| **M1** | **Ankit Saraswat** | Team Leader & Realtime lead | M2 (Rahul Agnihotri) |
| **M2** | **Rahul Agnihotri** | Scoring & anti-cheat | M1 (Ankit Saraswat) |
| **M3** | **Priyanshi Goyal** | Frontend lead | M4 (Ankush) |
| **M4** | **Ankush** | Full-stack | M3 (Priyanshi Goyal) |

---

## Local Setup

### Requirements
- Node.js `20.19+` or `22.12+`
- **MongoDB running before the server starts.** The server connects first and exits if it cannot. The default is a local instance at `mongodb://127.0.0.1:27017/typerace`.

### Server (terminal 1)
```bash
cd server
npm install
cp .env.example .env
npm start
```
The server listens on `http://localhost:5000`. Check it at `http://localhost:5000/api/v1/health`. Use `npm run dev` to restart on file changes.

In `server/.env`, set `JWT_SECRET` to your own long random value and change `MONGO_URI` if your database is elsewhere. The server reads `PORT`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (comma separated allowed origins), `NODE_ENV`, `JWT_EXPIRES_IN` and `GUEST_JWT_EXPIRES_IN`. Never commit `.env`.

### Client (terminal 2)
```bash
cd client
npm install
cp .env.example .env
npm run dev
```
Open `http://localhost:5173`. `VITE_SERVER_URL` in `client/.env` defaults to `http://localhost:5000`. The dev server uses port `5173` only.

To play: enter a nickname and press **Quick Race**. The countdown starts 10 seconds after the first player joins, or as soon as 8 players are in the room. A physical keyboard is needed.

---

## Tests and Cheat Bot

Run the tests (after `npm install` in `server`):
```bash
cd server
npm test
```

Run the 400 WPM cheat bot while the server is running:
```bash
cd server
node ../loadtest/bot.js http://localhost:5000
```
It joins a quick race, types at 400 WPM and prints the result, which should show `"flagged": true`. To race against it, press **Quick Race** in the browser and start the bot within 10 seconds.

Build the client with `npm run build` inside `client`.

---

## Product Goals

These are targets. Not all of them are met.

| Goal | Status |
|---|---|
| Server-computed scoring and anti-cheat from raw keystroke batches | Built; a 400 WPM bot is flagged |
| Flagged runs excluded from leaderboards | Leaderboard code filters them, but race results never reach the database |
| Countdown synced within `±50 ms` using server `startAt` | `startAt` is used; accuracy not measured |
| No input lag at `150+ WPM`, error-stop mode | Error-stop mode built; lag not measured |
| `50` concurrent racers in `7` rooms, `p95` progress latency under `150 ms` | Not tested; there is no load test |

Out of scope: tournament brackets (`TOUR-1`), mobile keyboard racing, and multi-instance server scaling.

---

## Architecture

```text
React Client (Vite) ── Socket.io ─► Room Manager (in memory) ─► Scoring ─► Anti-cheat

REST clients ── HTTP /api/v1 (health, auth, leaderboard) ─► Express ─► MongoDB
```

The two paths are not connected: the client makes no REST calls, and the room manager does not write to MongoDB.

### Key Decisions
- One pure typing reducer in `shared/` is used by both client and server (a wrong key sets `hasError` and locks the cursor until `Backspace`).
- Hot room state lives in memory.
- Quick race players are identified by `socket.id`. JWT is used only by the REST API.
- The server sends `startAt` and `serverNow`; the client corrects its clock with that difference.

### Repository Structure

```text
├── client/
│   ├── public/logo.svg     # TypeRace SVG logo & favicon
│   └── src/
│       ├── components/     # Navbar, RacerRow, TypingArea, UI primitives
│       ├── lib/            # api.js, socket.js, sampleTexts.js, typingEngine.js
│       ├── pages/          # Home, Practice, CreateRoom, Race, Profile, SubmitText, Admin
│       └── styles/         # tokens.css & global.css (Dark Arcade-Clean + animations)
├── server/
│   ├── src/
│   │   ├── realtime/       # M1: room manager, private rooms, countdown, 10 Hz progress, finish flow
│   │   ├── services/       # M2: scoring & anti-cheat analysis
│   │   ├── models/         # M2 / M4: Mongoose schemas
│   │   ├── routes/         # M4: REST endpoints (/api/v1)
│   │   ├── middlewares/    # M4: auth, validation, error handler
│   │   └── validators/     # M4: Zod schemas
│   ├── scripts/seed.js
│   └── tests/
├── shared/                 # Pure typing logic & socket event contracts
├── loadtest/               # 50-racer load test & 400 WPM cheat demo bot
├── doc/                    # Full project documentation
├── SPEC.md
├── PROMPTS.md
└── README.md
```

---

## Role Permissions (planned)

Only Quick Race exists today, and it needs just a nickname. These role rules are not enforced in the game.

| Action | Admin | Racer | Guest |
|---|---|---|---|
| Quick race | No | Yes | Yes |
| Private room | No | Create & join | Join only |
| Start race early | No | Host only | No |
| Practice & ghost races | No | Yes | No |
| Appear on leaderboard | No | Yes (if unflagged & ≥10 races) | No |
| Submit a text | No | Yes | No |
| Approve or disable texts | Yes | No | No |
| Review flags & ban users | Yes | No | No |

---

## Pages & UI Theme (planned routes)

Only one page is built. It covers Quick Race, countdown, typing, progress bars and results, with no URL routes.

| Route | Purpose | Owner |
|---|---|---|
| `/` | Quick Race, Create Room, Practice, mode selector, today's top 5, live count | M3 |
| `/race/:roomId` | Racer cars (CSS transforms), countdown, typing area, live WPM, results, next-race timer | M3 |
| `/room/new` | Mode, max players, invite link copy, host controls | M3, M1 |
| `/practice` | Solo typing, text & mode choice, ghost selector | M3 |
| `/u/:username` | KPIs, WPM & accuracy trend charts, weak-keys heatmap, recent races | M4 |
| `/leaderboard` | Daily, weekly, all-time tabs, mode filter, pinned user rank | M4 |
| `/texts/submit` | Preview & validation (`80–400` chars, standard keyboard characters) | M4 |
| `/admin` | Live rooms, racers online, text queue, flags with keystroke replay, users | M4, M2 |

**Theme tokens (Dark Arcade-Clean):** Background `#0F1115`, Surface `#1A1D24`, Correct `#E8EAF0`, Pending `#5B6170`, Error `#F43F5E`, Accent `#FACC15`. The built page uses these colors, a monospace typing area (about `22–26 px`) and a layout that fits `360 px`. Limiting the text to 3 visible lines is not built.

---

## Realtime Socket Events & REST Endpoints

### Socket Events (built)

| Event | Direction | Payload |
|---|---|---|
| `time:ping` / `time:pong` | Both | `{ t0 }` / `{ t0, serverNow }` (planned 5-ping median sync) |
| `room:quick` / `room:create` | Client → Server | `{ name }` / `{ title, mode, difficulty, maxPlayers, timeLimitSec, finishOnFirst, name }` |
| `room:join` / `room:rename` | Client → Server | `{ roomId, name }` / `{ name }` |
| `room:start` / `room:kick` / `room:leave` | Client → Server | Host controls & leaving |
| `room:rejoin` | Client → Server | `{ roomId }` (within `15 s`, planned) |
| `room:state` | Server → Client | `{ racers, status, startAt, serverNow, timeLimitSec?, finishOnFirst? }` |
| `race:start` | Server → Client | `{ text, startAt }` (revealed only at `startAt`) |
| `race:keys` | Client → Server | `{ keys: [{ k, t }] }` every `200 ms` (max `60` keys/batch) |
| `race:signal` | Client → Server | `{ raceId, type: 'paste' \| 'blur' }` (planned) |
| `race:progress` | Server → Client | `[{ userId, pos, wpm, done }]` at `10 Hz` |
| `race:result` | Server → Client | `[{ userId, name, place, netWpm, acc, timeMs, flagged, reasons }]` |

Planned, not built: `time:ping` / `time:pong`, `room:join`, `room:start`, `room:kick`, `room:leave`, `room:rejoin`, `race:signal`.

### Race State Machine

```text
WAITING ──(10s after the first player, or 8 players)──► COUNTDOWN (5s)
COUNTDOWN ──(startAt reached)─────────────────────────► RUNNING
RUNNING ──(all finished, or 120s after first finisher)─► FINISHED
```

A finished room is not reset. Pressing Quick Race again joins a new waiting room.

### REST API (`/api/v1`)

| Endpoint | Status |
|---|---|
| `GET /health` | Built |
| `POST /auth/register`, `POST /auth/login`, `POST /auth/guest`, `GET /auth/me` | Built, not used by the UI |
| `GET /leaderboard?period=daily\|weekly\|all-time&mode=QUOTE\|CODE\|HINGLISH\|NUMBERS\|all` | Built, not used by the UI; empty because races are not saved |
| `POST /rooms`, `GET /rooms/:code`, `GET /races/:id`, `GET /races/:id/replay/:userId` | Not built |
| `GET /users/:username/stats`, `GET /users/me/weak-keys` | Not built |
| `GET /texts`, `POST /texts` | Not built |
| `/admin/*` | Not built |

---

## Scoring & Anti-Cheat

### Scoring Formulas (Server-Computed)
- `minutes = timeMs / 60000`
- `grossWpm = (typedChars / 5) / minutes` (`typedChars = pos + (hasError ? 1 : 0)`)
- `netWpm = max(0, grossWpm - uncorrectedErrors / minutes)`
- `accuracy = (correctKeystrokes / totalKeystrokes) * 100` (`Backspace` is not counted)

### Anti-Cheat Signals

Details are in [docs/SCORING.md](docs/SCORING.md).

| Signal | Rule | Weight |
|---|---|---|
| `SPEED_CEILING` | `netWpm > 220`, or `> 50` correct keys in any `2 s` window (`> 300 WPM`) | Hard flag |
| `PASTE` | `> 20` characters with identical timestamps (a reported paste signal is supported but never sent) | Hard flag |
| `LOW_VARIANCE` | Inter-key `std-dev < 12 ms` over `50+` keys | `0.6` |
| `SEQ_GAP` | Reported sequence gap (never reported yet) | `0.5` |
| `BLUR` | Reported window blur (never reported yet) | `0.4` |
| `IMPOSSIBLE_FIRST_KEY` | First key under `120 ms` after start | `0.3` |

A run is flagged on any **Hard flag** or when the weighted score is `>= 0.8`. The flag and reasons are shown in the race results. Flagged runs are not stored, and there is no admin review or replay.

---

## Data Model & Security

- **Collections:** only `users` and `results` have models. `results` is not written by races.
- **In place:** `bcrypt` password hashing, JWT with short-lived guest tokens, Zod validation for auth, leaderboard queries and `saveResult`, central error handler, `helmet`, `CORS`, `express-mongo-sanitize`, auth rate limit, and custom validation of keystroke batches.

---

## Running Tests & Building

---

```bash
# Server test suite (68 tests across 11 suites; requires npm install in server/)
cd server && npm install && node --test tests/*.test.js src/realtime/roomManager.test.js

# Client production build
npm --prefix client install && npm --prefix client run build
```

### Implemented Modules & Highlights
- **Realtime (`server/src/realtime/`):** Quick-race matchmaking (max 8, 10s wait), private rooms (`room:create`, `room:join`, `room:start`, `room:rename`, `room:leave`), optional `timeLimitSec` and `finishOnFirst` finish rules, 5s countdown + non-repeating text generator, 60-key batch validation + `applyKey` replay + 10 Hz `race:progress`, and `computeResult`/`analyse`/`saveResult` finish flow.
- **Frontend (`client/`):** Custom SVG logo & favicon, pill navbar with racer chip & responsive drawer, route & micro-interaction animations, Practice Arena with time limits, **New Sentence** non-repeating generator, and ranked Leaderboard.
- **Shared & Services (`shared/typing.js`, `server/src/services/`):** Pure typing state reducer (`initialState`, `applyKey`), server scoring (`computeResult`), anti-cheat (`analyse`), auth/leaderboard routes, and `400 WPM` bot script (`loadtest/bot.js`).

---

## Git Workflow

- One feature/issue per branch (`feature/...`, `chore/...`, `docs/...`).
- Meaningful, atomic commits with clear conventional commit messages (`feat(...)`, `fix(...)`, `test(...)`, `docs(...)`).
- Open Pull Requests into `develop` (then `main`) referencing the GitHub issue (`Closes #<issue-number>`).
- Merge via merge commit after paired reviewer verification; never commit `.env` or secrets.
