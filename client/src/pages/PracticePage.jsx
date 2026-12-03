import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { api } from '../lib/api.js';
import { DIFFICULTIES, getSampleText, TEXT_MODES } from '../lib/sampleTexts.js';
import { applyTypingKey, createTypingState, getTypingProgress } from '../lib/typingEngine.js';

const GHOST_OPTIONS = [
  { label: 'Off', wpm: 0 },
  { label: '60 WPM', wpm: 60 },
  { label: '90 WPM', wpm: 90 },
  { label: '120 WPM', wpm: 120 },
];

const TIME_LIMIT_OPTIONS = [
  { label: 'Off', sec: 0 },
  { label: '30s', sec: 30 },
  { label: '60s', sec: 60 },
  { label: '90s', sec: 90 },
  { label: '120s', sec: 120 },
];

const PRACTICE_BOARD_KEY = 'typerace_practice_leaderboard';

function readPracticeBoard() {
  try {
    const raw = localStorage.getItem(PRACTICE_BOARD_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function savePracticeRun(entry) {
  const existing = readPracticeBoard();
  const updated = [entry, ...existing]
    .sort((a, b) => {
      if (b.netWpm !== a.netWpm) return b.netWpm - a.netWpm;
      if (b.acc !== a.acc) return b.acc - a.acc;
      return a.timeMs - b.timeMs;
    })
    .slice(0, 15);

  try {
    localStorage.setItem(PRACTICE_BOARD_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors in restricted contexts.
  }
  return updated;
}

export function PracticePage({ nickname = '' }) {
  const [mode, setMode] = useState('Quotes');
  const [difficulty, setDifficulty] = useState('Medium');
  const [ghostWpm, setGhostWpm] = useState(0);
  const [timeLimitSec, setTimeLimitSec] = useState(60);

  const [text, setText] = useState(() => getSampleText('Quotes', 'Medium'));
  const [typingState, setTypingState] = useState(() =>
    createTypingState(getSampleText('Quotes', 'Medium'))
  );
  const [nowMs, setNowMs] = useState(Date.now());
  const [timedOut, setTimedOut] = useState(false);

  const [practiceBoard, setPracticeBoard] = useState(() => readPracticeBoard());
  const [apiBoard, setApiBoard] = useState([]);
  const [lastRunId, setLastRunId] = useState(null);
  const recordedRunRef = useRef(false);

  const isPracticeOver = typingState.completed || timedOut;

  const resetPractice = (
    nextMode = mode,
    nextDifficulty = difficulty,
    { keepSameText = false } = {}
  ) => {
    const nextText = keepSameText ? text : getSampleText(nextMode, nextDifficulty, text);
    setText(nextText);
    setTypingState(createTypingState(nextText));
    setNowMs(Date.now());
    setTimedOut(false);
    setLastRunId(null);
    recordedRunRef.current = false;
  };

  useEffect(() => {
    if (!typingState.startedAt || isPracticeOver) return undefined;
    const timer = setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (timeLimitSec > 0 && current - typingState.startedAt >= timeLimitSec * 1000) {
        setTimedOut(true);
      }
    }, 100);
    return () => clearInterval(timer);
  }, [typingState.startedAt, isPracticeOver, timeLimitSec]);

  const rawElapsedMs = typingState.startedAt
    ? Math.max(250, (typingState.finishedAt || nowMs) - typingState.startedAt)
    : 0;
  const elapsedMs =
    timeLimitSec > 0 ? Math.min(rawElapsedMs, timeLimitSec * 1000) : rawElapsedMs;

  const practiceWpm =
    typingState.startedAt && elapsedMs > 0
      ? Math.round((typingState.cursor / 5) / (elapsedMs / 60000))
      : 0;

  const practiceAcc =
    typingState.totalKeystrokes > 0
      ? Math.round((typingState.correctKeystrokes / typingState.totalKeystrokes) * 100)
      : 100;

  useEffect(() => {
    if (!isPracticeOver || !typingState.startedAt || recordedRunRef.current) return;
    recordedRunRef.current = true;

    const runId = `run-${Date.now()}`;
    setLastRunId(runId);
    const updated = savePracticeRun({
      id: runId,
      name: nickname.trim() || 'You',
      mode,
      difficulty,
      netWpm: practiceWpm,
      acc: practiceAcc,
      timeMs: elapsedMs,
      completed: typingState.completed,
      isCurrent: true,
    });
    setPracticeBoard(updated);

    let active = true;
    api.getLeaderboard({ period: 'daily', mode: 'all', limit: 10 }).then((res) => {
      if (!active) return;
      const items = res.data?.data?.items || res.data?.items;
      if (res.ok && Array.isArray(items)) {
        setApiBoard(items);
      }
    });

    return () => {
      active = false;
    };
  }, [
    isPracticeOver,
    typingState.startedAt,
    typingState.completed,
    nickname,
    mode,
    difficulty,
    practiceWpm,
    practiceAcc,
    elapsedMs,
  ]);

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    resetPractice(nextMode, difficulty);
  };

  const handleDifficultyChange = (nextDifficulty) => {
    setDifficulty(nextDifficulty);
    resetPractice(mode, nextDifficulty);
  };

  const handleTimeLimitChange = (sec) => {
    setTimeLimitSec(sec);
    resetPractice(mode, difficulty);
  };

  const handleKeyStroke = (key) => {
    if (isPracticeOver) return;
    const ts = Date.now();
    if (timeLimitSec > 0 && typingState.startedAt && ts - typingState.startedAt >= timeLimitSec * 1000) {
      setNowMs(ts);
      setTimedOut(true);
      return;
    }
    setNowMs(ts);
    setTypingState((prev) => applyTypingKey(prev, key, ts));
  };

  const progress = getTypingProgress(typingState);
  const remainingSec =
    timeLimitSec > 0
      ? Math.max(0, (timeLimitSec * 1000 - elapsedMs) / 1000)
      : null;

  const ghostProgress =
    ghostWpm > 0 && typingState.startedAt && text.length > 0
      ? Math.min(100, Math.round(((ghostWpm * 5 * (elapsedMs / 60000)) / text.length) * 100))
      : 0;

  const leaderboardRows = useMemo(() => {
    const combined = [
      ...practiceBoard.map((r) => ({
        id: r.id,
        name: r.name,
        mode: `${r.mode} (${r.difficulty})`,
        netWpm: r.netWpm,
        acc: r.acc,
        timeMs: r.timeMs,
        isCurrent: r.id === lastRunId,
      })),
      ...apiBoard.map((r, i) => ({
        id: `api-${r.userId || i}`,
        name: r.username || r.name || 'Racer',
        mode: r.mode || 'QUOTE',
        netWpm: Math.round(r.bestNetWpm ?? r.netWpm ?? 0),
        acc: Math.round(r.acc ?? 100),
        timeMs: r.timeMs ?? 0,
        isCurrent: false,
      })),
      ...(ghostWpm > 0
        ? [
            {
              id: 'ghost-pace',
              name: `Pace Ghost (${ghostWpm} WPM)`,
              mode: 'GHOST',
              netWpm: ghostWpm,
              acc: 100,
              timeMs: Math.round((text.length / 5 / ghostWpm) * 60000),
              isCurrent: false,
            },
          ]
        : []),
    ];

    return combined
      .sort((a, b) => {
        if (b.netWpm !== a.netWpm) return b.netWpm - a.netWpm;
        if (b.acc !== a.acc) return b.acc - a.acc;
        return a.timeMs - b.timeMs;
      })
      .slice(0, 10);
  }, [practiceBoard, apiBoard, lastRunId, ghostWpm, text.length]);

  return (
    <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Practice Arena"
        subtitle="Sharpen rhythm and keystroke accuracy with optional time limits, pace ghosts, and instant leaderboard rankings."
        right={
          <>
            <Button variant="primary" onClick={() => resetPractice(mode, difficulty, { keepSameText: false })}>
              ✦ New Sentence
            </Button>
            <Button variant="secondary" onClick={() => resetPractice(mode, difficulty, { keepSameText: true })}>
              ↻ Retry Same
            </Button>
          </>
        }
      />

      {/* Mode / Difficulty / Ghost / Time Limit Controls */}
      <Card>
        <div className="grid-2" style={{ gap: '18px' }}>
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

          <div className="field">
            <span className="field-label">Time Limit</span>
            <div className="pill-group">
              {TIME_LIMIT_OPTIONS.map((opt) => (
                <button
                  type="button"
                  key={opt.label}
                  className={`pill-btn mono ${timeLimitSec === opt.sec ? 'active' : ''}`}
                  onClick={() => handleTimeLimitChange(opt.sec)}
                >
                  {opt.label}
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
        <StatsCard
          label={remainingSec !== null ? 'Time Left' : 'Timer'}
          value={
            remainingSec !== null
              ? `${remainingSec.toFixed(1)}s`
              : `${(elapsedMs / 1000).toFixed(1)}s`
          }
          sub={
            remainingSec !== null
              ? `Limit: ${timeLimitSec}s`
              : typingState.startedAt
                ? 'Active'
                : 'Starts on 1st key'
          }
        />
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
          disabled={isPracticeOver}
          onKeyStroke={handleKeyStroke}
          placeholderHint="Click here or start typing to begin solo practice"
        />
      )}

      {/* Completion Summary + Leaderboard */}
      {isPracticeOver && (
        <>
          <Card elevated>
            <div className="card-header">
              <div>
                <Badge tone={timedOut && !typingState.completed ? 'error' : 'success'} dot style={{ marginBottom: '8px' }}>
                  {timedOut && !typingState.completed ? 'Time Limit Reached' : 'Practice Complete'}
                </Badge>
                <h2 className="card-title" style={{ fontSize: '1.35rem' }}>
                  Practice Summary · {mode} ({difficulty})
                </h2>
              </div>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <Button variant="primary" onClick={() => resetPractice(mode, difficulty, { keepSameText: false })}>
                  ✦ New Sentence
                </Button>
                <Button variant="secondary" onClick={() => resetPractice(mode, difficulty, { keepSameText: true })}>
                  ↻ Retry Same
                </Button>
              </div>
            </div>

            <div className="grid-3">
              <StatsCard label="Final WPM" value={practiceWpm} accent />
              <StatsCard label="Accuracy" value={`${practiceAcc}%`} />
              <StatsCard label="Time" value={`${(elapsedMs / 1000).toFixed(2)}s`} />
            </div>
          </Card>

          <Card>
            <div className="card-header">
              <div>
                <h2 className="card-title" style={{ fontSize: '1.25rem' }}>
                  Leaderboard
                </h2>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-soft)' }}>
                  Ranked by WPM, accuracy, and completion time
                </span>
              </div>
              <Badge tone="accent">{leaderboardRows.length} Entries</Badge>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {leaderboardRows.map((row, idx) => (
                <div
                  key={row.id}
                  className="top-row"
                  style={
                    row.isCurrent
                      ? { borderColor: 'var(--accent)', background: 'rgba(250, 204, 21, 0.08)' }
                      : undefined
                  }
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <Badge tone={idx === 0 ? 'accent' : 'neutral'}>#{idx + 1}</Badge>
                    <strong style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {row.name}
                    </strong>
                    {row.isCurrent && <Badge tone="success">Latest Run</Badge>}
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-soft)' }}>{row.mode}</span>
                  </div>
                  <div className="mono" style={{ display: 'flex', gap: '14px', fontSize: '0.88rem', flexWrap: 'wrap' }}>
                    <span style={{ color: 'var(--accent)', fontWeight: 700 }}>{row.netWpm} WPM</span>
                    <span>{row.acc}%</span>
                    <span style={{ color: 'var(--text-soft)' }}>{(row.timeMs / 1000).toFixed(1)}s</span>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
