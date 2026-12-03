import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, Card, Input, PageHeader } from '../components/UI.jsx';
import { DIFFICULTIES, TEXT_MODES } from '../lib/sampleTexts.js';
import { getSocket, SOCKET_EVENTS } from '../lib/socket.js';

const TIME_LIMIT_OPTIONS = [
  { label: 'No Limit', value: 0 },
  { label: '30s', value: 30 },
  { label: '60s', value: 60 },
  { label: '90s', value: 90 },
  { label: '120s', value: 120 },
];

export function CreateRoomPage({ nickname = '', onNicknameChange }) {
  const navigate = useNavigate();

  const [title, setTitle] = useState('Friday Night Sprint');
  const [mode, setMode] = useState('Quotes');
  const [difficulty, setDifficulty] = useState('Medium');
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [timeLimitSec, setTimeLimitSec] = useState(60);
  const [finishOnFirst, setFinishOnFirst] = useState(true);

  const [playerName, setPlayerName] = useState(() => nickname || '');
  const [nameSaved, setNameSaved] = useState(false);

  const [lobbyRoom, setLobbyRoom] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setPlayerName(nickname || '');
  }, [nickname]);

  useEffect(() => {
    const socket = getSocket();
    const handleRoomState = (payload) => {
      if (!payload || !Array.isArray(payload.racers)) return;
      setLobbyRoom((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          timeLimitSec: payload.timeLimitSec ?? prev.timeLimitSec,
          finishOnFirst: payload.finishOnFirst ?? prev.finishOnFirst,
          participants: payload.racers.map((r, idx) => ({
            userId: r.userId,
            name: r.name,
            isHost: idx === 0,
          })),
        };
      });
    };

    socket.on(SOCKET_EVENTS.SERVER.ROOM_STATE, handleRoomState);
    return () => socket.off(SOCKET_EVENTS.SERVER.ROOM_STATE, handleRoomState);
  }, []);

  const handleCreate = (e) => {
    e.preventDefault();
    const socket = getSocket();
    const roomTitle = title.trim() || 'Private Room';
    const initialName = (playerName || nickname || '').trim() || 'Host';

    if (socket.connected) {
      socket.emit(
        SOCKET_EVENTS.CLIENT.CREATE_ROOM,
        {
          title: roomTitle,
          mode,
          difficulty,
          maxPlayers,
          timeLimitSec: timeLimitSec > 0 ? timeLimitSec : null,
          finishOnFirst,
          name: initialName,
        },
        (ack) => {
          if (ack?.roomId) {
            setLobbyRoom({
              roomId: ack.roomId,
              title: roomTitle,
              mode,
              difficulty,
              maxPlayers,
              timeLimitSec: ack.timeLimitSec ?? (timeLimitSec > 0 ? timeLimitSec : null),
              finishOnFirst: ack.finishOnFirst ?? finishOnFirst,
              participants: (ack.racers || [{ userId: socket.id, name: initialName }]).map(
                (r, idx) => ({ ...r, isHost: idx === 0 })
              ),
            });
          }
        }
      );
      return;
    }

    const generatedCode = Math.random().toString(36).slice(2, 8).toUpperCase();
    setLobbyRoom({
      roomId: generatedCode,
      title: roomTitle,
      mode,
      difficulty,
      maxPlayers,
      timeLimitSec: timeLimitSec > 0 ? timeLimitSec : null,
      finishOnFirst,
      participants: [{ userId: 'host', name: initialName, isHost: true }],
    });
  };

  const handleSaveName = (e) => {
    e.preventDefault();
    const cleaned = playerName.trim().slice(0, 24) || 'Host';
    setPlayerName(cleaned);
    onNicknameChange?.(cleaned);

    const socket = getSocket();
    if (socket.connected) {
      socket.emit(SOCKET_EVENTS.CLIENT.RENAME_RACER, { name: cleaned });
    } else if (lobbyRoom) {
      setLobbyRoom((prev) => ({
        ...prev,
        participants: prev.participants.map((p, idx) =>
          idx === 0 ? { ...p, name: cleaned } : p
        ),
      }));
    }

    setNameSaved(true);
    setTimeout(() => setNameSaved(false), 1600);
  };

  const inviteUrl = lobbyRoom ? `${window.location.origin}/race/${lobbyRoom.roomId}` : '';

  const copyInvite = () => {
    if (!inviteUrl) return;
    navigator.clipboard?.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleStartRace = () => {
    if (!lobbyRoom) return;
    const cleaned = playerName.trim().slice(0, 24);
    if (cleaned) {
      onNicknameChange?.(cleaned);
    }
    const socket = getSocket();
    if (socket.connected) {
      if (cleaned) {
        socket.emit(SOCKET_EVENTS.CLIENT.RENAME_RACER, { name: cleaned });
      }
      socket.emit(SOCKET_EVENTS.CLIENT.START_ROOM, { roomId: lobbyRoom.roomId });
    }
    navigate(`/race/${lobbyRoom.roomId}`);
  };

  const handleLeaveRoom = () => {
    if (lobbyRoom) {
      const socket = getSocket();
      if (socket.connected) {
        socket.emit(SOCKET_EVENTS.CLIENT.LEAVE_ROOM, { roomId: lobbyRoom.roomId });
      }
    }
    setLobbyRoom(null);
  };

  return (
    <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Private Room Lobby"
        subtitle="Configure custom match rules, set a time limit, enter your name after creating, and launch."
        right={<Badge tone="accent">Up to 8 Players</Badge>}
      />

      {!lobbyRoom ? (
        <div className="grid-2">
          <Card>
            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <Input
                id="room-title"
                label="Room Title"
                value={title}
                maxLength={40}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Squad Warmup"
              />

              <div className="field">
                <span className="field-label">Text Mode</span>
                <div className="pill-group">
                  {TEXT_MODES.map((m) => (
                    <button
                      type="button"
                      key={m}
                      className={`pill-btn ${mode === m ? 'active' : ''}`}
                      onClick={() => setMode(m)}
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
                      onClick={() => setDifficulty(d)}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <label className="field-label" htmlFor="max-players">
                  Max Players ({maxPlayers})
                </label>
                <div className="pill-group" id="max-players">
                  {[2, 4, 6, 8].map((count) => (
                    <button
                      type="button"
                      key={count}
                      className={`pill-btn mono ${maxPlayers === count ? 'active' : ''}`}
                      onClick={() => setMaxPlayers(count)}
                    >
                      {count} Players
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
                      className={`pill-btn mono ${timeLimitSec === opt.value ? 'active' : ''}`}
                      onClick={() => setTimeLimitSec(opt.value)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <span className="field-label">Finish Rule</span>
                <div className="pill-group">
                  <button
                    type="button"
                    className={`pill-btn ${finishOnFirst ? 'active' : ''}`}
                    onClick={() => setFinishOnFirst(true)}
                  >
                    1st Finisher Ends Race
                  </button>
                  <button
                    type="button"
                    className={`pill-btn ${!finishOnFirst ? 'active' : ''}`}
                    onClick={() => setFinishOnFirst(false)}
                  >
                    Wait For All
                  </button>
                </div>
              </div>

              <Button type="submit" variant="primary" size="lg">
                Create Room
              </Button>
            </form>
          </Card>

          <Card elevated style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '16px' }}>
            <div>
              <div className="card-header">
                <h2 className="card-title">Lobby Summary</h2>
                <Badge tone="info">Host Controls</Badge>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div className="top-row">
                  <span style={{ color: 'var(--text-soft)' }}>Title</span>
                  <strong>{title || 'Private Room'}</strong>
                </div>
                <div className="top-row">
                  <span style={{ color: 'var(--text-soft)' }}>Mode</span>
                  <Badge tone="accent">{mode}</Badge>
                </div>
                <div className="top-row">
                  <span style={{ color: 'var(--text-soft)' }}>Difficulty</span>
                  <strong>{difficulty}</strong>
                </div>
                <div className="top-row">
                  <span style={{ color: 'var(--text-soft)' }}>Capacity</span>
                  <strong className="mono">{maxPlayers} racers</strong>
                </div>
                <div className="top-row">
                  <span style={{ color: 'var(--text-soft)' }}>Time Limit</span>
                  <strong className="mono">{timeLimitSec > 0 ? `${timeLimitSec}s` : 'No Limit'}</strong>
                </div>
                <div className="top-row">
                  <span style={{ color: 'var(--text-soft)' }}>Finish Rule</span>
                  <strong>{finishOnFirst ? '1st Finisher' : 'All Finish'}</strong>
                </div>
              </div>
            </div>

            <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-soft)' }}>
              After creating the room, you can enter your display name, share the invite link, and launch the race.
            </p>
          </Card>
        </div>
      ) : (
        <div className="grid-2">
          <Card elevated>
            <div className="card-header">
              <div>
                <Badge tone="success" dot style={{ marginBottom: '6px' }}>
                  Lobby Active
                </Badge>
                <h2 className="card-title" style={{ fontSize: '1.25rem' }}>
                  {lobbyRoom.title}
                </h2>
              </div>
              <Badge tone="accent" className="mono">
                CODE: {lobbyRoom.roomId}
              </Badge>
            </div>

            <form
              onSubmit={handleSaveName}
              style={{
                display: 'flex',
                alignItems: 'flex-end',
                gap: '10px',
                flexWrap: 'wrap',
                marginBottom: '16px',
              }}
            >
              <div style={{ flex: '1 1 200px' }}>
                <Input
                  id="lobby-player-name"
                  label="Enter Your Name"
                  value={playerName}
                  maxLength={24}
                  placeholder="Enter your display name"
                  onChange={(e) => setPlayerName(e.target.value)}
                />
              </div>
              <Button type="submit" variant="secondary" size="md">
                {nameSaved ? 'Saved ✓' : 'Save Name'}
              </Button>
            </form>

            <div
              style={{
                background: 'var(--bg)',
                border: '1px solid var(--border-strong)',
                borderRadius: 'var(--radius-md)',
                padding: '14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexWrap: 'wrap',
                marginBottom: '18px',
              }}
            >
              <span className="mono" style={{ fontSize: '0.84rem', wordBreak: 'break-all' }}>
                {inviteUrl}
              </span>
              <Button variant="secondary" size="sm" onClick={copyInvite}>
                {copied ? 'Copied!' : 'Copy Invite'}
              </Button>
            </div>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <Button variant="primary" size="lg" onClick={handleStartRace}>
                Start Race
              </Button>
              <Button variant="danger" size="lg" onClick={handleLeaveRoom}>
                Leave Room
              </Button>
            </div>
          </Card>
          <Card>
            <div className="card-header">
              <h2 className="card-title">
                Participants ({lobbyRoom.participants.length}/{lobbyRoom.maxPlayers})
              </h2>
              <Badge>
                {lobbyRoom.mode} · {lobbyRoom.timeLimitSec ? `${lobbyRoom.timeLimitSec}s` : 'No Limit'}
              </Badge>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {Array.from({ length: lobbyRoom.maxPlayers }).map((_, idx) => {
                const player = lobbyRoom.participants[idx];
                return (
                  <div className="top-row" key={idx}>
                    {player ? (
                      <>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div className="avatar self">{player.name.charAt(0).toUpperCase()}</div>
                          <strong>{player.name}</strong>
                        </div>
                        <Badge tone={player.isHost ? 'accent' : 'success'}>
                          {player.isHost ? 'Host' : 'Ready'}
                        </Badge>
                      </>
                    ) : (
                      <>
                        <span style={{ color: 'var(--muted)' }}>Open Slot #{idx + 1}</span>
                        <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>Waiting...</span>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
