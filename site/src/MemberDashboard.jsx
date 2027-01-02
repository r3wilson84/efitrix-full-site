import React,{useEffect,useRef,useState} from 'react';
import BookingPreview from './BookingPreview.jsx';
import {BuildSheet} from './RequestTune.jsx';
import {ShopPhoto} from './ShopGallery.jsx';
import {refreshAccount,savePO} from './account-api.mjs';
import {projectVisits,title,po,visitStatus,payment,canEditPO,actionLabel} from './account-view.mjs';
import {services} from './shop-hours.mjs';
import {stamp,timeLabel,dateLabel} from './shop-demo.mjs';
import {when} from './booking-preview.mjs';
import {currentSigned} from './waiver.mjs';
import './partner-shop.css';

const tabs=['Appointments','Vehicles','Files & logs','Billing'];
const glyphs=['calendar','garage','folder','invoice'];
const filters=['Active','Needs action','History','All visits'];
function VisitLabel({row}){
  return <span className="ps-vehicle"><span><b>{title(row)}</b>
    <small>{row['shop-name']?[row.name,po(row)].filter(Boolean).join(' · '):row.service}</small>
  </span></span>;
}
function VisitRow({row,manage,Icon}){
  return <button className="ps-visit" onClick={()=>manage(row)}>
    <span className="ps-date"><small>{stamp(row.start,{month:'short'})}</small><b>{stamp(row.start,{day:'2-digit'})}</b></span>
    <VisitLabel row={row}/>
    <span className="ps-time">{timeLabel(row.start)} ET<small>{row['shop-name']?row.service:stamp(row.start,{weekday:'short',year:'numeric',month:'short',day:'numeric'})}</small></span>
    <span className={'ps-chip '+(actionLabel(row)?'todo':row.status==='confirmed'?'ready':'')}>{visitStatus(row)}</span>
    <Icon id="arrow"/>
  </button>;
}
function VisitDetails({row,tab,manage,book,save,Icon}){
  const files=row.files||[];
  const sheet=row.sheet||{};
  const equipment=[['Engine',sheet.engine],['ECU',sheet.ecu||row.ecu||sheet['ecu-type']],['Fuel',sheet.fuel],['Transmission',sheet.transmission],['Modifications',sheet.modifications||row.mods]];
  const detail=tab===1?visitStatus(row):tab===2?(files.length===1?'1 file':files.length+' files'):payment(row);
  return <details>
    <summary><VisitLabel row={row}/><span className="ps-label">{dateLabel(row.start)}<small>{stamp(row.start,{year:'numeric'})}</small></span>
      <span className="ps-chip">{detail}</span><Icon id="arrow"/></summary>
    <div className="ps-body">
      <h3>{row.service} · {when(row.start)}</h3>
      {tab===1&&<>
        <dl className="ca-spec">{equipment.filter(([,v])=>v).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        <button className="ps-outline" onClick={()=>book(row)}>Book this vehicle again</button>
      </>}
      {tab===2&&<>
        {row.sheet&&<p>Build sheet submitted</p>}
        {(currentSigned(row)||row.waiver)&&<p>Dyno waiver on file</p>}
        {files.map(file=><div className="ps-history" key={file.id}><strong>{file.name}</strong>
          <small>{file.shop?'EFItrix':'Customer'} · {when(file.at)}</small></div>)}
        {!files.length&&<p>No calibration files or logs have been added.</p>}
      </>}
      {tab===3&&<>
        <p>{payment(row)}</p>
        {canEditPO(row)&&<form className="ps-edit" onSubmit={e=>{e.preventDefault();save(row,new FormData(e.currentTarget).get('po').trim())}}>
          <label>Purchase order<input key={row['po-number']||''} name="po" defaultValue={row['po-number']||''} maxLength={60}/></label>
          <button className="ps-outline">Save PO</button>
        </form>}
      </>}
      <button className="ps-link" onClick={()=>manage(row)}>{tab===2?'View visit & files':'Appointment details'} →</button>
    </div>
  </details>;
}

export default function MemberDashboard({profile,setProfile,signOut,onError,Icon}){
  const [tab,setTab]=useState(0),[filter,setFilter]=useState(0),[query,search]=useState('');
  const [visit,open]=useState(()=>{
    const id=new URLSearchParams(location.search).get('visit');
    return profile.rows.find(row=>row.id===id)||null;
  });
  const [booking,book]=useState(null),[start,setStart]=useState('');
  const [working,busy]=useState(false),[notice,tell]=useState(''),[problem,report]=useState('');
  const root=useRef();
  const {shop,name,email,rows}=profile;
  const {current,past,tasks,all}=projectVisits(rows,query);
  const list=tab===0?[current,tasks,past,all][filter]:all;
  const firstName=name?.trim().split(/\s+/)[0];
  const newRequest=()=>book({});
  useEffect(()=>{
    root.current?.focus({preventScroll:true});
    window.scrollTo({top:0,behavior:'instant'});
  },[visit,booking,start]);
  function clear(){tell('');report('');search('');setFilter(0)}
  async function update(row,number){
    if(working)return;
    if(visit&&new URLSearchParams(location.search).has('visit')){
      history.replaceState(null,'','/customer-portal'+(shop?'?shop=1':''));
    }
    busy(true);tell('');report('');
    try{
      const account=row?await savePO(row,number):await refreshAccount();
      if(!account||account.email!==email||account.shop!==shop){
        onError('This portal session has changed. Reopen the account to continue.');return;
      }
      setProfile(account);
      if(row){tell(title(row)+' · '+(number?'PO '+number+' saved.':'PO removed.'));search('')}
      else{if(start){setTab(0);clear()}tell('Appointments refreshed.')}
    }catch(e){
      if(!row||e.status===401||e.status===403)onError(e.message);
      else report(e.message);
    }finally{busy(false);setStart('');open(null);book(null)}
  }
  if(visit||start)return working?<p className="ca shell" role="status">Refreshing visits…</p>:
    <div className="tune-page"><section className="tune-shell build-head">
      <BookingPreview member={{back:()=>update(),profile,previous:booking?.id?booking:null}}
        visit={visit?.id} service={visit?.service||start} BuildSheet={BuildSheet}/>
    </section></div>;

  const empty=rows.length===0;
  return <div ref={root} tabIndex="-1" className="ca shell ps ca-member">
    <div className="ps-bar">
      <p className="work-label">{shop?'Partner shop':'Customer'} portal</p>
      <div><button disabled={working} onClick={()=>update()}>Refresh</button>
        <button disabled={working} onClick={signOut}>Sign out ↗</button></div>
    </div>
    {booking?<section className="ps-card ca-select">
      <button className="ps-link" onClick={()=>book(null)}>← Back to dashboard</button>
      <h1>{booking.id?title(booking):'New appointment'}</h1>
      <p>{booking.id?'Review the details from this visit and make any updates. Complete fresh vehicle checks for each tune.':'Choose a service to see available times.'}</p>
      <form onSubmit={e=>{e.preventDefault();setStart(new FormData(e.currentTarget).get('service'))}}>
        <label>Service<select name="service" required defaultValue={booking.service||''}>
          <option value="">Select a service</option>{services.map(service=><option key={service}>{service}</option>)}
        </select></label>
        <button className="ca-btn">Choose a time <Icon id="arrow"/></button>
      </form>
      <p className="ca-fine">Private preview · Requests are saved. Use fictional details and sample files only.</p>
    </section>:<>
      <header className="ps-hero">
        <div className="ps-photo" aria-hidden="true"><ShopPhoto id={shop?'itb-throttles':'itb-stacks'} first/></div>
        <div>{shop?<><h1>{shop}</h1><p className="ps-credit">Approved shop billing · No tuning deposit</p>
          <p className="ps-parts">Made-to-order parts require a separate deposit.</p></>:
          <><h1>{firstName?<>Welcome, <em>{firstName}.</em></>:'Your appointments'}</h1><p className="ps-parts">{email}</p></>}
        </div>
        <button className="ca-btn" disabled={working} onClick={newRequest}><Icon id="plus"/>{shop?'Schedule a vehicle':'Book a visit'}</button>
      </header>
      <p className="ca-fine ps-preview">Private preview · Saved appointments · Use fictional details and sample files only.</p>
      <nav className="ca-tabs" aria-label={shop?'Partner dashboard':'Customer dashboard'}>
        {tabs.map((label,i)=><button key={label} aria-current={tab===i?'page':undefined} onClick={()=>{clear();setTab(i)}}>
          <Icon id={glyphs[i]}/>{shop&&i===3?'Billing & POs':label}
        </button>)}
      </nav>
      {problem&&<p role="alert" className="ps-empty">{problem}</p>}
      {(notice||working)&&<p role="status" className="ps-notice">{working?'Updating…':notice}</p>}
      <fieldset className={tab===0?'ps-columns':''} disabled={working}>
        <section className="ps-card">
          <div className="ps-title"><h2>{[shop?'Shop schedule':'Your visits','Saved setups','Files & logs',shop?'Billing & purchase orders':'Deposits'][tab]}</h2>
            {!empty&&<label className="ps-search"><input type="search" aria-label="Search visits" placeholder={shop?'Vehicle, name or PO':'Vehicle or service'} value={query} onChange={e=>search(e.target.value)}/></label>}
          </div>
          {tab===1&&<p>Each setup belongs to a specific appointment. Check the date when choosing a vehicle to book again.</p>}
          {tab===2&&<p>Open an appointment for build sheets, waiver copies and file downloads.</p>}
          {tab===3&&<p>{shop?'Open an active visit to update its PO. Contact EFItrix for a final invoice.':'Deposits count toward the final invoice. This preview uses test payments only.'}</p>}
          {!tab&&!empty&&<div className="ps-filters">{filters.map((label,i)=><button key={label} aria-pressed={filter===i} onClick={()=>setFilter(i)}>{label}</button>)}</div>}
          {!list.length?<p className="ps-empty">{empty?'No saved visits yet. Use the booking button above to request your first appointment.':
            query?<>No matching visits. <button className="ps-link" onClick={clear}>Clear filters</button></>:
            ['No active appointments.','Nothing needs your attention.','No past appointments.'][filter]}</p>:
            list.map(row=>tab===0?<VisitRow key={row.id} row={row} manage={open} Icon={Icon}/>:
              <VisitDetails key={tab+row.id} row={row} tab={tab} manage={open} book={book} save={update} Icon={Icon}/>)}
        </section>
        {!tab&&<aside>
          <section className="ps-card ps-tasks">
            <h2>Needs your attention <span className="ps-count">{tasks.length}</span></h2>
            {!tasks.length&&<p>{query?'No matching tasks.':'You’re caught up.'}</p>}
            {tasks.map(row=><button key={row.id} onClick={()=>open(row)}><span>
              <strong>{actionLabel(row)}</strong><b>{title(row)}</b>
              <small>{row.holdUntil?'Respond by '+when(row.holdUntil):when(row.start)}</small>
            </span><Icon id="arrow"/></button>)}
          </section>
          <section className="ps-card">
            <h2>Quick links</h2>
            <a className="ca-row" href="/tuning-prep">Tuning prep checklist <Icon id="arrow"/></a>
            <a className="ca-row" href="/contact">Contact EFItrix <Icon id="arrow"/></a>
          </section>
        </aside>}
      </fieldset>
    </>}
  </div>;
}
