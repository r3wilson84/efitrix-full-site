import React,{useState,useRef} from 'react';
import { nextStep, checklist, samples } from './customer-portal.mjs';
import { ShopPhoto } from './ShopGallery.jsx';
import { FilePanel } from './VisitTools.jsx';
import { WaiverStatus } from './WaiverPreview.jsx';
import { needsDynoWaiver, sessionLength } from './shop-hours.mjs';
import { depositFor, when } from './booking-preview.mjs';
import { dateLabel,timeLabel,stamp } from './shop-demo.mjs';
import { inPortal,closeVisit } from './visit.mjs';
import './customer-portal.css';

const icons={
  calendar:'M3 6h18v15H3zM7 3v5m10-5v5M3 11h18M8 15h2m4 0h2m-8 3h2',
  time:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  file:'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h5',
  folder:'M2 5h8l2 3h10v12H2zM2 11h20',
  check:'M5 12l5 5 9-10',
  arrow:'M3 12h17m-6-6 6 6-6 6',
  down:'m6 9 6 6 6-6',
  right:'m9 6 6 6-6 6',
  pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  car:'M4 10l2-5h12l2 5M3 11l2-1h14l2 1v7H3zM5 18v2m14-2v2M6 14h2m8 0h2'
};
function Icon({name}){
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={icons[name]}/></svg>;
}
const status={confirmed:'Confirmed',pending:'Pending review',approved:'Deposit due',offered:'New time offered',expired:'Hold expired',declined:'Declined',cancelled:'Cancelled',completed:'Completed','payment-review':'Payment review'};
function DemoFiles({r,change}){
  const [log,setLog]=useState(false);
  return <div className="cp-examples">
    <p>Use sample files here. Nothing leaves this page.</p>
    {r.baseFile&&(!r.received?<button onClick={()=>change('sample-source')}>Attach sample OE file</button>:<>
      <p>OE calibration · Received</p>
      {r.delivered?<p>Startup calibration · Delivered in simulation</p>:<button onClick={()=>change('sample-delivery')}>Simulate file delivery</button>}
    </>)}
    {log||r.partnerLog?<p role="status">Sample data log attached.</p>:<button onClick={()=>r.partnerSetup?change('sample-log'):setLog(true)}>Attach sample log</button>}
  </div>;
}
function Sheet({sheet}){
  return <dl className="cp-data">{Object.entries(sheet).filter(([k,v])=>v&&!['source','form-name','subject','bot-field','timeframe','baseFile'].includes(k)).map(([k,v])=>
    <div key={k}><dt>{k.replaceAll('-',' ')}</dt><dd>{String(v)}</dd></div>)}</dl>;
}

export default function CustomerPortal({r,example,member,returnHome,reset,go,openSheet,change,refresh,move,busy,error,stripe,reminder}){
  const step=nextStep(r),rows=checklist(r),done=rows.filter(t=>t.done).length;
  const demo=!!example,active=['pending','approved','offered','confirmed'].includes(r.status);
  const [code,setCode]=useState('');
  const files=useRef(),copy=useRef(),sheet=useRef();
  const reveal=ref=>{const el=ref.current;if(el){el.open=true;el.scrollIntoView({block:'start'});el.querySelector('summary')?.focus({preventScroll:true})}};
  const actions={build:openSheet,checks:()=>go('checks'),waiver:()=>go('waiver'),move,accept:()=>change('accept'),
    files:()=>reveal(files),copy:()=>reveal(copy),sheet:()=>reveal(sheet)};
  const links={prep:'/tuning-prep',contact:'/contact',new:'/request-tune'};
  if(member){delete links.new;actions.new=returnHome}
  const link=links[step.action];
  const amount=depositFor(r);
  const canMove=['confirmed','offered'].includes(r.status);
  const isOffer=r.status==='offered';
  const isRemote=r.service.startsWith('Remote');
  const title=r.status==='pending'?'Requested time':isOffer?'Offered time':r.status==='approved'?'Time on hold':'Appointment details';
  return <div className="cp">
    <div className="cp-bar">
      <p className="work-label">Customer portal</p>
      {returnHome?<div className="cp-tools">{member&&<button disabled={busy} onClick={refresh}>Refresh status</button>}<button disabled={busy} onClick={returnHome}>← Back to dashboard</button></div>:demo?<div className="cp-tools">
        <label>Sample visit<select value={example} onChange={e=>reset(e.target.value)}>
          {Object.entries(samples).map(([id,label])=><option key={id} value={id}>{label}</option>)}
        </select></label>
        <button onClick={()=>reset(example)}>Reset</button>
      </div>:<div className="cp-tools">
        <button disabled={busy} onClick={refresh}>Refresh status</button>
        {inPortal?<button onClick={closeVisit}>Close private visit</button>:<a href={'/admin#'+r.id}>Return to shop →</a>}
      </div>}
    </div>
    <header className="cp-hero">
      <div className="cp-photo" aria-hidden="true"><ShopPhoto id={demo?(r.photo||'viper-special'):'itb-stacks'} first/></div>
      <div className="cp-heading">
        <div className="cp-line"><span className={'cp-status '+r.status}>{status[r.status]}</span><span>{r.service}</span></div>
        <h1>{r.year} {r.make} <em>{r.model}</em>{!r.make&&!r.model&&r.service}</h1>
        <div className="cp-date"><span><Icon name="calendar"/>{dateLabel(r.start)}</span><span><Icon name="time"/>{timeLabel(r.start)} Eastern</span></div>
      </div>
    </header>
    <p className="cp-note">{demo?'Design preview · Fictional visit. Changes reset on reload. No payments, uploads or emails.':'Private preview · Use fictional data and sample files only. No real payments or customer emails.'}</p>
    {error&&<p role="alert" className="bp-error">{error} <button onClick={refresh} disabled={busy}>Refresh</button></p>}
    {busy&&<p role="status">Updating appointment…</p>}
    <div className="cp-layout">
      <div className="cp-main">
        <section className="cp-next" aria-live="polite">
          <div className="cp-kicker">{step.action==='prep'?'Ready for your visit':active&&step.button?'Next step':'Visit update'}</div>
          <h2>{step.title}</h2><p>{step.text}</p>
          {r.booked&&<p><strong>Original booking · {when(r.booked.start)}</strong></p>}
          {step.action==='pay'?<>
            <label>Deposit waiver code (optional)<input value={code} maxLength={20} placeholder={demo?'Try DEMO100':'Enter code'} onChange={e=>setCode(e.target.value.trim().toUpperCase())}/></label>
            <button className="cp-cta" disabled={busy} onClick={()=>code?change('waive',{code}):change(stripe?'checkout':'pay')}>
              {code?'Apply waiver and confirm':stripe?'Pay $'+amount+' · Stripe test':'Simulate $'+amount+' deposit'} <Icon name="arrow"/>
            </button>
          </>:link?<a className="cp-cta" href={link}>{step.button}<Icon name="arrow"/></a>:step.button&&
            <button className="cp-cta" disabled={busy} onClick={actions[step.action]}>{step.button}<Icon name="arrow"/></button>}
          {isOffer&&<button className="cp-minor" disabled={busy} onClick={()=>change('decline')}>{r.booked?'Keep original time':'Decline offer'}</button>}
          {r.refundStatus==='pending'&&<p>Test refund pending.</p>}
          {r.payment==='Refunded'&&<p>Test deposit refunded.</p>}
        </section>
        {active&&!r.consultation&&<section className="cp-progress">
          <header><h2>Appointment checklist</h2><span>{done} of {rows.length} complete</span></header>
          <progress aria-label="Appointment checklist" value={done} max={rows.length}/>
          <ul>{rows.map(t=>{
            const Tag=t.action?'button':'div';
            return <li key={t.name}><Tag className={'cp-task '+(t.done?'done':t.action?'todo':'')} {...(t.action?{onClick:actions[t.action],disabled:busy}:{})}>
              <i>{t.done&&<Icon name="check"/>}</i><strong>{t.name}</strong><small>{t.note}</small>
              {t.action&&<Icon name="right"/>}
            </Tag></li>;
          })}</ul>
        </section>}
        {r.sheet&&<details ref={sheet} className="cp-fold"><summary><Icon name="file"/>Submitted build sheet<Icon name="down"/></summary><Sheet sheet={r.sheet}/></details>}
        {!r.consultation&&(active||r.status==='completed')&&<details ref={files} className="cp-fold">
          <summary><Icon name="folder"/>Files &amp; logs<Icon name="down"/></summary>
          {demo?<DemoFiles r={r} change={change}/>:<FilePanel r={r} member={member} change={change} saving={busy}/>}
        </details>}
        {needsDynoWaiver(r.service)&&(r.signedWaiver||r.waiverHistory?.length||r.waiverDemo||r.waiver||r.previousDemos?.length>0)&&<details ref={copy} className="cp-fold">
          <summary><Icon name="file"/>Waiver copies<Icon name="down"/></summary>
          <WaiverStatus r={r} review={()=>go('waiver')}/>
        </details>}
        {reminder&&<div className="cp-fold cp-remind">{reminder}</div>}
      </div>
      <aside>
        <section className="cp-summary">
          <h2>{title}</h2>
          <div className="cp-row"><Icon name="calendar"/><div><strong>{stamp(r.start,{weekday:'long',month:'long',day:'numeric',year:'numeric'})}</strong>
            <p>{timeLabel(r.start)} – {timeLabel(r.start+r.duration*3600000)} Eastern</p><small>{sessionLength(r.duration)} reserved</small></div></div>
          <div className="cp-row"><Icon name="pin"/><div><strong>{isRemote?'Remote session':r.service==='Tuning consultation'?'Consultation':'EFItrix'}</strong>
            <p>{isRemote?r['remote-dyno']||'At your location':r.service==='Tuning consultation'?'Confirm call or visit with the shop':'Germansville, PA'}</p></div></div>
          <div className="cp-row"><Icon name="car"/><div><strong>{demo&&r.owner||r.name}</strong><p>{r.year} {r.make} {r.model}</p>
            {r['shop-name']&&<p>{r['shop-name']}{r['po-number']&&' · PO '+r['po-number']}</p>}
            {r.payment==='Shop billing'&&<small>Shop billing · No tuning deposit. Made-to-order parts require a deposit.</small>}
          </div></div>
          <details className="cp-request"><summary>View request details<Icon name="down"/></summary>
            <p>{r.email}<br/>{r.phone}</p><p>{r.mods}</p><p>{[r.ecu,r.hp&&r.hp+' hp'].filter(Boolean).join(' · ')}</p><p>{r.comments}</p>
          </details>
          {canMove&&<button className="cp-move" disabled={busy} onClick={move}>Request a new time</button>}
          {active&&<button className="cp-cancel" disabled={busy} onClick={()=>go('cancel')}>{r.status==='confirmed'||r.booked?'Cancel appointment':'Cancel request'}</button>}
        </section>
        <nav className="cp-links" aria-label="Appointment resources">
          {!r.consultation&&<a href="/tuning-prep">Tuning prep checklist <Icon name="arrow"/></a>}
          {needsDynoWaiver(r.service)&&<a href="/dyno">Dyno waiver <Icon name="arrow"/></a>}
          <a href="/faq">Shop FAQ <Icon name="arrow"/></a>
          <a href="/contact">Contact EFItrix <Icon name="arrow"/></a>
        </nav>
      </aside>
    </div>
  </div>;
}
