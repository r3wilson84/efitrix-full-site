import React, { useState } from 'react';
import { isWeekday } from './shop-hours.mjs';
import { firstPreference, monthCells, shopDate } from './scheduling.mjs';

export function formatDate(date, options = {dateStyle: 'full'}) {
  return new Date(date + 'T12:00:00Z').toLocaleDateString('en-US', {timeZone: 'UTC', ...options});
}

export function Preference({ date, select, error, available }) {
  const today = shopDate();
  const now = Date.now();
  const minTime = !available && date ? firstPreference(date,now) : null;
  const [month, setMonth] = useState((date || today).slice(0, 7));
  const step = offset => {
    const next = new Date(month + '-01T12:00:00Z');
    next.setUTCMonth(next.getUTCMonth() + offset);
    setMonth(next.toISOString().slice(0, 7));
  };
  return <div className="pref-calendar" role="group" aria-label="Preferred date">
    <div className="pref-month">
      <button type="button" aria-label="Previous month" disabled={month <= today.slice(0, 7)} onClick={() => step(-1)}>←</button>
      <strong aria-live="polite">{formatDate(month + '-01', {month: 'long', year: 'numeric'})}</strong>
      <button type="button" aria-label="Next month" onClick={() => step(1)}>→</button>
    </div>
    <div className="pref-days">
      {['Su','Mo','Tu','We','Th','Fr','Sa'].map(day => <span key={day}>{day}</span>)}
      {monthCells(month).map((day, i) => day ?
        <button type="button" key={day} disabled={day < today || !isWeekday(day) || (available ? !available(day) : !firstPreference(day,now))} onClick={() => select(day)}
          aria-label={formatDate(day)} aria-pressed={day === date} aria-current={day === today ? 'date' : undefined}>{Number(day.slice(-2))}</button>
        : <span key={i} />)}
    </div>
    <input type="hidden" name="date" value={date} />
    {!available && <div className="pref-summary">
      <span aria-live="polite">{date ? formatDate(date) : 'Choose your preferred date'}</span>
      <label>Preferred time (ET, optional)<input type="time" name="time" min={minTime||'09:00'} max="14:00" disabled={!minTime} /></label>
    </div>}
    {error && <p role="alert">Choose a weekday start at least 24 hours ahead, between 9 AM and 2 PM Eastern.</p>}
  </div>;
}
