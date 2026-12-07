import React from 'react';

export function Card({ children, className = '', elevated = false }) {
  return (
    <section className={`card ${elevated ? 'card-elevated' : ''} ${className}`.trim()}>
      {children}
    </section>
  );
}

export function Button({
  children,
  variant = 'secondary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}) {
  const sizeClass = size === 'lg' ? 'btn-lg' : size === 'sm' ? 'btn-sm' : '';
  return (
    <button
      type={type}
      className={`btn btn-${variant} ${sizeClass} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}

export function Badge({ children, tone = 'neutral', dot = false, className = '' }) {
  const toneClass = tone !== 'neutral' ? `badge-${tone}` : '';
  return (
    <span className={`badge ${toneClass} ${className}`.trim()}>
      {dot && <span className="status-dot" aria-hidden="true" />}
      {children}
    </span>
  );
}

export function Input({
  label,
  id,
  hint,
  error,
  rightSlot = null,
  className = '',
  ...props
}) {
  const errorId = error && id ? `${id}-error` : undefined;
  const hintId = !error && hint && id ? `${id}-hint` : undefined;
  const describedBy = errorId || hintId;

  return (
    <div className={`field ${className}`.trim()}>
      {label && (
        <label className="field-label" htmlFor={id}>
          {label}
        </label>
      )}
      {rightSlot ? (
        <div className="input-wrap">
          <input
            id={id}
            className="input input-with-action"
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={describedBy}
            {...props}
          />
          <div className="input-action">{rightSlot}</div>
        </div>
      ) : (
        <input
          id={id}
          className="input"
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          {...props}
        />
      )}
      {error ? (
        <span id={errorId} style={{ color: 'var(--error)', fontSize: '0.8rem' }}>
          {error}
        </span>
      ) : hint ? (
        <span id={hintId} style={{ color: 'var(--text-soft)', fontSize: '0.8rem' }}>
          {hint}
        </span>
      ) : null}
    </div>
  );
}

export function PageHeader({ title, subtitle, right }) {
  return (
    <header className="page-header">
      <div>
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {right && <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>{right}</div>}
    </header>
  );
}

export function ProgressBar({ value = 0, done = false }) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div className="progress-track" role="progressbar" aria-valuenow={clamped} aria-valuemin={0} aria-valuemax={100}>
      <div className={`progress-fill ${done ? 'done' : ''}`} style={{ width: `${clamped}%` }} />
    </div>
  );
}

export function StatsCard({ label, value, sub, accent = false }) {
  return (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className={`stat-value ${accent ? 'accent' : ''}`}>{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

export function LoadingState({ title = 'Loading...', description = 'Syncing arena state.' }) {
  return (
    <div className="state-box" role="status" aria-live="polite">
      <div className="spinner" aria-hidden="true" />
      <p className="state-title">{title}</p>
      <p className="state-desc">{description}</p>
    </div>
  );
}

export function EmptyState({ title = 'Nothing here yet', description, action }) {
  return (
    <div className="state-box">
      <p className="state-title">{title}</p>
      {description && <p className="state-desc">{description}</p>}
      {action && <div style={{ marginTop: '14px' }}>{action}</div>}
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', description, onRetry }) {
  return (
    <div className="state-box" style={{ borderColor: 'rgba(244, 63, 94, 0.4)' }}>
      <p className="state-title" style={{ color: 'var(--error)' }}>{title}</p>
      {description && <p className="state-desc">{description}</p>}
      {onRetry && (
        <div style={{ marginTop: '14px' }}>
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Try Again
          </Button>
        </div>
      )}
    </div>
  );
}
