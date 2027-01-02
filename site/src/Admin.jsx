import React, { useEffect, useRef, useState } from 'react';
import { currentDemo, currentSigned } from './waiver.mjs';
import { needsDynoWaiver, firstStart, lastStart, sessionTypes, sessionLength, windowLabel } from './shop-hours.mjs';
import { shopDate, monthCells } from './scheduling.mjs';
import { when, dueAt, slotStart } from './booking-preview.mjs';
import { statuses, dateLabel, timeLabel, stamp, vehicle, filters, needsFile, needsSheet, needsChecks,
  paymentLabel, active } from './shop-demo.mjs';
import { shopCall } from './shop-api.mjs';
import EmailOutbox from './EmailOutbox.jsx';
import Record from './ShopRecord.jsx';
import CalendarTools, { BlockList, QuickActions } from './CalendarTools.jsx';
import { applies, billingContact } from './shop-demo.mjs';
import './admin.css';
import Desk,{Inbox,useInbox} from './Desk.jsx';
import {sampleDesk,editSample} from './desk-demo.mjs';

const paths={
  Overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  Calendar:'M3 5h18v16H3z M3 10h18 M7 3v4 M17 3v4 M8 15h2 M14 15h2',
  Appointments:'M9 5H5v16h14V5h-4 M9 3h6v4H9z M8 12h8 M8 16h6',
  Customers:'M16 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M17 4q6 3 0 7 M18 14q5 1 4 7',
  'Build sheets':'M5 3h9l5 5v13H5z M14 3v6h5 M9 13h6 M9 17h5',
  'Calibration files':'M2 6V4h7l3 3h10v13H2z M6 14h3l2-3 2 6 2-3h3',
  Payments:'M2 5h20v14H2z M2 10h20 M6 15h4',
  'Shop billing':'M3 10h18l-2-6H5z M5 10v10h14V10 M9 20v-6h6v6',
  'Waiver codes':'M3 3h9l10 10-9 9L3 12z M8 7a1 1 0 1 0 0 2 1 1 0 1 0 0-2',
  'Email outbox':'M2 5h20v14H2z M2 5l10 8L22 5',
  Settings:'M3 6h10m4 0h4M3 12h4m4 0h10M3 18h10m4 0h4M13 4h4v4h-4z M7 10h4v4H7z M13 16h4v4h-4z',
  Inquiries:'M3 4h18v14H9l-6 4z M7 9h10 M7 13h6',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 7v6l3 2',
  search:'M16 10a6 6 0 1 1-12 0 6 6 0 1 1 12 0 M15 15l6 6',
  arrow:'M9 6l6 6-6 6', menu:'M3 6h18 M3 12h18 M3 18h18', reset:'M4 11a8 8 0 1 1 2 7 M4 4v7h7',
  exit:'M5 19L19 5 M7 5h12v12'
};
function Icon({name}) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>;
}
const nav=Object.keys(paths).slice(0,11);
const byTime=(a,b)=>a.start-b.start;

function Calendar({rows,open,hours,launch,remove,saving}) {
  const today=shopDate();
  const [month,setMonth]=useState(today.slice(0,7));
  const [day,setDay]=useState('');
  const shift=n=>{
    const date=new Date(month+'-01T12:00Z');
    date.setUTCMonth(date.getUTCMonth()+n);setMonth(date.toISOString().slice(0,7));setDay('');
  };
  const list=rows.flatMap(r=>r.booked?[r,{...r,...r.booked,id:r.id+'-active',sourceId:r.id,status:'confirmed'}]:[r]).filter(r=>r.day.startsWith(month) && (active(r)||r.status==='completed')).sort(byTime);
  const selected=list.filter(r=>!day || r.day===day);
  return <div className="sd-grid sd-calendar">
    <section className="sd-panel">
      <header><button aria-label="Previous month" onClick={()=>shift(-1)}>←</button>
        <h2>{stamp(slotStart(month+'-01',12),{month:'long',year:'numeric'})}</h2>
        <button aria-label="Next month" onClick={()=>shift(1)}>→</button></header>
      <div className="sd-month">{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=><small key={d}>{d}</small>)}
        {monthCells(month).map((d,i)=>{
          if(!d)return <i key={i}/>;
          const matches=list.filter(r=>r.day===d);
          return <button key={d} aria-pressed={d===day} aria-current={today===d?'date':undefined} title={d}
            className={hours.blocked.includes(d)||hours.blocks?.some(b=>applies(b,d))||hours.busy.some(b=>['personal','shop'].includes(b.id)&&b.start<slotStart(d,lastStart+Math.max(...Object.values(hours.durations)))&&b.end>slotStart(d,firstStart))?'blocked':''} onClick={()=>setDay(d===day?'':d)}>
            {Number(d.slice(-2))}<span>{matches.map(x=><i key={x.id} className={x.status}/>)}</span></button>;
        })}
      </div>
      <div className="sd-legend"><span><i className="pending"/>Pending</span><span><i className="confirmed"/>Confirmed</span><span><i/>Other</span><span>Striped · time blocked</span></div>
      <QuickActions day={day} launch={launch} saving={saving}/>
    </section>
    <section className="sd-panel"><header><h2>{day?dateLabel(slotStart(day,12)):'Month agenda'}</h2>{day && <button onClick={()=>setDay('')}>Full month</button>}</header>
      {day&&<div className="sd-blocks"><strong>Calendar blocks</strong>
        {hours.busy.filter(b=>['personal','shop'].includes(b.id)&&b.start<slotStart(day,24)&&b.end>slotStart(day,0)).map((b,i)=>
          <p key={i}>{b.id==='personal'?'Personal':'Shop'} · {b.start<=slotStart(day,0)&&b.end>=slotStart(day,24)?'All day':timeLabel(b.start)+' – '+timeLabel(b.end)}</p>)}
      </div>}
      <BlockList hours={hours} day={day} month={month} saving={saving} remove={remove}/>
      <Agenda rows={selected} open={open}/></section>
  </div>;
}
function Empty({children}) {return <p className="sd-empty">{children || 'No appointments here.'}</p>}
function Agenda({rows,open}) {
  return rows.length?rows.map(r=><button key={r.id} className="sd-event" onClick={()=>open(r)}>
    <span className="sd-day">{stamp(r.start,{month:'short'})}<b>{stamp(r.start,{day:'numeric'})}</b></span>
    <span><small>{timeLabel(r.start)} – {timeLabel(r.start+r.duration*3600000)} · {r.service}</small><strong>{r.name}</strong><small>{r.model} · {statuses[r.status]}</small></span>
    <Icon name="arrow"/></button>):<Empty/>;
}

function List({rows,open,page}) {
  const home=page==='Overview';
  return rows.length ? <div className={'sd-list'+(home?' sd-queue':'')}>
    <div className="sd-cols"><span>Customer / vehicle</span><span>Service</span><span>{home?'Requested':'Appointment'}</span><span>{home?'Deposit':page==='Payments'?'Deposit':page==='Build sheets'?'Build sheet':page==='Calibration files'?'File status':'Status'}</span><span/></div>
    {rows.map(r=><button key={r.id} className="sd-cols" onClick={()=>open(r)}>
      <span className="sd-customer"><b aria-hidden="true">{r.name.split(/\s+/).filter(Boolean).map(n=>n[0]).slice(0,2).join('')}</b>
        <span><strong>{r.name}{r.id==='Current' && ' · Current'}</strong><small>{vehicle(r)}</small>
          {r['shop-name']&&<small className="sd-warm">{r['shop-name']}{r['po-number']&&' · PO # '+r['po-number']}</small>}
        </span></span>
      <span>{r.service}<small className={r.baseFile?'sd-warm':''}>{r.baseFile?'Startup file':r.consultation?'No tuning deposit':'Standard'}</small>
        {['confirmed','completed'].includes(r.status)&&needsDynoWaiver(r.service)&&<small className={r.waiver||currentSigned(r)||currentDemo(r)?'':'sd-warm'}>
          {currentSigned(r)?'Signed electronically · test':r.waiver?'Paper waiver':currentDemo(r)?'Waiver · simulated':'Waiver not signed'}
        </small>}</span>
      <span>{dateLabel(r.start)}<small>{timeLabel(r.start)}</small></span>
      <span>{home||page==='Payments'?paymentLabel(r):
        page==='Build sheets'?needsChecks(r)?'Checks pending':r.sheet?'Submitted':!active(r)?statuses[r.status]:r.status==='pending'?'After booking':'Pending':
        page==='Calibration files'?r.files?.length?r.files.length+' saved':r.delivered?'Delivered':r.received?'Received':'Awaiting file':
        <em className={'sd-status '+r.status}>{statuses[r.status]}</em>}</span>
      <Icon name="arrow"/>
    </button>)}
  </div>:<Empty>No matching appointments.</Empty>;
}
function Settings({hours,save,launch,remove,saving}) {
  const [edit,setEdit]=useState(hours.durations);
  return <section className="sd-panel sd-pad"><h2>Appointment start times</h2>
    <p>{windowLabel}. A session can finish after 2 PM. The calendar checks the entire session for conflicts.</p>
    <h2>Time reserved per service</h2>
    <p>Dyno time covers hub and AWD sessions here. Remote time covers both remote tuning and remote dyno sessions. Changing these lengths affects new times only. Existing bookings keep their original duration.</p>
    <form onSubmit={e=>{e.preventDefault();save({durations:edit,blocked:hours.blocked})}}>
      <div className="sd-lengths">{Object.entries(sessionTypes).map(([key,s])=><label key={key}>{s.name}
        <select value={edit[key]} onChange={e=>setEdit({...edit,[key]:Number(e.target.value)})}>
          {Array.from({length:32},(_,i)=>(i+1)/4).map(d=><option key={d} value={d}>{sessionLength(d)}</option>)}
        </select>
      </label>)}</div>
      <p>Latest finish for a 2 PM dyno start · {timeLabel(slotStart(shopDate(),lastStart+edit.dyno))}</p>
      <button className="sd-primary" disabled={Object.keys(edit).every(k=>edit[k]===hours.durations[k])}>Save session lengths</button>
    </form>
    <h2>Google Calendar</h2>
    <p>Personal events marked busy block overlapping times. Only confirmed bookings appear on EFItrix Appointments · Preview 1. Use the dashboard to move or cancel a booking so both schedules stay in sync.</p>
    <p>While Google is in testing mode, use Reconnect Google above every seven days. If the calendar check fails, new bookings pause until access returns.</p>
    <h2>Shop closures</h2><p>All upcoming blocks in Eastern time. Manage personal events in Google Calendar.</p>
    <button disabled={saving} onClick={()=>launch('block')}>Block time</button>
    <BlockList hours={hours} remove={remove} saving={saving}/>
  </section>;
}
function ShopBilling({accounts,rows,run,saving,open}) {
  const [name,setName]=useState(''),[email,setEmail]=useState('');
  const [query,setQuery]=useState('');
  const existing=billingContact(accounts,{'shop-name':name,email});
  const visible=accounts.filter(a=>(a.name+' '+a.email).toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="sd-billing">
    <section className="sd-panel sd-pad">
      <h2>Approve a billing contact</h2>
      <p>Use a shop name and booking email you’ve verified. Use <strong>Approve &amp; bill shop</strong> for matching appointments. Shops pay no tuning deposit, including for startup files. You still approve each time.</p>
      <form onSubmit={async e=>{
        e.preventDefault();
        if(!existing && await run('add-billing',{name,email})){setName('');setEmail('');setQuery('')}
      }}>
        <label>Shop name<input required maxLength={120} autoComplete="off" value={name} placeholder="Shop or business name" onChange={e=>setName(e.target.value)}/></label>
        <label>Booking email<input type="email" required maxLength={254} autoComplete="off" value={email} placeholder="service@example.com" onChange={e=>setEmail(e.target.value)}/></label>
        <button className="sd-primary" disabled={saving||!!existing}>Approve for billing</button>
      </form>
      {existing&&<p role="status">This contact is already {existing.active?'approved':'listed with billing paused'}.</p>}
      <small>PO numbers are optional. Invoice the shop separately. No invoices or payment terms are generated here.</small>
    </section>
    <section className="sd-panel sd-pad">
      <header><h2>Billing contacts</h2><span>{accounts.filter(a=>a.active).length} active</span></header>
      <p>Pausing billing stops new approvals and unaccepted offers for this contact. Confirmed visits keep their original terms.</p>
      {!!accounts.length&&<input aria-label="Find billing contact" type="search" placeholder="Search by shop or email" value={query} onChange={e=>setQuery(e.target.value)}/>}
      {!visible.length&&<p>{accounts.length?'No matching contacts.':'No shops approved yet. Add a contact above or approve one from a shop request.'}</p>}
      {visible.map(a=>{
        const visits=rows.filter(r=>r.payment==='Shop billing'&&billingContact([a],r)).sort((x,y)=>y.start-x.start);
        return <article key={a.key}>
          <div className="sd-bill-contact">
            <div><strong>{a.name}</strong><small>{a.email}</small></div>
            <em className={'sd-status '+(a.active?'confirmed':'expired')}>{a.active?'Active':'Paused'}</em>
            <button disabled={saving} onClick={()=>run('set-billing',{key:a.key,active:!a.active})}>{a.active?'Pause billing':'Resume billing'}</button>
          </div>
          {!!visits.length&&<details><summary>Appointments on account ({visits.length})</summary>
            {visits.map(r=><button key={r.id} className="sd-line" onClick={()=>open(r)}><strong>{dateLabel(r.start)}</strong><span>{vehicle(r)}</span><span>{r['po-number']?'PO '+r['po-number']+' · ':''}{statuses[r.status]}</span><Icon name="arrow"/></button>)}
          </details>}
        </article>
      })}
    </section>
  </div>;
}

const pageHash={'Shop billing':'#billing','Email outbox':'#emails',Calendar:'#calendar',Inquiries:'#inquiries'};
const adminPath=page=>'/admin'+(pageHash[page]||'');
function Codes({codes,save}) {
  const [value,setValue]=useState('');
  const taken=codes.some(c=>c.code===value);
  return <section className="sd-panel sd-pad">
    <h2>Deposit waivers</h2><p>Demo codes waive the full $100 or $250 deposit. Apply them from an approved appointment under Payments.</p>
    <form className="sd-flex" onSubmit={e=>{e.preventDefault();if(!taken){save([...codes,{code:value,uses:0,active:true}]);setValue('')}}}>
      <label>New demo code<input required pattern="[A-Z0-9]{3,20}" title="3–20 letters or digits" value={value} maxLength={20} placeholder="e.g. TRACKDAY" onChange={e=>setValue(e.target.value.trim().toUpperCase())}/></label>
      <button className="sd-primary" disabled={taken}>Create code</button></form>
    {taken && <p role="alert">That code already exists.</p>}
    {codes.map(c=><div className="sd-line" key={c.code}><strong>{c.code}</strong><span>{c.uses} used · {c.active?'Active':'Inactive'}</span>
      <button onClick={()=>save(codes.map(x=>x===c?{...c,active:!c.active}:x))}>{c.active?'Deactivate':'Activate'}</button></div>)}
  </section>;
}

function BookingTrial({ready,saving}){
  const [link,setLink]=useState(null),[busy,setBusy]=useState(false),[note,setNote]=useState('');
  async function manage(action){
    if(busy||saving)return;
    setBusy(true);setNote('');setLink(null);
    try{
      const result=await shopCall(action);
      if(result.url)setLink(result);
      else setNote('Unused link revoked. Saved requests are unchanged.');
    }catch(e){setNote(e.message)}
    finally{setBusy(false)}
  }
  async function copy(){
    try{await navigator.clipboard.writeText(link.url);setNote('Copied. Open it in a private window.')}
    catch{setNote('Select the link above and copy it manually.')}
  }
  return <details className="sd-panel sd-pad sd-trial">
    <summary>Test a signed-out booking</summary>
    <p>Open a private browser window and paste the link. It shows available times and saves one fictional request for approval. The owner alert stays in the outbox.</p>
    <p>Each link lasts one hour and replaces the last unused link. Keep it private. Use sample details only.</p>
    <div className="sd-flex">
      <button className="sd-primary" disabled={busy||saving||!ready} onClick={()=>manage('issue-trial')}>Create one-use link</button>
      <button disabled={busy||saving} onClick={()=>manage('revoke-trial')}>Revoke unused link</button>
    </div>
    {!ready&&<p>Connect Google Calendar to create a link.</p>}
    {link&&<div className="sd-flex">
      <label>Private link · Expires {when(link.expires)}
        <input type="text" readOnly autoComplete="off" value={link.url} onFocus={e=>e.target.select()}/>
      </label>
      <button onClick={copy}>Copy link</button>
    </div>}
    {note&&<p role="status">{note}</p>}
  </details>;
}

export default function Admin({initial,sample=false}) {
  const [data,setData]=useState(()=>sample?sampleDesk():initial);
  const [inquiry,selectInquiry]=useState('');
  const pathFor=tab=>sample?'/admin?demo=desk':adminPath(tab);
  const sections=[...nav.slice(0,3),'Inquiries',...nav.slice(3).filter(t=>!sample||t!=='Email outbox')];
  const inbox=useInbox(sample?data.inquiries:null);
  const openMail=inbox.items.filter(i=>i.status!=='Closed').length;
  const {rows,codes,billing=[]}=data;
  const hours={...data.hours,busy:data.busy};
  const [page,setPage]=useState(()=>sample?'Overview':Object.keys(pageHash).find(t=>pageHash[t]===location.hash)||'Overview');
  const [filter,setFilter]=useState('All appointments');
  const [query,setQuery]=useState('');
  const [menu,setMenu]=useState(false);
  const [selected,setSelected]=useState(()=>data.rows.find(x=>x.id===location.hash.slice(1))?.id||'');
  const [flash,setFlash]=useState('');
  const [failure,setFailure]=useState(()=>location.search.includes('signin=retry')?'Google authorization was not completed. Check your account and the requested permissions.':'');
  const [saving,setSaving]=useState(false);
  const [tool,setTool]=useState(null);
  const launch=(kind,day='')=>{setFailure('');setFlash('');setTool({kind,day})};
  const remove=params=>run('unblock-time',params);
  const lock=useRef(false);
  async function run(action,params={},close=false){
    if(sample){
      try{
        setFailure('');
        if(action==='read')return true;
        const next=editSample(data,action,params);
        setData(next);
        if(action==='manual')setSelected(next.changed);
        if(close)setSelected('');
        setFlash(({approve:'Time approved',offer:'Alternate time offered',decline:'Request declined','block-time':'Time blocked'})[action]||'Sample updated');
        return true;
      }catch(e){setFailure(e.message);return false}
    }
    if(lock.current)return false;
    lock.current=true;setSaving(true);setFailure('');setFlash('');
    try{
      if(action==='read')inbox.refresh();
      const next=await shopCall(action,{...params,version:data.version});
      if(next.checkoutUrl){location.assign(next.checkoutUrl);return}
      if(action==='logout'){location.replace('/admin');return}
      if(action==='connect'||action==='connect-mail'){location.assign(next.url);return}
      setData(next);
      if(action==='manual')setSelected(next.changed);
      if(close){setSelected('');history.replaceState(null,'',pathFor(page))}
      setFlash(next.description || (action==='read'?'Schedule refreshed.':'Settings saved.'));
      return true;
    }catch(e){
      if(e.status===401){location.replace('/admin');return}
      setFailure(e.message);return false;
    }finally{lock.current=false;setSaving(false)}
  }
  useEffect(()=>{
    if(sample)return;
    const refresh=()=>{
      if(!document.hidden&&!tool&&!selected&&!failure&&page!=='Settings'&&page!=='Waiver codes')run('read');
    };
    const timer=setInterval(refresh,120000);
    document.addEventListener('visibilitychange',refresh);
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',refresh)};
  },[data,page,selected,failure,tool]);
  function visit(tab,scope='All appointments') {
    if(tab==='Inquiries')inbox.refresh();
    history.replaceState(null,'',pathFor(tab));
    setPage(tab);setFilter(scope);setQuery('');setMenu(false);setFlash('');
    window.scrollTo({top:0,behavior:'instant'});
  }
  const open=r=>{setSelected(r.sourceId||r.id);setFailure('');setFlash('')};
  const record=rows.find(r=>r.id===selected);
  const ordered=rows.slice().sort(byTime);
  const pending=ordered.filter(filters['Pending approval']);
  const upcoming=ordered.flatMap(r=>r.booked?[{...r,...r.booked,status:"confirmed"}]:filters.Upcoming(r)?[r]:[]).sort(byTime);
  const matches=ordered.filter(r=>[r.name,vehicle(r),r.email,r.phone,r.ecu,r.service,r.id,r['shop-name'],r['po-number']].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  const scope=page==='Build sheets'?r=>!r.consultation:page==='Calibration files'?r=>r.baseFile||r.files?.length:
    page==='Payments'?r=>!r.consultation&&filters[filter](r):filters[filter];
  const home=page==='Overview';
  const message=id=>{
    selectInquiry(id);visit('Inquiries');
    if(matchMedia('(max-width: 900px)').matches)requestAnimationFrame(()=>document.getElementById('dk-message')?.focus());
  };
  const change=(action,params={},close=false)=>run(action,{...params,id:record.id},close);
  const decide=(action,offer)=>change(action,offer,true);
  return <div className="sd">
    <aside className="sd-side">
      <div className="sd-brand"><img alt="EFItrix" src="/assets/efitrix-logo.png"/><span>Shop dashboard</span>
        <button aria-label="Toggle dashboard menu" aria-expanded={menu} onClick={()=>setMenu(!menu)}><Icon name="menu"/></button></div>
      <nav aria-label="Shop dashboard" className={menu?'expanded':''}>
        {sections.map((tab)=><React.Fragment key={tab}>
          {['Overview','Customers','Payments'].includes(tab)&&<small>{tab==='Overview'?'Workspace':tab==='Customers'?'Records':'Management'}</small>}
          <button aria-current={page===tab?'page':undefined} onClick={()=>visit(tab)}><Icon name={tab}/>{tab}
            {tab==='Inquiries'&&openMail>0&&<b>{openMail}</b>}
            {tab==='Appointments'&&pending.length>0&&<b>{pending.length}</b>}</button>
        </React.Fragment>)}
      </nav>
      <div className="sd-owner"><b>RW</b><div><strong>Ryan Wilson</strong><small>{sample?'Sample workspace':'Shop owner · Private'}</small></div></div>
    </aside>
    <main className="sd-main">
      {sample?<div className="sd-top dk-top"><span><i/>Sample shop</span>
        <small>Fictional data · Reload resets changes · No emails or charges</small>
        <button onClick={()=>location.reload()}>Reset demo</button><a href="/admin">Private sign-in ↗</a>
      </div>:<div className="sd-top"><span><i/>Preview #1</span>
        <small>Private tests · No charges or customer emails</small>
        <button disabled={saving} onClick={()=>run('read')}><Icon name="reset"/>Refresh</button>
        <button disabled={saving} onClick={()=>run('logout')}>Sign out</button>
      </div>}
      <div className="sd-content">
        {!home&&<div className="sd-head"><div><small>GERMANSVILLE, PA &nbsp; / &nbsp; EASTERN TIME</small><h1>{page}</h1></div>
          <span><Icon name="Calendar"/>{stamp(Date.now(),{weekday:'long',month:'long',day:'numeric',year:'numeric'})}</span></div>}
        {!sample&&<div className="sd-retry">
          <span>{data.linked?<><strong>Google Calendar</strong> · {data.error?'Needs attention':'Personal busy times + test calendar'}</>:
            'Connect your primary calendar for busy times and create a separate EFItrix test calendar.'}</span>
          {(!data.linked||data.error||page==='Settings')&&<button className="sd-primary" disabled={saving} onClick={()=>run('connect')}>{data.linked?'Reconnect Google':'Connect Google Calendar'} →</button>}
          {data.linked&&<><a href="/request-tune">New test booking ↗</a><a href="/request-tune?service=Build%20drop-off#tune-details">Build drop-off ↗</a></>}
        </div>}
        {(failure||data.error||data.queued.length>0)&&<div className="sd-message" role="alert">{failure||data.error||'Google update pending.'}<button disabled={saving} onClick={()=>run('read')}>{sample?'Dismiss':'Refresh & retry sync'}</button></div>}
        {saving && <p role="status">Updating schedule…</p>}
        {flash && <div className="sd-message" role="status">{flash}<button onClick={()=>setFlash('')}>Dismiss</button></div>}
        {page!=='Email outbox' && data.mail?.items.some(x=>x.kind!=='approval-copy'&&['unknown','failed','queued'].includes(x.status)&&
          !(x.status==='queued'&&rows.some(r=>r.id===x.id&&r.bookingTrial)))&&<div className="sd-message" role="alert">Check the status of your approval alerts.<button onClick={()=>visit('Email outbox')}>Email outbox →</button></div>}
        {page==='Appointments'&&<QuickActions launch={launch} saving={saving}/>}
        {!sample&&page==='Calendar'&&<BookingTrial ready={data.linked&&!data.error} saving={saving}/>}
        {inbox.failed&&(home||page==='Inquiries')&&<div className="sd-message" role="alert">Couldn’t refresh inquiries. Existing messages may be out of date.<button onClick={inbox.refresh}>Retry inbox</button></div>}
        {home?<Desk {...{ordered,pending,upcoming,open,visit,launch,saving,message,Icon,inbox}}/>:
        page==='Inquiries'?<Inbox inbox={inbox} selected={inquiry} select={selectInquiry} open={open} rows={rows}/>:
        page==='Calendar'?<Calendar launch={launch} saving={saving} remove={remove} rows={rows} hours={hours} open={open}/>:
        page==='Email outbox'?<EmailOutbox mail={data.mail} rows={rows} open={open} run={run} saving={saving}/>:
        page==='Settings'?<Settings launch={launch} saving={saving} remove={remove} hours={hours} save={value=>run('hours',{value})}/>:
        page==='Shop billing'?<ShopBilling accounts={billing} rows={rows} run={run} saving={saving} open={open}/>:
        page==='Waiver codes'?<Codes codes={codes} save={value=>run('codes',{value})}/>:
        <section className="sd-panel">
          {page==='Payments'&&<div className="vt-box">
            <strong>{data.stripe?'Stripe · Test mode':'Payment simulator'}</strong>
            <p>{data.stripe?(data.webhook?'Webhook verification configured.':'Payments update on return or refresh.'):'Stripe test key not connected. No card details or real charges.'}</p>
            <div className="vt-actions">{['All appointments','Awaiting deposit','Shop billing','Needs payment review','Refunded'].map(name=>
              <button key={name} aria-pressed={filter===name} onClick={()=>setFilter(name)}>{name} · {rows.filter(r=>!r.consultation&&filters[name](r)).length}</button>)}</div></div>}
          <header className="sd-tools"><label><Icon name="search"/><input aria-label="Search records" type="search" placeholder="Name, shop, PO, vehicle or ECU" value={query} onChange={e=>setQuery(e.target.value)}/></label>
            {page==='Appointments'&&<select aria-label="Appointment filter" value={filter} onChange={e=>setFilter(e.target.value)}>
              {Object.keys(filters).map(f=><option key={f}>{f}</option>)}</select>}</header>
          {page==='Customers'?<>
            {[...new Set(matches.map(r=>r.email))].map(email=>{
              const r=matches.find(x=>x.email===email);
              const visits=rows.filter(x=>x.email===email).sort((a,b)=>b.start-a.start);
              return <details key={email} className="vt-history"><summary><strong>{r.name}</strong> · {email} · {visits.length} {visits.length===1?'visit':'visits'}</summary>
                {[...new Set(visits.map(vehicle))].map(car=><div key={car}>
                  <h3>{car}</h3>{visits.filter(x=>vehicle(x)===car).map(x=>
                    <button key={x.id} className="sd-line" onClick={()=>open(x)}><strong>{when(x.start)}</strong><span>{x.service}</span><span>{statuses[x.status]} · {x.files?.length||0} files</span><Icon name="arrow"/></button>)}
                </div>)}</details>
            })}{!matches.length&&<Empty>No matching customers.</Empty>}</>:
          <List rows={matches.filter(scope)} open={open} page={page}/>}
        </section>}
      </div>
    </main>
    {tool&&<CalendarTools {...tool} billing={billing} rows={rows} hours={hours} connected={sample||data.linked&&!data.error}
      saving={saving} failure={failure} refresh={()=>run('read')} close={()=>{setTool(null);setFailure('')}}
      save={async(action,args)=>{if(await run(action,args))setTool(null)}}/>}
    {record&&<Record sample={sample} account={billingContact(billing,record)} stripe={data.stripe} key={record.id} r={record} rows={rows} hours={hours} page={page} close={()=>{setSelected('');history.replaceState(null,'',pathFor(page))}} change={change}
      decide={decide} open={open} codes={codes} failure={failure} saving={saving}/>}
  </div>;
}
