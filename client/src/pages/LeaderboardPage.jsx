import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from '../components/UI.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';

const PERIOD_TABS = [
  { id: 'daily', label: 'Daily (IST)' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'all-time', label: 'All-Time' },
];

const MODE_FILTERS = [
  { id: 'all', label: 'All Modes' },
  { id: 'QUOTE', label: 'Quotes' },
  { id: 'CODE', label: 'Code' },
  { id: 'HINGLISH', label: 'Hinglish' },
  { id: 'NUMBERS', label: 'Numbers' },
];

function rankBadgeTone(rank) {
  if (rank === 1) return 'accent';
  if (rank === 2 || rank === 3) return 'success';
  return 'neutral';
}

export function LeaderboardPage() {
  const { user } = useAuth();
  const [period, setPeriod] = useState('daily');
  const [mode, setMode] = useState('all');
  const [page, setPage] = useState(1);

  const [state, setState] = useState({
    loading: true,
    error: '',
    data: null,
  });

  const loadLeaderboard = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: '' }));
    const res = await api.getLeaderboard({ period, mode, page, limit: 20 });
    if (res.ok && res.data) {
      setState({ loading: false, error: '', data: res.data });
    } else {
      setState({
        loading: false,
        error: res.error || 'Could not load leaderboard',
        data: null,
      });
    }
  }, [period, mode, page]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  const items = state.data?.items || [];
  const totalPages = state.data?.totalPages || 0;
  const yourRank = state.data?.yourRank || null;
  const minRacesRequired = state.data?.minRacesRequired ?? 10;

  return (
    <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Verified Leaderboards"
        subtitle={`Ranked by best unflagged Net WPM · Minimum ${minRacesRequired} lifetime unflagged races required · Daily resets at 00:00 IST.`}
        right={
          <Badge tone="success" dot>
            Anti-Cheat Filtered
          </Badge>
        }
      />

      {/* Pinned Current User Rank */}
      <Card elevated>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          {yourRank ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <Badge tone={yourRank.rank ? rankBadgeTone(yourRank.rank) : 'neutral'}>
                  {yourRank.rank ? `Your Rank #${yourRank.rank}` : 'Unranked in Filter'}
                </Badge>
                <div>
                  <div style={{ fontWeight: 700 }}>{yourRank.username}</div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-soft)' }}>
                    {yourRank.qualified
                      ? `${yourRank.totalUnflaggedRaces} unflagged races completed`
                      : `Complete ${yourRank.racesNeeded} more unflagged race${yourRank.racesNeeded === 1 ? '' : 's'} (${yourRank.totalUnflaggedRaces}/${minRacesRequired}) to qualify`}
                  </div>
                </div>
              </div>

              <div className="mono" style={{ display: 'flex', gap: '18px', alignItems: 'center', flexWrap: 'wrap' }}>
                <div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-soft)', display: 'block' }}>
                    BEST NET WPM
                  </span>
                  <strong style={{ fontSize: '1.15rem', color: 'var(--accent)' }}>
                    {yourRank.bestNetWpm ?? '—'}
                  </strong>
                </div>
                <div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-soft)', display: 'block' }}>
                    ACCURACY
                  </span>
                  <strong style={{ fontSize: '1.15rem' }}>
                    {yourRank.acc !== null && yourRank.acc !== undefined ? `${yourRank.acc}%` : '—'}
                  </strong>
                </div>
              </div>
            </>
          ) : user?.role === 'GUEST' ? (
            <>
              <div>
                <div style={{ fontWeight: 700 }}>Racing as Guest ({user.username})</div>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-soft)' }}>
                  Guest runs are not saved to leaderboards. Register a Racer account to pin your rank.
                </div>
              </div>
              <Link to="/register" className="btn btn-primary btn-sm">
                Create Racer Account
              </Link>
            </>
          ) : user?.role === 'ADMIN' ? (
            <div style={{ fontSize: '0.9rem', color: 'var(--text-soft)' }}>
              Signed in as <strong style={{ color: 'var(--text)' }}>{user.username}</strong> (Admin accounts do not compete on racer leaderboards).
            </div>
          ) : (
            <>
              <div>
                <div style={{ fontWeight: 700 }}>Want to pin your rank here?</div>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-soft)' }}>
                  Sign in as a Racer to track your standing across Daily, Weekly, and All-Time boards.
                </div>
              </div>
              <Link to="/login" className="btn btn-primary btn-sm">
                Sign In
              </Link>
            </>
          )}
        </div>
      </Card>

      {/* Filters */}
      <Card>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '14px',
            flexWrap: 'wrap',
            marginBottom: '18px',
          }}
        >
          <div className="pill-group" role="tablist" aria-label="Leaderboard timeframe">
            {PERIOD_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={period === tab.id}
                className={`pill-btn ${period === tab.id ? 'active' : ''}`}
                onClick={() => {
                  setPeriod(tab.id);
                  setPage(1);
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="pill-group" role="group" aria-label="Mode filter">
            {MODE_FILTERS.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`pill-btn ${mode === m.id ? 'active' : ''}`}
                onClick={() => {
                  setMode(m.id);
                  setPage(1);
                }}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {state.loading ? (
          <LoadingState title="Loading rankings..." description="Aggregating verified race results." />
        ) : state.error ? (
          <ErrorState
            title="Could not load leaderboard"
            description={state.error}
            onRetry={loadLeaderboard}
          />
        ) : items.length === 0 ? (
          <EmptyState
            title="No qualifying racers for this filter yet"
            description="Complete 10 unflagged multiplayer races to appear on this leaderboard."
            action={
              <Link to="/race/quick" className="btn btn-primary btn-sm">
                Start Quick Race
              </Link>
            }
          />
        ) : (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left', padding: '10px 8px', color: 'var(--text-soft)', fontSize: '0.8rem' }}>Rank</th>
                    <th style={{ textAlign: 'left', padding: '10px 8px', color: 'var(--text-soft)', fontSize: '0.8rem' }}>Racer</th>
                    <th style={{ textAlign: 'left', padding: '10px 8px', color: 'var(--text-soft)', fontSize: '0.8rem' }}>Mode</th>
                    <th style={{ textAlign: 'right', padding: '10px 8px', color: 'var(--text-soft)', fontSize: '0.8rem' }}>Net WPM</th>
                    <th style={{ textAlign: 'right', padding: '10px 8px', color: 'var(--text-soft)', fontSize: '0.8rem' }}>Accuracy</th>
                    <th style={{ textAlign: 'right', padding: '10px 8px', color: 'var(--text-soft)', fontSize: '0.8rem' }}>Races</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((row) => {
                    const isSelf = user?.id && String(user.id) === String(row.userId);
                    return (
                      <tr
                        key={`${row.userId}-${row.rank}`}
                        style={{
                          borderTop: '1px solid var(--border)',
                          background: isSelf ? 'rgba(250, 204, 21, 0.08)' : 'transparent',
                        }}
                      >
                        <td style={{ padding: '12px 8px' }}>
                          <Badge tone={rankBadgeTone(row.rank)}>#{row.rank}</Badge>
                        </td>
                        <td style={{ padding: '12px 8px', fontWeight: 600 }}>
                          <Link
                            to={`/u/${encodeURIComponent(row.username)}`}
                            style={{ color: isSelf ? 'var(--accent)' : 'var(--text)', textDecoration: 'none' }}
                          >
                            {row.username}
                          </Link>
                        </td>
                        <td style={{ padding: '12px 8px', fontSize: '0.84rem', color: 'var(--text-soft)' }}>
                          {row.mode}
                        </td>
                        <td className="mono" style={{ padding: '12px 8px', textAlign: 'right', fontWeight: 700, color: 'var(--accent)' }}>
                          {row.bestNetWpm}
                        </td>
                        <td className="mono" style={{ padding: '12px 8px', textAlign: 'right' }}>
                          {row.acc}%
                        </td>
                        <td className="mono" style={{ padding: '12px 8px', textAlign: 'right', color: 'var(--text-soft)' }}>
                          {row.totalUnflaggedRaces}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px', flexWrap: 'wrap', gap: '10px' }}>
                <span style={{ fontSize: '0.84rem', color: 'var(--text-soft)' }}>
                  Page {page} of {totalPages}
                </span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}

export default LeaderboardPage;
