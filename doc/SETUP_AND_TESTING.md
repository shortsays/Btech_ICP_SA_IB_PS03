# Setup, Running & Testing Guide

## 1. Prerequisites

- **Node.js:** `v20+` (ES Modules supported natively)
- **npm:** `v10+`
- **MongoDB:** Local MongoDB instance or MongoDB Atlas connection string (needed to run `server/src/index.js`)

---

## 2. Environment Configuration

Copy the `.env.example` files and fill in your local values (never commit `.env` files):

### Server (`server/.env.example` & `server/src/config/env.js`)
| Variable | Default in `env.js` | Description |
|---|---|---|
| `PORT` | `5000` | HTTP & Socket.io server port |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/typerace` | MongoDB connection string |
| `JWT_SECRET` | Dev fallback (override in prod) | Secret for signing/verifying JWTs |
| `JWT_EXPIRES_IN` | `7d` | Registered user token lifetime |
| `GUEST_JWT_EXPIRES_IN` | `2h` | Guest token lifetime |
| `CLIENT_URL` | `http://localhost:5173` | Comma-separated allowed CORS origins |
| `NODE_ENV` | `development` | Runtime environment (`development` \| `production` \| `test`) |

### Client (`client/.env.example`)
| Variable | Example | Description |
|---|---|---|
| `VITE_SERVER_URL` | `http://localhost:5000` | Fallback backend base URL for both REST & Socket.IO |
| `VITE_API_URL` | `http://localhost:5000` | Override backend REST URL (uses `VITE_SERVER_URL` if unset) |
| `VITE_SOCKET_URL` | `http://localhost:5000` | Override backend Socket.IO URL (uses `VITE_SERVER_URL` if unset) |

---

## 3. Install, Run & Deploy

### Backend (`server/`)
```bash
cd server
npm install
cp .env.example .env
npm run dev     # runs: node --watch src/index.js
```

### Frontend (`client/`)
```bash
cd client
npm install
cp .env.example .env
npm run dev     # starts Vite dev server (default http://localhost:5173)
```

### Vercel Frontend Deployment (`vercel.json` & `client/vercel.json`)
- Both root `vercel.json` (builds `client/` into `client/dist`) and `client/vercel.json` (when Root Directory is set to `client`) include SPA `/(.*) -> /index.html` rewrites for React Router.
- Set `VITE_SERVER_URL` in Vercel **Environment Variables** to your deployed backend URL (e.g. Render), and set `CLIENT_URL` on the backend to your Vercel domain for CORS.

### Running the 400 WPM Cheat Bot (`loadtest/bot.js`)
Requires `server/node_modules` (`socket.io-client`) and a running server:
```bash
node loadtest/bot.js http://localhost:5000
```

---

## 4. Automated Tests

### Full Server Test Command (`server/package.json`)
After running `npm install` in `server/`:
```bash
cd server
npm test
# Runs: node --test tests/*.test.js src/realtime/roomManager.test.js
```

### Test Suites Included
| File | Scope | External npm deps required? |
|---|---|---|
| `server/src/realtime/roomManager.test.js` | Quick & private rooms (`room:create`, `room:join`, `room:start`, `room:rename`, `room:leave`), 5s countdown, non-repeating texts, `timeLimitSec`, `finishOnFirst`, 60-key batch validation, 10 Hz progress, finish & DNF timeout | No (Node built-in `node:test`) |
| `server/tests/typing.test.js` | `shared/typing.js` `initialState` & `applyKey` | No |
| `server/tests/scoring.test.js` | `computeResult` WPM, accuracy, edge cases | No |
| `server/tests/keystats.test.js` | `computeKeyStats` per-key tracking | No |
| `server/tests/anticheat.test.js` | `analyse` speed, paste, burst, variance rules | No |
| `server/tests/signals.test.js` | `paste`, `blur`, and `seqGap` signal weights | No |
| `server/tests/malformed.test.js` | `cleanKeys` malformed input filtering | No |
| `server/tests/health.test.js` | `GET /api/v1/health` | Yes (`supertest`, `express`, etc.) |
| `server/tests/auth.test.js` | Register, login, guest, `/me`, rate limits | Yes (`supertest`, `zod`, `bcryptjs`, `jsonwebtoken`, etc.) |
| `server/tests/results.test.js` | `saveResult` validation, duplicate guard, user stats | Yes (`zod`, `mongoose`, etc.) |
| `server/tests/leaderboard.test.js` | IST period cutoffs, min-10 filter, `yourRank` | Yes (`supertest`, `zod`, etc.) |

---

## 5. Git & Pull Request Workflow

1. Create a feature branch from `develop` (or `main`): e.g. `feature/m1-realtime`, `feature/m2-scoring`, `feature/m3-frontend`, `feature/m4-fullstack`.
2. Make small, meaningful commits following conventional commit style (`feat(...)`, `fix(...)`, `test(...)`, `docs(...)`).
3. Run tests before pushing and opening a PR.
4. Reference the GitHub issue (`Closes #<issue-number>`), get paired reviewer approval, and merge with a merge commit (no squash).
5. Never commit `.env` files, secrets, or `node_modules/`.
