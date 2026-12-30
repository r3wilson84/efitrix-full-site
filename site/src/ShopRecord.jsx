import React, { useEffect, useRef, useState } from 'react';
import { shopDate } from './scheduling.mjs';
import { dueAt, when, reminders } from './booking-preview.mjs';
import { alternatives, canBook, vehicle, statuses, paymentLabel, amount, active, timeLabel } from './shop-demo.mjs';

const tabs=['Summary','Build sheet','Files & payment','Notes & history'];
const labels={'ecu-type':'ECU type',ecu:'ECU','pressure-psi':'Fuel pressure (psi)','power-estimate':'Estimated power','source-file':'Source file','plug-gap':'Plug gap'};
function Data({items}) {
  return <dl className="sd-data">{Object.entries(items).filter(([,v])=>v!==undefined && v!==null && v!=='' && typeof v!=='boolean')
    .map(([k,v])=><div key={k}><dt>{labels[k]||k.replaceAll('-',' ')}</dt><dd>{v}</dd></div>)}</dl>;
}
function Sheet({r,change}) {
  if (r.consultation) return <p>Consultations don’t require a build sheet.</p>;
  if (!r.sheet) return <>
    <h3>Build sheet pending</h3>
    <p>{r.status==='confirmed'?'Due '+when(dueAt(r.start)):active(r)?'Standard builds are collected after booking. This request includes the details below.':'No sheet was submitted for this appointment.'}</p>
    <Data items={{vehicle:vehicle(r),modifications:r.mods,horsepower:r.hp}}/>
  </>;
  const omit=['form-name','subject','source','timeframe','bot-field','service','name','phone','year','make','model','email','remote-dyno'];
  return <>
    <h3>{r.baseFile?'Startup build sheet':'Vehicle build sheet'}</h3>
    <p>{r.ready?'Readiness checks submitted.':r.baseFile?(r.delivered?'Waiting for vehicle checks.':'Vehicle checks follow startup file delivery.'):'Waiting for vehicle checks.'}</p>
    <Data items={Object.fromEntries(Object.entries(r.sheet).filter(([k])=>!omit.includes(k)))}/>
    {r.status==='confirmed' && r.baseFile && r.delivered && !r.ready &&
      <button onClick={()=>change({ready:true,sheet:{...r.sheet,readiness:'Vehicle checks submitted · sample'}},'Sample readiness checks received')}>Simulate completed checks</button>}
  </>;
}

export default function Record({r,rows,hours,page,close,change,decide,open,codes,setCodes}) {
  const dialog=useRef(null);
  const [tab,setTab]=useState(page==='Build sheets'?1:['Calibration files','Payments'].includes(page)?2:0);
  const [mode,setMode]=useState('');
  const [day,setDay]=useState(r.day);
  const [offer,setOffer]=useState(null);
  const [note,setNote]=useState(r.notes);
  const [code,setCode]=useState('');
  const [notice,setNotice]=useState('');
  const current=r.id==='Current';
  const available=canBook(r.start,rows,hours,r.id);
  const slots=mode==='offer'?alternatives(day,r,rows,hours):[];
  useEffect(()=>{
    const el=dialog.current;
    el.showModal();
    return ()=>el.close();
  },[]);
  function update(values,description) {
    change(values,description);
    setNotice(description);setMode('');
  }
  const show=value=>{setMode(value);setNotice('');dialog.current.scrollTop=0};
  const showTab=index=>{setTab(index);show('')};
  function waive() {
    const found=codes.find(c=>c.code===code && c.active);
    if(!found){setNotice('Enter an active demo code from Waiver codes.');return}
    setCodes(codes.map(c=>c===found?{...c,uses:c.uses+1}:c));
    update({status:'confirmed',payment:'Waived',code},'Deposit waived with '+code);
  }
  function confirmAction() {
    if(mode==='decline') decide('decline');
    if(mode==='cancel') update({status:'cancelled'},'Appointment cancelled in preview');
    if(mode==='complete') update({status:'completed'},'Appointment completed');
    if(mode==='offer' && offer) decide('offer',offer);
  }
  const title={decline:'Decline this request?',cancel:'Cancel this appointment?',complete:'Mark session completed?',offer:'Offer an alternate time'};
  const caption={decline:'Decline time',cancel:'Confirm cancellation',complete:'Mark completed',offer:'Offer this time'};
  return <dialog ref={dialog} className="sd-dialog" aria-labelledby="sd-title" onCancel={e=>{e.preventDefault();close()}}>
    <header className="sd-record-head">
      <div className="sd-flex"><em className={'sd-status '+r.status}>{statuses[r.status]}</em><small>{r.id} · PREVIEW</small>
        <button aria-label="Close appointment" onClick={close}>×</button></div>
      <h2 id="sd-title">{r.name}</h2><p>{vehicle(r)} · {r.service}</p>
    </header>
    {!mode && <div className="sd-tabs">{tabs.map((t,i)=><button key={t} aria-pressed={i===tab} onClick={()=>showTab(i)}>{t}</button>)}</div>}
    <div className="sd-record-body">
      {notice && <p className="sd-message" role="status">{notice}</p>}
      {mode?<><h3>{title[mode]}</h3><p>{when(r.start)}</p>
        {mode==='offer'?<>
          <label>Alternate date (Eastern)<input type="date" min={shopDate()} value={day} onChange={e=>{setDay(e.target.value);setOffer(null)}}/></label>
          <div className="sd-flex">{slots.map(s=><button key={s.start} aria-pressed={offer?.start===s.start} onClick={()=>setOffer(s)}>{timeLabel(s.start)}</button>)}</div>
          {!slots.length&&<p>No other times are available that day. Choose another weekday.</p>}
          <p>{offer?'Offer '+when(offer.start)+'. ':''}The customer must accept the alternate time.{r.booked?' The original appointment stays in place.':''}</p>
        </>:<p>This changes the sample record only. No email, calendar update or refund will be sent.</p>}
      </>:<>
        {tab===0 && <>
          <div className="sd-session"><small>{r.status==='pending'?'Requested time':r.status==='offered'?'Offered time':'Session time'}</small><strong>{when(r.start)}</strong>
            {r.booked && <p>Current booking · {when(r.booked.start)}</p>}
            {r.original && <p>Originally requested · {when(r.original)}</p>}
          </div>
          {r.status==='pending' && !available && <p className="sd-warm">This time is blocked or overlaps another session. Offer a different time.</p>}
          <h3>{r.consultation?'Consultation':'Vehicle & request'}</h3>
          <p>{r.mods}</p>
          <Data items={{'estimated hp':r.hp,ecu:r.ecu,'remote dyno':r['remote-dyno'],comments:r.comments,deposit:paymentLabel(r),
            'build sheet':r.consultation?'Not required':r.sheet?'Submitted':r.status==='confirmed'?'Due '+when(dueAt(r.start)):'After confirmation',
            'startup file':r.baseFile?r.delivered?'Delivered':r.received?'Source received':'Waiting for source file':'Not requested',
            readiness:r.consultation?'':r.ready?'Submitted':'Pending',email:r.email,phone:r.phone}}/>
          <div className="sd-flex">
            {!r.consultation&&<button onClick={()=>showTab(1)}>{r.sheet?'Review build sheet':'Build sheet status'} →</button>}
            {r.baseFile&&<button onClick={()=>showTab(2)}>Manage files →</button>}
          </div>
          {current && <p>Deciding this request returns you to the customer preview. Other demo edits in this window will reset.</p>}
          {r.status==='confirmed' && <>
            {!r.consultation && r.service.toLowerCase().includes('hub') && <label className="sd-check"><input type="checkbox" checked={!!r.waiver} onChange={e=>update({waiver:e.target.checked},e.target.checked?'Signed waiver received':'Waiver pending')}/>Signed hub waiver received</label>}
            <details><summary>Reminder schedule</summary>{reminders(r.start,!!r.sheet,Date.now(),r.consultation).map(item=><p key={item.label}>{item.label} {item.time?'· '+when(item.time):'· Thank-you email'}</p>)}</details>
          </>}
        </>}
        {tab===1 && <Sheet r={r} change={update}/>}
        {tab===2 && <>
          <h3>Startup calibration</h3>
          {!r.baseFile?<p>No startup file requested.</p>:<>
            <Data items={{ecu:r.ecu,'customer file':r.received?r.source||'Received':'Waiting for base or OE file','startup file':r.delivered?'Delivered':'Pending',readiness:r.ready?'Submitted':'Pending'}}/>
            {active(r)&&!current&&!r.received&&<button onClick={()=>update({received:true,source:'OE file · sample'},'Source file received')}>Simulate file receipt</button>}
            {r.received&&!r.delivered&&r.status==='confirmed'&&<button onClick={()=>update({delivered:true},'Startup file delivered · readiness unlocked')}>Simulate startup file delivery</button>}
            {r.status==='pending'&&<p>Delivery follows confirmation of the appointment.</p>}
          </>}
          <h3>Deposit</h3><p>{paymentLabel(r)} {r.code && '· '+r.code}</p>
          {r.status==='approved' && <>
            <button className="sd-primary" onClick={()=>update({status:'confirmed',payment:'Paid'},'Deposit paid · appointment confirmed')}>Simulate ${amount(r)} payment</button>
            <div className="sd-flex"><label>Waiver code<input value={code} placeholder="DEMO100" onChange={e=>setCode(e.target.value.trim().toUpperCase())}/></label>
              <button onClick={waive}>Apply waiver</button></div>
          </>}
          <p>Simulation only. No real files, charges or refunds.</p>
        </>}
        {tab===3&&<>
          <label>Technician notes · demo only<textarea rows="4" maxLength={1800} value={note} placeholder="Use fictional details only" onChange={e=>setNote(e.target.value)}/></label>
          <button onClick={()=>update({notes:note},'Note saved for this preview')}>Save note</button>
          <h3>Appointment activity</h3>{r.log.map((line,i)=><p key={i}>· {line}</p>)}
          <h3>Other appointments</h3>
          {rows.filter(x=>x.email===r.email && x.id!==r.id).map(x=><button key={x.id} onClick={()=>open(x)}>{when(x.start)} · {statuses[x.status]} →</button>)}
          {!rows.some(x=>x.email===r.email&&x.id!==r.id)&&<p>No other visits on file.</p>}
        </>}
      </>}
    </div>
    <footer>
      {mode?<><button onClick={()=>show('')}>Go back</button>
        <button className="sd-primary" disabled={mode==='offer'&&!slots.some(s=>s.start===offer?.start)} onClick={confirmAction}>{caption[mode]}</button></>:
       r.status==='pending'?<>
        <button className="sd-primary" disabled={!available} onClick={()=>decide('approve')}>Approve time</button>
        <button onClick={()=>show('offer')}>Offer alternate time</button>
        <button className="sd-decline" onClick={()=>show('decline')}>Decline time</button>
      </>:r.status==='offered'?<>
        <button className="sd-primary" onClick={()=>update({status:'approved'},'Alternate accepted · deposit due')}>Simulate acceptance</button>
        <button onClick={()=>show('offer')}>Revise offer</button><button onClick={()=>show('cancel')}>Cancel offer</button>
      </>:r.status==='confirmed'?<>
        <button onClick={()=>show('complete')}>Complete session</button>
        <button onClick={()=>show('cancel')}>Cancel appointment</button>
      </>:<>
        {r.status==='approved' && tab!==2 && <button className="sd-primary" onClick={()=>showTab(2)}>Review deposit →</button>}
        <button onClick={close}>Close</button>
      </>}
    </footer>
  </dialog>;
}
