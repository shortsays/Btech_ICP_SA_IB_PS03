export const TEXT_MODES = ['Quotes', 'Code', 'Hinglish', 'Numbers'];
export const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

export const SAMPLE_TEXTS = {
  Quotes: {
    Easy: 'Speed comes from rhythm, not panic. Keep your eyes two words ahead and let your fingers stay relaxed.',
    Medium:
      'Precision under pressure separates great typists from fast guessers. Every clean keystroke builds momentum you can trust.',
    Hard:
      'Discipline in small mechanics—posture, cadence, and immediate error correction—turns deliberate practice into effortless speed.',
  },
  Code: {
    Easy: 'const racers = rooms.filter((room) => room.status === "waiting");',
    Medium:
      'function flushKeys(buffer, socket) { if (buffer.length > 0) socket.emit("race:keys", { keys: buffer.splice(0) }); }',
    Hard:
      'export const netWpm = (chars, errors, ms) => Math.max(0, Math.round(((chars / 5) - errors) / (ms / 60000)));',
  },
  Hinglish: {
    Easy: 'Aaj ki race mein speed aur accuracy dono maintain karni hai, bilkul panic mat karna.',
    Medium:
      'Bhai keyboard pe haath set rakho, ek galat key bhi poori rhythm tod deti hai jab finish line paas ho.',
    Hard:
      'Practice mode mein rozana dus minute code aur quotes type karne se WPM aur focus dono next level pahunch jaate hain.',
  },
  Numbers: {
    Easy: 'Room 402 starts in 15 seconds with 6 racers and 250 characters.',
    Medium:
      'Round #18: 94.6% accuracy at 112 WPM over 1850 ms splits across ports 3000 and 5173.',
    Hard:
      'Batch ID 794-208: 64.25ms avg latency, 1280/1300 valid keys, 98.46% precision in 42.19s.',
  },
};

export function getSampleText(mode = 'Quotes', difficulty = 'Medium') {
  return SAMPLE_TEXTS[mode]?.[difficulty] || SAMPLE_TEXTS.Quotes.Medium;
}
