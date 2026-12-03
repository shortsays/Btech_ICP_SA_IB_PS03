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
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx             # Lobby, countdown, typing arena, 10 Hz progress bars, results table
│       ├── main.jsx
│       └── style.css           # Dark arcade-clean theme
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
- **Room capacity (`MAX_PLAYERS = 8`):** Up to 8 racers share an open `WAITING` room; a 9th racer is placed into a new room (`room-2`, etc.).
- **Wait timer (`10,000 ms`):** Starts when the first racer joins a `WAITING` room. Starts countdown after 10 seconds for 1 or more waiting racers, or immediately when 8 racers fill the room.
- **Countdown (`5,000 ms`):** Picks a paragraph from `sampleTexts.js`, keeps `text` private on the server during `WAITING` and `COUNTDOWN`, and reveals `{ text, startAt }` via `race:start` only when `startAt` is reached.
- **Progress (`100 ms` / `10 Hz`):** Only racers whose state changed (`dirty`) are emitted in `race:progress`.
- **Race completion:** Finishes immediately when every racer in the room finishes (or when remaining connected racers are all finished after a disconnect), or `120,000 ms` after the first finisher (unfinished racers receive `place: null`).

---

## Current Integration Status vs. Full Specification

| Component | Status in Codebase | Notes |
|---|---|---|
| Quick-race rooms, countdown, 10 Hz progress, finish | **Implemented** | `server/src/realtime/` wired in `server/src/index.js` |
| Shared typing reducer (`initialState`, `applyKey`) | **Implemented** | `shared/typing.js` used by both `client/src/App.jsx` and `server/src/realtime/` |
| Scoring (`computeResult`) & Anti-cheat (`analyse`) | **Implemented** | `server/src/services/scoring.js`, `anticheat.js` |
| Auth (`/api/v1/auth/*`), Health, Leaderboard | **Implemented** | `server/src/routes/`, `User`, `Result`, `results.js` |
| Basic Quick-Race Frontend UI | **Implemented** | `client/src/App.jsx` |
| `saveResult` wired into `registerRealtime` | **Pending integration** | `server/src/index.js` currently calls `registerRealtime(io)` without passing `saveResult` |
| Private rooms, `room:rejoin`, `time:ping`/`time:pong` clock sync | **Planned (PDF)** | Defined in `SPEC.md` / PDF; not yet wired in `roomManager.js` |
| `race:signal` (`paste`/`blur`) & `seqGap` forwarding | **Pending integration** | Supported in `anticheat.js`; not yet sent by `App.jsx` or passed by `roomManager.js` |
| Texts CRUD, Profile Stats/Weak-Keys, Admin Routes & Pages | **Planned (PDF)** | Defined in `SPEC.md`; routes/pages not added yet |
