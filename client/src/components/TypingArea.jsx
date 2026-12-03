import React, { useEffect, useMemo, useRef, useState } from 'react';

/**
 * Visual monospace character-by-character typing arena.
 * Uses a hidden <input> instead of a giant textarea so desktop & mobile input feel native.
 */
export function TypingArea({
  text = '',
  cursor = 0,
  hasError = false,
  disabled = false,
  onKeyStroke,
  autoFocus = true,
  placeholderHint = 'Click here or start typing to focus',
}) {
  const inputRef = useRef(null);
  const [focused, setFocused] = useState(false);
  const [isTypingActive, setIsTypingActive] = useState(false);
  const activeTimerRef = useRef(null);

  useEffect(() => {
    if (autoFocus && !disabled) {
      inputRef.current?.focus();
    }
  }, [autoFocus, disabled, text]);

  useEffect(() => {
    return () => {
      if (activeTimerRef.current) clearTimeout(activeTimerRef.current);
    };
  }, []);

  const markTypingPulse = () => {
    setIsTypingActive(true);
    if (activeTimerRef.current) clearTimeout(activeTimerRef.current);
    activeTimerRef.current = setTimeout(() => setIsTypingActive(false), 450);
  };

  // Group characters into word tokens + spaces so wrapping never splits inside a word.
  const tokens = useMemo(() => {
    const list = [];
    let currentWord = [];
    for (let i = 0; i < text.length; i += 1) {
      const ch = text[i];
      if (ch === ' ') {
        if (currentWord.length) {
          list.push({ type: 'word', chars: currentWord });
          currentWord = [];
        }
        list.push({ type: 'space', index: i, ch: ' ' });
      } else {
        currentWord.push({ index: i, ch });
      }
    }
    if (currentWord.length) {
      list.push({ type: 'word', chars: currentWord });
    }
    return list;
  }, [text]);

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.key === 'Backspace') {
      e.preventDefault();
      markTypingPulse();
      onKeyStroke?.('Backspace');
      return;
    }

    if (e.key.length === 1) {
      e.preventDefault();
      markTypingPulse();
      onKeyStroke?.(e.key);
    }
  };

  // Fallback for mobile soft keyboards that fire input events without printable e.key.
  const handleInput = (e) => {
    if (disabled) return;
    const val = e.target.value;
    if (val) {
      for (const ch of val) {
        markTypingPulse();
        onKeyStroke?.(ch);
      }
      e.target.value = '';
    }
  };

  const renderChar = (index, ch) => {
    let stateClass = 'char-pending';
    if (index < cursor) {
      stateClass = 'char-correct';
    } else if (index === cursor) {
      stateClass = hasError ? 'char-error' : 'char-current';
    }

    const isCaret = index === cursor && !disabled;
    return (
      <span
        key={index}
        className={`char ${stateClass} ${isCaret ? 'char-caret' : ''} ${
          isCaret && isTypingActive ? 'typing-active' : ''
        }`.trim()}
      >
        {ch}
      </span>
    );
  };

  return (
    <div
      className={`typing-shell ${focused ? 'focused' : ''} ${hasError ? 'has-error' : ''}`.trim()}
      onClick={() => !disabled && inputRef.current?.focus()}
      role="group"
      aria-label="Typing area"
    >
      <input
        ref={inputRef}
        type="text"
        className="typing-hidden-input"
        aria-label="Type the displayed text"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        disabled={disabled}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={handleKeyDown}
        onInput={handleInput}
      />

      <div className="typing-text" aria-live="off">
        {tokens.map((token, idx) =>
          token.type === 'space' ? (
            renderChar(token.index, ' ')
          ) : (
            <span key={`w-${idx}`} className="typing-word">
              {token.chars.map((c) => renderChar(c.index, c.ch))}
            </span>
          )
        )}
      </div>

      {!focused && !disabled && (
        <div className="typing-focus-overlay">
          <span>{placeholderHint}</span>
        </div>
      )}

      {hasError && (
        <div className="typing-error-banner" role="alert">
          <span>Incorrect key — press Backspace to clear before continuing</span>
          <span className="mono">⌫ Backspace</span>
        </div>
      )}
    </div>
  );
}
