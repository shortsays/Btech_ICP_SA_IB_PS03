# TypeRace (PS-03) Documentation

Welcome to the documentation hub for **TypeRace (PS-03) — Multiplayer Typing Arena**, a full-stack real-time typing race application built with **React (Vite) + Node.js/Express + Socket.io + MongoDB** (ES Modules).

## Documentation Index

| Document | Contents |
|---|---|
| [ARCHITECTURE.md](./ARCHITECTURE.md) | System architecture, repository layout, core design decisions, race state machine, and current integration status |
| [API_AND_EVENTS.md](./API_AND_EVENTS.md) | REST endpoints (`/api/v1`), response envelopes, Socket.io events, and payload schemas |
| [SCORING_AND_ANTICHEAT.md](./SCORING_AND_ANTICHEAT.md) | Pure typing reducer (`shared/typing.js`), WPM/accuracy formulas, per-key stats, anti-cheat rules, and `400 WPM` cheat bot |
| [DATA_MODEL_AND_SECURITY.md](./DATA_MODEL_AND_SECURITY.md) | MongoDB / Mongoose schemas, indexes, security middleware, validation, and error handling |
| [SETUP_AND_TESTING.md](./SETUP_AND_TESTING.md) | Environment setup, running client/server locally, test suites, and Git/PR workflow |

---

## Team Roster & Review Pairing

| Member | Name | Role | Reviews PRs Of |
|---|---|---|---|
| **M1** | **Ankit Saraswat** | Team Leader & Realtime lead | M2 (Rahul Agnihotri) |
| **M2** | **Rahul Agnihotri** | Scoring & anti-cheat | M1 (Ankit Saraswat) |
| **M3** | **Priyanshi Goyal** | Frontend lead | M4 (Ankush) |
| **M4** | **Ankush** | Full-stack | M3 (Priyanshi Goyal) |

---

## Project Goals & Scope

- **Synced countdown:** Within `±50 ms` across client screens using server-anchored `startAt` and `serverNow`.
- **Responsive typing:** Zero visible input lag at `150+ WPM` using local reducer feedback paired with `200 ms` server batches.
- **Server authority & anti-cheat:** The server replays all keystrokes and computes WPM, accuracy, progress, and cheat flags (`400 WPM` bots are flagged and excluded from leaderboards and stats).
- **Scale target:** `50` concurrent racers across `7` rooms with `p95` progress latency under `150 ms`.
- **Out of scope:** Tournament brackets (`TOUR-1`), mobile keyboard racing, and multi-instance server horizontal scaling.

---

## Related Root Files

- [README.md](../README.md) — Top-level repository overview.
- [SPEC.md](../SPEC.md) — Shared engineering specification agreed across the team.
- [PROMPTS.md](../PROMPTS.md) — Log of key AI prompts and outputs produced.
- [docs/SCORING.md](../docs/SCORING.md) — Scoring & anti-cheat notes authored alongside `server/src/services/`.
