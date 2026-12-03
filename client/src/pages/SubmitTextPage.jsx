import React, { useMemo, useState } from 'react';
import { Badge, Button, Card, PageHeader } from '../components/UI.jsx';
import { api } from '../lib/api.js';
import { DIFFICULTIES, TEXT_MODES } from '../lib/sampleTexts.js';

const MIN_CHARS = 40;
const MAX_CHARS = 500;

export function SubmitTextPage() {
  const [content, setContent] = useState('');
  const [mode, setMode] = useState('Quotes');
  const [difficulty, setDifficulty] = useState('Medium');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', message: string }

  const trimmed = content.trim();
  const charCount = trimmed.length;
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;

  const validationError = useMemo(() => {
    if (!trimmed) return 'Enter a passage to preview and submit.';
    if (charCount < MIN_CHARS) return `Passage must be at least ${MIN_CHARS} characters (${MIN_CHARS - charCount} more).`;
    if (charCount > MAX_CHARS) return `Passage exceeds ${MAX_CHARS} characters by ${charCount - MAX_CHARS}.`;
    if (/\s{3,}/.test(trimmed)) return 'Avoid excessive consecutive whitespace.';
    return '';
  }, [trimmed, charCount]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (validationError) return;

    setSubmitting(true);
    setFeedback(null);

    const res = await api.submitText({
      text: trimmed,
      mode,
      difficulty,
    });

    setSubmitting(false);

    if (res.ok) {
      setFeedback({
        type: 'success',
        message: 'Text submitted to the moderation queue for review.',
      });
      setContent('');
    } else {
      setFeedback({
        type: 'error',
        message: `Submission endpoint (/api/texts) unavailable right now (${res.error}). Form validation & preview are ready.`,
      });
    }
  };

  return (
    <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Submit Typing Text"
        subtitle="Contribute clean, race-worthy passages across Quotes, Code, Hinglish, and Numbers."
        right={<Badge tone="accent">Moderation Queue</Badge>}
      />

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
                      charCount > MAX_CHARS
                        ? 'var(--error)'
                        : charCount >= MIN_CHARS
                          ? 'var(--success)'
                          : 'var(--text-soft)',
                  }}
                >
                  {charCount}/{MAX_CHARS} chars · {wordCount} words
                </span>
              </div>

              <textarea
                id="submit-text-area"
                className="textarea mono"
                placeholder="Type or paste a clean passage (40–500 characters)..."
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
            {trimmed ? (
              <div className="typing-text" style={{ fontSize: '1.05rem' }}>
                <span className="char char-correct">{trimmed.slice(0, 12)}</span>
                <span className="char char-current char-caret">{trimmed.slice(12, 13)}</span>
                <span className="char char-pending">{trimmed.slice(13)}</span>
              </div>
            ) : (
              <p style={{ margin: 0, color: 'var(--muted)', fontFamily: 'var(--font-mono)' }}>
                Your monospace passage preview will appear here as you type...
              </p>
            )}
          </div>

          <div style={{ fontSize: '0.84rem', color: 'var(--text-soft)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <strong>Submission Guidelines</strong>
            <span>• Keep punctuation natural and avoid unseen special unicode glyphs.</span>
            <span>• Code passages should fit cleanly without huge indentation blocks.</span>
            <span>• All community texts go through Admin moderation before entering live rotation.</span>
          </div>
        </Card>
      </div>
    </div>
  );
}
