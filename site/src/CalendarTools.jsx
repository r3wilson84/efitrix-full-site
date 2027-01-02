import React, { useEffect, useRef, useState } from 'react';
import { Details } from './BookingPreview.jsx';
import { BuildSheet } from './RequestTune.jsx';
import { shopDate } from './scheduling.mjs';
import { billingContact, applies, canBook, conflicts, intersects, offsetDay, stamp, timeLabel } from './shop-demo.mjs';
import { durationFor, noDeposit, services, sessionLength, startLabel } from './shop-hours.mjs';
import { slotStart, slots, when, needsSheetNow } from './booking-preview.mjs';

const label=d=>stamp(slotStart(d,12),{month:'short',day:'numeric',year:'numeric'});
const minutes=s=>s?Number(s.slice(0,2))*60+Number(s.slice(3)):NaN;
const clock=m=>m===1440?'midnight':(Math.floor(m/60)%12||12)+':'+String(m%60).padStart(2,'0')+(m<720?' AM':' PM');
const span=b=>label(b.first)+(b.first===b.last?'':' – '+label(b.last));
const interval=b=>b.from===0&&b.to===1440?'All day':clock(b.from)+' – '+clock(b.to)+' ET'+(b.first===b.last?'':' daily');

export function QuickActions({day,launch,saving}){
  const disabled=saving||!!day&&(day<shopDate()||day>offsetDay(shopDate(),180));
  return <div className="sd-quick">
    <span>{day===undefined?'Manage schedule':day?label(day):'Select a date above or choose one below'}</span>
    <button disabled={disabled} onClick={()=>launch('block',day)}>Block time</button>
    <button className="sd-primary" disabled={disabled} onClick={()=>launch('manual',day)}>+ Add appointment</button>
  </div>;
}

export function BlockList({hours,day,month,remove,saving}){
  const [confirm,setConfirm]=useState('');
  const list=[...(hours.blocks||[]),...hours.blocked.map(d=>({key:d,legacy:d,first:d,last:d,from:0,to:1440}))]
    .filter(b=>day?applies(b,day):month?b.first.slice(0,7)<=month&&month<=b.last.slice(0,7):b.last>=shopDate())
    .sort((a,b)=>a.first.localeCompare(b.first)||a.from-b.from);
  return list.map(b=><div className="sd-closure" key={b.key}>
    <div><strong>{span(b)}</strong><small>{interval(b)}</small></div>
    {confirm===b.key?<><button disabled={saving} onClick={()=>setConfirm('')}>Keep</button>
      <button disabled={saving} onClick={()=>remove(b.legacy?{legacy:b.legacy}:{key:b.key})}>{b.first===b.last?'Confirm removal':'Remove entire range'}</button></>:
      <button disabled={saving} onClick={()=>setConfirm(b.key)}>Unblock</button>}
  </div>);
}

function BlockForm({day,rows,save}){
  const [first,setFirst]=useState(day||shopDate()),[end,setEnd]=useState('');
  const [partial,setPartial]=useState(false),[from,setFrom]=useState('09:00'),[to,setTo]=useState('12:00');
  const last=end||first, limit=offsetDay(shopDate(),180);
  const block={first,last,from:partial?minutes(from):0,to:partial?minutes(to):1440};
  const valid=first>=shopDate()&&first<=last&&last<=limit&&block.from<block.to;
  const held=valid?conflicts(block,rows):[];
  const pending=valid&&rows.some(r=>r.status==='pending'&&intersects(block,r.day,r.start,r.duration));
  return <form onSubmit={e=>{e.preventDefault();if(valid&&!held.length)save('block-time',block)}}>
    <div className="sd-pair">
      <label>First day<input type="date" required min={shopDate()} max={limit} value={first} onChange={e=>{setFirst(e.target.value);setEnd('')}}/></label>
      <label>Last day (inclusive)<input type="date" required min={first} max={limit} value={last} onChange={e=>setEnd(e.target.value)}/></label>
    </div>
    <div className="sd-pair">{['All day','Specific hours'].map((text,i)=>
      <button type="button" key={text} aria-pressed={partial===!!i} onClick={()=>setPartial(!!i)}>{text}</button>)}</div>
    {partial&&<div className="sd-pair">
      <label>Start time<input required type="time" value={from} onChange={e=>setFrom(e.target.value)}/></label>
      <label>End time<input required type="time" value={to} onChange={e=>setTo(e.target.value)}/></label>
    </div>}
    {valid?<div className="sd-recap"><strong>{span(block)}</strong>{interval(block)}</div>:
      <p role="alert">Check the date range and make sure the end time is after the start time.</p>}
    {held.length>0&&<p role="alert">Move or cancel these appointments or holds first. {held.map(r=>r.name+' · '+r.service).join(', ')}</p>}
    {pending&&<p role="status">Pending requests overlap this block. They’ll stay pending so you can offer a different time.</p>}
    <p>Overlapping sessions will be unavailable on the website. Your Google Calendar events won’t change.</p>
    <button className="sd-primary" disabled={!valid||!!held.length}>Block {first===last?'time':'date range'}</button>
  </form>;
}

function Manual({billing,day:initial,rows,hours,save,connected,dialog}){
  const [day,setDay]=useState(initial),[hour,setHour]=useState(null),[step,setStep]=useState('time');
  const [service,setService]=useState(services[0]),[channel,setChannel]=useState('Phone');
  const [customer,setCustomer]=useState({});
  const duration=durationFor(service,hours),limit=offsetDay(shopDate(),180);
  const times=day&&day>=shopDate()&&day<=limit?slots(day,service,Date.now(),true).filter(h=>canBook(slotStart(day,h),rows,hours,'',duration,day)):[];
  const free=noDeposit(service),start=hour!==null&&day?slotStart(day,hour):null;
  const immediate=needsSheetNow(service,start);
  const [selectedKey,setKey]=useState('');
  const account=!free&&billingContact(billing,customer);
  const bill=account?.active && account.key===selectedKey;
  const create=sheet=>save('manual',{service,day,hour,customer,channel,sheet,...(bill?{billingKey:selectedKey}:{})});
  const editCustomer=next=>{
    if(next.email!==customer.email || next['shop-name']!==customer['shop-name'])setKey('');
    setCustomer(next);
  };
  useEffect(()=>{dialog.current.scrollTop=0},[step]);
  if(!connected)return <p>Reconnect Google Calendar on the dashboard before adding an appointment.</p>;
  const summary=start&&<div className="sd-recap"><strong>{service} · {channel}</strong>{when(start)} – {timeLabel(start+duration*3600000)}<small>
    {bill?'Shop billing selected. This visit will be confirmed without a deposit.':!free&&Object.hasOwn(customer,'shop-name')?'Verify the billing contact before confirming. Shops pay no tuning deposit.':free?'Confirming adds this visit to the preview calendar. No deposit required.':
      'Approval holds this time for up to 24 hours or until the session starts, whichever comes first. A deposit or waiver confirms it.'}
    {' '}Customer emails stay in the preview outbox.</small></div>;
  if(step!=='time')return <>{summary}
    {!times.includes(hour)&&<p role="alert">This time is no longer available. <button onClick={()=>setStep('time')}>Change time</button></p>}
    {step==='sheet'?<BuildSheet manual bill={bill} customer={customer} service={service} timeframe={when(start)}
      pause={()=>setStep('details')} send={form=>create(Object.fromEntries(form))}/>:
    <Details manual immediate={immediate} bill={bill} billingOption={!free&&!account?.active?<p className="bp-instructions">Enter an active billing contact’s shop name and email. If needed, add or resume the verified contact in Shop billing first.</p>:account?.active&&<label className="build-check">
      <input type="checkbox" required checked={!!bill} onChange={e=>setKey(e.target.checked?account.key:'')}/>
      <span>Bill {account.name} without a deposit<small>Verified request from {account.email}. Invoice separately.</small></span>
    </label>} values={customer} set={editCustomer} remote={service==='Remote dyno tuning'} consultation={free}
      dropOff={service==='Build drop-off'} awd={service==='AWD chassis dyno tuning'} back={()=>setStep('time')}
      submit={()=>customer.baseFile||needsSheetNow(service,start)?setStep('sheet'):create()}/>}
  </>;
  return <form onSubmit={e=>{e.preventDefault();if(times.includes(hour))setStep('details')}}>
    <label>Service<select value={service} onChange={e=>{
      setService(e.target.value);setHour(null);setKey('');setCustomer(c=>({...c,baseFile:false,ecu:'','ecu-type':'','remote-dyno':''}));
    }}>{services.map(s=><option key={s}>{s}</option>)}</select></label>
    <div className="sd-pair">
      <label>Booked by<select value={channel} onChange={e=>setChannel(e.target.value)}>
        {['Phone','Text','In person','Other'].map(c=><option key={c}>{c}</option>)}</select></label>
      <label>Appointment date<input required type="date" value={day} min={shopDate()} max={limit} onChange={e=>{setDay(e.target.value);setHour(null)}}/></label>
    </div>
    <strong>Available starts · {sessionLength(duration)}</strong>
    <p>Monday–Friday, 9 AM–2 PM Eastern. You can book any service here with less than 24 hours’ notice.{!free&&' For tuning within 48 hours, collect the build sheet now.'}</p>
    {day&&!times.length&&<p role="status">No openings for this service that day. Choose another date or service.</p>}
    <div className="sd-slots">{times.map(h=><button type="button" key={h} aria-pressed={hour===h} onClick={()=>setHour(h)}>{startLabel(h)}</button>)}</div>
    {summary}
    <button className="sd-primary" disabled={!times.includes(hour)}>Contact &amp; vehicle →</button>
  </form>;
}

export default function CalendarTools({kind,saving,close,failure,refresh,...props}){
  const ref=useRef(null);
  useEffect(()=>{const dialog=ref.current;dialog.showModal();return ()=>dialog.close()},[]);
  useEffect(()=>{if(failure)ref.current.scrollTop=0},[failure]);
  return <dialog ref={ref} className={'sd-tool sd-tool-'+kind} aria-labelledby="sd-tool-title"
    onCancel={e=>{e.preventDefault();if(!saving)close()}}>
    <header><div><small>EFItrix / Eastern time</small><h2 id="sd-tool-title">{kind==='block'?'Block time':'Add appointment'}</h2></div>
      <button disabled={saving} onClick={close}>Close</button></header>
    {failure&&<div className="sd-message" role="alert">{failure}<button disabled={saving} onClick={refresh}>Refresh schedule</button></div>}
    {saving&&<p role="status">Updating schedule…</p>}
    <fieldset disabled={saving}>
      {kind==='block'?<BlockForm {...props}/>:<Manual {...props} dialog={ref}/>}
    </fieldset>
  </dialog>;
}
