import React,{useEffect,useRef,useState} from 'react';
import {statuses,vehicle,needsFile,needsSheet,needsChecks,timeLabel,dateLabel,filters,stamp} from './shop-demo.mjs';
import {needsDynoWaiver} from './shop-hours.mjs';
import {currentDemo,currentSigned} from './waiver.mjs';
import {shopCall} from './shop-api.mjs';
import {inquiryMatch} from './desk-demo.mjs';
import {dueAt,when} from './booking-preview.mjs';
import {shopDate} from './scheduling.mjs';
import './desk.css';

function todo(r){
  if(filters['Needs payment review'](r))return 'Review deposit';
  if(r.status==='approved')return 'Deposit due'+(r.holdUntil?' · '+dateLabel(r.holdUntil)+' at '+timeLabel(r.holdUntil):'');
  if(r.status==='offered')return 'Waiting for time confirmation';
  if(r.status!=='confirmed')return '';
  if(needsFile(r))return r.received?'Prepare startup file':'Waiting for ECU file';
  if(needsSheet(r))return 'Build sheet due · '+dateLabel(dueAt(r.start));
  if(needsChecks(r))return 'Readiness checks due';
  if(needsDynoWaiver(r.service)&&!r.waiver&&!currentDemo(r)&&!currentSigned(r))return 'Waiver needed';
  return '';
}

function MessageRow({item,onClick}){
  return <button className="dk-item dk-mail" aria-current={item.selected?'true':undefined} onClick={onClick}>
    <span className="dk-tag" data-tone={item.type}>{item.type}</span>
    <span><strong>{item.subject}</strong><small>{item.name} · {item.context}</small></span>
    <span className="dk-end"><small>{shopDate(new Date(item.at))===shopDate()?timeLabel(item.at):stamp(item.at)}</small>{item.status}</span>
  </button>;
}

export function useInbox(example){
  const [mail,setMail]=useState(()=>({items:example||[],loading:!example}));
  const [drafts,setDrafts]=useState({});
  const [busy,setBusy]=useState(false);
  const [notice,tell]=useState('');
  const [problem,warn]=useState('');
  const serial=useRef(0),lock=useRef(false);
  async function refresh(){
    if(example||lock.current)return;
    const id=++serial.current;
    try{
      const result=await shopCall('inbox');
      if(id===serial.current)setMail(result);
    }catch(e){
      if(e.status===401){location.replace('/admin');return}
      if(id===serial.current)setMail(m=>({...m,loading:false,failed:true}));
    }
  }
  useEffect(()=>{refresh();return ()=>{serial.current++}},[]);
  function type(item,value){
    tell('');warn('');
    setDrafts(d=>({...d,[item.id]:{value,revision:d[item.id]?.revision??item.revision}}));
  }
  function reset(id){
    setDrafts(d=>{const next={...d};delete next[id];return next});
    tell('');warn('');
  }
  async function save(item,status=item.status){
    if(lock.current)return;
    const {id}=item;
    const draft=drafts[id]?.value??item.draft;
    const revision=drafts[id]?.revision??item.revision;
    const args={id,status,draft,revision};
    lock.current=true;serial.current++;setBusy(true);tell('');warn('');
    try{
      const updated=example?{...item,...args}:(await shopCall('edit-inquiry',args)).item;
      setMail(m=>({...m,items:m.items.map(i=>i.id===id?updated:i)}));
      reset(id);
      tell((example?'Sample updated':'Saved')+' · '+item.name+' · '+status+'. No reply sent.');
    }catch(e){
      if(e.status===401){location.replace('/admin');return}
      warn(e.message);
    }finally{lock.current=false;setBusy(false)}
  }
  return {...mail,refresh,type,save,reset,drafts,busy,notice,problem,sample:!!example};
}

export function Inbox({inbox,selected,select,open,rows}){
  const {items,more,drafts,type,save,reset,notice,problem,sample,busy,loading,failed}=inbox;
  const [query,search]=useState(''),[scope,setScope]=useState('Open');
  const visible=items.filter(i=>(scope==='All'||(scope==='Open'?i.status!=='Closed':i.status===scope))&&
    [i.name,i.email,i.type,i.subject,i.context,i.body].join(' ').toLowerCase().includes(query.toLowerCase().trim()));
  const item=visible.find(i=>i.id===selected)||visible[0];
  const match=inquiryMatch(item,rows);
  const edit=drafts[item?.id];
  const stale=edit && edit.revision!==item.revision;
  const draft=edit?.value??item?.draft;
  const empty=loading?'Loading inquiries…':failed?'Inbox unavailable. Refresh to retry.':
    items.length?'No matching inquiries.':'New quotes, visit changes and fuel requests will appear here.';
  return <>
   {!sample&&<p className="dk-intro">New website requests · Verify the sender before making changes. Check your email for original submissions.{more&&' Showing up to 200 inquiries, open first.'}</p>}
   {notice&&<p className="sd-message" role="status">{notice}</p>}
   {problem&&<p className="sd-message" role="alert">{problem}</p>}
   <div className="dk-inbox">
    <section className="sd-panel">
      <header><input type="search" placeholder="Name, fuel, vehicle or PO" aria-label="Search inquiries" value={query} onChange={e=>search(e.target.value)}/>
        <select aria-label="Inquiry status" value={scope} onChange={e=>setScope(e.target.value)}>
          {['Open','New','In progress','Closed','All'].map(s=><option key={s}>{s}</option>)}</select></header>
      {visible.map(i=><MessageRow key={i.id} item={{...i,selected:i===item}} onClick={()=>{select(i.id);if(matchMedia('(max-width: 900px)').matches)requestAnimationFrame(()=>document.getElementById('dk-message')?.focus())}}/>)}
      {!visible.length&&<p className="sd-empty">{empty}</p>}
    </section>
    <section className="sd-panel dk-message" id="dk-message" tabIndex="-1">
      {!item?<p>Choose an inquiry to review the request and draft a reply.</p>:<>
        <small>{item.type} · {sample?item.id:'Unverified'} · {when(item.at)}</small><h2>{item.subject}</h2>
        <strong>{item.name}</strong><small>{item.email}</small>
        <p>{item.context}</p><blockquote>{item.body}</blockquote>
        {match&&<button onClick={()=>open(match)}>Review {sample?'appointment':'possible match'} →</button>}
        <label>Reply draft<textarea key={item.id} rows={4} maxLength={3000} value={draft} disabled={busy} placeholder="Write a reply…" onChange={e=>type(item,e.target.value)}/></label>
        <small>{sample?'Sample only · Drafts stay in this tab until reload.':'Private draft · Save here or change status to keep edits.'} Nothing is sent.</small>
        {stale&&<p role="alert">This draft changed elsewhere. Copy your text before loading the latest version.</p>}
        <div className="sd-flex">
          {edit&&<button disabled={busy} onClick={()=>reset(item.id)}>{stale?'Load latest draft':'Discard edits'}</button>}
          <button disabled={busy||stale||draft===item.draft} onClick={()=>save(item,item.status)}>Save draft</button>
          {item.status==='New'&&<button disabled={busy||stale} onClick={()=>save(item,'In progress')}>Mark in progress</button>}
          <button className="sd-primary" disabled={busy||stale} onClick={()=>save(item,item.status==='Closed'?'New':'Closed')}>{item.status==='Closed'?'Reopen':'Close inquiry'}</button>
          <span role="status">{item.status}</span></div>
      </>}
    </section>
  </div></>;
}

export default function Desk({ordered,pending,upcoming,open,visit,launch,saving,inbox,message,Icon}){
  const today=shopDate();
  const now=Date.now();
  const next=upcoming.filter(r=>r.start+(r.duration||0)*3600000>now);
  const todayRows=upcoming.filter(r=>r.day===today);
  const [agenda,setAgenda]=useState('Next up');
  const [queue,setQueue]=useState('Approvals');
  const openMail=inbox.items.filter(i=>i.status!=='Closed');
  const follow=ordered.filter(todo);
  const list=agenda==='Today'?todayRows:next.slice(0,5);
  const stats=[
    ['Pending approval','clock',pending.length,()=>visit('Appointments','Pending approval')],
    ['Missing sheets','Build sheets',ordered.filter(needsSheet).length,()=>visit('Appointments','Missing sheets')],
    ['Startup files','Calibration files',ordered.filter(needsFile).length,()=>visit('Appointments','Startup files')],
    ['Deposits due','Payments',ordered.filter(filters['Awaiting deposit']).length,()=>visit('Payments','Awaiting deposit')]
  ];
  const [lookup,search]=useState('');
  const matches=ordered.filter(r=>[r.name,vehicle(r),r.email,r.phone,r['po-number'],r['shop-name'],r.ecu,r.service].join(' ').toLowerCase().includes(lookup.toLowerCase().trim()));
  return <div className="dk">
    <div className="dk-hero">
      <div><small>{stamp(now,{weekday:'long',month:'long',day:'numeric'})} · Eastern time</small>
        <h1>Shop <em>overview</em></h1></div>
      <div className="dk-buttons">
        <button disabled={saving} onClick={()=>launch('block')}><Icon name="Calendar"/>Block time</button>
        <button className="sd-primary" disabled={saving} onClick={()=>launch('manual')}>＋ Add appointment</button>
      </div>
    </div>
    <div className="dk-counts">{stats.map(([name,icon,n,go])=><button key={name} onClick={go}>
      <Icon name={icon}/><span>{name}</span><b>{n}</b></button>)}</div>
    <div className="dk-columns">
      <section className="sd-panel dk-queue">
        <header><h2>Work queue</h2><label><Icon name="search"/><input type="search" value={lookup} onChange={e=>search(e.target.value)} aria-label="Search all appointments" placeholder="Name, vehicle or PO"/></label></header>
        <div className="dk-tabs">{[['Approvals',pending.length],['Follow-up',follow.length],['Inquiries',inbox.loading?'…':inbox.failed?'!':openMail.length]].map(([k,n])=>
          <button key={k} aria-current={!lookup&&queue===k?'page':undefined} onClick={()=>{search('');setQueue(k)}}>{k} <b>{n}</b></button>)}</div>
        {lookup&&<p className="dk-caption">All appointments · {matches.length} matches</p>}
        {!lookup&&queue==='Inquiries'?<>
          {openMail.map(i=><MessageRow key={i.id} item={i} onClick={()=>message(i.id)}/>)}
          {!openMail.length&&<p className="sd-empty">{inbox.loading?'Loading inquiries…':inbox.failed?'Inbox unavailable. Refresh to retry.':'No open inquiries.'}</p>}
        </>:<Queue rows={lookup?matches:queue==='Approvals'?pending:follow} open={open} search={!!lookup} follow={queue==='Follow-up'} Icon={Icon}/>}
        <button className="dk-link" onClick={()=>visit(!lookup&&queue==='Inquiries'?'Inquiries':'Appointments')}>{!lookup&&queue==='Inquiries'?'Open inbox':'All appointments'} →</button>
      </section>
      <section className="sd-panel dk-agenda">
        <header><h2>Shop schedule</h2><button onClick={()=>visit('Calendar')}>Calendar →</button></header>
        <div className="dk-tabs">{['Next up','Today'].map(t=><button key={t} onClick={()=>setAgenda(t)} aria-current={agenda===t?'page':undefined}>{t}{t==='Today'&&<b>{todayRows.length}</b>}</button>)}</div>
        {list.map(r=><button className="dk-item" key={r.id} onClick={()=>open(r)}>
          <span className="dk-date">{stamp(r.start,{month:'short'})}<b>{stamp(r.start,{day:'2-digit'})}</b></span>
          <span><strong>{timeLabel(r.start)} · {r.service}</strong><small>{r.name} · {r.model}</small>
            <small className={todo(r)?'sd-warm':'dk-good'}>{todo(r)||'Confirmed'}</small></span>
        </button>)}
        {!list.length&&<p className="sd-empty">{agenda==='Today'?'No confirmed visits today.':'No upcoming visits.'}</p>}
      </section>
    </div>
  </div>;
}

function Queue({rows,open,follow,search,Icon}){
  if(!rows.length)return <p className="sd-empty">{search?'No matching appointments.':follow?'No outstanding follow-ups.':'All requests reviewed.'}</p>;
  return rows.map(r=><button key={r.id} className="dk-item dk-job" onClick={()=>open(r)}>
    <span className="dk-person" aria-hidden="true">{r.name.trim().split(/\s+/).map(n=>n[0]).slice(0,2).join('')}</span>
    <span><strong>{vehicle(r)||r.name}</strong><small>{r.name} · {r.service}</small>
      {r['shop-name']&&<small>{r['shop-name']}{r['po-number']&&' · PO '+r['po-number']}</small>}
      {search||follow?<small className="sd-warm">{search?statuses[r.status]:todo(r)}</small>:r.baseFile&&<small className="sd-warm">Startup file · {r.received?'Source received':'Source needed'}</small>}
    </span>
    <span className="dk-end"><strong>{dateLabel(r.start)}</strong><small>{timeLabel(r.start)}</small></span>
    <Icon name="arrow"/>
  </button>);
}
