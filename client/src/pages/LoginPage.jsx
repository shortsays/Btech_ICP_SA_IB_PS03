import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Badge, Button, Card, Input, PageHeader } from '../components/UI.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { extractFieldErrors, guestFormSchema, loginFormSchema } from '../lib/validators.js';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, guestLogin, user, logout } = useAuth();

  const [mode, setMode] = useState('racer'); // 'racer' | 'guest'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const redirectTo = location.state?.from?.pathname || '/leaderboard';

  const handleRacerSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const parsed = loginFormSchema.safeParse({ email, password });
    if (!parsed.success) {
      setFieldErrors(extractFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    const res = await login(parsed.data);
    setSubmitting(false);

    if (res.ok) {
      navigate(redirectTo, { replace: true });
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

  return (
    <div className="container" style={{ maxWidth: '560px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Sign In to TypeRace"
        subtitle="Compete for verified leaderboard ranks or jump into a quick guest sprint."
        right={<Badge tone="accent">JWT Auth</Badge>}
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
              <Link to="/leaderboard" className="btn btn-secondary btn-sm">
                Leaderboard
              </Link>
              <Button variant="ghost" size="sm" onClick={logout}>
                Log Out
              </Button>
            </div>
          </div>
        </Card>
      )}

      <Card elevated>
        <div className="pill-group" style={{ marginBottom: '18px' }}>
          <button
            type="button"
            className={`pill-btn ${mode === 'racer' ? 'active' : ''}`}
            onClick={() => {
              setMode('racer');
              setFieldErrors({});
              setServerError('');
            }}
          >
            Racer / Admin Login
          </button>
          <button
            type="button"
            className={`pill-btn ${mode === 'guest' ? 'active' : ''}`}
            onClick={() => {
              setMode('guest');
              setFieldErrors({});
              setServerError('');
            }}
          >
            Quick Guest Session
          </button>
        </div>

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

        {mode === 'racer' ? (
          <form onSubmit={handleRacerSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <Input
              id="login-email"
              type="email"
              label="Email"
              placeholder="neha@demo.com"
              value={email}
              error={fieldErrors.email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: '' }));
              }}
            />

            <Input
              id="login-password"
              type="password"
              label="Password"
              placeholder="Enter your password"
              value={password}
              error={fieldErrors.password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
              }}
            />

            <Button type="submit" variant="primary" size="lg" disabled={submitting}>
              {submitting ? 'Signing In...' : 'Sign In'}
            </Button>

            <div style={{ fontSize: '0.86rem', color: 'var(--text-soft)', textAlign: 'center' }}>
              New to TypeRace?{' '}
              <Link to="/register" style={{ color: 'var(--accent)', fontWeight: 600 }}>
                Create a Racer account
              </Link>
            </div>
          </form>
        ) : (
          <form onSubmit={handleGuestSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <Input
              id="guest-nickname"
              label="Guest Nickname"
              placeholder="e.g. Guest_Racer"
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
        )}
      </Card>
    </div>
  );
}

export default LoginPage;
