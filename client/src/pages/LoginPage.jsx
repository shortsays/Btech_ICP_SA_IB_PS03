import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Badge, Button, Card, Input, PageHeader } from '../components/UI.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { extractFieldErrors, guestFormSchema, loginFormSchema } from '../lib/validators.js';

function resolveInitialMode(initialMode, searchParams) {
  const roleParam = (searchParams.get('role') || searchParams.get('mode') || '').toLowerCase();
  if (roleParam === 'admin') return 'admin';
  if (roleParam === 'guest') return 'guest';
  if (roleParam === 'racer' || roleParam === 'user') return 'racer';
  return initialMode;
}

export function LoginPage({ initialMode = 'racer' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { login, guestLogin, user, logout } = useAuth();

  const [mode, setMode] = useState(() => resolveInitialMode(initialMode, searchParams));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [nickname, setNickname] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMode(resolveInitialMode(initialMode, searchParams));
    setFieldErrors({});
    setServerError('');
  }, [initialMode, searchParams]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setFieldErrors({});
    setServerError('');
  };

  const handleCredentialSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const parsed = loginFormSchema.safeParse({ email, password });
    if (!parsed.success) {
      setFieldErrors(extractFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    const portal = mode === 'admin' ? 'ADMIN' : 'RACER';
    const res = await login({ ...parsed.data, portal });
    setSubmitting(false);

    if (res.ok) {
      const signedInRole = res.data?.user?.role;
      const fromPath = location.state?.from?.pathname;
      const fallback = mode === 'admin' || signedInRole === 'ADMIN' ? '/admin' : '/leaderboard';
      navigate(fromPath || fallback, { replace: true });
    } else {
      setServerError(res.error || 'Unable to sign in');
    }
  };

  const handleGuestSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const parsed = guestFormSchema.safeParse({ nickname });
    if (!parsed.success) {
      setFieldErrors(extractFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    const res = await guestLogin(parsed.data);
    setSubmitting(false);

    if (res.ok) {
      navigate('/', { replace: true });
    } else {
      setServerError(res.error || 'Unable to start guest session');
    }
  };

  const fillDemoCredentials = (targetRole) => {
    setFieldErrors({});
    setServerError('');
    if (targetRole === 'ADMIN') {
      setEmail('admin@demo.com');
      setPassword('Admin@123');
    } else {
      setEmail('neha@demo.com');
      setPassword('Racer@123');
    }
  };

  const isAdminMode = mode === 'admin';

  return (
    <div className="container" style={{ maxWidth: '560px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title={isAdminMode ? 'Admin Sign In' : 'Sign In to TypeRace'}
        subtitle={
          isAdminMode
            ? 'Authenticate as an Admin to manage live rooms, approve passages, and moderate users.'
            : 'Sign in as a Racer or Admin, or jump into a quick guest typing sprint.'
        }
        right={<Badge tone={isAdminMode ? 'info' : 'accent'}>{isAdminMode ? 'Admin Portal' : 'JWT Auth'}</Badge>}
      />

      {user && (
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontWeight: 700 }}>Signed in as {user.username}</div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-soft)' }}>
                Role: {user.role}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <Link
                to={user.role === 'ADMIN' ? '/admin' : '/leaderboard'}
                className="btn btn-secondary btn-sm"
              >
                {user.role === 'ADMIN' ? 'Admin Console' : 'Leaderboard'}
              </Link>
              <Button variant="ghost" size="sm" onClick={logout}>
                Log Out
              </Button>
            </div>
          </div>
        </Card>
      )}

      <Card elevated>
        <div className="pill-group" role="tablist" aria-label="Login portal type" style={{ marginBottom: '18px' }}>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'racer'}
            className={`pill-btn ${mode === 'racer' ? 'active' : ''}`}
            onClick={() => switchMode('racer')}
          >
            User Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'admin'}
            className={`pill-btn ${mode === 'admin' ? 'active' : ''}`}
            onClick={() => switchMode('admin')}
          >
            Admin Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'guest'}
            className={`pill-btn ${mode === 'guest' ? 'active' : ''}`}
            onClick={() => switchMode('guest')}
          >
            Quick Guest
          </button>
        </div>

        {isAdminMode && (
          <div
            style={{
              marginBottom: '14px',
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              background: 'rgba(56, 189, 248, 0.08)',
              color: 'var(--text-soft)',
              fontSize: '0.84rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '10px',
              flexWrap: 'wrap',
            }}
          >
            <span>
              Restricted to <strong style={{ color: 'var(--text)' }}>ADMIN</strong> accounts.
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => fillDemoCredentials('ADMIN')}
            >
              Fill Seeded Admin
            </button>
          </div>
        )}

        {mode === 'racer' && (
          <div
            style={{
              marginBottom: '14px',
              padding: '9px 12px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border)',
              background: 'rgba(255, 255, 255, 0.02)',
              color: 'var(--text-soft)',
              fontSize: '0.82rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '10px',
              flexWrap: 'wrap',
            }}
          >
            <span>Track WPM history, weak keys, and official IST rankings.</span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => fillDemoCredentials('RACER')}
            >
              Fill Seeded Racer
            </button>
          </div>
        )}

        {serverError && (
          <div
            role="alert"
            style={{
              marginBottom: '14px',
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid rgba(244, 63, 94, 0.5)',
              background: 'rgba(244, 63, 94, 0.12)',
              color: 'var(--error)',
              fontSize: '0.88rem',
            }}
          >
            {serverError}
          </div>
        )}

        {mode === 'guest' ? (
          <form onSubmit={handleGuestSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <Input
              id="guest-nickname"
              label="Guest Nickname"
              placeholder="e.g. Guest_Racer"
              autoComplete="nickname"
              maxLength={20}
              value={nickname}
              error={fieldErrors.nickname}
              hint="Guests can race in quick/private rooms, but runs are not saved to leaderboards."
              onChange={(e) => {
                setNickname(e.target.value);
                if (fieldErrors.nickname) setFieldErrors((p) => ({ ...p, nickname: '' }));
              }}
            />

            <Button type="submit" variant="primary" size="lg" disabled={submitting}>
              {submitting ? 'Creating Session...' : 'Continue as Guest'}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleCredentialSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <Input
              id="login-email"
              type="email"
              label={isAdminMode ? 'Admin Email' : 'Email'}
              placeholder={isAdminMode ? 'admin@demo.com' : 'neha@demo.com'}
              autoComplete="email"
              value={email}
              error={fieldErrors.email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: '' }));
              }}
            />

            <Input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              label="Password"
              placeholder="Enter your password"
              autoComplete="current-password"
              value={password}
              error={fieldErrors.password}
              rightSlot={
                <button
                  type="button"
                  className="input-toggle-btn"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              }
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
              }}
            />

            <Button type="submit" variant="primary" size="lg" disabled={submitting}>
              {submitting ? 'Signing In...' : isAdminMode ? 'Sign In to Admin Console' : 'Sign In as User'}
            </Button>

            <div style={{ fontSize: '0.86rem', color: 'var(--text-soft)', textAlign: 'center' }}>
              {isAdminMode ? (
                <>
                  Need an admin account?{' '}
                  <Link to="/register?role=admin" style={{ color: 'var(--accent)', fontWeight: 600 }}>
                    Create Admin account
                  </Link>
                </>
              ) : (
                <>
                  New to TypeRace?{' '}
                  <Link to="/register" style={{ color: 'var(--accent)', fontWeight: 600 }}>
                    Sign up as User
                  </Link>
                  {' · '}
                  <Link to="/register?role=admin" style={{ color: 'var(--text)', fontWeight: 600 }}>
                    Admin Sign Up
                  </Link>
                </>
              )}
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}

export default LoginPage;
