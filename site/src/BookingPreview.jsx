import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { tuningOptions, inbox } from './site.mjs';
import { Preference, formatDate } from './Preference.jsx';
import { firstDay, slots, availableSlots, depositFor, slotStart, when, dueAt, demoCode, acceptsCode, reminders, startupStatus } from './booking-preview.mjs';
import './booking-preview.css';

const ShopDemo = React.lazy(()=>import('./Admin.jsx'));

const sample = {
  name:'Alex Taylor', email:'alex@example.com', phone:'484-555-0148', year:'2017',
  make:'Chevrolet', model:'Corvette Z06', modifications:'Intake, headers and pulley upgrade',
  'power-estimate':'650', 'remote-dyno':'Example Dyno, Eastern time, Sam, HP Tuners'
};

function Details({ values, set, back, submit, remote, consultation, awd }) {
  function field(label, name, props = {}, wide = false) {
    const Control = props.rows ? 'textarea' : 'input';
    return <label className={'tune-field' + (wide ? ' tune-wide' : '')}>
      <span>{label}</span>
      <Control name={name} required maxLength={props.rows ? 1500 : 120}
        value={values[name] || ''} {...props} onChange={e=>{
          e.target.setCustomValidity(e.target.value && !e.target.value.trim() ? 'Please enter more than spaces.' : '');
          set({...values,[name]:e.target.value});
        }}/>
    </label>;
  }
  return <form method="post" autoComplete="off" onSubmit={e=>{
    e.preventDefault();
    submit();
  }}>
    <div className="bp-row"><h2>Contact &amp; vehicle</h2>
      <button type="button" className="tune-text-button" onClick={e=>{
        for (const input of e.target.form.elements) input.setCustomValidity?.('');
        const vehicle = awd ? {...sample, year:'2019', make:'Nissan', model:'GT-R'} : sample;
        set({...values,...vehicle,'remote-dyno':remote ? vehicle['remote-dyno'] : ''});
      }}>Use sample details</button>
    </div>
    <div className="tune-fields">
      {field('Name','name',{pattern:'.*\\S.*'})}
      {field('Email address','email',{type:'email'})}
      {field('Phone','phone',{type:'tel',pattern:'(?=(?:[^0-9]*[0-9]){7,}).*',title:'Include your area code.'})}
      {field('Vehicle year','year',{type:'number',min:1900,max:new Date().getFullYear()+2})}
      {field('Make','make')}
      {field('Model & trim','model')}
      {!consultation && field('Estimated horsepower','power-estimate',{type:'number',min:1,step:'any'},true)}
      {field(consultation ? 'What would you like to discuss?' : 'Briefly describe your modifications','modifications',{rows:2},true)}
      {remote && field('Dyno location, time zone, operator & logging software','remote-dyno',{rows:2},true)}
      {!consultation && <div className="bp-base tune-wide">
        <label className="build-check">
          <input type="checkbox" checked={!!values.baseFile} onChange={e=>set({
            ...values,baseFile:e.target.checked,ecu:'','ecu-type':''
          })}/>
          <span>I need a base file for startup and testing before my tuning session.
            <small>The total deposit increases from $100 to $250 and goes toward your final invoice.</small>
          </span>
        </label>
        {values.baseFile && <>
          <p className="bp-instructions">Complete your build sheet now and send your current base or OE file. We’ll ask for readiness checks after you receive the startup file.</p>
          <div className="bp-ecu">
          <label className="tune-field">
            <span>ECU type</span>
            <select required name="ecu-type" value={values['ecu-type'] || ''}
              onChange={e=>set({...values,'ecu-type':e.target.value})}>
              <option value="">Select one</option>
              <option>Stock / OEM</option><option>Standalone</option>
            </select>
          </label>
          {field('ECU make & model','ecu',{placeholder:'GM E92, MoTeC M150, Holley Dominator'})}
        </div></>}
        <div className="bp-price" aria-live="polite">Deposit after approval <strong>${depositFor(values)}</strong></div>
      </div>}
      {field('Additional comments (optional)','comments',{rows:2,required:false},true)}
    </div>
    <div className="bp-actions"><button type="button" className="tune-text-button" onClick={back}>Change time</button>
      <button className="tune-submit" type="submit">{values.baseFile ? 'Continue to build sheet' : 'Request appointment'} →</button></div>
  </form>;
}

function Deposit({ confirm, customer }) {
  const amount = '$' + depositFor(customer);
  const [code, setCode] = useState('');
  const [result, setResult] = useState('');
  const waived = result==='ok';
  return <>
    <h2>Your time is approved</h2>
    <p>Confirm your appointment with a {amount} deposit. We’ll credit the full amount toward your final tuning invoice.</p>
    <form method="post" onSubmit={e=>{e.preventDefault(); setResult(acceptsCode(code) ? 'ok' : 'error')}}>
      <div className="bp-code">
        <label className="tune-field"><span>Deposit waiver code (optional)</span>
          <input autoComplete="off" maxLength={40} value={code} onChange={e=>{setCode(e.target.value);setResult('')}}/>
        </label>
        <button className="bp-outline" type="submit">Apply</button>
      </div>
      {result==='error' && <p className="bp-error" role="alert">That code isn’t valid. Check the code or continue with a deposit.</p>}
      {waived && <p role="status" className="bp-ok">Deposit waived. The full tuning balance is due at your session.</p>}
    </form>
    <p className="bp-note">Preview code · <strong>{demoCode}</strong></p>
    <div className="bp-total"><span>Due today</span><strong>{waived ? '$0' : amount}</strong></div>
    <button className="tune-submit" type="button" disabled={!!code.trim() && !waived}
      onClick={()=>confirm(waived ? 'Waived' : amount+' paid (simulated)')}>{waived ? 'Confirm without deposit' : 'Simulate '+amount+' deposit'} →</button>
    {code.trim() && !waived && <p>Apply the code or clear it to continue.</p>}
  </>;
}

function SheetReview({ sheet }) {
  return <details className="bp-sheet"><summary>Review submitted build sheet</summary><dl>
    {Object.entries(sheet).filter(([k,v])=>v && !['source','form-name','subject','bot-field','timeframe','baseFile'].includes(k)).map(([k,v])=>
      <React.Fragment key={k}><dt>{k.replaceAll('-',' ')}</dt><dd>{v}</dd></React.Fragment>)}
  </dl></details>;
}

function SourceRequest({ customer }) {
  return <div className="bp-event">
    <strong>Send your base or OE file</strong>
    <span>Reply to your appointment request email with the calibration for your {customer.ecu} attached. Include your name and vehicle so we can match it to this build.</span>
    <small>To · {inbox.tuning}</small>
    <small>Subject · {customer.name} / {customer.year} {customer.make} {customer.model} / {customer.ecu}</small>
    <small>Preview only · Please don’t send a real file yet.</small>
  </div>;
}

function Timeline({ start, complete, consultation, startup }) {
  const [compare,setCompare] = useState(false);
  const submitted = compare ? !complete : complete;
  return <details open className="bp-reminders">
    <summary>Email schedule</summary>
    {!consultation && !startup && <>
      <p>Each email depends on the build sheet status at send time. Only one message goes out at 72 hours.</p>
      <div className="bp-switch" role="group" aria-label="Preview reminder emails">
        {[false,true].map(done=><button type="button" key={String(done)} aria-pressed={submitted===done}
          onClick={()=>setCompare(done!==complete)}>{done ? 'Submitted' : 'Incomplete'}</button>)}
      </div>
      <p className="bp-hint">{compare ? 'Comparing schedules only. Your sheet is unchanged.' : 'Showing the current build sheet status.'}</p>
    </>}
    <section aria-live="polite">
      {reminders(start, submitted, Date.now(), consultation, startup).map(item=><article key={item.label}>
        <strong>{item.label}</strong>{item.time && <small>{when(item.time)}</small>}
        <p>{item.copy}</p>
      </article>)}
    </section>
  </details>;
}

function Summary({ customer, start, service, deposit, consultation, sheet, draft, review, booked, alternate, startup }) {
  return <aside className="bp-summary">
    <p className="tune-kicker">GOOGLE CALENDAR / PREVIEW</p>
    <h2>{service}</h2>
    <dl>
      <dt>{alternate ? 'Proposed time' : 'Appointment'}</dt><dd>{start ? when(start) : 'Select a start time'}</dd>
      {customer.name && <>
        <dt>Customer</dt><dd>{customer.name}<small>{customer.email}<br/>{customer.phone}</small></dd>
        <dt>Vehicle</dt><dd>{customer.year} {customer.make} {customer.model} {customer['power-estimate'] && '· '+customer['power-estimate']+' hp'}</dd>
      </>}
      {review && <>
        <dt>Request</dt><dd>{customer.modifications}</dd>
        {customer['remote-dyno'] && <><dt>Remote dyno</dt><dd>{customer['remote-dyno']}</dd></>}
        {customer.comments && <><dt>Comments</dt><dd>{customer.comments}</dd></>}
      </>}
      {!consultation && <>
        {customer.baseFile && <><dt>Startup base file</dt><dd>{startup}<small>{[customer['ecu-type'],customer.ecu].filter(Boolean).join(' · ') || 'ECU details required'}</small></dd></>}
        <dt>Deposit</dt><dd>{deposit || '$'+depositFor(customer)+' after approval'}{!deposit && <small>Applied to your final invoice. Waiver codes accepted.</small>}</dd>
        <dt>Build sheet</dt><dd>{sheet ? 'Submitted' : customer.baseFile ? 'Required with your request' : <>{draft && 'In progress · '}{start ? (alternate ? 'If accepted, due ' : 'Due ')+when(dueAt(start)) : 'Due 72 hours before tuning'}</>}</dd>
      </>}
    </dl>
    {booked && <Timeline key={booked.start + '-' + !!sheet} start={booked.start} complete={!!sheet} consultation={consultation} startup={startup}/>}
  </aside>;
}

const titles = {
  time:'Pick a time', details:'Your vehicle', pending:'Request pending', review:'Shop review',
  offer:'Offer alternate time', offered:'Alternate time', declined:'Time declined', deposit:'Approved', confirmed:'Confirmed', build:'Build sheet',
  checks:'Readiness checks', ready:'Checks received', manage:'Your appointment', cancel:'Cancel request', cancelled:'Cancelled', submitted:'Sheet received'
};

export default function BookingPreview({ service, dyno, BuildSheet }) {
  const consultation = service===tuningOptions[3] && !dyno;
  const remote = service===tuningOptions[2] && dyno;
  const label = consultation ? 'Tuning consultation' : remote ? 'Remote dyno tuning' :
    service===tuningOptions[3] ? 'In-shop dyno · Help me choose' : service;
  const [shop, setShop] = useState(false);
  const [page, setPage] = useState('time');
  const [day, setDay] = useState(()=>firstDay(consultation));
  const [hour, setHour] = useState(null);
  const [customer, setCustomer] = useState({});
  const [deposit, setDeposit] = useState('');
  const [requested, setRequested] = useState(null);
  const [booked, setBooked] = useState(null);
  const [draft, setDraft] = useState(false);
  const [sheet, setSheet] = useState(null);
  const [received, setReceived] = useState(false);
  const [delivered, setDelivered] = useState(false);
  const [ready, setReady] = useState(false);
  const startup = customer.baseFile ? startupStatus(sheet,received,delivered,ready) : '';
  const [waiver, setWaiver] = useState(false);
  const top = useRef(null);
  const start = hour===null ? null : slotStart(day,hour);
  const go = next => {
    setPage(next);
    requestAnimationFrame(()=>{top.current?.focus({preventScroll:true});top.current?.scrollIntoView({block:'start',behavior:'instant'})});
  };
  function confirm(payment) {
    setDeposit(payment);
    setBooked({day,hour,start});
    go('confirmed');
  }
  function restore() {
    setDay(booked.day); setHour(booked.hour); go('confirmed');
  }
  const action = (title, onClick, secondary=false) =>
    <button type="button" className={secondary ? 'bp-outline' : 'tune-submit'} onClick={onClick}>{title}</button>;
  const openSheet = () => {setDraft(true);go('build')};
  const requestingFile = customer.baseFile && !sheet;
  function submitBuild(data) {
    const entries = Object.fromEntries(data);
    if (requestingFile) {
      const build = {...customer,...entries};
      setReceived(build['source-file'] !== 'Email it separately');
      setSheet(build);
      setDraft(false);
      go('pending');
    } else {
      setSheet(entries);
      go('submitted');
    }
  }
  const offering = page==='offer';
  const alternate = offering || page==='offered';
  const times = d => availableSlots(d, consultation, booked, alternate ? requested : null);
  const available = times(day);
  const canContinue = available.includes(hour);
  function approved() {
    if (booked || consultation) confirm(deposit || 'Not required');
    else go('deposit');
  }
  function startOffer() {
    setRequested({day,hour,start});
    setHour(null);
    go('offer');
  }
  function backToReview() {
    setDay(requested.day); setHour(requested.hour); go('review');
  }
  function chooseAgain() {
    setHour(null); go('time');
  }
  function shopDecision(decision, offer) {
    setShop(false);
    if (decision==='approve') approved();
    if (decision==='decline') go('declined');
    if (decision==='offer') {
      setRequested({day,hour,start});
      setDay(offer.day); setHour(offer.hour); go('offered');
    }
  }
  return <div className="bp" ref={top} tabIndex="-1">
    <div className="bp-row">
      <p className="tune-kicker">EFITRIX / {label.toUpperCase()}</p>
      <a className="tune-text-button" href="/request-tune">{page==='time' && !booked ? 'Change service' : 'Restart preview'}</a>
    </div>
    <h1>{booked && page==='time' ? 'Reschedule' : titles[page]}<span>.</span></h1>
    <p className="bp-note"><b>Preview only</b> · No uploads, emails, calendar changes or charges. Entries clear when you leave.</p>
    {page!=='build' && page!=='checks' && <div className="bp-grid">
      <div className="tune-form-panel bp-main">
        {(page==='time' || offering) && <>
          {offering && <>
            <p className="tune-kicker">SHOP PREVIEW / {customer.name}</p>
            <p>Requested time · <strong>{when(requested.start)}</strong></p>
            {booked && <p>Current booking · {when(booked.start)}</p>}
          </>}
          <div className="bp-row"><h2>{offering ? 'Choose another slot' : 'Shop availability'}</h2><span>Eastern time</span></div>
          <Preference date={day} available={d=>times(d).length>0} select={d=>{setDay(d);setHour(null)}}/>
          <p aria-live="polite"><strong>{formatDate(day)}</strong></p>
          <div className="bp-slots" role="group" aria-label="Available times">
            {slots(day,consultation).map(h=><button type="button" key={h} aria-pressed={h===hour}
              disabled={!available.includes(h)} onClick={()=>setHour(h)}>{h%12 || 12}:00 {h>=12?'PM':'AM'}</button>)}
          </div>
          {offering ? <>
            <p>The customer can accept this time or request a different one. You can review their response in this preview.</p>
            <div className="bp-actions">
              <button type="button" disabled={!canContinue} className="tune-submit" onClick={()=>go('offered')}>Offer this time →</button>
              {action('Back to review',backToReview,true)}
            </div>
          </> : <>
          <p>{booked ? 'Your original time stays confirmed until EFItrix approves the change.' :
            'EFItrix reviews each request before confirming a time.'}</p>
          <div className="bp-actions">{booked && action('Keep original time',restore,true)}
            <button type="button" disabled={!canContinue} className="tune-submit"
              onClick={()=>go(booked || sheet ? 'pending' : 'details')}>{booked || sheet ? 'Request new time' : 'Continue to details'} →</button></div>
          </>}
        </>}
        {page==='details' && <Details values={customer} set={values=>{if(!values.baseFile) setDraft(false); setCustomer(values)}} remote={remote} consultation={consultation} awd={service===tuningOptions[1]}
          back={()=>go('time')} submit={()=>customer.baseFile ? openSheet() : go('pending')}/>}
        {page==='pending' && <>
          <h2>Thanks, {customer.name.split(' ')[0]}.</h2>
          <p>We’ll review your request for <strong>{when(start)}</strong> and follow up by email. {booked ? 'Your current appointment is still in place.' : 'Please wait for confirmation before making plans.'}</p>
          {startup && !booked && <><p className="bp-ok">✓ Build sheet submitted</p>
            {!received ? <SourceRequest customer={customer}/> : <p>Source file received in this preview. Readiness checks come after startup file delivery.</p>}
          </>}
          <div className="bp-demo"><p className="tune-kicker">SHOP PREVIEW</p>
            <p>Switch to Ryan’s view to review this request.</p>
            <div className="bp-actions">
              {action('Open shop dashboard →',()=>setShop(true))}
              {action('Preview shop review →',()=>go('review'),true)}
            </div>
            {shop && createPortal(<React.Suspense fallback={<p>Loading shop preview…</p>}>
              <ShopDemo incoming={{customer,day,hour,start,sheet,service:label,consultation,booked,deposit,received,delivered,ready,waiver}}
                onDecision={shopDecision}/>
            </React.Suspense>, document.body)}
          </div>
        </>}
        {page==='review' && <>
          <p className="tune-kicker">OWNER PREVIEW / AWAITING YOUR DECISION</p>
          <h2>{customer.name} · {customer.model}</h2>
          <p>{customer.modifications}</p>
          {startup && <><p>Startup file · {customer.ecu} · {received ? 'Source file received' : 'Source file pending'}</p>
            <SheetReview sheet={sheet}/>
          </>}
          {booked && <p>Current slot · {when(booked.start)}</p>}
          <div className="bp-event"><strong>{when(start)}</strong><span>{label} · Requested</span></div>
          <p>{consultation || booked ? 'Approval confirms this time.' : 'Approval invites the customer to pay the $'+depositFor(customer)+' deposit or use a waiver code. The slot stays pending until then.'}</p>
          <div className="bp-actions">{action('Approve time',approved)}
            {action('Offer alternate time',startOffer,true)}
            {action('Decline time',()=>go('declined'),true)}</div>
        </>}
        {page==='offered' && <>
          <p className="tune-kicker">CUSTOMER / EMAIL PREVIEW</p>
          <h2>Would this time work for you?</h2>
          <p>Hi {customer.name.split(' ')[0]}, we can’t accommodate {when(requested.start)}. We can offer you this time instead.</p>
          <div className="bp-event"><strong>{when(start)}</strong><span>{label} · Awaiting your response</span></div>
          <p>{booked ? 'Your appointment on '+when(booked.start)+' stays in place unless you accept this change.' :
            consultation ? 'Accept to confirm your consultation.' :
            'Accept to continue to your $'+depositFor(customer)+' deposit or enter a waiver code.'}</p>
          <div className="bp-actions">
            {action('Accept alternate time',approved)}
            {action('Request a different time',chooseAgain,true)}
            {booked && action('Keep original time',restore,true)}
          </div>
        </>}
        {page==='declined' && <>
          <h2>Let’s find another time</h2><p>EFItrix couldn’t approve your requested slot. {booked && 'Your original appointment is unchanged.'}</p>
          <div className="bp-actions">{action('Choose another time',()=>{setHour(null);go('time')})}
            {booked && action('Keep original time',restore,true)}</div>
        </>}
        {page==='deposit' && <><p className="tune-kicker">CUSTOMER / APPROVAL EMAIL PREVIEW</p><Deposit customer={customer} confirm={confirm}/></>}
        {page==='confirmed' && <>
          <p className="tune-kicker">CONFIRMATION EMAIL PREVIEW / TO {customer.email}</p>
          <h2>Your EFItrix appointment is confirmed</h2>
          <p>Hi {customer.name.split(' ')[0]}, we’re looking forward to talking through your {customer.model}{consultation ? ' project.' : ' setup.'}</p>
          <div className="bp-event"><strong>{when(start)}</strong><span>{label} · {customer.year} {customer.make} {customer.model}</span></div>
          {!consultation && <>
            {startup ? <>
              <p className="bp-ok">✓ Build sheet submitted</p>
              {!received ? <SourceRequest customer={customer}/> : !delivered ?
                <p>We have your source file for the {customer.ecu}. We’ll let you know when your startup file is ready. You can complete the readiness checks after you receive it.</p>
                : ready ? <p className="bp-ok">✓ Vehicle readiness submitted</p> :
                <><p>Startup file delivered in this preview. Once you’ve tested the vehicle, complete the remaining checks before your appointment.</p>
                  {action('Complete readiness checks →',()=>go('checks'))}</>}
              {!delivered && <div className="bp-demo">
                <p className="tune-kicker">SHOP PREVIEW / {customer.ecu}</p>
                <p>{received ? 'Simulate the customer receiving the startup file to unlock their checklist.' : 'Once the customer’s original file arrives, record it here.'}</p>
                {received ? action('Simulate startup file delivery',()=>setDelivered(true),true)
                  : action('Mark source file received',()=>setReceived(true),true)}
              </div>}
            </> : sheet ? <p className="bp-ok">✓ Build sheet submitted</p> : <>
              <p>Please submit your build sheet by <strong>{when(dueAt(start))}</strong>, 72 hours before your session. That gives us time to review your combination.</p>
              {action(draft ? 'Resume build sheet →' : 'Complete build sheet →',openSheet)}
            </>}
            <div className="bp-links">
              <a href="/tuning-prep" target="_blank" rel="noopener">Tuning prep checklist ↗</a>
              {service===tuningOptions[0] && <a href="/dyno" target="_blank" rel="noopener">Hub dyno waiver ↗</a>}
            </div>
          </>}
          {action('Manage appointment',()=>go('manage'),true)}
        </>}
        {page==='manage' && <>
          <h2>{label}</h2><p>{when(start)}</p>
          <div className="bp-actions">
            {action('Request a new time',()=>go('time'),true)}
            {action('Cancel appointment',()=>go('cancel'),true)}
          </div>
          <div className="bp-demo"><p className="tune-kicker">SHOP PREVIEW / GOOGLE CALENDAR</p>
            <h2>{customer.name}</h2>
            <div className="bp-event"><strong>{when(start)}</strong><span>Confirmed · {label} · {customer.model}</span></div>
            <p>Deposit · {deposit}</p>
            {!consultation && <p>Build sheet · {sheet ? 'Submitted' : draft ? 'In progress' : 'Pending'}</p>}
            {startup && <p>Startup file · {startup}</p>}
            {sheet && <SheetReview sheet={sheet}/>} 
            {service===tuningOptions[0] && <label className="build-check"><input type="checkbox" checked={waiver} onChange={e=>setWaiver(e.target.checked)}/>Signed hub waiver received (demo)</label>}
          </div>
          {action('Back to confirmation',restore,true)}
        </>}
        {page==='cancel' && <><h2>Cancel this appointment?</h2><p>Only this sample booking will be cancelled. No payment or refund will be processed.</p>
          <div className="bp-actions">{action('Keep appointment',restore)}{action('Confirm cancellation',()=>go('cancelled'),true)}</div></>}
        {page==='cancelled' && <><h2>Sample appointment cancelled</h2><p>Reminders for this session have stopped.</p><a className="tune-submit" href="/request-tune">Start again →</a></>}
        {page==='ready' && <>
          <h2>Vehicle checks submitted</h2>
          <p>We’ve added your readiness checks to your build sheet for {when(start)}.</p>
          <div className="bp-actions">{action('View confirmation',restore)}{action('View shop summary',()=>go('manage'),true)}</div>
        </>}
        {page==='submitted' && <><h2>Thanks for completing your build sheet.</h2><p>Your appointment is confirmed for {when(start)}. You’ll now receive only the remaining appointment reminders before your session.</p>
          <div className="bp-actions">{action('View confirmation',restore)}{action('View shop summary',()=>go('manage'),true)}</div></>}
      </div>
      {page!=='cancelled' && <Summary startup={startup} alternate={alternate} booked={booked} customer={customer} start={start} service={label} deposit={deposit} consultation={consultation}
        sheet={sheet} draft={draft} review={page==='review' || page==='manage'}/>}
    </div>}
    {draft && !sheet && (booked || customer.baseFile) && page!=='cancelled' && <div hidden={page!=='build'}>
      {requestingFile ? <p>Build details for {customer.year} {customer.make} {customer.model} · {customer.ecu}. We’ll collect the vehicle checks after you receive your startup file.</p>
        : <p>Due {when(dueAt(booked.start))} · Progress stays in this preview while the page is open.</p>}
      <BuildSheet customer={customer} service={service} timeframe={booked || start ? when(booked?.start ?? start) : ''} pause={requestingFile ? ()=>go('details') : restore}
        send={submitBuild}/>
    </div>}
    {delivered && !ready && page!=='cancelled' && <div hidden={page!=='checks'}>
      <p>{customer.year} {customer.make} {customer.model} · {customer.ecu} · Finish before {when(booked.start)}</p>
      <BuildSheet customer={customer} readinessFor={sheet} service={service} timeframe={when(booked.start)} pause={restore}
        send={data=>{setSheet({...sheet,...Object.fromEntries(data)});setReady(true);go('ready')}}/>
    </div>}
  </div>;
}
