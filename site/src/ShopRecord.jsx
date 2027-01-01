import React, { useEffect, useRef, useState } from 'react';
import { FilePanel,LinkTools } from './VisitTools.jsx';
import { WaiverStatus } from './WaiverPreview.jsx';
import { startOptions, sessionLength, windowLabel } from './shop-hours.mjs';
import { shopDate } from './scheduling.mjs';
import { dueAt, when, reminders, startupStatus } from './booking-preview.mjs';
import { alternatives, canBook, vehicle, statuses, paymentLabel, amount, active, timeLabel } from './shop-demo.mjs';

const tabs=['Summary','Build sheet','Files & payment','Notes & history'];
const labels={'ecu-type':'ECU type',ecu:'ECU','pressure-psi':'Fuel pressure (psi)','power-estimate':'Estimated power','source-file':'Source file','plug-gap':'Plug gap'};
function Data({items}) {
  return <dl className="sd-data">{Object.entries(items).filter(([,v])=>v!==undefined && v!==null && v!=='' && typeof v!=='boolean')
    .map(([k,v])=><div key={k}><dt>{labels[k]||k.replaceAll('-',' ')}</dt><dd>{v}</dd></div>)}</dl>;
}
function Sheet({r,change,sample}) {
  if (r.consultation) return <p>Consultations and drop-offs don’t require a build sheet.</p>;
  if (!r.sheet) return <>
    <h3>Build sheet pending</h3>
    <p>{r.status==='confirmed'?'Due '+when(dueAt(r.start)):active(r)?'Standard builds are collected after booking. This request includes the details below.':'No sheet was submitted for this appointment.'}</p>
    <Data items={{vehicle:vehicle(r),modifications:r.mods,horsepower:r.hp}}/>
  </>;
  const omit=['form-name','subject','source','timeframe','bot-field','service','name','phone','year','make','model','email','remote-dyno'];
  const updated=Object.fromEntries(['name','email','phone','year','make','model','remote-dyno']
    .filter(k=>r.sheet[k]&&r.sheet[k]!==r[k]).map(k=>[k,r.sheet[k]]));
  return <>
    <h3>{r.baseFile?'Startup build sheet':'Vehicle build sheet'}</h3>
    {!!Object.keys(updated).length&&<div className="sd-bill-note">
      <strong>Check these changes with the customer</strong>
      <p>The sheet differs from the appointment. These answers haven’t changed the booking or portal access.</p>
      <Data items={updated}/>
    </div>}
    <p>{r.ready?'Readiness checks submitted.':r.baseFile?(r.delivered?'Waiting for vehicle checks.':'Vehicle checks follow startup file delivery.'):'Waiting for vehicle checks.'}</p>
    <Data items={Object.fromEntries(Object.entries(r.sheet).filter(([k])=>!omit.includes(k)))}/>
    {!sample && r.status==='confirmed' && r.baseFile && r.delivered && !r.ready &&
      <a href={'/request-tune?visit='+r.id+'#tune-details'}>Complete test checks →</a>}
  </>;
}

export default function Record({sample=false,account,stripe,r,rows,hours,page,close,change,decide,open,codes,failure,saving}) {
  const dialog=useRef(null);
  const [tab,setTab]=useState(page==='Build sheets'?1:['Calibration files','Payments'].includes(page)?2:0);
  const [mode,setMode]=useState('');
  const [day,setDay]=useState(r.day);
  const [offer,setOffer]=useState(null);
  const [note,setNote]=useState(r.notes);
  const [code,setCode]=useState('');
  const [confirmRefund,setRefund]=useState(false);
  const [notice,setNotice]=useState('');
  const shopRequest=!!r['shop-name']&&!r.consultation&&!r.payment&&!r.booked;
  const canBill=account?.active&&!r.consultation&&!r.payment&&!r.booked&&!r.checkout;
  const verifyFirst=shopRequest&&!canBill;
  const canChoose=canBill && ['pending','approved','offered'].includes(r.status);
  const billingChoice={billingKey:account?.key};
  const available=startOptions(r.service).includes(r.hour) &&
    canBook(r.start,rows,hours,r.id,r.duration) && r.start>Date.now()+(r.consultation?0:72*3600000);
  const slots=mode==='offer'?alternatives(day,r,rows,hours):[];
  useEffect(()=>{
    const el=dialog.current;
    el.showModal();
    return ()=>el.close();
  },[]);
  async function update(action,description,params={}) {
    setNotice('');
    if(await change(action,params)){setNotice(description);setMode('')}
  }
  const show=value=>{setMode(value);setNotice('');dialog.current.scrollTop=0};
  const showTab=index=>{setTab(index);show('')};
  function waive() {
    const found=codes.find(c=>c.code===code && c.active);
    if(!found){setNotice('Enter an active demo code from Waiver codes.');return}
    update('waive','Deposit waived with '+code,{code});
  }
  function confirmAction() {
    if(mode==='decline') decide('decline');
    if(mode==='cancel') change('cancel',{},true);
    if(mode==='complete') change('complete',{},true);
    if(mode==='offer' && offer) decide('offer',{...offer,...(canBill?billingChoice:{})});
  }
  const title={decline:'Decline this request?',cancel:'Cancel this appointment?',complete:'Mark session completed?',offer:'Offer an alternate time'};
  const caption={decline:'Decline time',cancel:'Confirm cancellation',complete:'Mark completed',offer:'Offer this time'};
  return <dialog ref={dialog} className="sd-dialog" aria-labelledby="sd-title" onCancel={e=>{e.preventDefault();close()}}>
    <header className="sd-record-head">
      <div className="sd-flex"><em className={'sd-status '+r.status}>{statuses[r.status]}</em><small>{r.id.slice(0,8)} · PREVIEW</small>
        <button aria-label="Close appointment" onClick={close}>×</button></div>
      <h2 id="sd-title">{r.name}</h2><p>{vehicle(r)} · {r.service}</p>
      {r['shop-name']&&<p className="sd-warm" style={{overflowWrap:'anywhere'}}>
        {r['shop-name']}{r['po-number']&&<> · PO number <strong>{r['po-number']}</strong></>}
      </p>}
    </header>
    {!mode && <div className="sd-tabs">{tabs.map((t,i)=><button key={t} aria-pressed={i===tab} onClick={()=>showTab(i)}>{t}</button>)}</div>}
    <div className="sd-record-body">
      {failure&&<p className="sd-message" role="alert">{failure}</p>}
      {saving&&<p role="status">Saving…</p>}
      {notice && <p className="sd-message" role="status">{notice}</p>}
      {mode?<><h3>{title[mode]}</h3><p>{when(r.start)}</p>
        {mode==='offer'?<>
          <p>{windowLabel}</p><label>Alternate date (Eastern)<input type="date" min={shopDate()} value={day} onChange={e=>{setDay(e.target.value);setOffer(null)}}/></label>
          <div className="sd-flex">{slots.map(s=><button key={s.start} aria-pressed={offer?.start===s.start} onClick={()=>setOffer(s)}>{timeLabel(s.start)}</button>)}</div>
          {!slots.length&&<p>No other times are available that day. Choose another weekday.</p>}
          {canBill&&<p>Bill {account.name} when they accept. No tuning deposit.</p>}
          <p>{offer?'Offer '+when(offer.start)+' for '+sessionLength(offer.duration)+'. ':''}The customer must accept the alternate time.{r.booked?' The original appointment stays in place.':''}</p>
        </>:<p>This updates the test schedule. No email or refund will be sent. {mode==='cancel' && (r.booked||r.status==='confirmed') && 'The confirmed test calendar event will be removed.'}</p>}
      </>:<>
        {tab===0 && <>
          <div className="sd-session"><small>{r.status==='pending'?'Requested time':r.status==='offered'?'Offered time':'Session time'}</small><strong>{when(r.start)}</strong><p>{sessionLength(r.duration)} · Ends at {timeLabel(r.start+r.duration*3600000)} Eastern</p>
            {r.booked && <p>Current booking · {when(r.booked.start)}</p>}
            {r.holdUntil && ['approved','offered'].includes(r.status) && <p>{r.status==='offered'?'Offer expires':'Deposit due'} · {when(r.holdUntil)}</p>}
            {r.original && <p>Originally requested · {when(r.original)}</p>}
          </div>
          {r.status==='pending' && !available && <p className="sd-warm">This time is unavailable or too close to the appointment deadline. Offer a different time.</p>}
          {r['shop-name']&&!r.consultation&&!r.payment&&<div className="sd-bill-note">
            <strong>{account?.active?'Approved billing contact':account?'Shop billing paused':'Shop billing not approved'}</strong>
            <small>{r['shop-name']} · {r.email} · {r.phone}</small>
            {canChoose?<p>{r.status==='offered'?(r.billingOffer===account.key?'Shop billing selected for this offer.':'Reissue this offer after verifying billing.'):'Verify the request before approving. Invoice the shop directly. No tuning deposit.'}</p>:
              r.checkout?<p>A checkout is open. Resolve it before changing billing.</p>:
              account?<p>Manage this contact in Shop billing.</p>:<>
                <p>Approve only a booking email you’ve verified with the shop. This saves the contact for future visits. You still approve each time. The shop pays no tuning deposit.</p>
                <button disabled={saving} onClick={()=>update('add-billing','Billing contact approved. The appointment is unchanged.',{name:r['shop-name'],email:r.email})}>Approve contact for billing</button>
              </>}
          </div>}
          {!sample&&<>
          <a href={'/request-tune?visit='+r.id+'#tune-details'}>View as test customer →</a>
          <LinkTools r={r} change={change} saving={saving}/>
          </>}
          <h3>{r.consultation?r.service:'Vehicle & request'}</h3>
          <p>{r.mods}</p>
          <Data items={{'estimated hp':r.hp,ecu:r.ecu,'remote dyno':r['remote-dyno'],comments:r.comments,deposit:paymentLabel(r),
            'build sheet':r.consultation?'Not required':r.sheet?'Submitted':r.status==='confirmed'?'Due '+when(dueAt(r.start)):'After confirmation',
            'startup file':r.baseFile?r.delivered?'Delivered':r.received?'Source received':'Waiting for source file':'Not requested',
            readiness:r.consultation?'':r.ready?'Submitted':'Pending',email:r.email,phone:r.phone}}/>
          <div className="sd-flex">
            {!r.consultation&&<button onClick={()=>showTab(1)}>{r.sheet?'Review build sheet':'Build sheet status'} →</button>}
            {r.baseFile&&<button onClick={()=>showTab(2)}>Manage files →</button>}
          </div>
          {r.policyAcknowledgment&&<small>Shop policies · {r.policyAcknowledgment.version} · Accepted {when(r.policyAcknowledgment.acceptedAt)}</small>}
          <WaiverStatus r={r} shop manual={r.status==='confirmed'&&<label className="sd-check"><input type="checkbox" checked={!!r.waiver} onChange={e=>update('waiver',e.target.checked?'Paper copy received':'Paper copy pending',{value:e.target.checked})}/>Paper waiver received separately</label>}/>
          {r.status==='confirmed' && <>
            <details><summary>Reminder schedule</summary>{reminders(r.start,!!r.sheet,Date.now(),r.consultation,
              r.baseFile?startupStatus(r.sheet,r.received,r.delivered,r.ready):'').map(item=><p key={item.label}>
                <strong>{item.label} {item.time?'· '+when(item.time):'· Thank-you email'}</strong><br/>{item.copy}</p>)}</details>
          </>}
        </>}
        {tab===1 && <><WaiverStatus r={r} shop/><Sheet r={r} change={update} sample={sample}/></>}
        {tab===2 && <>
          <h3>Startup calibration</h3>
          {!r.baseFile?<p>No startup file requested.</p>:<>
            <Data items={{ecu:r.ecu,'customer file':r.received?r.source||'Received':'Waiting for base or OE file','startup file':r.delivered?'Delivered':'Pending',readiness:r.ready?'Submitted':'Pending'}}/>
            {sample&&active(r)&&!r.received&&<button onClick={()=>update('receive','Source file received')}>Simulate file receipt</button>}
            {sample&&r.received&&!r.delivered&&r.status==='confirmed'&&<button onClick={()=>update('deliver','Startup file delivered · readiness unlocked')}>Simulate startup file delivery</button>}
            {active(r)&&r.status!=='confirmed'&&!r.delivered&&<p>Delivery follows confirmation of the appointment.</p>}
          </>}
          {!sample&&!r.consultation&&<FilePanel r={r} shop change={change} saving={saving}/>}
          <h3>Deposit</h3><p>{paymentLabel(r)} {r.code && '· '+r.code}</p>
          {r.status==='approved' && <>
            {stripe?<button className="sd-primary" onClick={()=>change('checkout')}>Open Stripe test checkout</button>:
              <button className="sd-primary" onClick={()=>update('pay','Deposit paid · appointment confirmed')}>Simulate ${amount(r)} payment</button>}
            <div className="sd-flex"><label>Waiver code<input value={code} placeholder="DEMO100" onChange={e=>setCode(e.target.value.trim().toUpperCase())}/></label>
              <button onClick={waive}>Apply waiver</button></div>
          </>}
          <Data items={{receipt:r.receipt,paid:r.paidAt&&when(r.paidAt),refund:r.refundStatus,refunded:r.refundedAt&&when(r.refundedAt)}}/>
          {r.status==='payment-review'&&<p>The test deposit came in, but the slot could not be confirmed. Refund this deposit and arrange a new time.</p>}
          {r.payment==='Paid'&&['cancelled','completed','payment-review'].includes(r.status)&&r.refundStatus!=='pending'&&
            <div className="vt-box">{confirmRefund?<><p>Refund the full ${amount(r)} test deposit to the original payment method?</p>
              <div className="vt-actions"><button disabled={saving} onClick={()=>setRefund(false)}>Keep deposit</button>
                <button disabled={saving} onClick={async()=>{if(await change('refund'))setRefund(false)}}>Confirm test refund</button></div></>:
              <button onClick={()=>setRefund(true)}>Refund ${amount(r)} test deposit</button>}</div>}
          <p>Preview #1 · No real charges or refunds. Review paid deposits after cancellation.</p>
        </>}
        {tab===3&&<>
          <label>Private technician notes<textarea rows="4" maxLength={1800} value={note} placeholder="Use fictional details only" onChange={e=>setNote(e.target.value)}/></label>
          <button onClick={()=>update('note','Note saved for this preview',{notes:note})}>Save note</button>
          <h3>Appointment activity</h3>{r.log.map((line,i)=><p key={i}>· {line}</p>)}
          <h3>Other visits for this customer</h3>
          {rows.filter(x=>x.email===r.email && x.id!==r.id).map(x=><button key={x.id} onClick={()=>open(x)}>{vehicle(x)} · {when(x.start)} · {statuses[x.status]} →</button>)}
          {!rows.some(x=>x.email===r.email&&x.id!==r.id)&&<p>No other visits on file.</p>}
        </>}
      </>}
    </div>
    <footer>
      {mode?<><button onClick={()=>show('')}>Go back</button>
        <button className="sd-primary" disabled={mode==='offer'&&!slots.some(s=>s.start===offer?.start)} onClick={confirmAction}>{caption[mode]}</button></>:
       r.status==='pending'?<>
        {canBill&&<button className="sd-primary" disabled={!available||saving} onClick={()=>decide('approve',billingChoice)}>Approve &amp; bill shop</button>}
        {!canBill&&<button className="sd-primary" disabled={verifyFirst||!available||saving} onClick={()=>decide('approve')}>{verifyFirst?'Verify shop first':'Approve time'}</button>}
        <button disabled={verifyFirst} onClick={()=>show('offer')}>Offer alternate time</button>
        <button className="sd-decline" onClick={()=>show('decline')}>Decline time</button>
      </>:r.status==='offered'?<>
        <button className="sd-primary" disabled={shopRequest&&(!canBill||account.key!==r.billingOffer)} onClick={()=>change('accept',{},true)}>Simulate acceptance</button>
        <button disabled={verifyFirst} onClick={()=>show('offer')}>Revise offer</button><button onClick={()=>show('cancel')}>Cancel appointment</button>
        {r.booked&&<button onClick={()=>change('decline',{},true)}>Keep original</button>}
      </>:r.status==='confirmed'?<>
        {r.start>Date.now()?<button onClick={()=>show('offer')}>Offer new time</button>:<button onClick={()=>show('complete')}>Complete session</button>}
        <button onClick={()=>show('cancel')}>Cancel appointment</button>
      </>:<>
        {r.status==='approved'&&canBill&&<button disabled={saving} className="sd-primary" onClick={()=>change('bill-shop',billingChoice,true)}>Confirm &amp; bill shop</button>}
        {r.status==='approved' && <button onClick={()=>show('cancel')}>Cancel hold</button>}
        {r.status==='approved' && tab!==2 && <button className="sd-primary" onClick={()=>showTab(2)}>Review deposit →</button>}
        <button onClick={close}>Close</button>
      </>}
    </footer>
  </dialog>;
}
