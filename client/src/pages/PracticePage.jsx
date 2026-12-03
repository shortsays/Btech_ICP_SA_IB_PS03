import React, { useEffect, useState } from 'react';
import { TypingArea } from '../components/TypingArea.jsx';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  ProgressBar,
  StatsCard,
} from '../components/UI.jsx';
import { DIFFICULTIES, getSampleText, TEXT_MODES } from '../lib/sampleTexts.js';
import { applyTypingKey, createTypingState, getTypingProgress } from '../lib/typingEngine.js';

const GHOST_OPTIONS = [
  { label: 'Off', wpm: 0 },
  { label: '60 WPM', wpm: 60 },
  { label: '90 WPM', wpm: 90 },
  { label: '120 WPM', wpm: 120 },
];

export function PracticePage() {
  const [mode, setMode] = useState('Quotes');
  const [difficulty, setDifficulty] = useState('Medium');
  const [ghostWpm, setGhostWpm] = useState(0);

  const [text, setText] = useState(() => getSampleText('Quotes', 'Medium'));
  const [typingState, setTypingState] = useState(() =>
    createTypingState(getSampleText('Quotes', 'Medium'))
  );
  const [nowMs, setNowMs] = useState(Date.now());

  const resetPractice = (nextMode = mode, nextDifficulty = difficulty) => {
    const nextText = getSampleText(nextMode, nextDifficulty);
    setText(nextText);
    setTypingState(createTypingState(nextText));
    setNowMs(Date.now());
  };

  useEffect(() => {
    if (!typingState.startedAt || typingState.completed) return;
    const timer = setInterval(() => setNowMs(Date.now()), 120);
    return () => clearInterval(timer);
  }, [typingState.startedAt, typingState.completed]);

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    resetPractice(nextMode, difficulty);
  };

  const handleDifficultyChange = (nextDifficulty) => {
    setDifficulty(nextDifficulty);
    resetPractice(mode, nextDifficulty);
  };

  const handleKeyStroke = (key) => {
    const ts = Date.now();
    setNowMs(ts);
    setTypingState((prev) => applyTypingKey(prev, key, ts));
  };

  const elapsedMs = typingState.startedAt
    ? Math.max(250, (typingState.finishedAt || nowMs) - typingState.startedAt)
    : 0;

  // Solo practice local telemetry (multiplayer scores remain server-only).
  const practiceWpm =
    typingState.startedAt && elapsedMs > 0
      ? Math.round((typingState.cursor / 5) / (elapsedMs / 60000))
      : 0;

  const practiceAcc =
    typingState.totalKeystrokes > 0
      ? Math.round((typingState.correctKeystrokes / typingState.totalKeystrokes) * 100)
      : 100;

  const progress = getTypingProgress(typingState);

  const ghostProgress =
    ghostWpm > 0 && typingState.startedAt && text.length > 0
      ? Math.min(100, Math.round(((ghostWpm * 5 * (elapsedMs / 60000)) / text.length) * 100))
      : 0;

  return (
    <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Practice Arena"
        subtitle="Sharpen rhythm and keystroke accuracy across curated drills with an optional pace ghost."
        right={
          <Button variant="secondary" onClick={() => resetPractice()}>
            ↻ Restart
          </Button>
        }
      />

      {/* Mode / Difficulty / Ghost Controls */}
      <Card>
        <div className="grid-3">
          <div className="field">
            <span className="field-label">Mode</span>
            <div className="pill-group">
              {TEXT_MODES.map((m) => (
                <button
                  type="button"
                  key={m}
                  className={`pill-btn ${mode === m ? 'active' : ''}`}
                  onClick={() => handleModeChange(m)}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <span className="field-label">Difficulty</span>
            <div className="pill-group">
              {DIFFICULTIES.map((d) => (
                <button
                  type="button"
                  key={d}
                  className={`pill-btn ${difficulty === d ? 'active' : ''}`}
                  onClick={() => handleDifficultyChange(d)}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <span className="field-label">Pace Ghost</span>
            <div className="pill-group">
              {GHOST_OPTIONS.map((g) => (
                <button
                  type="button"
                  key={g.label}
                  className={`pill-btn ${ghostWpm === g.wpm ? 'active' : ''}`}
                  onClick={() => setGhostWpm(g.wpm)}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Practice Telemetry */}
      <div className="grid-4">
        <StatsCard label="WPM" value={practiceWpm} sub="Practice pace" accent />
        <StatsCard label="Accuracy" value={`${practiceAcc}%`} sub="Clean keystrokes" />
        <StatsCard label="Timer" value={`${(elapsedMs / 1000).toFixed(1)}s`} sub={typingState.startedAt ? 'Active' : 'Starts on 1st key'} />
        <div className="stat-card">
          <div className="stat-label">Progress</div>
          <div className="stat-value">{progress}%</div>
          <div style={{ marginTop: '8px' }}>
            <ProgressBar value={progress} done={typingState.completed} />
          </div>
        </div>
      </div>

      {/* Optional Ghost Track */}
      {ghostWpm > 0 && (
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', gap: '8px' }}>
            <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>
              Ghost Pace ({ghostWpm} WPM)
            </span>
            <Badge tone="info" className="mono">{ghostProgress}%</Badge>
          </div>
          <ProgressBar value={ghostProgress} done={ghostProgress >= 100} />
        </Card>
      )}

      {/* Typing Component */}
      {!text ? (
        <Card>
          <EmptyState
            title="No prompt selected"
            description="Choose a mode and difficulty above to load a practice passage."
          />
        </Card>
      ) : (
        <TypingArea
          text={text}
          cursor={typingState.cursor}
          hasError={typingState.hasError}
          disabled={typingState.completed}
          onKeyStroke={handleKeyStroke}
          placeholderHint="Click here or start typing to begin solo practice"
        />
      )}

      {/* Completion Result Card */}
      {typingState.completed && (
        <Card elevated>
          <div className="card-header">
            <div>
              <Badge tone="success" dot style={{ marginBottom: '8px' }}>
                Drill Complete
              </Badge>
              <h2 className="card-title" style={{ fontSize: '1.35rem' }}>
                Practice Summary · {mode} ({difficulty})
              </h2>
            </div>
            <Button variant="primary" onClick={() => resetPractice()}>
              Practice Again
            </Button>
          </div>

          <div className="grid-3">
            <StatsCard label="Final WPM" value={practiceWpm} accent />
            <StatsCard label="Accuracy" value={`${practiceAcc}%`} />
            <StatsCard label="Time" value={`${(elapsedMs / 1000).toFixed(2)}s`} />
          </div>
        </Card>
      )}
    </div>
  );
}
