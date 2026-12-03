import React, { useState } from 'react';
import { Badge, Button, Card, EmptyState, PageHeader, StatsCard } from '../components/UI.jsx';

const SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'rooms', label: 'Live Rooms' },
  { id: 'flagged', label: 'Flagged Runs' },
  { id: 'users', label: 'Users' },
  { id: 'texts', label: 'Text Moderation' },
];

export function AdminPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [actionNotice, setActionNotice] = useState('');

  // UI-only integration state ready for /api/admin/* endpoints.
  const [rooms, setRooms] = useState([]);
  const [flaggedRuns, setFlaggedRuns] = useState([]);
  const [users, setUsers] = useState([]);
  const [pendingTexts, setPendingTexts] = useState([]);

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
      { id: 'U-101', name: 'cyber_keys', races: 42, avgWpm: 94, status: 'active' },
      { id: 'U-102', name: 'turbo_bot', races: 5, avgWpm: 210, status: 'review' },
    ]);
    setPendingTexts([
      {
        id: 'TXT-88',
        mode: 'Code',
        difficulty: 'Medium',
        excerpt: 'const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };',
        status: 'pending',
      },
    ]);
    setActionNotice('Loaded UI preview rows (UI-only state; wire /api/admin/* when backend is ready).');
  };

  const handleRoomClose = (id) => {
    setRooms((prev) => prev.filter((r) => r.id !== id));
    setActionNotice(`Room ${id} closed in UI preview.`);
  };

  const handleFlagAction = (id, status) => {
    setFlaggedRuns((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    setActionNotice(`Flagged run ${id} marked as ${status} in UI preview.`);
  };

  const handleUserStatus = (id, status) => {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, status } : u)));
    setActionNotice(`User ${id} updated to ${status} in UI preview.`);
  };

  const handleTextAction = (id, status) => {
    setPendingTexts((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
    setActionNotice(`Text ${id} marked ${status} in UI preview.`);
  };

  const racersOnline = rooms.reduce((sum, r) => sum + (r.racers || 0), 0);

  return (
    <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Admin Console"
        subtitle="Monitor live rooms, review anti-cheat flags, manage racers, and moderate submitted passages."
        right={
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <Badge tone="neutral">UI Integration Ready</Badge>
            <Button variant="secondary" size="sm" onClick={loadSamplePreview}>
              Preview Sample Data
            </Button>
          </div>
        }
      />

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
              {sec.id === 'texts' && pendingTexts.length > 0 && (
                <Badge tone="accent">{pendingTexts.length}</Badge>
              )}
            </button>
          ))}
        </aside>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', minWidth: 0 }}>
          {/* Overview KPIs */}
          <div className="grid-4">
            <StatsCard label="Live Rooms" value={rooms.length} accent />
            <StatsCard label="Racers Online" value={racersOnline} />
            <StatsCard label="Flagged Runs" value={flaggedRuns.length} />
            <StatsCard label="Pending Texts" value={pendingTexts.length} />
          </div>

          {(activeTab === 'overview' || activeTab === 'rooms') && (
            <Card>
              <div className="card-header">
                <h2 className="card-title">Live Rooms</h2>
                <Badge tone="info">{rooms.length} Active</Badge>
              </div>
              {rooms.length === 0 ? (
                <EmptyState
                  title="No live rooms connected"
                  description="Connect /api/admin/rooms or click Preview Sample Data to inspect the table layout."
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
                        <th>Action</th>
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
                          <td>
                            <Button variant="danger" size="sm" onClick={() => handleRoomClose(room.id)}>
                              Close Room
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

          {(activeTab === 'overview' || activeTab === 'flagged') && (
            <Card>
              <div className="card-header">
                <h2 className="card-title">Flagged Results</h2>
                <Badge tone="error">{flaggedRuns.length} Flagged</Badge>
              </div>
              {flaggedRuns.length === 0 ? (
                <EmptyState
                  title="No flagged runs"
                  description="Anti-cheat flagged submissions from race:result will appear here for review."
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
                          <Badge tone={run.status === 'dismissed' ? 'success' : 'error'}>
                            {run.status}
                          </Badge>
                        </div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-soft)', marginTop: '4px' }}>
                          {run.netWpm} WPM · {run.acc}% ACC · {run.reasons.join(', ')}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <Button variant="secondary" size="sm" onClick={() => handleFlagAction(run.id, 'dismissed')}>
                          Dismiss
                        </Button>
                        <Button variant="danger" size="sm" onClick={() => handleFlagAction(run.id, 'confirmed')}>
                          Invalidate
                        </Button>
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
                  description="Wire /api/admin/users to search, review, and moderate player accounts."
                />
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>User</th>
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
                          <td className="mono">{u.races}</td>
                          <td className="mono">{u.avgWpm}</td>
                          <td>
                            <Badge tone={u.status === 'active' ? 'success' : u.status === 'suspended' ? 'error' : 'accent'}>
                              {u.status}
                            </Badge>
                          </td>
                          <td style={{ display: 'flex', gap: '6px' }}>
                            <Button variant="secondary" size="sm" onClick={() => handleUserStatus(u.id, 'active')}>
                              Verify
                            </Button>
                            <Button variant="danger" size="sm" onClick={() => handleUserStatus(u.id, 'suspended')}>
                              Suspend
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
                <Badge tone="accent">{pendingTexts.length} Pending</Badge>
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
                        <Badge tone={txt.status === 'approved' ? 'success' : txt.status === 'rejected' ? 'error' : 'neutral'}>
                          {txt.status}
                        </Badge>
                      </div>
                      <p className="mono" style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text)' }}>
                        {txt.excerpt}
                      </p>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <Button variant="primary" size="sm" onClick={() => handleTextAction(txt.id, 'approved')}>
                          Approve
                        </Button>
                        <Button variant="danger" size="sm" onClick={() => handleTextAction(txt.id, 'rejected')}>
                          Reject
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
