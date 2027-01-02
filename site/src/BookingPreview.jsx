import React, { useEffect, useRef, useState } from 'react';
import PolicyCheck from './PolicyCheck.jsx';

import { WaiverReview } from './WaiverPreview.jsx';
import { canSimulate } from './waiver.mjs';
import { access } from './shop-api.mjs';
import { visitCall,inPortal,closeVisit,inTrial,trialCall } from './visit.mjs';
import { accountCall } from './account-api.mjs';
import CustomerPortal from './CustomerPortal.jsx';
import { sampleVisit,tryAction } from './customer-portal.mjs';
import { tuningOptions } from './site.mjs';
import { Preference, formatDate } from './Preference.jsx';
import { firstDay, slots, requestDeposit, depositFor, slotStart, when, dueAt, reminders, startupStatus, remotePolicy, needsSheetNow } from './booking-preview.mjs';
import { timeLabel } from './shop-demo.mjs';
import { durationFor, earliestCustomerStart, sessionLength, startLabel, windowLabel } from './shop-hours.mjs';
import './booking-preview.css';



const sample = {
  name:'Alex Taylor', email:'alex@example.com', phone:'484-555-0148', year:'2017',
  make:'Chevrolet', model:'Corvette Z06', modifications:'Intake, headers and pulley upgrade',
  'power-estimate':'650', 'remote-dyno':'Example Dyno, Eastern time, Sam, HP Tuners'
};

export function Details({ manual=false, immediate=false, bill=false, billingOption, values, set, back, submit, remote, consultation, dropOff, awd, profile }) {
  const collectSheet=values.baseFile || immediate;
  const {shop:shopBooking,label:depositLabel,amount:depositAmount} = requestDeposit(values);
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
    submit(new FormData(e.currentTarget).get('policyVersion'));
  }}>
    <div className="bp-row"><h2>Contact &amp; vehicle</h2>
      <button type="button" className="tune-text-button" onClick={e=>{
        for (const input of e.target.form.elements) input.setCustomValidity?.('');
        const vehicle = awd ? {...sample, year:'2019', make:'Nissan', model:'GT-R'} : sample;
        set({...values,...vehicle,email:profile?.email||vehicle.email,'remote-dyno':remote ? vehicle['remote-dyno'] : ''});
      }}>Use sample details</button>
    </div>
    <div className="tune-fields">
      {field('Name','name',{minLength:2,pattern:'.*\\S.*\\S.*',title:'Enter your full name as you’ll sign it.'})}
      {field('Email address','email',{type:'email',readOnly:!!profile,...(inTrial&&!manual?{pattern:'[^@]+@example[.](com|net|org)',title:'Use a sample address like alex@example.com',placeholder:'alex@example.com'}:{})})}
      {field('Phone','phone',{type:'tel',pattern:'(?=(?:[^0-9]*[0-9]){7,}).*',title:'Include your area code.'})}
      {field('Vehicle year','year',{type:'number',min:1900,max:new Date().getFullYear()+2})}
      {field('Make','make')}
      {field('Model & trim','model')}
      {(!profile||profile.shop)&&<div className="bp-base bp-shop tune-wide">
        {!profile&&<label className="build-check">
          <input type="checkbox" checked={shopBooking} onChange={e=>toggleShop(e.target.checked)}/>
          <span>Booking for a shop?
            <small>Add a shop name and purchase order (PO) number.</small>
          </span>
        </label>}
        {shopBooking && <>
          <div className="bp-ecu">
            {field('Shop name','shop-name',{readOnly:!!profile,autoComplete:'organization',placeholder:'Shop or business name',pattern:'.*\\S.*'})}
            {field('PO number (optional)','po-number',{required:false,maxLength:60,placeholder:'e.g. PO-0042/A',spellCheck:false,autoCapitalize:'none'})}
          </div>
          {billingOption || <p className="bp-instructions">{consultation?'The PO is for your records.':'Shops pay no tuning deposit. We verify your shop name and booking email before approval. Custom parts still require a separate deposit.'}</p>}
        </>}
      </div>}
      {!consultation && field('Estimated horsepower','power-estimate',{type:'number',min:1,step:'any'},true)}
      {field(dropOff ? 'Planned work and drop-off arrangements' : consultation ? 'What would you like to discuss?' : 'Briefly describe your modifications','modifications',{rows:2},true)}
      {remote && field('Dyno location, time zone, operator & logging software','remote-dyno',{rows:2},true)}
      {!consultation && <><div className="bp-base tune-wide">
        <label className="build-check">
          <input type="checkbox" checked={!!values.baseFile} onChange={e=>set({
            ...values,baseFile:e.target.checked,ecu:'','ecu-type':''
          })}/>
          <span>{manual ? 'Customer needs a startup base file.' : 'I need a startup base file for testing before my tune.'}
            <small>{shopBooking?'Verified shops pay no tuning deposit, including for startup files.':'With a startup file, one $250 deposit covers the file and tuning session.'}</small>
          </span>
        </label>
        {values.baseFile && <>
          <p className="bp-instructions">Complete the build sheet with your request and send us your current tune or original factory file. Finish the readiness checks after startup.</p>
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
      </div>
      <div className="bp-price tune-wide" role="status" aria-atomic="true">
        <div><b>{depositLabel}</b><small>{shopBooking?'We verify the shop contact and invoice the shop directly.':'Due within 24 hours of approval or before tuning, whichever comes first. Credited toward the final invoice.'}</small></div>
        <strong>{shopBooking?'No tuning deposit':'$'+depositAmount+' deposit'}</strong>
      </div></>}
      {field('Additional comments (optional)','comments',{rows:2,required:false},true)}
    </div>
    {immediate&&!values.baseFile&&<p className="bp-instructions">This session is within 48 hours. Complete the build sheet and readiness checks now to continue.</p>}
    {!manual&&!collectSheet&&<PolicyCheck/>}
    {!manual&&collectSheet&&<div className="policy-inline"><a href="/shop-policies#deposits" target="_blank" rel="noreferrer">Deposits &amp; cancellations ↗</a><a href="/privacy" target="_blank" rel="noreferrer">Privacy policy ↗</a></div>}
    <div className="bp-actions"><button type="button" className="tune-text-button" onClick={back}>Change time</button>
      <button className="tune-submit" type="submit" disabled={manual&&shopBooking&&!consultation&&!bill}>{collectSheet ? 'Continue to build sheet' : manual ? (bill?'Confirm & bill shop':consultation ? 'Confirm appointment' : 'Approve & hold time') : 'Request appointment'} →</button></div>
  </form>;
}

function SourceRequest({ customer }) {
  return <div className="bp-event">
    <strong>Send your base or OE file</strong>
    <span>For a saved appointment, open the private visit and upload the current calibration for your {customer.ecu} in the file section.</span>
    <small>This example cannot receive files. Please don’t send a real calibration.</small>
  </div>;
}

function Timeline({ start, complete, consultation, startup }) {
  const [compare,setCompare] = useState(false);
  const submitted = compare ? !complete : complete;
  return <details className="bp-reminders">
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

function Summary({ choosing, customer, start, service, duration, deposit, consultation, sheet, draft, review, booked, alternate, startup }) {
  const rate=requestDeposit(customer);
  return <aside className="bp-summary">
    <p className="tune-kicker">APPOINTMENT SUMMARY</p>
    <h2>{service}</h2>
    <dl>
      <dt>{alternate ? 'Proposed time' : 'Appointment'}</dt><dd>{start ? when(start) : 'Select a start time'}</dd>
      <dt>Session length</dt><dd>{sessionLength(duration)}{start && <small>Ends at {timeLabel(start+duration*3600000)} Eastern</small>}</dd>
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
        <dt>{choosing?'Tuning deposits':'Deposit'}</dt><dd>{deposit || (rate.shop?'No tuning deposit':choosing?'$100 standard · $250 with a startup file':'$'+rate.amount+' · '+rate.label)}
          {!deposit && <small>{rate.shop?'We’ll verify your shop contact before approval.':choosing?'Verified shops pay no tuning deposit.':'Pay or apply a waiver code within 24 hours of approval or before tuning, whichever comes first.'}</small>}
        </dd>
        <dt>Build sheet</dt><dd>{sheet ? 'Submitted' : customer.baseFile || needsSheetNow(service,start) ? 'Required with your request' : <>{draft && 'In progress · '}{start ? (alternate ? 'If accepted, due ' : 'Due ')+when(dueAt(start)) : 'Due 48 hours before tuning. Submit now for a startup file or short-notice booking.'}</>}</dd>
      </>}
    </dl>
    {service?.startsWith('Remote') && <p className="bp-hint">{remotePolicy}</p>}
    {booked && <Timeline key={booked.start + '-' + !!sheet} start={booked.start} complete={!!sheet} consultation={consultation} startup={startup}/>}
  </aside>;
}

const titles={'payment-review':'Payment under review',loading:'Checking schedule',time:'Pick a time',details:'Your vehicle',pending:'Request pending',offered:'Alternate time',approved:'Approved',confirmed:'Confirmed',build:'Build sheet',checks:'Readiness checks',cancelled:'Cancelled',cancel:'Cancel appointment',expired:'Hold expired',declined:'Time declined',completed:'Completed',error:'Schedule unavailable'};

function initialCustomer(member){
  const p=member?.profile,r=member?.previous;
  if(!p)return {};
  return {name:r?.name||p.name||'',email:p.email,phone:r?.phone||p.rows[0]?.phone||'',
    ...(p.shop?{'shop-name':p.shop}:{}),
    ...(r?{year:r.year,make:r.make,model:r.model,modifications:r.mods||'','power-estimate':r.hp||''}:{})};
}
export default function BookingPreview({service,dyno,visit,BuildSheet,demo=false,account,member}) {
  const [example,setExample]=useState(demo?'build':'');
  const [revision,setRevision]=useState(0);
  function reset(type){
    const row=sampleVisit(type);
    setExample(type);setRevision(value=>value+1);
    show({rows:[row]},row.id);
  }
  const [page,setPage]=useState('loading'),[privateTest,setPrivate]=useState(false);
  const [r,setRecord]=useState(null),[times,setTimes]=useState({}),[version,setVersion]=useState(null);
  const [customer,setCustomer]=useState(()=>initialCustomer(member)),[day,setDay]=useState(''),[hour,setHour]=useState(null);
  const [problem,setProblem]=useState(''),[waiting,setWaiting]=useState(false);
  const [stripe,setStripe]=useState(false);
  const [sampleSheet,setSampleSheet]=useState(null);
  const [draft,setDraft]=useState(false);
  const lock=useRef(false),top=useRef(null);
  const trial=inTrial&&!member&&!account&&!demo&&!visit;
  const shopCall=member?(action,params)=>accountCall(action,{id:r?.id||visit,...params}):trial?trialCall:visitCall;
  const consultation=r?.consultation??(service==='Tuning consultation'||service==='Build drop-off'||(service===tuningOptions[3]&&!dyno));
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
    go(row.status);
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
    if(demo){setDay(firstDay(label));setHour(null);setNewLength(r.duration);go('time');return}
    const result=await shopCall('slots',{service:label,id:r?.id});
    setNewLength(result.duration);setVersion(result.version);setTimes(result.times);setDay(Object.keys(result.times)[0]||firstDay(label));setHour(null);go('time');
  }
  useEffect(()=>{
    run(async()=>{
      if(account){show({rows:[account.record]},account.record.id);return}
      if(demo){reset('build');return}
      if(member){
        setPrivate(true);
        if(visit)show(await shopCall('read'),visit);
        else await choose();
        return;
      }
      if(inPortal){setPrivate(true);show(await shopCall('read'),visit);return}
      if(trial){setPrivate(true);await choose();return}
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
      const data=demo?{rows:[tryAction(r,action,params)],changed:r.id}:await shopCall(action,{...params,id:r?.id,version});
      if(data.checkoutUrl){location.assign(data.checkoutUrl);return}
      if(trial&&data.url){location.replace(data.url);return}
      if(!r&&!member)history.replaceState(null,'','/request-tune?visit='+data.changed+'#tune-details');
      if(account)account.update(data.rows[0]);
      show(data,data.changed);
      if(['sheet','checks'].includes(action)){
        const updated=data.rows.find(x=>x.id===data.changed);
        if(updated&&canSimulate(updated))go('waiver');
      }
    });
  }
  function request(policyVersion,build){
    if(!policyVersion){setProblem('Please review and agree to the Shop Policies.');return}
    if(start<earliestCustomerStart(Date.now())){
      setHour(null);go('time');
      setProblem('That time is now less than 24 hours away. Choose a later time or call the shop.');
      return;
    }
    if(privateTest)change('request',{customer,day,hour,service:label,sheet:build,policyVersion});
    else{setSampleSheet(build);setDraft(false);go('pending')}
  }
  const pick=d=>privateTest?(times[d]||[]).filter(h=>slotStart(d,h)>=earliestCustomerStart(Date.now())):(account?.slots?account.slots(d,label):slots(d,label)).filter(h=>!r||['declined','expired'].includes(r.status)||(slotStart(d,h)!==r.start&&slotStart(d,h)!==r.booked?.start&&(r.sheet||!needsSheetNow(label,slotStart(d,h)))));
  const button=(title,fn,secondary=false,disabled=false)=><button type="button" disabled={waiting||disabled} className={secondary?'bp-outline':'tune-submit'} onClick={fn}>{title}</button>;
  const view=()=>{setDay(r.day);setHour(r.hour);go(r.status)};
  const openSheet=()=>{setDraft(true);go('build')};
  const formPage=page==='checks'||page==='build';
  const portal=!!r && page===r.status;
  const different=()=>run(choose);
  const refresh=()=>account?show({rows:[account.record]},account.record.id):demo?reset(example):run(async()=>show(await shopCall('read'),r.id));
  if(page==='waiver'&&r)return <div ref={top} style={{scrollMarginTop:125}}>
    <WaiverReview r={r} signing={!demo} busy={waiting} error={problem} close={view} onSave={input=>change(demo?'waiver-demo':'sign-waiver',input)}/>
  </div>;
  return <div className={portal?'cp-root':'bp'} ref={top}>
    {portal?<CustomerPortal key={revision} r={r} example={example} member={member} returnHome={member?.back||account?.back} reset={reset} go={go} openSheet={openSheet}
      change={change} move={different} refresh={refresh} busy={waiting} error={problem} stripe={stripe}
      reminder={r.status==='confirmed'&&<Timeline start={r.start} complete={!!sheet} consultation={consultation} startup={startup}/>}/>:<>

    <div className="bp-row"><p className="tune-kicker">EFITRIX / {label.toUpperCase()}</p>
      {member?<button className="tune-text-button" disabled={waiting} onClick={member.back}>Back to dashboard</button>:demo?<button className="tune-text-button" onClick={view}>Return to portal</button>:inPortal?<button className="tune-text-button" onClick={closeVisit}>Close private visit</button>:trial?<a className="tune-text-button" href="/request-tune?trial=1">Change service</a>:privateTest?<a className="tune-text-button" href={'/admin'+(r?'#'+r.id:'')}>Return to shop →</a>:<a className="tune-text-button" href="/request-tune">Change service</a>}
    </div>
    <h1>{r&&page==='time'?'Reschedule':titles[page]}<span>.</span></h1>
    {page!=='loading'&&page!=='error'&&<p className="bp-note">{demo?'Sample visit · No changes are saved.':inPortal?'Private appointment · Preview #1. Use fictional details and sample files only.':trial?'Booking test · Saves one request for shop review. Use sample details and an address like alex@example.com. Alerts stay in the outbox.':privateTest?'Private test · Fictional details and sample files only. New requests and time changes can email the shop owner. Confirming a time updates your test calendar.':'Customer demo · Sample times only. Nothing is saved or booked.'} No customer emails or real charges.</p>}
    {page==='error'&&!inPortal&&!member&&!trial&&<p><a className="inline-action" href="/admin">Shop sign-in →</a></p>}
    {problem&&<p role="alert" className="bp-error">{problem} {r?button('Refresh appointment',refresh,true):privateTest?button('Refresh times',different,true):button('Try again',()=>location.reload(),true)}</p>}
    {waiting&&<p role="status">Please wait…</p>}
    {!formPage&&!['loading','error'].includes(page)&&<div className="bp-grid">
      <div className="tune-form-panel bp-main">
        {page==='time'&&<>
          <div className="bp-row"><h2>{privateTest?'Shop availability':'Sample availability'}</h2><span>Eastern time</span></div>
          <div className="bp-window"><strong>{sessionLength(duration)} reserved</strong><span>Start times · {windowLabel}</span></div>
          <p className="bp-hint">Choose a time at least 24 hours ahead. For an earlier opening, <a href="tel:+14846331483">call the shop</a>.{!consultation&&(r&&!sheet?' Submit your sheet before moving a visit into the next 48 hours.':' For tuning within 48 hours, submit your build sheet with the request.')}</p>
          <Preference key={Object.keys(times)[0]} date={day} available={d=>pick(d).length>0} select={d=>{setDay(d);setHour(null)}}/>
          <p aria-live="polite"><strong>{formatDate(day)}</strong></p>
          <div className="bp-slots">{pick(day).map(h=><button key={h} type="button" aria-pressed={h===hour} onClick={()=>setHour(h)}>{startLabel(h)}</button>)}</div>
          {hour!==null && <p role="status"><strong>{startLabel(hour)} – {startLabel(hour+duration)} Eastern</strong></p>}
          <p>{!pick(day).length?'No times available. Check another day or contact the shop.':r&&(r.status==='confirmed'||r.booked)?'Your current reservation stays in place until the change is approved.':'EFItrix reviews each request before confirming a time.'}</p>
          <div className="bp-actions">{button(r?'Request new time':'Continue to details →',()=>r?change('reschedule',{day,hour}):go('details'),false,!pick(day).includes(hour))}
            {r&&button('Go back',view,true)}{privateTest&&button('Refresh times',different,true)}</div>
        </>}
        {page==='details'&&<Details values={customer} immediate={needsSheetNow(label,start)} profile={member?.profile} set={setCustomer} remote={label==='Remote dyno tuning'} dropOff={label==='Build drop-off'} consultation={consultation} awd={service===tuningOptions[1]}
          back={()=>go('time')} submit={version=>customer.baseFile||needsSheetNow(label,start)?openSheet():request(version)}/>}
        {page==='pending'&&<>
          <h2>Thanks, {customer.name.split(' ')[0]}.</h2>
          <p>{inPortal?'Check back here for an update.':privateTest?'Your request is awaiting shop approval. Use Return to shop to review it.':'This is a sample request only. No appointment was made.'}</p>
          {startup&&<><p>Build details complete. Readiness checks follow startup file delivery.</p>{!privateTest&&!r?.received&&<SourceRequest customer={customer}/>}</>}
        </>}
        {page==='cancel'&&<><p>Cancel this request and any confirmed test session associated with it?</p>
          <div className="policy-inline"><a href="/shop-policies#changes" target="_blank" rel="noreferrer">Review the cancellation policy ↗</a></div>
          <div className="bp-actions">{button('Keep appointment',view)}{button('Confirm cancellation',()=>change('cancel'),true)}</div></>}
      </div>
      <Summary choosing={page==='time'&&!r&&!Object.keys(customer).length} duration={duration} customer={customer} start={start} service={label} deposit={r?.payment||(r?.billingOffer?'Shop billing offered':r?.status==='approved'?'$'+depositFor(customer)+' due':undefined)} consultation={consultation}
        sheet={sheet} draft={draft} booked={page==='confirmed'?r:null} alternate={page==='offered'} startup={startup} review={!!r}/>
    </div>}
    {demo&&formPage&&<div className="cp-fast">
      <p>Explore the form or skip ahead with a fictional {r?.model||'vehicle'} setup.</p>
      <button className="bp-outline" onClick={()=>change(page==='checks'?'checks':'sheet')}>Use sample {page==='checks'?'checks':'build sheet'} →</button>
    </div>}
    </>}
    {draft&&!sheet&&<div hidden={page!=='build'}>
      <BuildSheet key={revision+'-'+!!customer.baseFile} demo={demo} customer={customer} service={label} timeframe={when(start)} pause={()=>r?view():go('details')}
        newRequest={!r} send={(data,version)=>r?change('sheet',{sheet:Object.fromEntries(data)}):request(version,Object.fromEntries(data))}/>
    </div>}
    {r?.status==='confirmed'&&r.delivered&&!r.ready&&<div hidden={page!=='checks'}>
      <BuildSheet key={revision} demo={demo} customer={customer} service={label} readinessFor={sheet} timeframe={when(start)} pause={view}
      send={data=>change('checks',{sheet:Object.fromEntries(data)})}/>
    </div>}
  </div>;
}
