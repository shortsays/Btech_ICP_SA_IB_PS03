import React from 'react';
import { Badge } from './UI.jsx';

function formatPlace(place) {
  if (!place) return '—';
  if (place === 1) return '1st';
  if (place === 2) return '2nd';
  if (place === 3) return '3rd';
  return `${place}th`;
}

export function RacerRow({ racer, isSelf = false, place }) {
  const pct = Math.max(0, Math.min(100, Number(racer.pos) || 0));
  const initial = (racer.name || 'R').trim().charAt(0).toUpperCase();
  const isDone = Boolean(racer.done);

  return (
    <div className={`racer-row ${isSelf ? 'is-self' : ''}`.trim()}>
      <div className="racer-identity">
        <div className={`avatar ${isSelf ? 'self' : ''}`} aria-hidden="true">
          {initial}
        </div>
        <div className="racer-name-wrap">
          <div className="racer-name">
            {racer.name || 'Racer'} {isSelf && <span style={{ color: 'var(--accent)' }}>(You)</span>}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-soft)' }}>
            {isDone ? 'Finished' : `${pct}% complete`}
          </div>
        </div>
      </div>

      <div className="racer-track-wrap">
        <div className="racer-track">
          <div
            className={`racer-track-fill ${isDone ? 'done' : ''}`}
            style={{ transform: `scaleX(${pct / 100})` }}
          />
          <div
            className="racer-runner-rail"
            style={{ transform: `translateX(${pct}%)` }}
            aria-hidden="true"
          >
            <div className={`racer-runner ${isDone ? 'done' : ''}`}>
              {isDone ? '✓' : '▶'}
            </div>
          </div>
        </div>
      </div>

      <div className="racer-metrics">
        <span className="mono" style={{ fontWeight: 700, fontSize: '0.95rem' }}>
          {typeof racer.wpm === 'number' ? `${racer.wpm}` : '0'}{' '}
          <span style={{ color: 'var(--text-soft)', fontSize: '0.75rem', fontWeight: 500 }}>WPM</span>
        </span>
        <Badge tone={isDone ? 'success' : place === 1 ? 'accent' : 'neutral'}>
          {formatPlace(place)}
        </Badge>
      </div>
    </div>
  );
}
