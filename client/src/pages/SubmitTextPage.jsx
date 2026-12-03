import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, PageHeader } from '../components/UI.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { DIFFICULTIES, TEXT_MODES } from '../lib/sampleTexts.js';
import {
  TEXT_MAX_CHARS,
  TEXT_MIN_CHARS,
  normalizePassageText,
  submitTextFormSchema,
} from '../lib/validators.js';

const MODE_MAP = {
  Quotes: 'QUOTE',
  Code: 'CODE',
  Hinglish: 'HINGLISH',
  Numbers: 'NUMBERS',
};

export function SubmitTextPage() {
  const { user } = useAuth();
  const [content, setContent] = useState('');
  const [mode, setMode] = useState('Quotes');
  const [difficulty, setDifficulty] = useState('Medium');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const normalized = normalizePassageText(content);
  const charCount = normalized.length;
  const wordCount = normalized ? normalized.split(/\s+/).length : 0;

  const validationError = useMemo(() => {
    if (!normalized) return 'Enter a passage to preview and submit.';
    const parsed = submitTextFormSchema.safeParse({
      body: content,
      mode: MODE_MAP[mode] || 'QUOTE',
      difficulty: difficulty.toUpperCase(),
    });
    if (!parsed.success) {
      return parsed.error.issues[0]?.message || 'Invalid passage format.';
    }
    if (/\s{3,}/.test(normalized)) {
      return 'Avoid excessive consecutive whitespace.';
    }
    return '';
  }, [content, normalized, mode, difficulty]);

  const canSubmit = user && (user.role === 'RACER' || user.role === 'ADMIN');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (validationError) return;
    if (!canSubmit) {
      setFeedback({
        type: 'error',
        message: 'Please sign in as a registered Racer to submit community passages.',
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    const res = await api.submitText({
      body: normalized,
      mode: MODE_MAP[mode] || 'QUOTE',
      difficulty: difficulty.toUpperCase(),
    });

    setSubmitting(false);

    if (res.ok) {
      setFeedback({
        type: 'success',
        message: 'Text submitted to the moderation queue (PENDING) for admin review.',
      });
      setContent('');
    } else {
      setFeedback({
        type: 'error',
        message: res.error || 'Could not submit text passage.',
      });
    }
  };

  return (
    <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Submit Typing Text"
        subtitle="Contribute clean, race-worthy passages (80-400 standard keyboard chars) across Quotes, Code, Hinglish, and Numbers."
        right={<Badge tone="accent">Moderation Queue</Badge>}
      />

      {!canSubmit && (
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-soft)' }}>
              {user?.role === 'GUEST'
                ? 'Guests cannot submit passages. Sign in as a Racer to contribute.'
                : 'Sign in with a Racer account to submit passages for review.'}
            </span>
            <Link to="/login" className="btn btn-primary btn-sm">
              Sign In
            </Link>
          </div>
        </Card>
      )}

      <div className="grid-2">
        <Card>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div className="field">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="field-label" htmlFor="submit-text-area">
                  Passage Text
                </label>
                <span
                  className="mono"
                  style={{
                    fontSize: '0.78rem',
                    color:
                      charCount > TEXT_MAX_CHARS
                        ? 'var(--error)'
                        : charCount >= TEXT_MIN_CHARS
                          ? 'var(--success)'
                          : 'var(--text-soft)',
                  }}
                >
                  {charCount}/{TEXT_MAX_CHARS} chars · {wordCount} words
                </span>
              </div>

              <textarea
                id="submit-text-area"
                className="textarea mono"
                placeholder={`Type or paste a clean passage (${TEXT_MIN_CHARS}-${TEXT_MAX_CHARS} standard keyboard characters)...`}
                value={content}
                onChange={(e) => {
                  setContent(e.target.value);
                  if (feedback) setFeedback(null);
                }}
              />

              {validationError && (
                <span
                  style={{
                    fontSize: '0.82rem',
                    color: charCount > 0 ? 'var(--error)' : 'var(--text-soft)',
                  }}
                >
                  {validationError}
                </span>
              )}
            </div>

            <div className="field">
              <span className="field-label">Mode</span>
              <div className="pill-group">
                {TEXT_MODES.map((m) => (
                  <button
                    type="button"
                    key={m}
                    className={`pill-btn ${mode === m ? 'active' : ''}`}
                    onClick={() => setMode(m)}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <span className="field-label">Difficulty</span>
              <div className="pill-group">
                {DIFFICULTIES.map((d) => (
                  <button
                    type="button"
                    key={d}
                    className={`pill-btn ${difficulty === d ? 'active' : ''}`}
                    onClick={() => setDifficulty(d)}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            {feedback && (
              <div
                role="status"
                style={{
                  padding: '12px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.86rem',
                  background: feedback.type === 'success' ? 'var(--success-bg)' : 'var(--error-bg)',
                  color: feedback.type === 'success' ? 'var(--success)' : 'var(--error)',
                  border: `1px solid ${
                    feedback.type === 'success'
                      ? 'rgba(34, 197, 94, 0.35)'
                      : 'rgba(244, 63, 94, 0.35)'
                  }`,
                }}
              >
                {feedback.message}
              </div>
            )}

            <Button type="submit" variant="primary" size="lg" disabled={Boolean(validationError) || submitting}>
              {submitting ? 'Submitting...' : 'Submit Text'}
            </Button>
          </form>
        </Card>

        <Card elevated style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="card-header" style={{ marginBottom: 0 }}>
            <h2 className="card-title">Live Arena Preview</h2>
            <div style={{ display: 'flex', gap: '6px' }}>
              <Badge tone="accent">{mode}</Badge>
              <Badge>{difficulty}</Badge>
            </div>
          </div>

          <div
            className="typing-shell"
            style={{
              minHeight: '170px',
              background: 'var(--bg)',
              cursor: 'default',
            }}
          >
            {normalized ? (
              <div className="typing-text" style={{ fontSize: '1.05rem' }}>
                <span className="char char-correct">{normalized.slice(0, 12)}</span>
                <span className="char char-current char-caret">{normalized.slice(12, 13)}</span>
                <span className="char char-pending">{normalized.slice(13)}</span>
              </div>
            ) : (
              <p style={{ margin: 0, color: 'var(--muted)', fontFamily: 'var(--font-mono)' }}>
                Your monospace passage preview will appear here as you type...
              </p>
            )}
          </div>

          <div style={{ fontSize: '0.84rem', color: 'var(--text-soft)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <strong>Submission Guidelines</strong>
            <span>• Length must be 80-400 characters (NFC normalized).</span>
            <span>• Standard keyboard characters only; non-keyboard Unicode glyphs are rejected.</span>
            <span>• All community texts go through Admin moderation before entering live rotation.</span>
          </div>
        </Card>
      </div>
    </div>
  );
}
