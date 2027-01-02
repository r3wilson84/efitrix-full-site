import React, { useRef, useState } from 'react';
import { appointmentTypes, appointmentPayload, bookingPages, quoteTypes, validPreference, wantsDate } from './scheduling.mjs';
import { windowLabel, defaults, sessionLength } from './shop-hours.mjs';
import { formatDate, Preference } from './Preference.jsx';
import { requestLink, quoteFromSearch, platforms, inbox, emailLink } from './site.mjs';
import { submitTuneRequest } from './tune-form.mjs';
import { ShopPhoto } from './ShopGallery.jsx';
import './schedule.css';

const symbols = {
  schedule:'M4 5h16v16H4zM8 3v5m8-5v5M4 11h16M8 15h2m4 0h2m-8 3h2',
  quote:'M5 2h10l4 4v16H5zM14 2v5h5M9 11h6m-6 4h6m-6 4h3',
  change:'M4 11a8 8 0 1 1 2 7M4 5v6h6m2-3v5l3 2',
  dyno:'M3 18a10 10 0 1 1 18 0H3zM12 15l5-7M5 11l2 1m5-7v2m7 5-1 1',
  remote:'M4 4h16v12H4zM1 19h22M7 11h2l2-4 2 6 2-3h2',
  consultation:'M3 4h18v13H10l-6 4v-4H3zM7 9h10m-10 4h6',
  'drop-off':'M3 13l2-6h14l2 6v6H3zM3 13h18M6 16h2m8 0h2M5 19v2m14-2v2',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  check:'M5 12l4 4L19 6'
};
function Icon({name}){
  return <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={symbols[name]}/></svg>;
}
const byId = Object.fromEntries(appointmentTypes.map(t=>[t.id,t]));
const visits = [
  ['dyno','In-shop dyno','Hub or AWD chassis dyno','4–5 hr'],
  ['remote','Remote tuning','From your garage or a local dyno','90 min'],
  ['consultation','Consultation','Talk through a project','15 min'],
  ['drop-off','Build drop-off','Bring in a planned build','30 min']
];
const offices = {
  consultation:['Talk through your build','Tell us what you drive and what you want to change. We’ll help you choose parts, plan the work or decide which tune fits your setup.','Let us know if you’d prefer a call or a visit to the shop.'],
  'drop-off':['Plan your drop-off','Already discussed the build with EFItrix? Choose a time to bring the vehicle in and go over the work.','Mention any trailer or unloading needs. This time is for the handoff only.']
};
function StartLink({href}){
  return <a className="button primary" href={href}>View available times <span aria-hidden="true">→</span></a>;
}
function DynoStart({ remote }) {
  const [option, setOption] = useState(remote ? 2 : 3);
  const link = requestLink(remote ? 2 : option);
  const local = remote && option === 2;
  const href = local ? link : link.replace('#', '&appointment=1#');
  const options = remote ? [
    [2, 'Remote session','Work from your location with ECU access and data logging.'],
    [4, 'Remote dyno','Bring the car to a local dyno and coordinate with its operator.']
  ] : [
    [3,'Help me choose','We’ll review your drivetrain and recommend a dyno.'],
    [0,'Hub dyno','Direct connection to the driven hubs for high-power builds.'],
    [1,'AWD chassis dyno','Mustang MD500. Have front and rear tire sizes handy.']
  ];
  return <>
    <h2 id="visit-title">{remote?'Where will you tune?':'Choose your dyno'}</h2>
    <div className="sc-radios" role="group" aria-labelledby="visit-title">
      {options.map(([id,label,copy])=><label key={id}>
        <input type="radio" name="method" checked={id===option} onChange={()=>setOption(id)}/>
        <span>{label}<small>{copy}</small></span>
      </label>)}
    </div>
    <p className="sc-reserve" aria-live="polite"><Icon name="clock"/>{sessionLength(remote?defaults.remote:defaults.dyno)} reserved{!remote?' · Typically 4–5 hours':''}</p>
    <StartLink href={href}/>
    <p className="sc-after">Standard tuning requires a <strong>$100 deposit</strong>. With a startup base file, the <strong>total deposit is $250</strong>. Pay or apply a waiver code within 24 hours of approval or before tuning, whichever comes first. Verified shops pay no tuning deposit.</p>
    <details className="sc-help"><summary>When is my build sheet due?</summary>
      <p>Submit it at least 48 hours before tuning. For sessions within 48 hours, submit it with your request. If you need a startup file, submit your sheet with the request, upload your base or factory file and finish the readiness checks after startup.</p>
    </details>
  </>;
}

export default function Schedule() {
  const [initialQuote] = useState(() => quoteFromSearch(window.location.search));
  const [kind, setKind] = useState(() => {
    if (initialQuote) return appointmentTypes.find(type => type.id === 'quote');
    if (new URLSearchParams(window.location.search).get('visit') === 'change')
      return appointmentTypes.find(type => type.id === 'change');
    return byId.dyno;
  });
  const [draft, save] = useState({platform:initialQuote?.label || ''});
  const [visit, setVisit] = useState('dyno');
  const [work, setWork] = useState('');
  const price = quoteTypes.find(t=>t[0]===work);
  function entry(name) {
    return {name,value:draft[name] || '',onChange:e=>save({...draft,[name]:e.target.value})};
  }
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

  const mode = quote?'quote':isChange?'change':'schedule';
  function clear(){
    save({});setWork('');setNotes({});setDate('');setStatus('');setAction('Reschedule');
  }
  function choose(id) {
    const option = byId[id];
    if (pending.current) return;
    if (option.id !== kind.id || status === 'done') {
      if (status === 'done') clear();
      if(!['quote','change'].includes(id))setVisit(id);
      const key=platforms.find(p=>p.label===draft.platform)?.key || 'general';
      const query=id==='quote'?'?quote='+key:id==='change'?'?visit=change':'';
      history.replaceState(history.state,'','/schedule'+query);
      setDate(''); setAction('Reschedule'); setStatus(''); setKind(option);
    }
    if (mode==='schedule' && id!==visit && !['change','quote'].includes(id) && matchMedia('(max-width: 640px)').matches) focusPanel();
  }

  async function submit(event) {
    event.preventDefault();
    if (tuning || pending.current || status === 'done') return;
    const now=Date.now();
    if (needsDate && !validPreference(date,event.currentTarget.elements.time.value,now)) {
      setStatus('date'); focusPanel(); return;
    }
    const fields = new FormData(event.currentTarget);
    if (quote && work) fields.set('work',work);
    const data = appointmentPayload(fields, kind, now);
    pending.current = true;
    setStatus('sending');
    try {
      await submitTuneRequest(data);
      // A dashboard copy is secondary. Never retry a successful form notification.
      if (!data.get('bot-field')) {
        fetch('/.netlify/functions/inquiries', {
          method:'POST',keepalive:true,credentials:'omit',
          headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(data))
        }).then(res=>{if(!res.ok)console.warn('Preview inbox copy unavailable.');})
          .catch(()=>console.warn('Preview inbox copy unavailable.'));
      }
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
      <div className="sc-photo" aria-hidden="true"><ShopPhoto id="s550-turbo" first/></div>
      <p className="work-label">EFItrix / Germansville, PA</p>
      <h1>Scheduling <em>&amp; quotes</em></h1>
      <p><Icon name="clock"/><span className="sc-window">Start times · {windowLabel}</span><span className="sc-compact">Weekday starts<br/>9 AM–2 PM ET</span></p>
    </header>
    <div id="visit-panel">
      <nav className="sc-tabs" aria-label="Request type">
        {[['schedule','Schedule'],['quote','Get a quote'],['change','Change a visit']].map(([id,label])=>
          <button type="button" key={id} disabled={busy} aria-pressed={id===mode} aria-controls="sc-content"
            onClick={()=>choose(id==='schedule'?visit:id)}><Icon name={id}/>{label}</button>)}
      </nav>
      <div className="schedule-grid" id="sc-content">
        <aside className="visit-choices" id="visit-choices">
          {isChange ? <>
            <h2>Already booked?</h2>
            <p>Open the link in your confirmation email to manage your visit. You can also request a change here.</p>
            <a className="sc-link" href="/customer-portal">Customer portal →</a>
          </> : quote ? <>
            <h2>What do you need priced?</h2>
            <div className="sc-prices">
              {quoteTypes.map(([label,detail])=><button key={label} type="button" aria-pressed={work===label} disabled={busy||status==='done'} onClick={()=>setWork(label)}>
                <span><strong>{label}</strong><small>{detail}</small></span><Icon name="check"/>
              </button>)}
            </div>
            <label className="sc-mobile">Type of work
              <select value={work} disabled={busy||status==='done'} onChange={e=>setWork(e.target.value)}>
                <option value="">Select a service (optional)</option>
                {quoteTypes.map(([label])=><option key={label}>{label}</option>)}
              </select>
            </label>
          </> : <>
            <h2>Choose a service</h2>
            <div className="sc-services">
              {visits.map(([id,title,description,duration])=>
                <button key={id} type="button" aria-controls="sc-detail" aria-pressed={id===visit} onClick={()=>choose(id)}>
                  <Icon name={id}/><span><strong>{title}</strong><small>{description}</small></span><b>{duration}</b>
                </button>)}
            </div>
            <p className="sc-hint">Request any appointment at least 24 hours ahead. For an earlier opening, <a className="sc-link" href="tel:+14846331483">call Ryan</a>. We review each request and confirm your time by email.</p>
          </>}
          <div className="sc-call">Questions? <a href="tel:+14846331483">484-633-1483</a></div>
        </aside>
        <section id="sc-detail" className="visit-panel" ref={panel} tabIndex="-1" aria-labelledby="visit-title">
          <p className="eyebrow">{quote?'Pricing inquiry':isChange?'Existing appointment':kind.id==='remote'?'Remote tuning':kind.label}</p>
          {tuning ? <DynoStart key={kind.id} remote={kind.id==='remote'}/> : booking ? <>
            <h2 id="visit-title">{offices[kind.id][0]}</h2>
            <p>{offices[kind.id][1]}</p>
            <p>{offices[kind.id][2]}</p>
            <p className="sc-reserve"><Icon name="clock"/>{sessionLength(kind.id==='consultation'?defaults.consultation:defaults.drop)} · No tuning deposit</p>
            <StartLink href={booking}/>
            {kind.id==='drop-off' && <p className="sc-after">Custom parts require a separate deposit because they’re made to order.</p>}
          </> : status==='done' ? <div className="visit-confirm" ref={notice} tabIndex="-1" role="status">
            <h2 id="visit-title">Request received</h2>
            <p>{quote?'We’ll review your project and follow up by email with pricing or questions. No appointment was booked.':'Your current appointment stands until we confirm your change by email.'}</p>
            <button type="button" className="button primary" onClick={()=>{clear();focusPanel()}}>Start another request</button>
          </div> : <>
          <h2 id="visit-title">{quote?'Tell us about the project':'Change your visit'}</h2>
          <p>{quote?'We’ll follow up by email. Requesting a price doesn’t reserve time or place an order.':'Use your original booking email. Your appointment stays in place until we confirm the change.'}</p>
          {quote&&work==='Custom parts'&&<p className="sc-custom">Custom parts are made to order. A deposit is required when you order, even with approved shop billing.</p>}
          <form onSubmit={submit} aria-busy={busy}>

          <fieldset disabled={busy}>
            <label hidden>Leave blank<input name="bot-field" autoComplete="off" tabIndex="-1" /></label>
            {isChange && <div className="visit-fields">
              <label>Change requested<select name="action" value={action} onChange={e=>{setAction(e.target.value); setStatus('');setDate('')}}><option>Reschedule</option><option>Cancel</option></select></label>
              <label>Original date and time (ET)<input type="datetime-local" {...entry('original')} required /></label>
            </div>}
            {needsDate && <>
              <p className="visit-policy">Choose a new start at least 24 hours ahead, between 9 AM and 2 PM Eastern. Your original appointment stays in place until EFItrix confirms the change.</p>
              <Preference key={kind.id} date={date} select={day=>{setDate(day); setStatus('')}} error={status === 'date'} />
            </>}
            <div className="visit-fields">
              <label>Vehicle or equipment<input {...entry('vehicle')} placeholder="Year, make and model" maxLength={180} required pattern=".*\S.*"/></label>
              {quote&&<label>Build category (optional)
                <select {...entry('platform')}><option value="">Choose a category</option>
                  {platforms.map(item=><option key={item.key}>{item.label}</option>)}
                </select>
              </label>}
            </div>
            <label>{quote&&price?price[0]+' details':kind.prompt}
              <small>{quote?(price?.[2]||kind.note):'Tell us what changed or include any scheduling constraints.'}</small>
              <textarea key={kind.id} name="details" rows={3} maxLength={4000} required value={notes[kind.id] || ''}
                onChange={e=>setNotes({...notes,[kind.id]:e.target.value})}
                onInput={e=>e.target.setCustomValidity(e.target.value.trim() ? '' : 'Please add a few details.')} />
            </label>
            <div className="visit-fields">
              <label>Name<input {...entry('name')} autoComplete="name" maxLength={120} required pattern=".*\S.*"/></label>
              <label>Email<input type="email" {...entry('email')} autoComplete="email" maxLength={254} required /></label>
              <label>Phone (optional)<input type="tel" {...entry('phone')} autoComplete="tel" maxLength={40}/></label>
              {quote&&<label>Target timeline (optional)<input {...entry('timeline')} placeholder="Flexible or a target date" maxLength={100}/></label>}
            </div>
            {quote&&<details className="sc-help"><summary>Shop name &amp; PO (optional)</summary><div className="visit-fields">
              <label>Shop name<input {...entry('shop')} maxLength={120}/></label>
              <label>PO number<input {...entry('po')} maxLength={40}/></label>
            </div></details>}
            <p className="sc-after">Preview only · Use fictional details. This form sends a request to EFItrix.</p>
            <div className="policy-inline"><a href="/shop-policies#deposits" target="_blank" rel="noreferrer">Deposits &amp; cancellations ↗</a><a href="/privacy" target="_blank" rel="noreferrer">Privacy policy ↗</a></div>
            {status === 'failed' && <p role="alert" tabIndex="-1" ref={notice}>We couldn’t verify receipt. Your entries are still here. Check with us at <a className="inline-action" href={emailLink(kind.label)}>{inbox.general}</a> before trying again.</p>}
            <button className="button primary" type="submit">{busy ? 'Sending…' : quote ? 'Request a quote' : 'Send change request'} <span aria-hidden="true">→</span></button>
          </fieldset>
        </form></>}
        </section>
        <div className="sc-mobile sc-call">Questions? <a href="tel:+14846331483">484-633-1483</a></div>
      </div>
    </div>
  </div>;
}
