import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingState,
  PageHeader,
  StatsCard,
} from '../components/UI.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';

const SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'rooms', label: 'Live Rooms' },
  { id: 'flagged', label: 'Flagged Runs' },
  { id: 'users', label: 'Users' },
  { id: 'texts', label: 'Text Moderation' },
];

export function AdminPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [activeTab, setActiveTab] = useState('overview');
  const [actionNotice, setActionNotice] = useState('');
  const [loading, setLoading] = useState(false);

  const [rooms, setRooms] = useState([]);
  const [flaggedRuns, setFlaggedRuns] = useState([]);
  const [users, setUsers] = useState([]);
  const [pendingTexts, setPendingTexts] = useState([]);
  const [metricsSummary, setMetricsSummary] = useState({
    usersCount: 0,
    resultsCount: 0,
    flaggedCount: 0,
    pendingTextsCount: 0,
  });

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    const [metricsRes, textsRes, usersRes] = await Promise.all([
      api.getAdminMetrics(),
      api.getAdminTexts({ status: 'all', limit: 50 }),
      api.getAdminUsers({ limit: 50 }),
    ]);
    setLoading(false);

    if (metricsRes.ok && metricsRes.data) {
      const d = metricsRes.data;
      setRooms(d.rooms?.rooms || []);
      setFlaggedRuns(
        (d.flaggedRuns || []).map((run) => ({
          id: run.id || run.raceId,
          user: run.user,
          netWpm: run.netWpm,
          acc: run.acc,
          reasons: run.reasons || [],
          status: 'flagged',
        })),
      );
      setMetricsSummary({
        usersCount: d.usersCount ?? 0,
        resultsCount: d.resultsCount ?? 0,
        flaggedCount: d.flaggedCount ?? 0,
        pendingTextsCount: d.texts?.pending ?? 0,
      });
    }

    if (textsRes.ok && textsRes.data?.items) {
      setPendingTexts(
        textsRes.data.items.map((t) => ({
          id: t.id || t._id,
          mode: t.mode,
          difficulty: t.difficulty,
          excerpt: t.body,
          status: t.status,
        })),
      );
    }

    if (usersRes.ok && usersRes.data?.items) {
      setUsers(
        usersRes.data.items.map((u) => ({
          id: u.id || u._id,
          name: u.username,
          email: u.email,
          role: u.role,
          races: u.stats?.races ?? 0,
          avgWpm: u.stats?.avgWpm ?? 0,
          isBanned: Boolean(u.isBanned),
        })),
      );
    }
  }, [isAdmin]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const loadSamplePreview = () => {
    setRooms([
      { id: 'RM-94A', title: 'Quick Sprint #4', racers: 6, max: 8, status: 'running' },
      { id: 'RM-12K', title: 'Code Lobby', racers: 3, max: 4, status: 'waiting' },
    ]);
    setFlaggedRuns([
      {
        id: 'RUN-501',
        user: 'turbo_bot',
        netWpm: 245,
        acc: 99.8,
        reasons: ['Burst interval < 12ms'],
        status: 'pending',
      },
    ]);
    setUsers([
      { id: 'U-101', name: 'cyber_keys', role: 'RACER', races: 42, avgWpm: 94, isBanned: false },
      { id: 'U-102', name: 'turbo_bot', role: 'RACER', races: 5, avgWpm: 210, isBanned: true },
    ]);
    setPendingTexts([
      {
        id: 'TXT-88',
        mode: 'CODE',
        difficulty: 'MEDIUM',
        excerpt: 'const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };',
        status: 'PENDING',
      },
    ]);
    setActionNotice('Loaded UI preview rows.');
  };

  const handleUserBanToggle = async (targetUser) => {
    if (!isAdmin) {
      setUsers((prev) =>
        prev.map((u) => (u.id === targetUser.id ? { ...u, isBanned: !u.isBanned } : u)),
      );
      setActionNotice(`User ${targetUser.name} toggled in UI preview.`);
      return;
    }

    const res = await api.updateAdminUserBan(targetUser.id, !targetUser.isBanned);
    if (res.ok && res.data?.user) {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === targetUser.id ? { ...u, isBanned: Boolean(res.data.user.isBanned) } : u,
        ),
      );
      setActionNotice(res.message || `Updated ${targetUser.name}`);
    } else {
      setActionNotice(res.error || 'Failed to update user status');
    }
  };

  const handleTextAction = async (id, nextStatus) => {
    if (!isAdmin) {
      setPendingTexts((prev) =>
        prev.map((t) => (t.id === id ? { ...t, status: nextStatus } : t)),
      );
      setActionNotice(`Text ${id} marked ${nextStatus} in UI preview.`);
      return;
    }

    const res = await api.updateAdminText(id, { status: nextStatus });
    if (res.ok && res.data?.text) {
      setPendingTexts((prev) =>
        prev.map((t) => (t.id === id ? { ...t, status: res.data.text.status } : t)),
      );
      setActionNotice(`Text updated to ${res.data.text.status}.`);
    } else {
      setActionNotice(res.error || 'Failed to update text status');
    }
  };

  const pendingQueueCount = pendingTexts.filter((t) => t.status === 'PENDING').length;

  return (
    <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Admin Console"
        subtitle="Monitor live rooms, review anti-cheat flags, ban/unban users, and moderate submitted passages."
        right={
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <Badge tone={isAdmin ? 'success' : 'neutral'} dot>
              {isAdmin ? 'Admin API Live' : 'Admin Login Required'}
            </Badge>
            {isAdmin ? (
              <Button variant="secondary" size="sm" onClick={loadAdminData}>
                Refresh Data
              </Button>
            ) : (
              <Button variant="secondary" size="sm" onClick={loadSamplePreview}>
                Preview Sample Data
              </Button>
            )}
          </div>
        }
      />

      {!isAdmin && (
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-soft)' }}>
              Sign in or register an <strong style={{ color: 'var(--text)' }}>ADMIN</strong> account to manage live texts, users, and server metrics.
            </span>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <Link to="/admin/login" className="btn btn-primary btn-sm">
                Admin Sign In
              </Link>
              <Link to="/admin/signup" className="btn btn-secondary btn-sm">
                Admin Sign Up
              </Link>
            </div>
          </div>
        </Card>
      )}

      {actionNotice && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--accent-dim)',
            border: '1px solid rgba(250, 204, 21, 0.35)',
            color: 'var(--accent)',
            fontSize: '0.86rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <span>{actionNotice}</span>
          <button
            type="button"
            onClick={() => setActionNotice('')}
            style={{ background: 'none', border: 'none', color: 'inherit', fontWeight: 700 }}
          >
            ✕
          </button>
        </div>
      )}

      <div className="admin-layout">
        <aside className="admin-sidebar" aria-label="Admin sections">
          {SECTIONS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              className={`admin-nav-btn ${activeTab === sec.id ? 'active' : ''}`}
              onClick={() => setActiveTab(sec.id)}
            >
              <span>{sec.label}</span>
              {sec.id === 'flagged' && flaggedRuns.length > 0 && (
                <Badge tone="error">{flaggedRuns.length}</Badge>
              )}
              {sec.id === 'texts' && pendingQueueCount > 0 && (
                <Badge tone="accent">{pendingQueueCount}</Badge>
              )}
            </button>
          ))}
        </aside>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', minWidth: 0 }}>
          {loading && (
            <Card>
              <LoadingState title="Loading admin telemetry..." description="Syncing texts, users, and metrics." />
            </Card>
          )}

          <div className="grid-4">
            <StatsCard label="Users" value={users.length || metricsSummary.usersCount} accent />
            <StatsCard label="Recorded Results" value={metricsSummary.resultsCount} />
            <StatsCard label="Flagged Runs" value={flaggedRuns.length || metricsSummary.flaggedCount} />
            <StatsCard label="Pending Texts" value={pendingQueueCount || metricsSummary.pendingTextsCount} />
          </div>

          {(activeTab === 'overview' || activeTab === 'rooms') && (
            <Card>
              <div className="card-header">
                <h2 className="card-title">Live Rooms</h2>
                <Badge tone="info">{rooms.length} Active</Badge>
              </div>
              {rooms.length === 0 ? (
                <EmptyState
                  title="No active rooms right now"
                  description="Active quick-race and private rooms will appear here as players connect."
                />
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Room</th>
                        <th>Players</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rooms.map((room) => (
                        <tr key={room.id}>
                          <td className="mono">{room.id}</td>
                          <td>{room.title}</td>
                          <td className="mono">{room.racers}/{room.max}</td>
                          <td>
                            <Badge tone={room.status === 'running' ? 'success' : 'accent'}>
                              {room.status}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}

          {(activeTab === 'overview' || activeTab === 'flagged') && (
            <Card>
              <div className="card-header">
                <h2 className="card-title">Flagged Results</h2>
                <Badge tone="error">{flaggedRuns.length} Flagged</Badge>
              </div>
              {flaggedRuns.length === 0 ? (
                <EmptyState
                  title="No flagged runs"
                  description="Anti-cheat flagged submissions from completed races will appear here."
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {flaggedRuns.map((run) => (
                    <div className="top-row" key={run.id} style={{ flexWrap: 'wrap' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                            {run.id}
                          </span>
                          <strong>{run.user}</strong>
                          <Badge tone="error">{run.status}</Badge>
                        </div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-soft)', marginTop: '4px' }}>
                          {run.netWpm} WPM · {run.acc}% ACC · {run.reasons.join(', ')}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {(activeTab === 'overview' || activeTab === 'users') && (
            <Card>
              <div className="card-header">
                <h2 className="card-title">Users</h2>
                <Badge>{users.length} Listed</Badge>
              </div>
              {users.length === 0 ? (
                <EmptyState
                  title="No user records loaded"
                  description="Sign in as Admin to inspect accounts and manage bans."
                />
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>Role</th>
                        <th>Races</th>
                        <th>Avg WPM</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((u) => (
                        <tr key={u.id}>
                          <td><strong>{u.name}</strong></td>
                          <td>{u.role}</td>
                          <td className="mono">{u.races}</td>
                          <td className="mono">{u.avgWpm}</td>
                          <td>
                            <Badge tone={u.isBanned ? 'error' : 'success'}>
                              {u.isBanned ? 'BANNED' : 'ACTIVE'}
                            </Badge>
                          </td>
                          <td>
                            <Button
                              variant={u.isBanned ? 'secondary' : 'danger'}
                              size="sm"
                              disabled={u.role === 'ADMIN'}
                              onClick={() => handleUserBanToggle(u)}
                            >
                              {u.isBanned ? 'Unban' : 'Ban'}
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}

          {(activeTab === 'overview' || activeTab === 'texts') && (
            <Card>
              <div className="card-header">
                <h2 className="card-title">Text Moderation</h2>
                <Badge tone="accent">{pendingQueueCount} Pending</Badge>
              </div>
              {pendingTexts.length === 0 ? (
                <EmptyState
                  title="Moderation queue empty"
                  description="Community submissions from /texts/submit will appear here for approval."
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {pendingTexts.map((txt) => (
                    <div
                      key={txt.id}
                      style={{
                        background: 'var(--bg)',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-md)',
                        padding: '14px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <Badge tone="accent">{txt.mode}</Badge>
                          <Badge>{txt.difficulty}</Badge>
                        </div>
                        <Badge
                          tone={
                            txt.status === 'ACTIVE'
                              ? 'success'
                              : txt.status === 'DISABLED'
                                ? 'error'
                                : 'neutral'
                          }
                        >
                          {txt.status}
                        </Badge>
                      </div>
                      <p className="mono" style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text)' }}>
                        {txt.excerpt}
                      </p>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <Button
                          variant="primary"
                          size="sm"
                          disabled={txt.status === 'ACTIVE'}
                          onClick={() => handleTextAction(txt.id, 'ACTIVE')}
                        >
                          Approve
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          disabled={txt.status === 'DISABLED'}
                          onClick={() => handleTextAction(txt.id, 'DISABLED')}
                        >
                          Disable
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
