import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge, Button, Card, EmptyState, Input, LoadingState } from '../components/UI.jsx';
import { api } from '../lib/api.js';
import { getSocket, SOCKET_EVENTS } from '../lib/socket.js';

export function HomePage({ nickname, onNicknameChange, connectionStatus }) {
  const navigate = useNavigate();
  const [nameError, setNameError] = useState('');
  const [joining, setJoining] = useState(false);

  const [topState, setTopState] = useState({
    loading: true,
    items: [],
    isBackendConnected: false,
  });
  const [onlineCount, setOnlineCount] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadSummary() {
      const [topRes, statsRes] = await Promise.all([api.getTodayTop(), api.getOnlineCount()]);
      if (!active) return;

      if (topRes.ok && Array.isArray(topRes.data)) {
        setTopState({ loading: false, items: topRes.data.slice(0, 5), isBackendConnected: true });
      } else {
        setTopState({ loading: false, items: [], isBackendConnected: false });
      }

      if (statsRes.ok && typeof statsRes.data?.racersOnline === 'number') {
        setOnlineCount(statsRes.data.racersOnline);
      }
    }

    loadSummary();
    return () => {
      active = false;
    };
  }, []);

  const handleQuickRace = (e) => {
    e.preventDefault();
    const cleaned = nickname.trim();
    if (cleaned.length < 2) {
      setNameError('Enter at least 2 characters for your racer nickname.');
      return;
    }

    setNameError('');
    setJoining(true);
    onNicknameChange(cleaned);

    const socket = getSocket();
    if (socket.connected) {
      socket.emit(SOCKET_EVENTS.CLIENT.QUICK_RACE, { name: cleaned });
      navigate('/race/quick');
    } else {
      // Navigate into race screen cleanly so user can connect or preview UI states.
      navigate('/race/quick');
    }
  };

  return (
    <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      <section className="hero-grid">
        <div className="hero-card">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <Badge tone="accent" dot>
                Real-Time Multiplayer Arena
              </Badge>
              <Badge tone={connectionStatus === 'connected' ? 'success' : 'neutral'} dot>
                {onlineCount !== null
                  ? `${onlineCount} Racers Online`
                  : connectionStatus === 'connected'
                    ? 'Arena Live'
                    : 'Waiting for Server'}
              </Badge>
            </div>

            <h1 className="hero-title">
              Type<span className="brand-accent">Race</span>
            </h1>
            <p className="hero-tagline">
              Race your speed. Prove your accuracy. Compete head-to-head in synchronized sprints
              with server-verified net WPM.
            </p>
          </div>

          <form onSubmit={handleQuickRace} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <Input
              id="home-nickname"
              label="Racer Nickname"
              placeholder="e.g. cyber_keys"
              maxLength={20}
              value={nickname}
              error={nameError}
              onChange={(e) => {
                onNicknameChange(e.target.value);
                if (nameError) setNameError('');
              }}
            />

            <div className="hero-actions">
              <Button type="submit" variant="primary" size="lg" disabled={joining}>
                {joining ? 'Entering Arena...' : 'Quick Race'}
              </Button>
              <Button
                variant="secondary"
                size="lg"
                onClick={() => navigate('/practice')}
              >
                Practice
              </Button>
              <Button
                variant="ghost"
                size="lg"
                onClick={() => navigate('/room/new')}
              >
                Create Room
              </Button>
            </div>
          </form>
        </div>

        <Card elevated style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '16px' }}>
          <div>
            <div className="card-header" style={{ marginBottom: '12px' }}>
              <h2 className="card-title">Today&apos;s Top</h2>
              <Badge tone={topState.isBackendConnected ? 'success' : 'neutral'}>
                {topState.isBackendConnected ? 'Live API' : 'API Pending'}
              </Badge>
            </div>

            {topState.loading ? (
              <LoadingState title="Fetching top runs..." description="Checking today's fastest sprints." />
            ) : topState.items.length > 0 ? (
              <div className="top-list">
                {topState.items.map((entry, idx) => (
                  <div className="top-row" key={`${entry.username || entry.name}-${idx}`}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      <Badge tone={idx === 0 ? 'accent' : 'neutral'}>#{idx + 1}</Badge>
                      <span style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {entry.username || entry.name}
                      </span>
                    </div>
                    <div className="mono" style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--accent)' }}>
                      {entry.netWpm ?? entry.wpm} WPM
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No verified runs yet today"
                description="Connect the leaderboard endpoint (/api/leaderboard/today) or finish a verified race to appear here."
                action={
                  <Link to="/practice" className="btn btn-secondary btn-sm">
                    Warm Up in Practice
                  </Link>
                }
              />
            )}
          </div>

          <div
            style={{
              borderTop: '1px solid var(--border)',
              paddingTop: '14px',
              display: 'flex',
              justifyContent: 'space-between',
              gap: '12px',
              flexWrap: 'wrap',
              fontSize: '0.82rem',
              color: 'var(--text-soft)',
            }}
          >
            <span>200ms keystroke batching</span>
            <span>Error-stop accuracy rules</span>
            <span>Up to 8 racers / room</span>
          </div>
        </Card>
      </section>

      <section className="grid-3">
        <Card>
          <Badge tone="accent" style={{ marginBottom: '10px' }}>01 · Synchronized</Badge>
          <h3 style={{ margin: '0 0 6px', fontSize: '1.05rem' }}>Server-Clock Countdown</h3>
          <p style={{ margin: 0, color: 'var(--text-soft)', fontSize: '0.9rem' }}>
            Every room aligns its countdown using <code className="mono">startAt</code> and{' '}
            <code className="mono">serverNow</code> so everyone launches on the exact same millisecond.
          </p>
        </Card>
        <Card>
          <Badge tone="info" style={{ marginBottom: '10px' }}>02 · Fair Play</Badge>
          <h3 style={{ margin: '0 0 6px', fontSize: '1.05rem' }}>Server-Calculated WPM</h3>
          <p style={{ margin: 0, color: 'var(--text-soft)', fontSize: '0.9rem' }}>
            Clients stream batched keystrokes every 200ms while the server validates accuracy, net WPM, and anti-cheat flags.
          </p>
        </Card>
        <Card>
          <Badge tone="success" style={{ marginBottom: '10px' }}>03 · Multi-Mode</Badge>
          <h3 style={{ margin: '0 0 6px', fontSize: '1.05rem' }}>Quotes, Code, Hinglish &amp; Numbers</h3>
          <p style={{ margin: 0, color: 'var(--text-soft)', fontSize: '0.9rem' }}>
            Train solo against a pace ghost or open a private 8-player lobby with custom invite links.
          </p>
        </Card>
      </section>
    </div>
  );
}
