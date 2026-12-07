import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Badge, Button } from './UI.jsx';

export function Navbar({ nickname = '', connectionStatus }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const trimmedName = nickname.trim();
  const profileHandle = user?.role !== 'GUEST' ? user?.username || trimmedName : trimmedName;

  const navItems = [
    { to: '/', label: 'Home', end: true },
    { to: '/practice', label: 'Practice' },
    { to: '/room/new', label: 'Create Room' },
    { to: '/leaderboard', label: 'Leaderboard' },
    ...(profileHandle ? [{ to: `/u/${encodeURIComponent(profileHandle)}`, label: 'Profile' }] : []),
    { to: '/texts/submit', label: 'Submit Text' },
    ...(user?.role === 'ADMIN' || !user ? [{ to: '/admin', label: 'Admin' }] : []),
  ];

  // Close drawer automatically on route change or Escape key.
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const statusTone =
    connectionStatus === 'connected'
      ? 'success'
      : connectionStatus === 'connecting'
        ? 'accent'
        : 'neutral';

  const statusLabel =
    connectionStatus === 'connected'
      ? 'Socket Live'
      : connectionStatus === 'connecting'
        ? 'Connecting'
        : 'Preview Mode';

  const isInRace = location.pathname.startsWith('/race/');

  return (
    <nav className="navbar" aria-label="Main navigation">
      <div className="container navbar-inner">
        <Link to="/" className="brand-link" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark">
            <img src="/logo.svg" alt="TypeRace logo" className="brand-logo" width="34" height="34" />
          </span>
          <span className="brand-wordmark">
            Type<span className="brand-accent">Race</span>
          </span>
        </Link>

        <div className="nav-links" role="menubar" aria-label="Primary sections">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
        </div>

        <div className="nav-right">
          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Link
                to={profileHandle ? `/u/${encodeURIComponent(profileHandle)}` : '/leaderboard'}
                className="nav-user-chip"
                title={`Signed in as ${user.username} (${user.role})`}
              >
                <span className="nav-user-avatar" aria-hidden="true">
                  {user.username.charAt(0).toUpperCase()}
                </span>
                <span className="nav-user-name">{user.username}</span>
                {user.role === 'ADMIN' && (
                  <span
                    style={{
                      fontSize: '0.66rem',
                      fontWeight: 700,
                      letterSpacing: '0.04em',
                      color: 'var(--accent)',
                      padding: '1px 5px',
                      borderRadius: 'var(--radius-full)',
                      background: 'var(--accent-dim)',
                    }}
                  >
                    ADMIN
                  </span>
                )}
              </Link>
              <Button variant="ghost" size="sm" onClick={logout}>
                Log Out
              </Button>
            </div>
          ) : (
            <>
              {trimmedName && (
                <Link
                  to={`/u/${encodeURIComponent(trimmedName)}`}
                  className="nav-user-chip"
                  title={`View profile for ${trimmedName}`}
                >
                  <span className="nav-user-avatar" aria-hidden="true">
                    {trimmedName.charAt(0).toUpperCase()}
                  </span>
                  <span className="nav-user-name">{trimmedName}</span>
                </Link>
              )}
              <Link to="/login" className="btn btn-secondary btn-sm">
                Sign In
              </Link>
              <Link to="/register" className="btn btn-ghost btn-sm nav-signup-btn">
                Sign Up
              </Link>
            </>
          )}

          <Badge tone={statusTone} dot className="nav-status-badge">
            {statusLabel}
          </Badge>

          {!isInRace && (
            <Button
              variant="primary"
              size="sm"
              className="nav-cta"
              onClick={() => navigate('/race/quick')}
            >
              Quick Race
            </Button>
          )}

          <button
            type="button"
            className="nav-toggle"
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>

      <div id="mobile-nav-drawer" className={`mobile-drawer ${menuOpen ? 'open' : ''}`}>
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setMenuOpen(false)}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            {item.label}
          </NavLink>
        ))}
        {!user && (
          <>
            <NavLink
              to="/login"
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Sign In
            </NavLink>
            <NavLink
              to="/register"
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Sign Up
            </NavLink>
            <NavLink
              to="/admin/login"
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Admin Sign In
            </NavLink>
          </>
        )}
        {!isInRace && (
          <Button
            variant="primary"
            size="md"
            style={{ marginTop: '6px', width: '100%' }}
            onClick={() => {
              setMenuOpen(false);
              navigate('/race/quick');
            }}
          >
            Start Quick Race
          </Button>
        )}
      </div>
    </nav>
  );
}
