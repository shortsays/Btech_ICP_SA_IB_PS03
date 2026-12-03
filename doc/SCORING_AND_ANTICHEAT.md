# Scoring, Typing Logic & Anti-Cheat

Code locations:
- `shared/typing.js` — pure typing state machine
- `server/src/realtime/typing.js` — batch validation & live WPM calculation
- `server/src/services/scoring.js` — final result & per-key stats calculation
- `server/src/services/keys.js` — malformed keystroke filtering (`cleanKeys`)
- `server/src/services/anticheat.js` — cheat detection (`analyse`, `LIMITS`)
- `server/src/services/results.js` — result persistence & leaderboard ranking
- `loadtest/bot.js` — `400 WPM` cheat demonstration bot

---

## 1. Shared Typing Reducer (`shared/typing.js`)

- `initialState()` returns `{ pos: 0, hasError: false, correct: 0, total: 0 }`.
- `applyKey(state, text, k)` returns a **new** state object without mutating `state`:
  - If `state.pos >= text.length`, further keys are ignored.
  - If `k === 'Backspace'`, clears `hasError = false` (`pos` does not move; `Backspace` is not counted in `correct` or `total`).
  - Non-character modifier/special keys (`k.length !== 1`) are ignored.
  - Every other single-character key increments `total` by `1`.
  - If `!state.hasError && k === text[state.pos]`, advances `pos += 1` and `correct += 1`.
  - Otherwise sets `hasError = true` (cursor stays blocked until `Backspace` is pressed).

---

## 2. Scoring (`server/src/services/scoring.js`)

### `computeResult(text, keys)`
Replays `keys` (`[{ k, t }]`) through `applyKey` until `pos >= text.length` (or end of log):

| Metric | Formula |
|---|---|
| `timeMs` | `t` of the finishing key (or last key if unfinished; `0` if empty) |
| `minutes` | `timeMs / 60000` |
| `typedChars` | `pos + (hasError ? 1 : 0)` |
| `uncorrectedErrors` | `hasError ? 1 : 0` |
| `grossWpm` | `minutes > 0 ? (typedChars / 5) / minutes : 0` |
| `netWpm` | `minutes > 0 ? Math.max(0, grossWpm - uncorrectedErrors / minutes) : 0` |
| `acc` | `total > 0 ? (correct / total) * 100 : 0` |
| `correctTimes` | Array of timestamps `t` for each correct keystroke (used by anti-cheat burst detection) |

**Worked benchmark (verified in `server/tests/scoring.test.js`):**  
`230` characters finished in `40,600 ms` with `239` counted keystrokes (`9` corrected errors, `0` uncorrected errors) yields `netWpm ≈ 67.98` and `acc ≈ 96.23%`.

### `computeKeyStats(text, keys)`
Replays cleaned keys via `cleanKeys(keys)` and records `{ presses, errors }` per expected character in `text` (used for weak-key heatmaps).

---

## 3. Anti-Cheat (`server/src/services/anticheat.js`)

`analyse(keys, result, signals)` evaluates cleaned keystrokes and returns `{ flagged, reasons, score }`.  
A run is flagged when **any Hard flag triggers** OR **`score >= 0.8`** (`LIMITS.FLAG_SCORE`).

| Reason | Classification | Threshold / Rule (`LIMITS`) |
|---|---|---|
| `SPEED_CEILING` | Hard flag | `result.netWpm > 220` OR `> 50` correct keys in any `2000 ms` sliding window (`> 300 WPM` burst) |
| `PASTE` | Hard flag | `> 20` single-char keys with identical timestamp `t`, OR `signals.paste` |
| `LOW_VARIANCE` | Weight `0.6` | `keys.length >= 50` AND inter-key gap `stdDev < 12 ms` |
| `SEQ_GAP` | Weight `0.5` | `signals.seqGap` truthy |
| `BLUR` | Weight `0.4` | `signals.blur` truthy |
| `IMPOSSIBLE_FIRST_KEY` | Weight `0.3` | `keys[0].t < 120 ms` |

---

## 4. Result Persistence & Leaderboard Rules (`server/src/services/results.js`)

- **`saveResult(rawInput)`:**
  - Validates payload with `saveResultSchema` (Zod).
  - Skips guest accounts (`isGuest`, `role === 'GUEST'`, or `userId` starting with `guest_`).
  - Prevents duplicates on `(raceId, userId)`.
  - Saves `flagged` and `isPractice` runs, but **only** recalculates `User.stats` (`races`, `avgWpm`, `bestWpm`, `avgAcc`) when `!flagged && !isPractice && !dnf`.
- **`getLeaderboard(query)`:**
  - Filters out `flagged`, `isPractice`, `dnf`, `isBanned` users, `ADMIN` accounts, and users with fewer than **`10` unflagged lifetime races** (`MIN_LEADERBOARD_RACES = 10`).
  - Supports `period`: `daily` (since `00:00:00 IST` / `Asia/Kolkata`), `weekly` (last 7 IST days), and `all-time`.
  - Ranks by highest `bestNetWpm`, then `acc`, then fastest `timeMs`.

---

## 5. `400 WPM` Cheat Bot (`loadtest/bot.js`)

`loadtest/bot.js` connects to the Socket.io server (`SERVER_URL`, default `http://localhost:5000`), joins via `room:quick { name: 'bot' }`, and on `race:start` emits keystrokes spaced every `30 ms` (`60000 / (400 * 5)` = `400 WPM`).  
This triggers `SPEED_CEILING`, `LOW_VARIANCE`, and `IMPOSSIBLE_FIRST_KEY`, verifying server-side cheat detection end to end.
