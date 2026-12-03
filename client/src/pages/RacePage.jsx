import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { RacerRow } from '../components/RacerRow.jsx';
import { TypingArea } from '../components/TypingArea.jsx';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  ProgressBar,
  StatsCard,
} from '../components/UI.jsx';
import { getSampleText } from '../lib/sampleTexts.js';
import { getSocket, SOCKET_EVENTS } from '../lib/socket.js';
import { applyTypingKey, createTypingState, getTypingProgress } from '../lib/typingEngine.js';

const PREVIEW_TEXT = getSampleText('Quotes', 'Medium');

function formatDuration(ms) {
  const safe = Math.max(0, Number(ms) || 0);
  const seconds = (safe / 1000).toFixed(1);
  return `${seconds}s`;
}

export function RacePage({ nickname = '', onNicknameChange, connectionStatus }) {
  const { roomId } = useParams();
  const navigate = useNavigate();

  const [phase, setPhase] = useState('waiting'); // loading | waiting | countdown | running | finished | error
  const [errorMsg, setErrorMsg] = useState('');
  const [roomState, setRoomState] = useState({
    racers: [{ userId: 'local-preview', name: nickname || 'Guest' }],
    status: 'waiting',
    startAt: null,
    serverNow: null,
    timeLimitSec: null,
    finishOnFirst: false,
  });
  const [nameInput, setNameInput] = useState(() => nickname || '');
  const [nameSaved, setNameSaved] = useState(false);
  const [raceText, setRaceText] = useState(PREVIEW_TEXT);
  const [typingState, setTypingState] = useState(() => createTypingState(PREVIEW_TEXT));
  const [progressMap, setProgressMap] = useState({});
  const [results, setResults] = useState([]);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [countdownSec, setCountdownSec] = useState(3);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [nextRaceSec, setNextRaceSec] = useState(10);
  const [copiedCode, setCopiedCode] = useState(false);

  const keyBufferRef = useRef([]);
  const selfIdRef = useRef('local-preview');
  const raceStartMsRef = useRef(null);
  const clockOffsetRef = useRef(0);
  const lastKeyTRef = useRef(0);
  const nicknameRef = useRef(nickname);

  useEffect(() => {
    nicknameRef.current = nickname;
    setNameInput(nickname || '');
  }, [nickname]);

  // Wire Socket.IO room/race events without computing authoritative multiplayer WPM on client.
  useEffect(() => {
    const socket = getSocket();
    if (socket.id) selfIdRef.current = socket.id;

    const handleConnect = () => {
      selfIdRef.current = socket.id;
      const activeName = (nicknameRef.current || '').trim() || 'Guest';
      if (roomId === 'quick') {
        socket.emit(SOCKET_EVENTS.CLIENT.QUICK_RACE, { name: activeName });
      } else {
        socket.emit(SOCKET_EVENTS.CLIENT.JOIN_ROOM, { roomId, name: activeName });
      }
    };

    const handleRoomState = (payload) => {
      if (!payload) return;
      if (typeof payload.serverNow === 'number') {
        const offset = payload.serverNow - Date.now();
        clockOffsetRef.current = offset;
        setClockOffsetMs(offset);
      }
      const normalizedStatus = String(payload.status || 'waiting').toLowerCase();
      setRoomState({
        racers: Array.isArray(payload.racers) ? payload.racers.slice(0, 8) : [],
        status: normalizedStatus,
        startAt: payload.startAt ?? null,
        serverNow: payload.serverNow ?? null,
        timeLimitSec: payload.timeLimitSec ?? null,
        finishOnFirst: Boolean(payload.finishOnFirst),
      });

      if (normalizedStatus === 'waiting') setPhase('waiting');
      if (normalizedStatus === 'countdown') setPhase('countdown');
      if (normalizedStatus === 'running') setPhase('running');
      if (normalizedStatus === 'finished') setPhase('finished');
    };

    const handleRaceStart = (payload) => {
      if (!payload) return;
      const incomingText = payload.text || PREVIEW_TEXT;
      setRaceText(incomingText);
      setTypingState(createTypingState(incomingText));
      setProgressMap({});
      setResults([]);
      setElapsedMs(0);
      keyBufferRef.current = [];
      lastKeyTRef.current = 0;

      const startAt = payload.startAt ?? Date.now();
      raceStartMsRef.current = startAt;
      setRoomState((prev) => ({ ...prev, startAt, status: 'running' }));
      setPhase('running');
    };

    const handleRaceProgress = (entries) => {
      if (!Array.isArray(entries)) return;
      setProgressMap((prev) => {
        const next = { ...prev };
        for (const item of entries) {
          next[item.userId] = item;
        }
        return next;
      });
    };

    const handleRaceResult = (finalResults) => {
      if (!Array.isArray(finalResults)) return;
      setResults(finalResults);
      setPhase('finished');
      setNextRaceSec(10);
    };

    const handleConnectError = () => {
      // Keep preview UI usable when backend server isn't started yet.
    };

    socket.on('connect', handleConnect);
    socket.on(SOCKET_EVENTS.SERVER.ROOM_STATE, handleRoomState);
    socket.on(SOCKET_EVENTS.SERVER.RACE_START, handleRaceStart);
    socket.on(SOCKET_EVENTS.SERVER.RACE_PROGRESS, handleRaceProgress);
    socket.on(SOCKET_EVENTS.SERVER.RACE_RESULT, handleRaceResult);
    socket.on('connect_error', handleConnectError);

    if (socket.connected) {
      handleConnect();
    }

    return () => {
      socket.off('connect', handleConnect);
      socket.off(SOCKET_EVENTS.SERVER.ROOM_STATE, handleRoomState);
      socket.off(SOCKET_EVENTS.SERVER.RACE_START, handleRaceStart);
      socket.off(SOCKET_EVENTS.SERVER.RACE_PROGRESS, handleRaceProgress);
      socket.off(SOCKET_EVENTS.SERVER.RACE_RESULT, handleRaceResult);
      socket.off('connect_error', handleConnectError);
    };
  }, [roomId]);

  const handleRenameSubmit = (e) => {
    e.preventDefault();
    const cleaned = nameInput.trim().slice(0, 24) || 'Guest';
    setNameInput(cleaned);
    onNicknameChange?.(cleaned);
    const socket = getSocket();
    if (socket.connected) {
      socket.emit(SOCKET_EVENTS.CLIENT.RENAME_RACER, { name: cleaned });
    }
    setNameSaved(true);
    setTimeout(() => setNameSaved(false), 1500);
  };

  // Synchronized countdown timer using startAt + serverNow offset.
  useEffect(() => {
    if (phase !== 'countdown') return;

    const targetStart = roomState.startAt ?? Date.now() + 3000;
    const tick = () => {
      const alignedNow = Date.now() + clockOffsetMs;
      const remaining = Math.ceil((targetStart - alignedNow) / 1000);
      if (remaining <= 0) {
        raceStartMsRef.current = targetStart;
        setCountdownSec(0);
        setPhase('running');
      } else {
        setCountdownSec(remaining);
      }
    };

    tick();
    const timer = setInterval(tick, 100);
    return () => clearInterval(timer);
  }, [phase, roomState.startAt, clockOffsetMs]);

  // Elapsed timer while race is running.
  useEffect(() => {
    if (phase !== 'running') return;
    const started = raceStartMsRef.current || Date.now();
    const timer = setInterval(() => {
      setElapsedMs(Math.max(0, Date.now() + clockOffsetMs - started));
    }, 100);
    return () => clearInterval(timer);
  }, [phase, clockOffsetMs]);

  // Batch keystrokes every 200ms -> socket.emit('race:keys', { keys: [{ k, t }] })
  useEffect(() => {
    if (phase !== 'running') return;
    const socket = getSocket();

    const interval = setInterval(() => {
      if (keyBufferRef.current.length === 0) return;
      const batch = keyBufferRef.current.splice(0, 60);
      if (socket.connected) {
        socket.emit(SOCKET_EVENTS.CLIENT.RACE_KEYS, { keys: batch });
      }
    }, 200);

    return () => clearInterval(interval);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'finished') return;
    const timer = setInterval(() => {
      setNextRaceSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [phase]);

  const handleKeyStroke = (key) => {
    if (phase !== 'running') return;
    const alignedNow = Date.now() + clockOffsetRef.current;
    const rawT = raceStartMsRef.current ? alignedNow - raceStartMsRef.current : 0;
    const t = Math.max(lastKeyTRef.current, Math.round(rawT), 0);
    lastKeyTRef.current = t;

    keyBufferRef.current.push({ k: key, t });

    setTypingState((prev) => {
      const next = applyTypingKey(prev, key, alignedNow);
      if (next.completed && keyBufferRef.current.length > 0) {
        const socket = getSocket();
        if (socket.connected) {
          socket.emit(SOCKET_EVENTS.CLIENT.RACE_KEYS, {
            keys: keyBufferRef.current.splice(0, 60),
          });
        }
      }
      return next;
    });
  };

  const selfProgress = progressMap[selfIdRef.current];
  const toPercent = (pos) =>
    raceText.length > 0 ? Math.min(100, Math.round((pos / raceText.length) * 100)) : 0;
  const visualProgressPct =
    typeof selfProgress?.pos === 'number' ? toPercent(selfProgress.pos) : getTypingProgress(typingState);
  const serverWpm = selfProgress?.wpm ?? null;

  const racersWithProgress = useMemo(() => {
    const merged = roomState.racers.slice(0, 8).map((r) => {
      const p = progressMap[r.userId];
      const isSelf = r.userId === selfIdRef.current;
      return {
        ...r,
        pos: typeof p?.pos === 'number' ? toPercent(p.pos) : isSelf ? visualProgressPct : 0,
        wpm: p?.wpm ?? 0,
        done: p?.done ?? false,
      };
    });

    const sorted = [...merged].sort((a, b) => (b.pos || 0) - (a.pos || 0));
    return merged.map((r) => ({
      ...r,
      place: sorted.findIndex((x) => x.userId === r.userId) + 1,
    }));
  }, [roomState.racers, progressMap, visualProgressPct, raceText.length]);

  const copyRoomCode = () => {
    navigator.clipboard?.writeText(roomId || 'quick');
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1500);
  };

  const previewStateSwitch = (targetPhase) => {
    setErrorMsg('');
    if (targetPhase === 'countdown') {
      const future = Date.now() + 3000;
      setClockOffsetMs(0);
      setRoomState((prev) => ({
        ...prev,
        status: 'countdown',
        startAt: future,
        racers: [
          { userId: 'local-preview', name: nickname || 'Guest' },
          { userId: 'slot-2', name: 'Opponent_2' },
        ],
      }));
      setTypingState(createTypingState(raceText));
      setPhase('countdown');
      return;
    }
    if (targetPhase === 'running') {
      raceStartMsRef.current = Date.now();
      setTypingState(createTypingState(raceText));
      setElapsedMs(0);
      setPhase('running');
      return;
    }
    if (targetPhase === 'finished') {
      setResults([
        {
          userId: 'local-preview',
          name: nickname || 'Guest',
          place: 1,
          netWpm: 0,
          acc: 0,
          timeMs: elapsedMs,
          flagged: false,
          reasons: [],
        },
        {
          userId: 'slot-2',
          name: 'AntiCheat_Sample',
          place: 2,
          netWpm: 0,
          acc: 0,
          timeMs: elapsedMs + 1200,
          flagged: true,
          reasons: ['Sample flagged badge preview (awaiting server race:result)'],
        },
      ]);
      setPhase('finished');
      return;
    }
    if (targetPhase === 'error') {
      setErrorMsg('Connection to race room lost or room code invalid.');
      setPhase('error');
      return;
    }
    setPhase(targetPhase);
  };

  const selfResult = results.find((r) => r.userId === selfIdRef.current) || results[0];

  return (
    <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top Room Header */}
      <Card>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <Badge tone="accent">TypeRace Arena</Badge>
            <button
              type="button"
              onClick={copyRoomCode}
              className="btn btn-ghost btn-sm mono"
              title="Copy room code"
            >
              Room: {roomId || 'quick'} {copiedCode ? '✓' : '⧉'}
            </button>
            <Badge tone={connectionStatus === 'connected' ? 'success' : 'neutral'} dot>
              {connectionStatus === 'connected' ? 'Socket Connected' : 'Socket Disconnected'}
            </Badge>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <Badge
              tone={
                phase === 'running'
                  ? 'success'
                  : phase === 'countdown'
                    ? 'accent'
                    : phase === 'error'
                      ? 'error'
                      : 'neutral'
              }
            >
              Status: {phase.toUpperCase()}
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                const socket = getSocket();
                if (socket.connected) {
                  socket.emit(SOCKET_EVENTS.CLIENT.LEAVE_ROOM, { roomId });
                }
                navigate('/');
              }}
            >
              Leave
            </Button>
          </div>
        </div>

        {connectionStatus !== 'connected' && (
          <div
            style={{
              marginTop: '14px',
              paddingTop: '12px',
              borderTop: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
            <span style={{ fontSize: '0.8rem', color: 'var(--text-soft)' }}>
              UI State Preview (Socket offline):
            </span>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {['loading', 'waiting', 'countdown', 'running', 'finished', 'error'].map((st) => (
                <Button
                  key={st}
                  size="sm"
                  variant={phase === st ? 'primary' : 'ghost'}
                  onClick={() => previewStateSwitch(st)}
                >
                  {st}
                </Button>
              ))}
            </div>
          </div>
        )}
      </Card>

      {phase === 'loading' && (
        <Card>
          <LoadingState title="Joining race room..." description="Syncing racers and server clock." />
        </Card>
      )}

      {phase === 'error' && (
        <Card>
          <ErrorState
            title="Unable to enter race"
            description={errorMsg || 'The room could not be loaded.'}
            onRetry={() => setPhase('waiting')}
          />
        </Card>
      )}

      {(phase === 'waiting' || phase === 'countdown' || phase === 'running') && (
        <>
          {phase === 'waiting' && (
            <Card>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <EmptyState
                  title="Waiting for racers & race:start..."
                  description={
                    roomState.timeLimitSec
                      ? `Time limit: ${roomState.timeLimitSec}s · Race starts when full or launched by host.`
                      : 'Once the room fills or the host launches the race, the synchronized countdown will begin automatically.'
                  }
                />
                <form
                  onSubmit={handleRenameSubmit}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-end',
                    gap: '10px',
                    flexWrap: 'wrap',
                    maxWidth: '420px',
                    margin: '0 auto',
                    width: '100%',
                  }}
                >
                  <div style={{ flex: '1 1 200px' }}>
                    <Input
                      id="race-lobby-name"
                      label="Your Display Name"
                      value={nameInput}
                      maxLength={24}
                      placeholder="Enter your name"
                      onChange={(e) => setNameInput(e.target.value)}
                    />
                  </div>
                  <Button type="submit" variant="secondary" size="md">
                    {nameSaved ? 'Updated ✓' : 'Save Name'}
                  </Button>
                </form>
              </div>
            </Card>
          )}

          {/* Main Typing Arena + Synchronized Countdown Overlay */}
          <div className="race-arena-wrap">
            {phase === 'countdown' && (
              <div className="countdown-overlay" role="status" aria-live="assertive">
                <span className="badge badge-accent">Get Ready</span>
                <div className="countdown-number">{countdownSec > 0 ? countdownSec : 'GO!'}</div>
                <p style={{ margin: 0, color: 'var(--text-soft)', fontSize: '0.9rem' }}>
                  Synced to server clock • Hands on home row
                </p>
              </div>
            )}

            <TypingArea
              text={raceText}
              cursor={typingState.cursor}
              hasError={typingState.hasError}
              disabled={phase !== 'running'}
              onKeyStroke={handleKeyStroke}
              placeholderHint={
                phase === 'running'
                  ? 'Click here to focus and type'
                  : 'Waiting for race start...'
              }
            />
          </div>

          {/* Live Server Telemetry Strip */}
          <div className="grid-4">
            <StatsCard
              label="Server WPM"
              value={serverWpm !== null ? serverWpm : '—'}
              sub="Authoritative server score"
              accent
            />
            <StatsCard
              label="Accuracy"
              value={selfResult?.acc != null ? `${selfResult.acc}%` : '—'}
              sub="Verified on finish"
            />
            <StatsCard
              label={roomState.timeLimitSec ? 'Time Left' : 'Elapsed'}
              value={
                roomState.timeLimitSec
                  ? formatDuration(Math.max(0, roomState.timeLimitSec * 1000 - elapsedMs))
                  : formatDuration(elapsedMs)
              }
              sub={
                roomState.timeLimitSec
                  ? `Limit: ${roomState.timeLimitSec}s`
                  : phase === 'running'
                    ? 'Clock running'
                    : 'Standby'
              }
            />
            <div className="stat-card">
              <div className="stat-label">Progress</div>
              <div className="stat-value">{visualProgressPct}%</div>
              <div style={{ marginTop: '8px' }}>
                <ProgressBar value={visualProgressPct} done={typingState.completed} />
              </div>
            </div>
          </div>

          {/* Up to 8 Racers */}
          <Card>
            <div className="card-header">
              <h2 className="card-title">Racers ({racersWithProgress.length}/8)</h2>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-soft)' }}>
                Batched keystrokes every 200ms
              </span>
            </div>
            <div className="racer-list">
              {racersWithProgress.map((racer) => (
                <RacerRow
                  key={racer.userId}
                  racer={racer}
                  isSelf={racer.userId === selfIdRef.current}
                  place={racer.place}
                />
              ))}
            </div>
          </Card>
        </>
      )}

      {/* Post-Race Authoritative Results */}
      {phase === 'finished' && (
        <Card elevated>
          <div className="card-header">
            <div>
              <Badge tone="success" dot style={{ marginBottom: '8px' }}>
                Race Complete
              </Badge>
              <h2 className="page-title" style={{ fontSize: '1.6rem' }}>
                Final Standings &amp; Leaderboard
              </h2>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <Badge tone="accent">Next race in {nextRaceSec}s</Badge>
              <Button
                variant="primary"
                onClick={() => {
                  setResults([]);
                  setProgressMap({});
                  setElapsedMs(0);
                  const socket = getSocket();
                  if (socket.connected) {
                    socket.emit(SOCKET_EVENTS.CLIENT.QUICK_RACE, { name: nickname || 'Guest' });
                  }
                  setPhase('waiting');
                }}
              >
                Next Race
              </Button>
            </div>
          </div>

          {selfResult && (
            <div className="grid-4" style={{ marginBottom: '20px' }}>
              <StatsCard label="Place" value={`#${selfResult.place ?? '—'}`} accent />
              <StatsCard label="Net WPM" value={selfResult.netWpm ?? '—'} sub="Server verified" />
              <StatsCard
                label="Accuracy"
                value={selfResult.acc != null ? `${selfResult.acc}%` : '—'}
              />
              <StatsCard label="Time" value={formatDuration(selfResult.timeMs)} />
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {results.map((r) => (
              <div
                key={r.userId}
                style={{
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Badge tone={r.place === 1 ? 'accent' : 'neutral'}>#{r.place}</Badge>
                    <strong>{r.name}</strong>
                    {r.flagged && <Badge tone="error">Flagged</Badge>}
                  </div>
                  <div className="mono" style={{ display: 'flex', gap: '16px', fontSize: '0.9rem', flexWrap: 'wrap' }}>
                    <span>
                      <strong style={{ color: 'var(--accent)' }}>{r.netWpm ?? '—'}</strong> WPM
                    </span>
                    <span>{r.acc != null ? `${r.acc}%` : '—'} ACC</span>
                    <span>{formatDuration(r.timeMs)}</span>
                  </div>
                </div>

                {r.flagged && Array.isArray(r.reasons) && r.reasons.length > 0 && (
                  <div style={{ fontSize: '0.82rem', color: 'var(--error)' }}>
                    Reasons: {r.reasons.join(' • ')}
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
