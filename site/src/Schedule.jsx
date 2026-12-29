import React, { useRef, useState } from 'react';
import { appointmentTypes, appointmentPayload, bookingPages, monthCells, shopDate, wantsDate } from './scheduling.mjs';
import { submitTuneRequest } from './tune-form.mjs';
import { inbox, emailLink } from './site.mjs';
import './schedule.css';

function formatDate(date, options = {dateStyle: 'full'}) {
  return new Date(date + 'T12:00:00Z').toLocaleDateString('en-US', {timeZone: 'UTC', ...options});
}

function Preference({ date, select, error }) {
  const today = shopDate();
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
        <button type="button" key={day} disabled={day < today} onClick={() => select(day)}
          aria-label={formatDate(day)} aria-pressed={day === date} aria-current={day === today ? 'date' : undefined}>{Number(day.slice(-2))}</button>
        : <span key={i} />)}
    </div>
    <input type="hidden" name="date" value={date} />
    <div className="pref-summary">
      <span aria-live="polite">{date ? formatDate(date) : 'Choose your preferred date'}</span>
      <label>Preferred time (ET, optional)<input type="time" name="time" /></label>
    </div>
    {error && <p role="alert">Choose a date today or later.</p>}
  </div>;
}

export default function Schedule() {
  const [kind, setKind] = useState(appointmentTypes[0]);
  const [action, setAction] = useState('Reschedule');
  const [date, setDate] = useState('');
  const [notes, setNotes] = useState({});
  const [status, setStatus] = useState('');
  const panel = useRef(null);
  const notice = useRef(null);
  const pending = useRef(false);
  const isChange = kind.id === 'change';
  const quote = kind.id === 'quote';
  const needsDate = wantsDate(kind.id, action);
  const booking = bookingPages[kind.id];
  const busy = status === 'sending';
  const focusPanel = () => requestAnimationFrame(() => {
    panel.current?.focus({preventScroll:true});
    panel.current?.scrollIntoView({block:'start'});
  });

  function choose(option) {
    if (pending.current) return;
    if (option.id !== kind.id || status === 'done') {
      if (status === 'done') setNotes({});
      setDate(''); setAction('Reschedule'); setStatus(''); setKind(option);
    }
    if (matchMedia('(max-width: 850px)').matches) focusPanel();
  }

  async function submit(event) {
    event.preventDefault();
    if (pending.current || status === 'done') return;
    if (needsDate && (!date || date < shopDate())) {
      setStatus('date'); focusPanel(); return;
    }
    const data = appointmentPayload(new FormData(event.currentTarget), kind);
    pending.current = true;
    setStatus('sending');
    try {
      await submitTuneRequest(data);
      setStatus('done');
    } catch {
      setStatus('failed');
    } finally {
      pending.current = false;
      requestAnimationFrame(() => notice.current?.focus());
    }
  }

  return <div className="shell schedule-page">
    <header className="schedule-intro">
      <p className="eyebrow">EFItrix / Germansville, PA</p>
      <h1>Schedule an appointment</h1>
      <p>Choose what you need. For an appointment, send a preferred time and we’ll check the shop calendar. For pricing alone, request a quote.</p>
    </header>
    <div className="schedule-grid">
      <div className="visit-choices" id="visit-choices">
        <h2>How can we help?</h2>
        {appointmentTypes.map((option,i) => <button type="button" key={option.id}
          aria-controls="visit-panel" aria-pressed={kind.id === option.id} onClick={() => choose(option)} disabled={busy}>
          <span aria-hidden="true">{i === 5 ? '↺' : '0' + (i+1)}</span>
          <span><strong>{option.label}</strong><small>{option.detail}</small></span>
          <span aria-hidden="true">→</span>
        </button>)}
        <p>Questions? <a className="inline-action" href="tel:+14846331483">484-633-1483</a></p>
      </div>
      <section className="visit-panel" id="visit-panel" ref={panel} tabIndex="-1" aria-labelledby="visit-title">
        <a className="inline-action change-kind" href="#visit-choices">Change service ↑</a>
        <p className="eyebrow">{quote ? 'Pricing inquiry' : isChange ? 'Existing appointment' : 'Appointment request'}</p>
        <h2 id="visit-title">{kind.label}</h2>
        {status === 'done' ? <div className="visit-confirm" ref={notice} tabIndex="-1" role="status">
          <h3>Request received</h3>
          <p>{quote ? 'We’ll review the work and follow up by email about pricing.' : isChange ? 'Your current appointment stands until we confirm the change by email.' : 'We’ll check your request for ' + formatDate(date) + ' and follow up by email. Please wait for confirmation before making plans.'}</p>
          <button type="button" className="button primary" onClick={() => { setDate(''); setStatus(''); setNotes({}); setAction('Reschedule'); focusPanel(); }}>Start another request</button>
        </div> : booking ? <>
          <p>{kind.note}</p>
          <a className="button primary" href={booking}>View available times →</a>
        </> : <form onSubmit={submit} aria-busy={busy}>
          <fieldset disabled={busy}>
            <label hidden>Leave blank<input name="bot-field" autoComplete="off" tabIndex="-1" /></label>
            {isChange && <div className="visit-fields">
              <label>Change requested<select name="action" value={action} onChange={e=>{setAction(e.target.value); setStatus('')}}><option>Reschedule</option><option>Cancel</option></select></label>
              <label>Original date and time (ET)<input type="datetime-local" name="original" required /></label>
            </div>}
            {kind.id === 'dyno' && <label>Dyno preference<select name="dyno"><option>Help me choose</option><option>Hub dyno</option><option>Mustang MD500 AWD</option></select></label>}
            {needsDate && <>
              <p className="visit-policy">All times are Eastern. These dates are preferences only. Your time is reserved once EFItrix confirms by email.</p>
              <Preference key={kind.id} date={date} select={day=>{setDate(day); setStatus('')}} error={status === 'date'} />
            </>}
            <h3>Your details</h3>
            <div className="visit-fields">
              <label>Name<input name="name" autoComplete="name" maxLength={120} required pattern=".*\S.*" /></label>
              <label>Email<input type="email" name="email" autoComplete="email" maxLength={254} required /></label>
              <label>Phone (optional)<input type="tel" name="phone" autoComplete="tel" maxLength={40} /></label>
              <label>Vehicle<input name="vehicle" placeholder="Year, make and model" maxLength={180} required pattern=".*\S.*" /></label>
            </div>
            <label>{kind.prompt}<small>{kind.note}</small>
              <textarea key={kind.id} name="details" rows={4} maxLength={4000} required value={notes[kind.id] || ''}
                onChange={e=>setNotes({...notes,[kind.id]:e.target.value})}
                onInput={e=>e.target.setCustomValidity(e.target.value.trim() ? '' : 'Please add a few details.')} />
            </label>
            {status === 'failed' && <p role="alert" tabIndex="-1" ref={notice}>We couldn’t verify receipt. Your entries are still here. Check with us at <a className="inline-action" href={emailLink(kind.label)}>{inbox.general}</a> before trying again.</p>}
            <button className="button primary" type="submit">{busy ? 'Sending…' : quote ? 'Request a quote' : isChange ? 'Send change request' : 'Request this appointment'} <span aria-hidden="true">→</span></button>
          </fieldset>
        </form>}
      </section>
    </div>
  </div>;
}
