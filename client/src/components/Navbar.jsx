import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Badge, Button } from './UI.jsx';

export function Navbar({ nickname = '', connectionStatus }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const trimmedName = nickname.trim();

  const navItems = [
    { to: '/', label: 'Home', end: true },
    { to: '/practice', label: 'Practice' },
    { to: '/room/new', label: 'Create Room' },
    ...(trimmedName ? [{ to: `/u/${encodeURIComponent(trimmedName)}`, label: 'Profile' }] : []),
    { to: '/texts/submit', label: 'Submit Text' },
    { to: '/admin', label: 'Admin' },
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
