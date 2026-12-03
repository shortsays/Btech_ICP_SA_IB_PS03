export const TEXT_MODES = ['Quotes', 'Code', 'Hinglish', 'Numbers'];
export const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

export const SAMPLE_TEXTS = {
  Quotes: {
    Easy: [
      'Speed comes from rhythm, not panic. Keep your eyes two words ahead and let your fingers stay relaxed.',
      'Small daily drills beat rare marathons. Focus on clean keystrokes first and raw speed will follow.',
      'Stay calm on the home row, breathe steadily, and let accuracy guide every single word you type.',
      'Good typing feels like music: smooth spacing, even timing, and zero tension in your wrists.',
    ],
    Medium: [
      'Precision under pressure separates great typists from fast guessers. Every clean keystroke builds momentum you can trust.',
      'Consistency is forged when you refuse to rush through mistakes and instead train your fingers to land cleanly.',
      'Reading a few characters ahead gives your brain time to plan transitions before your fingers even reach the next word.',
      'True speed is calm efficiency: fewer backspaces, steady cadence, and effortless focus from start to finish.',
    ],
    Hard: [
      'Discipline in small mechanics - posture, cadence, and immediate error correction - turns deliberate practice into effortless speed.',
      'Championship typists rarely think in single letters; they recognize whole syllables, punctuation patterns, and rhythmic bursts.',
      'When fatigue sets in near the final line, deliberate precision saves more seconds than reckless bursts ever could.',
      'Mastery requires auditing every weak key, smoothing awkward finger stretches, and trusting muscle memory under a ticking clock.',
    ],
  },
  Code: {
    Easy: [
      'const racers = rooms.filter((room) => room.status === "waiting");',
      'const avgWpm = Math.round(totalWpm / Math.max(1, finishedCount));',
      'export function formatTime(ms) { return `${(ms / 1000).toFixed(1)}s`; }',
      'const socketUrl = import.meta.env.VITE_SERVER_URL || "http://localhost:5000";',
    ],
    Medium: [
      'function flushKeys(buffer, socket) { if (buffer.length > 0) socket.emit("race:keys", { keys: buffer.splice(0) }); }',
      'const ranked = [...results].sort((a, b) => b.netWpm - a.netWpm || b.acc - a.acc);',
      'router.get("/health", (_req, res) => res.json({ success: true, status: "ok" }));',
      'useEffect(() => { const id = setInterval(tick, 100); return () => clearInterval(id); }, [phase]);',
    ],
    Hard: [
      'export const netWpm = (chars, errors, ms) => Math.max(0, Math.round(((chars / 5) - errors) / (ms / 60000)));',
      'const hasBurst = times.some((t, i) => i >= 50 && t - times[i - 50] <= 2000);',
      'await Promise.allSettled(records.map((entry) => saveResult({ ...entry, raceId: `${room.id}:${startedAt}` })));',
      'const validated = keys.filter((k) => typeof k?.k === "string" && Number.isFinite(k?.t) && k.t >= 0);',
    ],
  },
  Hinglish: {
    Easy: [
      'Aaj ki race mein speed aur accuracy dono maintain karni hai, bilkul panic mat karna.',
      'Dheere shuru karo par har key bilkul sahi dabao, speed apne aap upar jaayegi.',
      'Roz thodi practice karne se typing flow bahut smooth aur fast ho jaata hai.',
      'Screen pe focus rakho aur keyboard ko dekhe bina type karne ki aadat banao.',
    ],
    Medium: [
      'Bhai keyboard pe haath set rakho, ek galat key bhi poori rhythm tod deti hai jab finish line paas ho.',
      'Agar galti ho jaaye toh turant Backspace dabao aur bina ruke agle word pe focus shift kar lo.',
      'Subah aur shaam paanch minute code aur quotes type karne se accuracy ninety-eight percent cross karti hai.',
      'Doston ke saath private room bana ke race lagao, timer ke saath asli maza tabhi aata hai.',
    ],
    Hard: [
      'Practice mode mein rozana dus minute code aur quotes type karne se WPM aur focus dono next level pahunch jaate hain.',
      'Jab countdown zero pe aaye toh pehle teen words bilkul clean likho, uske baad pace khud hi rocket ban jaati hai.',
      'Anti-cheat system server pe har keystroke ka gap check karta hai, isliye genuine rhythm hi leaderboard pe tikta hai.',
      'Har race ke baad apni weak keys check karke unpe alag se drill karna sabse smart tareeka hai improve karne ka.',
    ],
  },
  Numbers: {
    Easy: [
      'Room 402 starts in 15 seconds with 6 racers and 250 characters.',
      'Port 5000 serves the API while port 5173 runs the Vite client.',
      'Round 12 finished in 38 seconds with 96 percent accuracy and 72 WPM.',
      'Target pace is 85 WPM across 40 words in under 30 seconds.',
    ],
    Medium: [
      'Round #18: 94.6% accuracy at 112 WPM over 1850 ms splits across ports 3000 and 5173.',
      'Telemetry log 2026-12: 8 racers synced within 45 ms, 10 Hz progress, 60 keys per batch.',
      'Server check #09: 230 chars, 239 keystrokes, 40.6s elapsed equals 68 net WPM and 96.2%.',
      'Match #741: 120s max window, 5s countdown, 10s lobby wait, 0 dropped packets.',
    ],
    Hard: [
      'Batch ID 794-208: 64.25ms avg latency, 1280/1300 valid keys, 98.46% precision in 42.19s.',
      'Load test #50: 7 rooms x 8 seats = 56 capacity; p95=118.4ms, p99=142.0ms, errors=0.00%.',
      'Checksum 0x94F2: window=2000ms, ceiling=220.0 WPM, stddev=18.75ms, firstKey=164ms.',
      'Audit 309-B: 10,480 total keys across 45 races; 99.12% verified, 2 flags reviewed at 18:45 IST.',
    ],
  },
};

/**
 * Returns a sample text for the given mode and difficulty, avoiding excludeText when possible.
 *
 * @param {string} [mode='Quotes']
 * @param {string} [difficulty='Medium']
 * @param {string} [excludeText='']
 * @returns {string}
 */
export function getSampleText(mode = 'Quotes', difficulty = 'Medium', excludeText = '') {
  const pool = SAMPLE_TEXTS[mode]?.[difficulty] || SAMPLE_TEXTS.Quotes.Medium;
  if (!Array.isArray(pool)) return String(pool);
  const candidates = excludeText ? pool.filter((item) => item !== excludeText) : pool;
  const list = candidates.length > 0 ? candidates : pool;
  const index = Math.floor(Math.random() * list.length);
  return list[index];
}
