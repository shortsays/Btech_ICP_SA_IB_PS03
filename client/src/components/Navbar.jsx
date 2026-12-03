import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Badge } from './UI.jsx';
export function Navbar({ nickname, connectionStatus }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = [
    { to: '/', label: 'Home', end: true },
    { to: '/practice', label: 'Practice' },
    { to: '/room/new', label: 'Create Room' },
    // Leaderboard route/link intentionally omitted until existing leaderboard route is merged.
    ...(nickname ? [{ to: `/u/${encodeURIComponent(nickname)}`, label: 'Profile' }] : []),
    { to: '/texts/submit', label: 'Submit Text' },
    { to: '/admin', label: 'Admin' },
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
