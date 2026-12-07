import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge, Button, Card, Input, PageHeader } from '../components/UI.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { extractFieldErrors, registerFormSchema } from '../lib/validators.js';

export function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const parsed = registerFormSchema.safeParse({ username, email, password });
    if (!parsed.success) {
      setFieldErrors(extractFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    const res = await register(parsed.data);
    setSubmitting(false);

    if (res.ok) {
      navigate('/leaderboard', { replace: true });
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

  return (
    <div className="container" style={{ maxWidth: '560px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Create Racer Account"
        subtitle="Track your WPM trend, unlock weak-keys heatmaps, and qualify for global leaderboards."
        right={<Badge tone="accent">Racer Signup</Badge>}
      />

      <Card elevated>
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
            label="Username"
            placeholder="e.g. Neha_Fast"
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
            label="Email"
            placeholder="neha@example.com"
            value={email}
            error={fieldErrors.email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: '' }));
            }}
          />

          <Input
            id="reg-password"
            type="password"
            label="Password"
            placeholder="Minimum 6 characters"
            value={password}
            error={fieldErrors.password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
            }}
          />

          <Button type="submit" variant="primary" size="lg" disabled={submitting}>
            {submitting ? 'Creating Account...' : 'Create Account'}
          </Button>

          <div style={{ fontSize: '0.86rem', color: 'var(--text-soft)', textAlign: 'center' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--accent)', fontWeight: 600 }}>
              Sign in here
            </Link>
          </div>
        </form>
      </Card>
    </div>
  );
}

export default RegisterPage;
