import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Badge,
  Card,
  EmptyState,
  LoadingState,
  PageHeader,
  StatsCard,
} from '../components/UI.jsx';
import { api } from '../lib/api.js';
const KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
];

function TrendSvgChart({ values = [], color = '#FACC15', label = 'Value' }) {
  if (!values.length) {
    return (
      <EmptyState
        title={`No ${label.toLowerCase()} trend yet`}
        description="Complete races to populate your trend line."
      />
    );
  }

  const width = 420;
  const height = 140;
  const pad = 16;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(1, max - min);

  const points = values.map((v, i) => {
    const x =
      values.length === 1
        ? width / 2
        : pad + (i / (values.length - 1)) * (width - pad * 2);
    const y = height - pad - ((v - min) / range) * (height - pad * 2);
    return { x, y, v };
  });

  const polyline = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <div style={{ width: '100%' }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', height: 'auto', display: 'block' }}
        role="img"
        aria-label={`${label} trend chart`}
      >
        <line x1={pad} y1={height - pad} x2={width - pad} y2={height - pad} stroke="rgba(232,234,240,0.1)" />
        <line x1={pad} y1={pad} x2={width - pad} y2={pad} stroke="rgba(232,234,240,0.06)" strokeDasharray="4 4" />
        <polyline
          fill="none"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polyline}
        />
        {points.map((p, idx) => (
          <circle key={idx} cx={p.x} cy={p.y} r="4" fill={color} />
        ))}
      </svg>
      <div
        className="mono"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '0.75rem',
          color: 'var(--text-soft)',
          marginTop: '4px',
        }}
      >
        <span>Min: {min}</span>
        <span>Latest: {values[values.length - 1]}</span>
        <span>Max: {max}</span>
      </div>
    </div>
  );
}

export function ProfilePage() {
  const { username } = useParams();
  const displayName = decodeURIComponent(username || 'Guest');
  const initial = displayName.charAt(0).toUpperCase();

  const [state, setState] = useState({
    loading: true,
    connected: false,
    error: '',
    profile: null,
  });

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      setState({ loading: true, connected: false, error: '', profile: null });
      const res = await api.getUserProfile(displayName);
      if (!active) return;

      if (res.ok && res.data) {
        setState({ loading: false, connected: true, error: '', profile: res.data });
      } else {
        setState({
          loading: false,
          connected: false,
          error: res.error || 'Profile unavailable',
          profile: null,
        });
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, [displayName]);

  const stats = state.profile?.stats || {
    avgWpm: '—',
    bestWpm: '—',
    avgAccuracy: '—',
    racesCompleted: 0,
  };
  const wpmTrend = Array.isArray(state.profile?.wpmTrend) ? state.profile.wpmTrend : [];
  const accTrend = Array.isArray(state.profile?.accTrend) ? state.profile.accTrend : [];
  const weakKeys = state.profile?.weakKeys || {};
  const recentRaces = Array.isArray(state.profile?.recentRaces) ? state.profile.recentRaces : [];

  const getKeyHeatStyle = (letter) => {
    const errRate = Number(weakKeys[letter.toLowerCase()] ?? weakKeys[letter] ?? 0);
    if (!errRate) {
      return { background: 'var(--bg)', color: 'var(--text-soft)' };
    }
    if (errRate >= 15) {
      return {
        background: 'rgba(244, 63, 94, 0.25)',
        borderColor: 'rgba(244, 63, 94, 0.6)',
        color: 'var(--error)',
      };
    }
    if (errRate >= 7) {
      return {
        background: 'rgba(250, 204, 21, 0.16)',
        borderColor: 'rgba(250, 204, 21, 0.45)',
        color: 'var(--accent)',
      };
    }
    return {
      background: 'rgba(34, 197, 94, 0.12)',
      borderColor: 'rgba(34, 197, 94, 0.35)',
      color: 'var(--success)',
    };
  };

  return (
    <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title={
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '12px' }}>
            <span className="avatar self" style={{ width: '44px', height: '44px', fontSize: '1.15rem' }}>
              {initial}
            </span>
            <span>{displayName}</span>
          </span>
        }
        subtitle="Personal speed profile, accuracy history, and per-key error heatmap."
        right={
          <Badge tone={state.connected ? 'success' : 'neutral'} dot>
            {state.connected ? 'API Loaded' : state.error || 'No Profile Data'}
          </Badge>
        }
      />

      {state.loading ? (
        <Card>
          <LoadingState title="Loading player telemetry..." description={`Fetching stats for ${displayName}.`} />
        </Card>
      ) : (
        <>
          {/* Core KPIs */}
          <div className="grid-4">
            <StatsCard label="Average WPM" value={stats.avgWpm} accent />
            <StatsCard label="Best WPM" value={stats.bestWpm} />
            <StatsCard
              label="Avg Accuracy"
              value={typeof stats.avgAccuracy === 'number' ? `${stats.avgAccuracy}%` : stats.avgAccuracy}
            />
            <StatsCard label="Races Completed" value={stats.racesCompleted} />
          </div>

          {/* Trends */}
          <div className="grid-2">
            <Card>
              <div className="card-header">
                <h2 className="card-title">WPM Trend</h2>
                <Badge tone="accent">Net WPM</Badge>
              </div>
              <TrendSvgChart values={wpmTrend} color="#FACC15" label="WPM" />
            </Card>

            <Card>
              <div className="card-header">
                <h2 className="card-title">Accuracy Trend</h2>
                <Badge tone="success">Accuracy %</Badge>
              </div>
              <TrendSvgChart values={accTrend} color="#22C55E" label="Accuracy" />
            </Card>
          </div>

          {/* Weakest Keys Heatmap Grid */}
          <Card>
            <div className="card-header">
              <h2 className="card-title">Weakest Keys Heatmap</h2>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <Badge tone="success">Low Error</Badge>
                <Badge tone="accent">Moderate</Badge>
                <Badge tone="error">High Error</Badge>
              </div>
            </div>

            <div className="keyboard-heatmap">
              {KEYBOARD_ROWS.map((row, idx) => (
                <div className="kb-row" key={idx}>
                  {row.map((keyChar) => {
                    const rate = weakKeys[keyChar.toLowerCase()] ?? weakKeys[keyChar];
                    return (
                      <div
                        key={keyChar}
                        className="kb-key"
                        style={getKeyHeatStyle(keyChar)}
                        title={rate ? `${keyChar}: ${rate}% miss rate` : `${keyChar}: no errors logged`}
                      >
                        <span>{keyChar}</span>
                        {rate ? <small>{rate}%</small> : null}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </Card>

          {/* Recent Races */}
          <Card>
            <div className="card-header">
              <h2 className="card-title">Recent Races</h2>
              <Link to="/race/quick" className="btn btn-secondary btn-sm">
                Join Quick Race
              </Link>
            </div>

            {recentRaces.length > 0 ? (
              <div className="grid-3">
                {recentRaces.map((race, idx) => (
                  <div className="stat-card" key={race.id || idx}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <Badge tone={race.place === 1 ? 'accent' : 'neutral'}>#{race.place ?? '—'}</Badge>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-soft)' }}>
                        {race.mode || 'Quotes'}
                      </span>
                    </div>
                    <div className="mono" style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--accent)' }}>
                      {race.netWpm} WPM
                    </div>
                    <div style={{ marginTop: '6px', fontSize: '0.82rem', color: 'var(--text-soft)' }}>
                      {race.acc}% accuracy · {race.date || 'Recent'}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No recorded multiplayer races yet"
                description="Once /api/users/:username returns race history, your recent matches and key heatmap will populate automatically."
              />
            )}
          </Card>
        </>
      )}
    </div>
  );
}
