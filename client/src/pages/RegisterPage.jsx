import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Badge, Button, Card, Input, PageHeader } from '../components/UI.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { extractFieldErrors, registerFormSchema } from '../lib/validators.js';

function resolveInitialRole(initialRole, searchParams) {
  const roleParam = (searchParams.get('role') || '').toUpperCase();
  if (roleParam === 'ADMIN') return 'ADMIN';
  if (roleParam === 'RACER' || roleParam === 'USER') return 'RACER';
  return initialRole === 'ADMIN' ? 'ADMIN' : 'RACER';
}

export function RegisterPage({ initialRole = 'RACER' }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { register, user, logout } = useAuth();

  const [role, setRole] = useState(() => resolveInitialRole(initialRole, searchParams));
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [adminCode, setAdminCode] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setRole(resolveInitialRole(initialRole, searchParams));
    setFieldErrors({});
    setServerError('');
  }, [initialRole, searchParams]);

  const switchRole = (nextRole) => {
    setRole(nextRole);
    setFieldErrors({});
    setServerError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const payload =
      role === 'ADMIN'
        ? { username, email, password, role: 'ADMIN', adminCode }
        : { username, email, password, role: 'RACER' };

    const parsed = registerFormSchema.safeParse(payload);
    if (!parsed.success) {
      setFieldErrors(extractFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    const res = await register(parsed.data);
    setSubmitting(false);

    if (res.ok) {
      const createdRole = res.data?.user?.role || parsed.data.role;
      navigate(createdRole === 'ADMIN' ? '/admin' : '/leaderboard', { replace: true });
    } else {
      setServerError(res.error || 'Registration failed');
      if (Array.isArray(res.details) && res.details.length > 0) {
        const nextErrors = {};
        for (const item of res.details) {
          if (item.field) nextErrors[item.field] = item.message;
        }
        setFieldErrors((prev) => ({ ...prev, ...nextErrors }));
      }
    }
  };

  const isAdmin = role === 'ADMIN';

  return (
    <div className="container" style={{ maxWidth: '560px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title={isAdmin ? 'Create Admin Account' : 'Create User Account'}
        subtitle={
          isAdmin
            ? 'Register an authorized moderator account using an admin invite code.'
            : 'Track your WPM trend, unlock weak-keys heatmaps, and qualify for global leaderboards.'
        }
        right={<Badge tone={isAdmin ? 'info' : 'accent'}>{isAdmin ? 'Admin Signup' : 'User Signup'}</Badge>}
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
            <Button variant="ghost" size="sm" onClick={logout}>
              Log Out to Switch Account
            </Button>
          </div>
        </Card>
      )}

      <Card elevated>
        <div className="pill-group" role="tablist" aria-label="Account role for sign up" style={{ marginBottom: '18px' }}>
          <button
            type="button"
            role="tab"
            aria-selected={!isAdmin}
            className={`pill-btn ${!isAdmin ? 'active' : ''}`}
            onClick={() => switchRole('RACER')}
          >
            User Sign Up
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isAdmin}
            className={`pill-btn ${isAdmin ? 'active' : ''}`}
            onClick={() => switchRole('ADMIN')}
          >
            Admin Sign Up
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

        <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <Input
            id="reg-username"
            label={isAdmin ? 'Admin Username' : 'Username'}
            placeholder={isAdmin ? 'e.g. Admin_Ankit' : 'e.g. Neha_Fast'}
            autoComplete="username"
            maxLength={24}
            value={username}
            error={fieldErrors.username}
            hint="3-24 characters using letters, numbers, _ or -"
            onChange={(e) => {
              setUsername(e.target.value);
              if (fieldErrors.username) setFieldErrors((p) => ({ ...p, username: '' }));
            }}
          />

          <Input
            id="reg-email"
            type="email"
            label={isAdmin ? 'Admin Email' : 'Email'}
            placeholder={isAdmin ? 'moderator@typerace.dev' : 'neha@example.com'}
            autoComplete="email"
            value={email}
            error={fieldErrors.email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: '' }));
            }}
          />

          <Input
            id="reg-password"
            type={showPassword ? 'text' : 'password'}
            label="Password"
            placeholder="Minimum 6 characters"
            autoComplete="new-password"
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

          {isAdmin && (
            <Input
              id="reg-admin-code"
              type="password"
              label="Admin Invite Code"
              placeholder="Enter admin invite code"
              autoComplete="off"
              value={adminCode}
              error={fieldErrors.adminCode}
              hint="Verified by the server (local dev default: TYPERACE-ADMIN-2026)"
              onChange={(e) => {
                setAdminCode(e.target.value);
                if (fieldErrors.adminCode) setFieldErrors((p) => ({ ...p, adminCode: '' }));
              }}
            />
          )}

          <Button type="submit" variant="primary" size="lg" disabled={submitting}>
            {submitting
              ? 'Creating Account...'
              : isAdmin
                ? 'Create Admin Account'
                : 'Create User Account'}
          </Button>

          <div style={{ fontSize: '0.86rem', color: 'var(--text-soft)', textAlign: 'center' }}>
            Already have an account?{' '}
            <Link
              to={isAdmin ? '/login?role=admin' : '/login'}
              style={{ color: 'var(--accent)', fontWeight: 600 }}
            >
              {isAdmin ? 'Sign in to Admin Portal' : 'Sign in here'}
            </Link>
          </div>
        </form>
      </Card>
    </div>
  );
}

export default RegisterPage;
