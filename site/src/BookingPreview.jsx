import React, { useEffect, useRef, useState } from 'react';

import { WaiverStatus, WaiverReview } from './WaiverPreview.jsx';
import { canSimulate } from './waiver.mjs';
import { access } from './shop-api.mjs';
import { visitCall as shopCall,inPortal,closeVisit } from './visit.mjs';
import { FilePanel,NextSteps } from './VisitTools.jsx';
import { tuningOptions, inbox } from './site.mjs';
import { Preference, formatDate } from './Preference.jsx';
import { firstDay, slots,  depositFor, slotStart, when, dueAt,  reminders, startupStatus } from './booking-preview.mjs';
import { timeLabel } from './shop-demo.mjs';
import { needsDynoWaiver, durationFor, sessionLength, startLabel, windowLabel } from './shop-hours.mjs';
import './booking-preview.css';



const sample = {
  name:'Alex Taylor', email:'alex@example.com', phone:'484-555-0148', year:'2017',
  make:'Chevrolet', model:'Corvette Z06', modifications:'Intake, headers and pulley upgrade',
  'power-estimate':'650', 'remote-dyno':'Example Dyno, Eastern time, Sam, HP Tuners'
};

export function Details({ manual=false, bill=false, billingOption, values, set, back, submit, remote, consultation, dropOff, awd }) {
  const shopBooking = Object.hasOwn(values, 'shop-name');
  function toggleShop(enabled) {
    const next = {...values};
    if (enabled) next['shop-name'] = '';
    else {
      delete next['shop-name'];
      delete next['po-number'];
    }
    set(next);
  }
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
      <div className="bp-base bp-shop tune-wide">
        <label className="build-check">
          <input type="checkbox" checked={shopBooking} onChange={e=>toggleShop(e.target.checked)}/>
          <span>Booking for a shop?
            <small>Add a shop name and purchase order (PO) number.</small>
          </span>
        </label>
        {shopBooking && <>
          <div className="bp-ecu">
            {field('Shop name','shop-name',{autoComplete:'organization',placeholder:'Shop or business name',pattern:'.*\\S.*'})}
            {field('PO number (optional)','po-number',{required:false,maxLength:60,placeholder:'e.g. PO-0042/A',spellCheck:false,autoCapitalize:'none'})}
          </div>
          {billingOption || <p className="bp-instructions">{consultation?'The PO is for your records.':'For shop billing, use the shop name and email on file. EFItrix reviews each request. A PO alone does not waive the deposit.'}</p>}
        </>}
      </div>
      {!consultation && field('Estimated horsepower','power-estimate',{type:'number',min:1,step:'any'},true)}
      {field(dropOff ? 'Planned work and drop-off arrangements' : consultation ? 'What would you like to discuss?' : 'Briefly describe your modifications','modifications',{rows:2},true)}
      {remote && field('Dyno location, time zone, operator & logging software','remote-dyno',{rows:2},true)}
      {!consultation && <div className="bp-base tune-wide">
        <label className="build-check">
          <input type="checkbox" checked={!!values.baseFile} onChange={e=>set({
            ...values,baseFile:e.target.checked,ecu:'','ecu-type':''
          })}/>
          <span>{manual ? 'Customer needs a startup base file.' : 'I need a base file for startup and testing before my tuning session.'}
            <small>The standard deposit increases from $100 to $250 and goes toward your final invoice.</small>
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
        <div className="bp-price" aria-live="polite">{bill?'Shop billing':shopBooking?'Standard deposit':'Deposit after approval'} <strong>{bill?'No deposit':'$'+depositFor(values)}</strong></div>
      </div>}
      {field('Additional comments (optional)','comments',{rows:2,required:false},true)}
    </div>
    <div className="bp-actions"><button type="button" className="tune-text-button" onClick={back}>Change time</button>
      <button className="tune-submit" type="submit">{values.baseFile ? 'Continue to build sheet' : manual ? (bill?'Confirm & bill shop':consultation ? 'Confirm appointment' : 'Approve & hold time') : 'Request appointment'} →</button></div>
  </form>;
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
    <span>In the live workflow, reply to your appointment request email with the calibration for your {customer.ecu} attached. Include your name and vehicle so we can match it to this build.</span>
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

function Summary({ customer, start, service, duration, deposit, consultation, sheet, draft, review, booked, alternate, startup }) {
  return <aside className="bp-summary">
    <p className="tune-kicker">GOOGLE CALENDAR / PREVIEW</p>
    <h2>{service}</h2>
    <dl>
      <dt>{alternate ? 'Proposed time' : 'Appointment'}</dt><dd>{start ? when(start) : 'Select a start time'}</dd>
      <dt>Time reserved</dt><dd>{sessionLength(duration)}{start && <small>Ends at {timeLabel(start+duration*3600000)} Eastern</small>}</dd>
      {customer.name && <>
        <dt>Customer</dt><dd>{customer.name}<small>{customer.email}<br/>{customer.phone}</small></dd>
        {customer['shop-name'] && <><dt>Shop</dt><dd>{customer['shop-name']}</dd></>}
        {customer['po-number'] && <><dt>PO number</dt><dd>{customer['po-number']}</dd></>}
        <dt>Vehicle</dt><dd>{customer.year} {customer.make} {customer.model} {customer['power-estimate'] && '· '+customer['power-estimate']+' hp'}</dd>
      </>}
      {review && <>
        <dt>Request</dt><dd>{customer.modifications}</dd>
        {customer['remote-dyno'] && <><dt>Remote dyno</dt><dd>{customer['remote-dyno']}</dd></>}
        {customer.comments && <><dt>Comments</dt><dd>{customer.comments}</dd></>}
      </>}
      {!consultation && <>
        {customer.baseFile && <><dt>Startup base file</dt><dd>{startup}<small>{[customer['ecu-type'],customer.ecu].filter(Boolean).join(' · ') || 'ECU details required'}</small></dd></>}
        <dt>Deposit</dt><dd>{deposit || '$'+depositFor(customer)+(customer['shop-name']?' standard':' after approval')}{!deposit && <small>{customer['shop-name']?'No deposit if EFItrix confirms shop billing.':'Applied to your final invoice.'} 24-hour hold · Waiver codes accepted.</small>}</dd>
        <dt>Build sheet</dt><dd>{sheet ? 'Submitted' : customer.baseFile ? 'Required with your request' : <>{draft && 'In progress · '}{start ? (alternate ? 'If accepted, due ' : 'Due ')+when(dueAt(start)) : 'Due 72 hours before tuning'}</>}</dd>
      </>}
    </dl>
    {booked && <Timeline key={booked.start + '-' + !!sheet} start={booked.start} complete={!!sheet} consultation={consultation} startup={startup}/>}
  </aside>;
}

const titles={'payment-review':'Payment under review',loading:'Checking schedule',time:'Pick a time',details:'Your vehicle',pending:'Request pending',offered:'Alternate time',approved:'Approved',confirmed:'Confirmed',build:'Build sheet',checks:'Readiness checks',cancelled:'Cancelled',cancel:'Cancel appointment',expired:'Hold expired',declined:'Time declined',completed:'Completed',error:'Schedule unavailable'};

export default function BookingPreview({service,dyno,visit,BuildSheet}) {
  const [page,setPage]=useState('loading'),[privateTest,setPrivate]=useState(false);
  const [r,setRecord]=useState(null),[times,setTimes]=useState({}),[version,setVersion]=useState(null);
  const [customer,setCustomer]=useState({}),[day,setDay]=useState(''),[hour,setHour]=useState(null);
  const [problem,setProblem]=useState(''),[waiting,setWaiting]=useState(false),[code,setCode]=useState('');
  const [stripe,setStripe]=useState(false);
  const [sampleSheet,setSampleSheet]=useState(null);
  const [draft,setDraft]=useState(false);
  const lock=useRef(false),top=useRef(null);
  const consultation=r?.consultation??(service==='Build drop-off'||(service===tuningOptions[3]&&!dyno));
  const remote=r?r.service.startsWith('Remote'):service===tuningOptions[2];
  const label=r?.service || (service==='Build drop-off'?service:consultation?'Tuning consultation':remote&&dyno?'Remote dyno tuning':
    service===tuningOptions[3]?'In-shop dyno · Help me choose':service);
  const [newLength,setNewLength]=useState(()=>durationFor(label));
  const duration=page==='time' ? newLength : (r?.duration??newLength);
  const start=hour===null?null:slotStart(day,hour);
  const sheet=r?.sheet||sampleSheet;
  const startup=customer.baseFile?startupStatus(sheet,r?.received,r?.delivered,r?.ready):'';
  function go(p){
    setProblem('');setPage(p);
    requestAnimationFrame(()=>top.current?.scrollIntoView({block:'start',behavior:'instant'}));
  }
  function show(result,id){
    const row=result.rows.find(x=>x.id===id);
    if(!row)throw Error('This test appointment could not be found.');
    setStripe(!!result.stripe);
    setRecord(row);setVersion(result.version);setDay(row.day);setHour(row.hour);setDraft(false);
    setCustomer({...row,modifications:row.mods,'power-estimate':row.hp});
    setCode('');go(row.status);
    if(result.error)setProblem(result.error);
  }
  async function run(work,initial=false){
    if(lock.current)return;
    lock.current=true;setWaiting(true);setProblem('');
    try{await work();return true}catch(e){
      if(initial||e.status===401)setPage('error');
      setProblem(e.message);
    }finally{lock.current=false;setWaiting(false)}
  }
  async function choose(){
    const result=await shopCall('slots',{service:label});
    setNewLength(result.duration);setVersion(result.version);setTimes(result.times);setDay(Object.keys(result.times)[0]||firstDay(label));setHour(null);go('time');
  }
  useEffect(()=>{
    run(async()=>{
      if(inPortal){setPrivate(true);show(await shopCall('read'),visit);return}
      const auth=await access();
      if(!auth.authenticated){
        if(visit)throw Error('Sign in to review this private test appointment.');
        setDay(firstDay(label));go('time');return;
      }
      setPrivate(true);
      if(visit)show(await shopCall('read'),visit);
      else await choose();
    },true);
    const restore=e=>{if(e.persisted)location.reload()};
    window.addEventListener('pageshow',restore);
    return ()=>window.removeEventListener('pageshow',restore);
  },[]);
  function change(action,params={}){
    return run(async()=>{
      const data=await shopCall(action,{...params,id:r?.id,version});
      if(data.checkoutUrl){location.assign(data.checkoutUrl);return}
      if(!r)history.replaceState(null,'','/request-tune?visit='+data.changed+'#tune-details');
      show(data,data.changed);
      if(['sheet','checks'].includes(action)){
        const updated=data.rows.find(x=>x.id===data.changed);
        if(updated&&canSimulate(updated))go('waiver');
      }
    });
  }
  function request(build){
    if(privateTest)change('request',{customer,day,hour,service:label,sheet:build});
    else{setSampleSheet(build);setDraft(false);go('pending')}
  }
  const pick=d=>privateTest?(times[d]||[]):slots(d,label);
  const button=(title,fn,secondary=false,disabled=false)=><button type="button" disabled={waiting||disabled} className={secondary?'bp-outline':'tune-submit'} onClick={fn}>{title}</button>;
  const view=()=>{setDay(r.day);setHour(r.hour);go(r.status)};
  const openSheet=()=>{setDraft(true);go('build')};
  const formPage=page==='checks'||page==='build';
  const pendingChange=!!r?.booked;
  const different=()=>run(choose);
  const refresh=()=>run(async()=>show(await shopCall('read'),r.id));
  if(page==='waiver'&&r)return <div ref={top} style={{scrollMarginTop:125}}>
    <WaiverReview r={r} busy={waiting} error={problem} close={view} onSave={input=>change('waiver-demo',input)}/>
  </div>;
  return <div className="bp" ref={top}>
    <div className="bp-row"><p className="tune-kicker">EFITRIX / {label.toUpperCase()}</p>
      {inPortal?<button className="tune-text-button" onClick={closeVisit}>Close private visit</button>:privateTest?<a className="tune-text-button" href={'/admin'+(r?'#'+r.id:'')}>Return to shop →</a>:<a className="tune-text-button" href="/request-tune">Change service</a>}
    </div>
    <h1>{r&&page==='time'?'Reschedule':titles[page]}<span>.</span></h1>
    {page!=='loading'&&page!=='error'&&<p className="bp-note">{inPortal?'Private appointment · Preview #1. Use fictional details and sample files only.':privateTest?'Private test · Fictional details and sample files only. New requests and time changes can email the shop owner. Confirming a time updates your test calendar.':'Customer demo · Sample times only. Nothing is saved or booked.'} No customer emails or real charges.</p>}
    {page==='error'&&!inPortal&&<p><a className="inline-action" href="/admin">Shop sign-in →</a></p>}
    {problem&&<p role="alert" className="bp-error">{problem} {r?button('Refresh appointment',refresh,true):privateTest?button('Refresh times',different,true):button('Try again',()=>location.reload(),true)}</p>}
    {waiting&&<p role="status">Please wait…</p>}
    {!formPage&&!['loading','error'].includes(page)&&<div className="bp-grid">
      <div className="tune-form-panel bp-main">
        {r&&['pending','approved','offered','confirmed'].includes(page)&&<NextSteps r={r}/>}
        {page==='payment-review'&&<p>We received your test deposit and need to review availability. Please contact the shop before making any other payments.</p>}
        {page==='time'&&<>
          <div className="bp-row"><h2>{privateTest?'Shop availability':'Sample availability'}</h2><span>Eastern time</span></div>
          <div className="bp-window"><strong>{sessionLength(duration)} reserved</strong><span>Start times · {windowLabel}</span></div>
          <Preference key={Object.keys(times)[0]} date={day} available={d=>pick(d).length>0} select={d=>{setDay(d);setHour(null)}}/>
          <p aria-live="polite"><strong>{formatDate(day)}</strong></p>
          <div className="bp-slots">{pick(day).map(h=><button key={h} type="button" aria-pressed={h===hour} onClick={()=>setHour(h)}>{startLabel(h)}</button>)}</div>
          {hour!==null && <p role="status"><strong>{startLabel(hour)} – {startLabel(hour+duration)} Eastern</strong></p>}
          <p>{!pick(day).length?'No times available. Check another day or contact the shop.':r?'Your current reservation stays in place until the change is approved.':'EFItrix reviews each request before confirming a time.'}</p>
          <div className="bp-actions">{button(r?'Request new time':'Continue to details →',()=>r?change('reschedule',{day,hour}):go('details'),false,!pick(day).includes(hour))}
            {r&&button('Go back',view,true)}{privateTest&&button('Refresh times',different,true)}</div>
        </>}
        {page==='details'&&<Details values={customer} set={setCustomer} remote={label==='Remote dyno tuning'} dropOff={label==='Build drop-off'} consultation={consultation} awd={service===tuningOptions[1]}
          back={()=>go('time')} submit={()=>customer.baseFile?openSheet():request()}/>}
        {page==='pending'&&<>
          <h2>Thanks, {customer.name.split(' ')[0]}.</h2>
          <p>{inPortal?'Check back here for an update.':privateTest?'Your request is awaiting shop approval. Use Return to shop to review it.':'This is a sample request only. No appointment was made.'}</p>
          {startup&&<><p>Build details complete. Readiness checks follow startup file delivery.</p>{!privateTest&&!r?.received&&<SourceRequest customer={customer}/>}</>}
        </>}
        {r&&(['confirmed','completed'].includes(page)||r.waiverDemo)&&
          <WaiverStatus r={r} review={page==='confirmed'?()=>go('waiver'):null}/>}
        {pendingChange&&<p>Original time reserved · {when(r.booked.start)}</p>}
        {page==='offered'&&<>
          <h2>Would {when(start)} work?</h2>
          <p>Respond by {when(r.holdUntil)}. {r.billingOffer?'No deposit if shop billing remains active when you accept.':r.booked||consultation?'Acceptance confirms the new time.':'The 24-hour deposit window starts when you accept.'}</p>
          <div className="bp-actions">{button('Accept alternate time',()=>change('accept'))}
            {button('Request another time',different,true)}{button(r.booked?'Keep original time':'Decline offer',()=>change('decline'),true)}</div>
        </>}
        {page==='approved'&&<>
          <h2>Confirm your time</h2><p>Deposit due by {when(r.holdUntil)}. After 24 hours this hold expires.</p>
          <label className="tune-field">Deposit waiver code (optional)<input maxLength={20} value={code} onChange={e=>setCode(e.target.value.trim().toUpperCase())}/></label>
          <div className="bp-actions">{code?button('Apply waiver and confirm',()=>change('waive',{code})):stripe?button('Pay $'+depositFor(customer)+' · Stripe test',()=>change('checkout')):button('Simulate $'+depositFor(customer)+' deposit',()=>change('pay'))}</div>
        </>}
        {page==='confirmed'&&<>
          <h2>Test session confirmed</h2><p>{when(start)}</p>
          {r.payment==='Shop billing'&&<p>This appointment is on your shop account. No deposit is required.</p>}
          {!consultation&&(!sheet?<><p>Complete your sheet by {when(dueAt(start))}.</p>{button('Complete build sheet →',openSheet)}</>:
            <><SheetReview sheet={sheet}/>{startup&&<p>{startup}</p>}{!privateTest&&r.baseFile&&!r.received&&<SourceRequest customer={customer}/>}
            {r.delivered&&!r.ready&&button('Complete readiness checks',()=>go('checks'))}</>)}
          <div className="bp-actions">{button('Request a new time',different,true)}</div>
          {!consultation&&<div className="bp-links"><a href="/tuning-prep">Tuning prep checklist ↗</a>{needsDynoWaiver(label)&&<a href="/dyno">Dyno waiver ↗</a>}</div>}
        </>}
        {r&&!consultation&&['pending','offered','approved','confirmed','completed'].includes(page)&&<>
          {page!=='confirmed'&&r.sheet&&<SheetReview sheet={r.sheet}/>}
          <FilePanel r={r} change={change} saving={waiting}/>
        </>}
        {r?.payment==='Refunded'&&<p>Test deposit refunded.</p>}
        {r?.refundStatus==='pending'&&<p>Test refund pending.</p>}
        {['expired','declined'].includes(page)&&button('Choose another time',different)}
        {page==='cancel'&&<><p>Cancel this request and any confirmed test session associated with it?</p>
          <div className="bp-actions">{button('Keep appointment',view)}{button('Confirm cancellation',()=>change('cancel'),true)}</div></>}
        {r&&['pending','approved','confirmed','offered'].includes(page)&&<div className="bp-actions">
          {button('Refresh status',refresh,true)}{button('Cancel appointment',()=>go('cancel'),true)}</div>}
        {['completed','cancelled'].includes(page)&&<a className="inline-action" href="/request-tune">Start a new request →</a>}
      </div>
      <Summary duration={duration} customer={customer} start={start} service={label} deposit={r?.payment||(r?.billingOffer?'Shop billing offered':r?.status==='approved'?'$'+depositFor(customer)+' due':undefined)} consultation={consultation}
        sheet={sheet} draft={draft} booked={page==='confirmed'?r:null} alternate={page==='offered'} startup={startup} review={!!r}/>
    </div>}
    {draft&&!sheet&&<div hidden={page!=='build'}>
      <BuildSheet customer={customer} service={label} timeframe={when(start)} pause={()=>r?view():go('details')}
        send={data=>r?change('sheet',{sheet:Object.fromEntries(data)}):request(Object.fromEntries(data))}/>
    </div>}
    {r?.status==='confirmed'&&r.delivered&&!r.ready&&<div hidden={page!=='checks'}>
      <BuildSheet customer={customer} service={label} readinessFor={sheet} timeframe={when(start)} pause={view}
      send={data=>change('checks',{sheet:Object.fromEntries(data)})}/>
    </div>}
  </div>;
}
