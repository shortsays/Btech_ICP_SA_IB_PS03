import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Badge, Button } from './UI.jsx';

export function Navbar({ nickname, connectionStatus }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const profileHandle = user?.role !== 'GUEST' ? user?.username || nickname : nickname;

  const navItems = [
    { to: '/', label: 'Home', end: true },
    { to: '/practice', label: 'Practice' },
    { to: '/room/new', label: 'Create Room' },
    { to: '/leaderboard', label: 'Leaderboard' },
    ...(profileHandle ? [{ to: `/u/${encodeURIComponent(profileHandle)}`, label: 'Profile' }] : []),
    { to: '/texts/submit', label: 'Submit Text' },
    ...(user?.role === 'ADMIN' || !user ? [{ to: '/admin', label: 'Admin' }] : []),
  ];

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

  return (
    <nav className="navbar" aria-label="Main navigation">
      <div className="container navbar-inner">
        <Link to="/" className="brand-link" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark">
            <img src="/logo.svg" alt="TypeRace logo" className="brand-logo" width="32" height="32" />
          </span>
          <span>
            Type<span className="brand-accent">Race</span>
          </span>
        </Link>

        <div className="nav-links">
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
              <Badge tone={user.role === 'ADMIN' ? 'accent' : 'success'}>
                {user.username}
              </Badge>
              <Button variant="ghost" size="sm" onClick={logout}>
                Log Out
              </Button>
            </div>
          ) : (
            <Link to="/login" className="btn btn-secondary btn-sm">
              Sign In
            </Link>
          )}
          <Badge tone={statusTone} dot>
            {statusLabel}
          </Badge>
          <button
            type="button"
            className="nav-toggle"
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>

      <div className={`mobile-drawer ${menuOpen ? 'open' : ''}`}>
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
      </div>
    </nav>
  );
}
