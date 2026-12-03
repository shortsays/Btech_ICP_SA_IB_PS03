# Architecture & System Design

## High-Level Architecture

```text
┌───────────────────────────┐
│   React Client (Vite)     │
│   client/src/App.jsx      │
│   shared/typing.js        │
└──────┬─────────────┬──────┘
       │ HTTPS       │ WebSocket (Socket.io)
       │ /api/v1     │
       ▼             ▼
┌─────────────┐  ┌──────────────────────────────────┐
│ Express App │  │ Realtime Room Manager (in-memory)│
│ app.js      │  │ server/src/realtime/             │
└──────┬──────┘  └──────────┬───────────────────────┘
       │                    │
       │         ┌──────────▼──────────┐
       │         │ Scoring & Anticheat │
       │         │ scoring.js          │
       │         │ anticheat.js        │
       │         └──────────┬──────────┘
       │                    │
       ▼                    ▼
┌──────────────────────────────────────┐
│ MongoDB / Mongoose Models & Services │
│ User, Result, results.js             │
└──────────────────────────────────────┘
```

### Core Design Decisions
1. **Shared Pure Typing Logic (`shared/typing.js`):** Both client and server run `initialState()` and `applyKey(state, text, k)` so cursor movement and error-stop behavior match identically without trusting client-computed scores.
2. **In-Memory Hot Room State (`server/src/realtime/roomManager.js`):** Active lobbies, countdowns, and 10 Hz progress ticks stay strictly in memory. MongoDB is never written during progress ticks.
3. **Server-Computed Scores Only:** Clients transmit raw `{ k, t }` keystrokes (`race:keys`). The server computes `netWpm`, `grossWpm`, `acc`, `timeMs`, and anti-cheat `flagged`/`reasons`.
4. **Server-Time Countdowns:** Rooms broadcast `startAt` and `serverNow` so clients adjust for clock offset (`offsetRef = state.serverNow - Date.now()`).

---

## Repository Directory Layout

```text
├── client/
│   ├── .env.example
│   ├── index.html              # Includes /logo.svg favicon
│   ├── package.json
│   ├── vercel.json             # SPA rewrites when Root Directory is client/
│   ├── vite.config.js
│   ├── public/
│   │   └── logo.svg            # Dark arcade TypeRace SVG logo
│   └── src/
│       ├── App.jsx             # AppShell with route transitions & socket lifecycle
│       ├── main.jsx
│       ├── components/         # Navbar (pill nav + racer chip), RacerRow (GPU transforms), TypingArea, UI
│       ├── lib/                # api.js, socket.js, sampleTexts.js (non-repeating), typingEngine.js
│       ├── pages/              # HomePage, CreateRoomPage, RacePage, PracticePage, ProfilePage, SubmitTextPage, AdminPage
│       └── styles/             # tokens.css & global.css (animations + 360px responsive)
├── server/
│   ├── .env.example
│   ├── package.json
│   ├── src/
│   │   ├── index.js            # HTTP + Socket.io bootstrap & MongoDB connection
│   │   ├── app.js              # Express app, security middleware, /api/v1 routers
│   │   ├── config/
│   │   │   ├── db.js           # Mongoose connection & status helper
│   │   │   └── env.js          # Environment configuration defaults
│   │   ├── middlewares/
│   │   │   ├── auth.js         # JWT sign/verify, requireAuth, optionalAuth, requireRole
│   │   │   ├── errorHandler.js # AppError, 404 handler, central error formatter
│   │   │   ├── rateLimiter.js  # Auth route rate limiting
│   │   │   └── validate.js     # Zod body/query validation middleware
│   │   ├── models/
│   │   │   ├── Result.js       # Race result schema + indexes
│   │   │   └── User.js         # User schema, bcrypt helpers, stats
│   │   ├── realtime/
│   │   │   ├── index.js        # registerRealtime(io) socket event bindings
│   │   │   ├── roomManager.js  # Quick-race rooms, timers, key replay, 10 Hz progress, finish
│   │   │   ├── roomManager.test.js
│   │   │   ├── sampleTexts.js  # 5 built-in sample paragraphs
│   │   │   └── typing.js       # shared/typing.js adapter, batch validator, live WPM
│   │   ├── routes/
│   │   │   ├── auth.routes.js
│   │   │   ├── health.routes.js
│   │   │   └── leaderboard.routes.js
│   │   ├── services/
│   │   │   ├── anticheat.js    # analyse(keys, result, signals) & LIMITS
│   │   │   ├── keys.js         # cleanKeys(keys)
│   │   │   ├── results.js      # saveResult, recalculateUserStats, getLeaderboard
│   │   │   └── scoring.js      # computeResult(text, keys), computeKeyStats
│   │   └── validators/
│   │       ├── auth.validator.js
│   │       └── leaderboard.validator.js
│   └── tests/                  # Automated server unit & route tests
├── shared/
│   └── typing.js               # Pure initialState() and applyKey(state, text, k)
├── loadtest/
│   └── bot.js                  # 400 WPM Socket.io cheat bot
├── doc/                        # Project documentation (this folder)
├── docs/SCORING.md             # Scoring & anti-cheat technical note
├── vercel.json                 # Root Vercel Vite build & SPA rewrites
├── SPEC.md                     # Shared engineering spec
├── PROMPTS.md                  # AI prompt log
└── README.md
```

---

## Quick-Race State Machine (`server/src/realtime/roomManager.js`)

```text
WAITING ──(room reaches 8 racers OR 10s wait timer expires with 1+ racers)──► COUNTDOWN (5s)
   ▲                                                                              │
   │ (disconnect leaves 0 racers -> timers cleared, room deleted)                 │ (5s timer fires at startAt)
   └──────────────────────────────────────────────────────────────────────────────▼
FINISHED ◄──(all racers done OR 120s after first finisher OR remaining done)── RUNNING
```

### Key Implemented Behaviors
- **Room capacity (`MAX_PLAYERS = 8`):** Up to 8 racers share an open `WAITING` quick room; a 9th racer is placed into a new room (`room-2`, etc.).
- **Private rooms & host controls:** `room:create` generates a 6-character code with configurable `maxPlayers`, optional `timeLimitSec`, and `finishOnFirst`. `room:rename` lets players set/update names after creating or joining a lobby; `room:start` launches the countdown (transfers host on leave).
- **Wait timer (`10,000 ms`):** Starts when the first racer joins a `WAITING` quick room. Starts countdown after 10 seconds for 1 or more waiting racers, or immediately when 8 racers fill the room.
- **Countdown (`5,000 ms`) & non-repeating texts:** Picks an unseen paragraph from `server/src/realtime/sampleTexts.js`, keeps `text` private on the server during `WAITING` and `COUNTDOWN`, and reveals `{ text, startAt }` via `race:start` only when `startAt` is reached.
- **Progress (`100 ms` / `10 Hz`):** Only racers whose state changed (`dirty`) are emitted in `race:progress`; the client converts `pos` to track percentage and animates runners with GPU CSS transforms (`scaleX` / `translateX`).
- **Race completion:** Finishes when every racer finishes, when the 1st racer finishes (if `finishOnFirst: true`), when `timeLimitSec` expires, or `120,000 ms` after the first finisher (unfinished racers receive `place: null`).
- **Practice Arena:** Supports `Quotes`, `Code`, `Hinglish`, and `Numbers` across `Easy`/`Medium`/`Hard` with non-repeating dynamic sentences, optional `timeLimitSec` (`Off`, `30s`, `60s`, `90s`, `120s`), pace ghost, and a ranked Leaderboard shown immediately on completion or timeout.

---

## Current Integration Status vs. Full Specification

| Component | Status in Codebase | Notes |
|---|---|---|
| Quick-race & private rooms, countdown, 10 Hz progress, finish | **Implemented** | `server/src/realtime/` wired in `server/src/index.js` |
| Room rename, `timeLimitSec`, and `finishOnFirst` | **Implemented** | `room:rename`, `room:create` options, `room:start`, `room:leave` |
| Shared typing reducer (`initialState`, `applyKey`) | **Implemented** | `shared/typing.js` used by server; `typingEngine.js` synced on client |
| Scoring (`computeResult`) & Anti-cheat (`analyse`) | **Implemented** | `server/src/services/scoring.js`, `anticheat.js` |
| Auth (`/api/v1/auth/*`), Health, Leaderboard | **Implemented** | `server/src/routes/`, `User`, `Result`, `results.js` |
| Full Frontend UI (Home, Practice + Leaderboard, CreateRoom, Race, Logo, Animations) | **Implemented** | `client/src/` + `vercel.json` SPA deployment config |
| `saveResult` wired into `registerRealtime` | **Pending integration** | `server/src/index.js` currently calls `registerRealtime(io)` without passing `saveResult` |
| `room:rejoin` & `time:ping`/`time:pong` 5-ping clock sync | **Planned (PDF)** | Defined in `SPEC.md` / PDF; not yet wired in `roomManager.js` |
| `race:signal` (`paste`/`blur`) & `seqGap` forwarding | **Pending integration** | Supported in `anticheat.js`; not yet forwarded by `RacePage.jsx` / `roomManager.js` |
| Backend Texts CRUD, Profile Stats/Weak-Keys, Admin Routes | **Planned (PDF)** | Frontend pages scaffolded; backend routes pending |
