export const SAMPLE_TEXTS = [
  'Practice does not make perfect. Only consistent practice with clean rhythm builds lasting speed and accuracy at the keyboard.',
  'The quick brown fox jumps over a lazy dog while five nimble typists race toward the finish line without looking down.',
  'JavaScript runs on a single event loop, so non-blocking timers and small payloads keep multiplayer rooms responsive under load.',
  'Clean code reads like well-written prose. Keep functions focused, name variables clearly, and handle edge cases before they surprise you.',
  'In a real-time typing arena, every millisecond counts: trust server timestamps, validate keystrokes carefully, and stay calm under pressure.',
];

const EXTRA_TEXTS = [
  'Precision under pressure separates great typists from fast guessers. Every clean keystroke builds momentum you can trust.',
  'Reading a few characters ahead gives your brain time to plan transitions before your fingers reach the next word.',
  'True speed is calm efficiency: fewer backspaces, steady cadence, and effortless focus from start to finish.',
  'Small daily drills beat rare marathons. Focus on clean keystrokes first and raw speed will follow naturally.',
  'Good typing feels like music: smooth spacing, even timing, and zero tension in your hands or shoulders.',
  'Consistent timing across an entire paragraph always outperforms reckless bursts followed by slow corrections.',
  'Keep your eyes moving ahead of the caret so your fingers can glide smoothly across common words and spaces.',
];

const OPENERS = [
  'Calm focus',
  'Steady rhythm',
  'Daily practice',
  'Clean posture',
  'Deliberate pacing',
  'Sharp concentration',
  'Consistent timing',
  'Smooth breathing',
];

const MIDDLES = [
  'turns challenging paragraphs into',
  'builds lasting muscle memory for',
  'helps every racer achieve',
  'sharpens finger control during',
  'creates reliable momentum toward',
  'keeps your hands relaxed across',
];

const ENDINGS = [
  'clean keystrokes and higher WPM.',
  'effortless accuracy under pressure.',
  'fewer backspaces at peak speed.',
  'confident transitions between every word.',
  'consistent results across multiplayer sprints.',
  'smooth flow from the opening key to the finish.',
];

const recentTexts = new Set();

function generateFreshText(random) {
  const pick = (arr) => arr[Math.floor(random() * arr.length) % arr.length];
  return `${pick(OPENERS)} ${pick(MIDDLES)} ${pick(ENDINGS)}`;
}

/**
 * Picks a typing text that has not been recently served.
 *
 * @param {() => number} [random=Math.random]
 * @returns {string}
 */
export function pickSampleText(random = Math.random) {
  const allCurated = [...SAMPLE_TEXTS, ...EXTRA_TEXTS];
  const fresh = allCurated.filter((text) => !recentTexts.has(text));

  if (fresh.length > 0) {
    const index = Math.floor(random() * fresh.length);
    const chosen = fresh[Math.min(Math.max(index, 0), fresh.length - 1)];
    recentTexts.add(chosen);
    return chosen;
  }

  for (let i = 0; i < 30; i += 1) {
    const generated = generateFreshText(random);
    if (!recentTexts.has(generated)) {
      recentTexts.add(generated);
      return generated;
    }
  }

  recentTexts.clear();
  const index = Math.floor(random() * allCurated.length);
  const resetChoice = allCurated[Math.min(Math.max(index, 0), allCurated.length - 1)];
  recentTexts.add(resetChoice);
  return resetChoice;
}
