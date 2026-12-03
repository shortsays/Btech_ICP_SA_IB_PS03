export const TEXT_MODES = ['Quotes', 'Code', 'Hinglish', 'Numbers'];
export const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

export const SAMPLE_TEXTS = {
  Quotes: {
    Easy: [
      'Speed comes from rhythm, not panic. Keep your eyes two words ahead and let your fingers stay relaxed.',
      'Small daily drills beat rare marathons. Focus on clean keystrokes first and raw speed will follow.',
      'Stay calm on the home row, breathe steadily, and let accuracy guide every single word you type.',
      'Good typing feels like music: smooth spacing, even timing, and zero tension in your wrists.',
      'Look at the upcoming word rather than your hands and watch your mistake rate drop fast.',
      'Steady pacing across an entire paragraph always beats a frantic sprint followed by errors.',
    ],
    Medium: [
      'Precision under pressure separates great typists from fast guessers. Every clean keystroke builds momentum you can trust.',
      'Consistency is forged when you refuse to rush through mistakes and instead train your fingers to land cleanly.',
      'Reading a few characters ahead gives your brain time to plan transitions before your fingers even reach the next word.',
      'True speed is calm efficiency: fewer backspaces, steady cadence, and effortless focus from start to finish.',
      'Every time you pause to reset your posture and relax your shoulders, your fingers recover lost rhythm immediately.',
      'Great typists treat accuracy as the foundation of velocity rather than an obstacle slowing them down.',
    ],
    Hard: [
      'Discipline in small mechanics - posture, cadence, and immediate error correction - turns deliberate practice into effortless speed.',
      'Championship typists rarely think in single letters; they recognize whole syllables, punctuation patterns, and rhythmic bursts.',
      'When fatigue sets in near the final line, deliberate precision saves more seconds than reckless bursts ever could.',
      'Mastery requires auditing every weak key, smoothing awkward finger stretches, and trusting muscle memory under a ticking clock.',
      'High-speed typing demands split-second coordination: your eyes scan ahead while muscle memory resolves common letter pairs automatically.',
      'Eliminating hesitation between words and punctuation marks unlocks far greater gains than forcing single-key peak velocity.',
    ],
  },
  Code: {
    Easy: [
      'const racers = rooms.filter((room) => room.status === "waiting");',
      'const avgWpm = Math.round(totalWpm / Math.max(1, finishedCount));',
      'export function formatTime(ms) { return `${(ms / 1000).toFixed(1)}s`; }',
      'const socketUrl = import.meta.env.VITE_SERVER_URL || "http://localhost:5000";',
      'const activeUsers = players.filter((player) => !player.isBanned);',
      'const clamped = Math.max(0, Math.min(100, Number(progress) || 0));',
    ],
    Medium: [
      'function flushKeys(buffer, socket) { if (buffer.length > 0) socket.emit("race:keys", { keys: buffer.splice(0) }); }',
      'const ranked = [...results].sort((a, b) => b.netWpm - a.netWpm || b.acc - a.acc);',
      'router.get("/health", (_req, res) => res.json({ success: true, status: "ok" }));',
      'useEffect(() => { const id = setInterval(tick, 100); return () => clearInterval(id); }, [phase]);',
      'export const isReady = (room) => room.status === "WAITING" && room.racers.length >= 2;',
      'const cleanedName = rawName.trim().slice(0, 24) || "Guest";',
    ],
    Hard: [
      'export const netWpm = (chars, errors, ms) => Math.max(0, Math.round(((chars / 5) - errors) / (ms / 60000)));',
      'const hasBurst = times.some((t, i) => i >= 50 && t - times[i - 50] <= 2000);',
      'await Promise.allSettled(records.map((entry) => saveResult({ ...entry, raceId: `${room.id}:${startedAt}` })));',
      'const validated = keys.filter((k) => typeof k?.k === "string" && Number.isFinite(k?.t) && k.t >= 0);',
      'const medianOffset = offsets.slice().sort((a, b) => a - b)[Math.floor(offsets.length / 2)];',
      'res.status(201).json({ success: true, data: { user: publicUser, accessToken } });',
    ],
  },
  Hinglish: {
    Easy: [
      'Aaj ki race mein speed aur accuracy dono maintain karni hai, bilkul panic mat karna.',
      'Dheere shuru karo par har key bilkul sahi dabao, speed apne aap upar jaayegi.',
      'Roz thodi practice karne se typing flow bahut smooth aur fast ho jaata hai.',
      'Screen pe focus rakho aur keyboard ko dekhe bina type karne ki aadat banao.',
      'Pehle sahi word likhne pe dhyan do, phir har din apna best WPM todte jaao.',
      'Haath relax rakho aur chhote chhote sprints mein apni accuracy strong banao.',
    ],
    Medium: [
      'Bhai keyboard pe haath set rakho, ek galat key bhi poori rhythm tod deti hai jab finish line paas ho.',
      'Agar galti ho jaaye toh turant Backspace dabao aur bina ruke agle word pe focus shift kar lo.',
      'Subah aur shaam paanch minute code aur quotes type karne se accuracy ninety-eight percent cross karti hai.',
      'Doston ke saath private room bana ke race lagao, timer ke saath asli maza tabhi aata hai.',
      'Har naye paragraph mein pehle do lines clean likhne se confidence aur speed dono double ho jaati hain.',
      'Jab timer chal raha ho toh ghabrana mat, bas ek consistent pace pakad ke aage badhte raho.',
    ],
    Hard: [
      'Practice mode mein rozana dus minute code aur quotes type karne se WPM aur focus dono next level pahunch jaate hain.',
      'Jab countdown zero pe aaye toh pehle teen words bilkul clean likho, uske baad pace khud hi rocket ban jaati hai.',
      'Anti-cheat system server pe har keystroke ka gap check karta hai, isliye genuine rhythm hi leaderboard pe tikta hai.',
      'Har race ke baad apni weak keys check karke unpe alag se drill karna sabse smart tareeka hai improve karne ka.',
      'Fast typist wahi banta hai jo brackets, numbers aur punctuation pe bina ruke smoothly finger shift kar leta hai.',
      'Agar ek line mein do baar galti ho jaaye toh turant pace thoda control karo aur flow wapas build karo.',
    ],
  },
  Numbers: {
    Easy: [
      'Room 402 starts in 15 seconds with 6 racers and 250 characters.',
      'Port 5000 serves the API while port 5173 runs the Vite client.',
      'Round 12 finished in 38 seconds with 96 percent accuracy and 72 WPM.',
      'Target pace is 85 WPM across 40 words in under 30 seconds.',
      'Lobby 108 holds 8 seats with a 5 second countdown timer.',
      'Practice drill 24 runs for 60 seconds with 120 words ready.',
    ],
    Medium: [
      'Round #18: 94.6% accuracy at 112 WPM over 1850 ms splits across ports 3000 and 5173.',
      'Telemetry log 2026-12: 8 racers synced within 45 ms, 10 Hz progress, 60 keys per batch.',
      'Server check #09: 230 chars, 239 keystrokes, 40.6s elapsed equals 68 net WPM and 96.2%.',
      'Match #741: 120s max window, 5s countdown, 10s lobby wait, 0 dropped packets.',
      'Build v2.4: 68 tests passing in 1.65s across 11 suites with 0 errors.',
      'Session #305: 4 racers reached 100% completion between 28.4s and 49.1s.',
    ],
    Hard: [
      'Batch ID 794-208: 64.25ms avg latency, 1280/1300 valid keys, 98.46% precision in 42.19s.',
      'Load test #50: 7 rooms x 8 seats = 56 capacity; p95=118.4ms, p99=142.0ms, errors=0.00%.',
      'Checksum 0x94F2: window=2000ms, ceiling=220.0 WPM, stddev=18.75ms, firstKey=164ms.',
      'Audit 309-B: 10,480 total keys across 45 races; 99.12% verified, 2 flags reviewed at 18:45 IST.',
      'Benchmark 88-K: 512KB bundle -> 114.2KB gzip; TTFB=19ms, p99=84.7ms over 5,000 reqs.',
      'Packet #9041: seq=14, delta=198ms, keys=12/60, clockSkew=-14ms, netWpm=104.8.',
    ],
  },
};

const SEEN_STORAGE_KEY = 'typerace_seen_sentences';
const MAX_STORED_SEEN = 400;
const memorySeen = new Set();

function loadSeenSet() {
  if (memorySeen.size > 0 || typeof localStorage === 'undefined') {
    return memorySeen;
  }
  try {
    const raw = localStorage.getItem(SEEN_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (typeof item === 'string') memorySeen.add(item);
      }
    }
  } catch {
    // Ignore storage errors.
  }
  return memorySeen;
}

function recordSeen(sentence) {
  const seen = loadSeenSet();
  seen.add(sentence);
  if (typeof localStorage !== 'undefined') {
    try {
      const list = Array.from(seen).slice(-MAX_STORED_SEEN);
      localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify(list));
    } catch {
      // Ignore storage errors.
    }
  }
}

function pickFrom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateDynamicSentence(mode, difficulty) {
  if (mode === 'Quotes') {
    const openers = [
      'Calm focus',
      'Steady rhythm',
      'Daily practice',
      'Clean posture',
      'Deliberate pacing',
      'Patient repetition',
      'Smooth breathing',
      'Sharp concentration',
      'Consistent timing',
      'Mindful typing',
    ];
    const verbs = [
      'turns tricky paragraphs into',
      'builds muscle memory for',
      'helps every racer achieve',
      'sharpens finger control for',
      'creates reliable momentum toward',
      'keeps your hands relaxed during',
      'eliminates hesitation across',
      'transforms short sprints into',
    ];
    const outcomes = [
      'clean keystrokes and higher WPM.',
      'effortless accuracy under pressure.',
      'fewer backspaces at top speed.',
      'confident transitions between every word.',
      'consistent results across long races.',
      'smooth flow from start to finish.',
      'steady gains every single session.',
      'controlled precision when seconds matter.',
    ];
    const hardExtras = [
      'even when punctuation and capital letters shift unexpectedly.',
      'without sacrificing accuracy during the final stretch.',
      'while keeping your eyes locked two words ahead of the caret.',
      'so every burst stays balanced and error-free.',
    ];

    const base = `${pickFrom(openers)} ${pickFrom(verbs)} ${pickFrom(outcomes)}`;
    if (difficulty === 'Hard') {
      return `${base.slice(0, -1)}, ${pickFrom(hardExtras)}`;
    }
    if (difficulty === 'Easy') {
      return `${pickFrom(openers)} ${pickFrom(['leads to', 'creates', 'builds', 'unlocks'])} ${pickFrom(outcomes)}`;
    }
    return base;
  }

  if (mode === 'Code') {
    const vars = ['racers', 'rooms', 'scores', 'entries', 'timers', 'batches', 'players', 'results'];
    const items = ['item', 'entry', 'racer', 'room', 'packet', 'event', 'record', 'state'];
    const props = ['netWpm', 'pos', 'acc', 'timeMs', 'status', 'done', 'flagged', 'place'];
    const v = pickFrom(vars);
    const it = pickFrom(items);
    const p = pickFrom(props);
    const limit = randInt(10, 120);

    if (difficulty === 'Easy') {
      return pickFrom([
        `const ${v}Count = ${v}.filter((${it}) => Boolean(${it}.${p})).length;`,
        `const top${it[0].toUpperCase() + it.slice(1)} = ${v}.find((${it}) => ${it}.${p} !== null);`,
        `export const has${it[0].toUpperCase() + it.slice(1)} = (${v}) => ${v}.length > ${randInt(1, 8)};`,
      ]);
    }
    if (difficulty === 'Medium') {
      return pickFrom([
        `const sorted = [...${v}].sort((a, b) => (b.${p} ?? 0) - (a.${p} ?? 0)).slice(0, ${limit});`,
        `socket.on("race:${p}", (${it}) => setState((prev) => ({ ...prev, [${it}.id]: ${it} })));`,
        `if (!Array.isArray(${v}) || ${v}.length > ${limit}) return { valid: false, reason: "LIMIT" };`,
      ]);
    }
    return pickFrom([
      `export const summarize = (${v}) => ${v}.reduce((acc, ${it}) => acc + (Number(${it}.${p}) || 0), 0);`,
      `const elapsed = Math.max(1, Date.now() + offsetMs - startAt); emit("race:keys", { t: elapsed, limit: ${limit} });`,
      `await Promise.all(${v}.map((${it}) => persist({ id: ${it}.id, value: ${it}.${p}, cap: ${limit} })));`,
    ]);
  }

  if (mode === 'Hinglish') {
    const starts = [
      'Aaj ke practice round mein',
      'Har roz subah',
      'Typing race shuru hone par',
      'Live room mein khelte waqt',
      'Fast sprint ke dauran',
      'Naye paragraph ke saath',
      'Countdown khatam hote hi',
      'Solo drill karte samay',
    ];
    const middles = [
      'fingers ko home row pe set rakho',
      'ek galat key pe turant Backspace dabao',
      'screen pe do words aage padhte raho',
      'bina panic kiye apna rhythm maintain karo',
      'punctuation aur spaces bilkul clean rakho',
      'steady speed ke saath accuracy bachao',
    ];
    const ends = [
      'taaki tumhara net WPM har match mein upar jaaye.',
      'aur bina galti kiye finish line sabse pehle cross karo.',
      'kyunki clean accuracy hi leaderboard pe top rank dilati hai.',
      'isse tumhara confidence aur typing flow dono strong honge.',
      'aur har naye sentence mein naya personal best banega.',
    ];
    if (difficulty === 'Easy') {
      return `${pickFrom(starts)} ${pickFrom(middles)}, bas calm raho.`;
    }
    return `${pickFrom(starts)} ${pickFrom(middles)} ${pickFrom(ends)}`;
  }

  // Numbers mode
  const room = randInt(101, 999);
  const wpm = randInt(58, 148);
  const acc = `${randInt(91, 99)}.${randInt(0, 9)}%`;
  const sec = `${randInt(18, 89)}.${randInt(1, 9)}s`;
  const chars = randInt(120, 380);
  const keys = chars + randInt(0, 14);
  const port = pickFrom([3000, 4173, 5000, 5173, 8080]);

  if (difficulty === 'Easy') {
    return `Room ${room} finished in ${sec} with ${wpm} WPM and ${chars} characters on port ${port}.`;
  }
  if (difficulty === 'Medium') {
    return `Match #${room}: ${acc} accuracy at ${wpm} WPM (${keys} keys / ${chars} chars) in ${sec}.`;
  }
  return `Audit #${room}-${randInt(10, 99)}: p95=${randInt(32, 138)}.${randInt(0, 9)}ms, rate=${wpm} WPM, acc=${acc}, port=${port}, time=${sec}.`;
}

/**
 * Returns a sentence for the given mode and difficulty that has not been seen before.
 * Exhausts curated passages in random order before generating unique dynamic passages.
 *
 * @param {string} [mode='Quotes']
 * @param {string} [difficulty='Medium']
 * @param {string} [excludeText='']
 * @returns {string}
 */
export function getSampleText(mode = 'Quotes', difficulty = 'Medium', excludeText = '') {
  const seen = loadSeenSet();
  const pool = SAMPLE_TEXTS[mode]?.[difficulty] || SAMPLE_TEXTS.Quotes.Medium;
  const freshCurated = pool.filter((item) => item !== excludeText && !seen.has(item));

  if (freshCurated.length > 0) {
    const chosen = pickFrom(freshCurated);
    recordSeen(chosen);
    return chosen;
  }

  for (let attempt = 0; attempt < 40; attempt += 1) {
    const candidate = generateDynamicSentence(mode, difficulty);
    if (candidate !== excludeText && !seen.has(candidate)) {
      recordSeen(candidate);
      return candidate;
    }
  }

  const uniqueFallback = `${generateDynamicSentence(mode, difficulty)} [#${randInt(1000, 9999)}]`;
  recordSeen(uniqueFallback);
  return uniqueFallback;
}
