/**
 * Frontend integration adapter for `shared/typing.js`.
 * Once `shared/typing.js` is present, this module can re-export its reducer directly.
 */

export function createTypingState(targetText = '') {
  return {
    targetText,
    cursor: 0,
    hasError: false,
    wrongChar: null,
    totalKeystrokes: 0,
    correctKeystrokes: 0,
    startedAt: null,
    finishedAt: null,
    completed: false,
  };
}

/**
 * Error-stop typing reducer:
 * - If current input matches `targetText[cursor]`, advances `cursor`.
 * - If `hasError` is true, blocks advancement until Backspace clears the error.
 * - Backspace clears `hasError` (or steps back one character if not in error state).
 */
export function applyTypingKey(state, key, timestamp = Date.now()) {
  if (!state.targetText || state.completed) return state;

  if (key === 'Backspace') {
    if (state.hasError) {
      return { ...state, hasError: false, wrongChar: null };
    }
    if (state.cursor > 0) {
      return { ...state, cursor: state.cursor - 1 };
    }
    return state;
  }

  if (key.length !== 1) return state;

  const startedAt = state.startedAt ?? timestamp;

  // Error-stop rule: user must fix the current mistake before moving forward.
  if (state.hasError) {
    return {
      ...state,
      startedAt,
      totalKeystrokes: state.totalKeystrokes + 1,
      wrongChar: key,
    };
  }

  const expected = state.targetText[state.cursor];
  if (key === expected) {
    const nextCursor = state.cursor + 1;
    const completed = nextCursor >= state.targetText.length;
    return {
      ...state,
      startedAt,
      cursor: nextCursor,
      hasError: false,
      wrongChar: null,
      totalKeystrokes: state.totalKeystrokes + 1,
      correctKeystrokes: state.correctKeystrokes + 1,
      finishedAt: completed ? timestamp : null,
      completed,
    };
  }

  return {
    ...state,
    startedAt,
    hasError: true,
    wrongChar: key,
    totalKeystrokes: state.totalKeystrokes + 1,
  };
}

/**
 * Computes visual progress percentage (0..100).
 * Used for UI feedback; in multiplayer races, server values remain authoritative.
 */
export function getTypingProgress(state) {
  if (!state.targetText.length) return 0;
  return Math.round((state.cursor / state.targetText.length) * 100);
}
