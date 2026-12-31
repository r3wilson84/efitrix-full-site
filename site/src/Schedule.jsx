import React, { useRef, useState } from 'react';
import { appointmentTypes, appointmentPayload, bookingPages, shopDate, validPreference, wantsDate } from './scheduling.mjs';
import { windowLabel } from './shop-hours.mjs';
import { formatDate, Preference } from './Preference.jsx';
import { requestLink, quoteFromSearch, platforms } from './site.mjs';
import { submitTuneRequest } from './tune-form.mjs';
import { inbox, emailLink } from './site.mjs';
import './schedule.css';

function DynoStart({ remote }) {
  const [option, setOption] = useState(3);
  const href = requestLink(remote ? 2 : option).replace('#', '&appointment=1#');
  return <>
    <p>Preview a time request. After approval, confirm with a deposit or waiver code. The deposit is $100, or $250 with a startup base file. Standard build sheets are due 72 hours before tuning. For a startup file, send your build details with your request.</p>
    {!remote && <label>Dyno preference
      <select value={option} onChange={event=>setOption(Number(event.target.value))}>
        <option value="3">Help me choose</option>
        <option value="0">Hub dyno</option>
        <option value="1">Mustang MD500 AWD</option>
      </select>
    </label>}
    <a className="button primary" href={href}>Schedule now <span aria-hidden="true">→</span></a>
  </>;
}

export default function Schedule() {
  const [initialQuote] = useState(() => quoteFromSearch(window.location.search));
  const [kind, setKind] = useState(() => {
    if (initialQuote) return appointmentTypes.find(type => type.id === 'quote');
    if (new URLSearchParams(window.location.search).get('visit') === 'change')
      return appointmentTypes.find(type => type.id === 'change');
    return appointmentTypes[0];
  });
  const [platform, setPlatform] = useState(initialQuote?.label || '');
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
  const tuning = kind.id === 'dyno' || kind.id === 'remote';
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
    if (tuning || pending.current || status === 'done') return;
    if (needsDate && (!date || date < shopDate() || !validPreference(date,event.currentTarget.elements.time.value))) {
      setStatus('date'); focusPanel(); return;
    }
    const fields = new FormData(event.currentTarget);
    if (quote && platform) fields.set('details', 'Build category: ' + platform + '\n' + fields.get('details'));
    const data = appointmentPayload(fields, kind);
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
      <p>Appointment start times · {windowLabel}. Sessions can run past 2 PM. For pricing alone, request a quote.</p>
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
        {tuning ? <DynoStart remote={kind.id === 'remote'} /> : status === 'done' ? <div className="visit-confirm" ref={notice} tabIndex="-1" role="status">
          <h3>Request received</h3>
          <p>{quote ? 'We’ll review the work and follow up by email about pricing.' : isChange ? 'Your current appointment stands until we confirm the change by email.' : 'We’ll check your request for ' + formatDate(date) + ' and follow up by email. Please wait for confirmation before making plans.'}</p>
          <button type="button" className="button primary" onClick={() => { setDate(''); setStatus(''); setNotes({}); setAction('Reschedule'); setPlatform(''); focusPanel(); }}>Start another request</button>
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
            {needsDate && <>
              <p className="visit-policy">All times are Eastern. These dates are preferences only. Your time is reserved once EFItrix confirms by email.</p>
              <Preference key={kind.id} date={date} select={day=>{setDate(day); setStatus('')}} error={status === 'date'} />
            </>}
            {quote && initialQuote?.key && <label>Build category
              <select value={platform} onChange={e=>setPlatform(e.target.value)}>
                <option value="">Choose a category</option>
                {platforms.map(item=><option key={item.key}>{item.label}</option>)}
              </select>
            </label>}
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
