import React,{useEffect,useMemo,useRef,useState} from 'react';
import PolicyCheck from './PolicyCheck.jsx';
import {ShopPhoto} from './ShopGallery.jsx';
import {BuildSheet} from './RequestTune.jsx';
import BookingPreview from './BookingPreview.jsx';
import {dateLabel,timeLabel,stamp} from './shop-demo.mjs';
import {dueAt,firstDay,when,slotStart,needsSheetNow} from './booking-preview.mjs';
import {durationFor,sessionLength,startLabel} from './shop-hours.mjs';
import {formatDate} from './Preference.jsx';
import {shop,services,title,ref,active,matches,vehicleList,money,partnerRows,job,fileRows,openings,requestRow} from './partner-demo.mjs';
import './partner-shop.css';

const icons={
  calendar:'M3 6h18v15H3zM7 3v5m10-5v5M3 11h18M8 15h2m4 0h2m-8 3h2',
  car:'M4 10l2-5h12l2 5M3 11l2-1h14l2 1v7H3zM5 18v2m14-2v2M6 14h2m8 0h2',
  file:'M2 5h8l2 3h10v12H2zM2 11h20',
  bill:'M5 3h14v18l-4-2-3 2-3-2-4 2zM9 8h6M9 12h4',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  right:'m9 6 6 6-6 6',plus:'M4 12h16M12 4v16',
  yes:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12l3 3 7-7'
};
function Icon({name}){
  return <svg width="19" height="19" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={icons[name]}/></svg>;
}
function ShopTerms(){
  return <div>
    <p className="ps-credit"><Icon name="yes"/> <span>Approved shop billing <span className="ps-dot">·</span> <span className="ps-deposit">No tuning deposit</span></span></p>
    <p className="ps-parts">Custom parts require a deposit because they’re made to order.</p>
  </div>;
}
const tabs=[['Appointments','calendar'],['Vehicles','car'],['Files & logs','file'],['Billing & POs','bill']];
const appointments=tabs[0][0],billing=tabs[3][0];
function Vehicle({r}){
  return <span className="ps-vehicle"><ShopPhoto id={r.photo}/><span><b>{title(r)}</b><small>{r.owner} · {ref(r)}</small></span></span>;
}
function Badge({r}){
  const [label,tone]=job(r);
  return <span className={'ps-chip '+tone}>{label}</span>;
}
function Slots({rows,car,submit,close}){
  const [id,choose]=useState(car?.vehicle||''),[service,set]=useState(services[0]);
  const [date,select]=useState(''),[hour,pick]=useState(''),[error,report]=useState('');
  const cars=vehicleList(rows),saved=cars.find(r=>r.vehicle===id);
  const days=useMemo(()=>{
    const result=[],first=firstDay(service);
    for(let n=0;n<35&&result.length<12;n++){
      const day=new Date(Date.parse(first+'T12:00:00Z')+86400000*n).toISOString().slice(0,10);
      const times=openings(rows,day,service).filter(h=>!needsSheetNow(service,slotStart(day,h)));
      if(times.length)result.push({day,times});
    }
    return result;
  },[rows,service]);
  const day=days.find(x=>x.day===date)||days[0];
  function send(e){
    e.preventDefault();
    const fields=Object.fromEntries(new FormData(e.currentTarget));
    const vehicle={...saved,...fields};
    delete vehicle.policyVersion;
    if(!['owner','year','make','model'].every(k=>vehicle[k]?.trim()))return report('Enter the customer, year, make and model.');
    try{submit(requestRow(rows,vehicle,service,day.day,Number(hour),fields.po))}
    catch(err){report(err.message)}
  }
  return <section className="ps-card ps-book">
    <button className="ps-link" onClick={close}>← Back to shop</button>
    <h2>Schedule a vehicle</h2>
    <p>Use fictional details. This sample request stays on this page.</p>
    <form onSubmit={send} autoComplete="off">
      <fieldset><legend>Customer vehicle</legend>
        <label>Vehicle<select value={id} onChange={e=>{choose(e.target.value);report('')}}>
          <option value="">Add a new vehicle or equipment</option>
          {cars.map(r=><option key={r.vehicle} value={r.vehicle}>{title(r)} · {r.owner}</option>)}
        </select></label>
        {saved?<Vehicle r={saved}/>:<>
          <label>Customer or company<input required name="owner" maxLength="60"/></label>
          <div className="ps-split"><label>Year<input required name="year" inputMode="numeric" pattern="[0-9]{4}" maxLength="4"/></label>
            <label>Make<input name="make" required maxLength="35"/></label></div>
          <label>Model<input required name="model" maxLength="55"/></label>
        </>}
        <label>Purchase order (optional)<input name="po" placeholder="e.g. CR-4827" maxLength="40"/></label>
        <label>Setup and changes<textarea key={id} name="mods" rows="2" maxLength="500" defaultValue={saved?.mods}/></label>
      </fieldset>
      <fieldset><legend>Appointment request</legend>
        <label>Service<select value={service} onChange={e=>{set(e.target.value);select('');pick('')}}>{services.map(s=><option key={s}>{s}</option>)}</select></label>
        <label>Preferred date<select value={day.day} onChange={e=>{select(e.target.value);pick('')}}>{days.map(d=><option key={d.day} value={d.day}>{formatDate(d.day)}</option>)}</select></label>
        <label>Start time · Eastern<select required value={hour} onChange={e=>pick(e.target.value)}><option value="">Choose a time</option>
          {day.times.map(t=><option key={t} value={t}>{startLabel(t)}</option>)}</select></label>
        <p>{sessionLength(durationFor(service))} · Sample availability. For tuning within 48 hours, <a className="inline-action" href="/request-tune">use the full request form</a> to include your build sheet.</p>
        <ShopTerms/>
        {error&&<p role="alert">{error}</p>}
        <PolicyCheck/>
        <button className="ca-btn">Create sample request <Icon name="right"/></button>
      </fieldset>
    </form>
  </section>;
}
function Order({r,update,open}){
  const invoice=r.invoice;
  const [saved,notify]=useState(false);
  return <details><summary><Vehicle r={r}/><span className="ps-label">{invoice?.number||r.id}<small>{dateLabel(r.start)}</small></span>
    <span className={'ps-chip '+(invoice?.paid?'ready':invoice?'todo':'')}>{invoice?(invoice.paid?'Paid':'Open')+' · '+money(invoice.total):active(r)?'On account':'Closed'}</span><Icon name="right"/></summary>
    <div className="ps-body"><b>{r.service} · {when(r.start)}</b>
      {invoice?<p>Invoice total {money(invoice.total)} · Balance due {money(invoice.paid?0:invoice.total)}</p>
      :active(r)?<><p>This appointment is billed to your shop.</p>
        <form className="ps-edit" onSubmit={e=>{e.preventDefault();const value=new FormData(e.currentTarget).get('po').trim();update({...r,'po-number':value});notify(true)}}>
          <label>Purchase order<input name="po" defaultValue={r['po-number']} onChange={()=>notify(false)} maxLength="40"/></label>
          <button className="ps-outline">Save PO</button>
          {saved&&<small role="status">Updated for this demo.</small>}
        </form><button className="ps-link" onClick={()=>open(r)}>Manage appointment →</button></>:<p>There is no invoice for this visit.</p>}
    </div></details>;
}
function Files({r,open}){
  const files=fileRows(r);
  return <details><summary><Vehicle r={r}/><span className="ps-label">{dateLabel(r.start)}<small>{r.service}</small></span>
    <span>{files.length} {files.length===1?'file':'files'}</span><Icon name="right"/></summary>
    <div className="ps-body">
      {files.map(([name,body])=><div className="ps-file" key={name}><h3>{name}</h3>
        {typeof body==='string'?<p>{body}</p>:<dl className="ca-spec">{body.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
      </div>)}
      {!files.length&&<p>No files attached yet.</p>}
      {active(r)&&<button className="ps-link" onClick={()=>open(r)}>Manage visit &amp; files →</button>}
    </div></details>;
}
function Vehicles({cars,rows,book,open}){
  return cars.map(car=><details key={car.vehicle}><summary><Vehicle r={car}/><span className="ps-label">{car.engine||car.make}<small>{car.ecu}</small></span><Badge r={car}/><Icon name="right"/></summary>
    <div className="ps-body"><h3>{car.owner}</h3><p>{[car.engine,car.ecu,car.fuel,car.mods].filter(Boolean).join(' · ')}</p>
      {rows.filter(r=>r.vehicle===car.vehicle).sort((a,b)=>b.start-a.start).map(r=><div key={r.id} className="ps-history">
        <span>{when(r.start)} · {r.service}<small>{ref(r)} · {r.id}</small></span>
        <button className="ps-link" onClick={()=>open(r)}>{active(r)?'Manage visit':'Visit details'} →</button>
      </div>)}
      <button className="ps-outline" onClick={()=>book(car)}>Schedule this vehicle</button>
    </div></details>);
}
const deadline=r=>r.status==='offered'?'Respond by '+when(r.holdUntil):!r.sheet?'Due '+when(dueAt(r.start)):r.baseFile?'Needed for startup':'Before your dyno visit';
export default function PartnerShop(){
  const [rows,setRows]=useState(()=>partnerRows()),[page,setPage]=useState(appointments),[view,setView]=useState(''),[query,search]=useState('');
  const [record,show]=useState(null),[booking,book]=useState(null),[notice,tell]=useState('');
  const root=useRef();
  useEffect(()=>{if(root.current){root.current.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'})}},[page,record?.id,booking]);
  const current=rows.filter(active).sort((a,b)=>a.start-b.start);
  const tasks=current.filter(r=>job(r)[1]==='todo').sort((a,b)=>Number(b.status==='offered')-Number(a.status==='offered'));
  const due=rows.filter(r=>r.invoice&&!r.invoice.paid),balance=money(due.reduce((sum,r)=>sum+r.invoice.total,0));
  function update(row){setRows(all=>all.map(r=>r.id===row.id?row:r));show(old=>old?row:null)}
  function tab(name,filter=''){setPage(name);setView(filter);search('');tell('');book(null)}
  if(record)return <div className="tune-page"><section className="tune-shell build-head">
    <BookingPreview demo service={record.service} BuildSheet={BuildSheet} account={{record,update,back:()=>show(null),slots:(day,service)=>openings(rows,day,service)}}/>
  </section></div>;
  const overview=page===appointments,vehicles=page==='Vehicles',invoices=page===billing;
  const list=overview?current:vehicles?vehicleList(rows):invoices?[...due,...current,...rows.filter(r=>r.invoice?.paid)]:rows;
  const filters=overview?['Upcoming','Needs action','Waiting','Ready']:invoices?['All','Open','Paid','On account']:[];
  const visible=list.filter(r=>matches(r,query)&&(!view||view==='All'||view==='Upcoming'||
    (overview?job(r)[1]===({'Needs action':'todo',Waiting:'wait',Ready:'ready'})[view]:view==='Open'?due.includes(r):view==='Paid'?r.invoice?.paid:active(r))));
  const schedule=()=>book({});
  return <div ref={root} className="ca shell ps" tabIndex="-1">
    <div className="ps-bar"><p className="work-label">Partner shop portal</p><div><button onClick={()=>{setRows(partnerRows());tab(appointments);tell('Sample shop reset.')}}>Reset demo</button><a href="/customer-portal?shop=1">Sign out ↗</a></div></div>
    {booking?<Slots car={booking} rows={rows} close={()=>book(null)} submit={r=>{
      setRows(all=>[r,...all]);tab(appointments);tell(title(r)+' · '+ref(r)+' · Pending approval. No calendar change or email was sent.');
    }}/>:<>
      <header className="ps-hero">
        <div className="ps-photo" aria-hidden="true"><ShopPhoto id="itb-throttles" first/></div>
        <div><h1>{shop.split(' ')[0]} <em>{shop.split(' ').slice(1).join(' ')}</em></h1><ShopTerms/></div>
        <button className="ca-btn" onClick={schedule}><Icon name="plus"/>Schedule a vehicle</button>
      </header>
      <p className="ca-fine ps-preview">Sample shop · Fictional customers, invoices and appointments. Changes reset on reload.</p>
      <nav className="ca-tabs" aria-label="Partner dashboard">{tabs.map(([name,id])=><button key={id} aria-current={page===name?'page':undefined} onClick={()=>tab(name)}>
        <Icon name={id}/>{name}{name==='Vehicles'&&<span className="ps-count">{vehicleList(rows).length}</span>}</button>)}</nav>
      {notice&&<p className="ps-notice" role="status">{notice}</p>}
      <div className={overview?'ps-columns':''}>
        <section className="ps-card">
          <div className="ps-title"><h2>{overview?'Shop schedule':vehicles?'Customer vehicles':invoices?'Billing & purchase orders':'Files & logs'}</h2>
            <label className="ps-search"><Icon name="search"/><input type="search" aria-label="Search vehicles, customers or PO" placeholder="Vehicle, customer or PO" value={query} onChange={e=>search(e.target.value)}/></label>
          </div>
          {invoices&&<p>{due.length} open invoices · <strong>{balance} outstanding</strong>. Expand an upcoming appointment to edit its PO.</p>}
          {page==='Files & logs'&&<p>Open a visit to review the build sheet and sample file notes. Calibration downloads are disabled in this demo.</p>}
          {vehicles&&<p>Select a vehicle to see its setup and visit history or schedule another session.</p>}
          {filters.length>0&&<div className="ps-filters">{filters.map(f=><button key={f} aria-pressed={(view||filters[0])===f} onClick={()=>setView(f)}>{f}</button>)}</div>}
          {!visible.length&&<p className="ps-empty">No matches. <button className="ps-link" onClick={()=>tab(page)}>Clear filters</button></p>}
          {overview?visible.map(r=><button key={r.id} className="ps-visit" onClick={()=>show(r)}>
            <span className="ps-date"><small>{stamp(r.start,{month:'short'})}</small><b>{stamp(r.start,{day:'2-digit'})}</b></span>
            <Vehicle r={r}/><span className="ps-time">{timeLabel(r.start)} ET<small>{r.service}</small></span>
            <Badge r={r}/><Icon name="right"/>
          </button>):vehicles?<Vehicles cars={visible} rows={rows} book={book} open={show}/>:visible.map(r=>invoices?<Order key={r.id} r={r} update={update} open={show}/>:<Files key={r.id} r={r} open={show}/>)}
        </section>
        {overview&&<aside>
          <section className="ps-card ps-tasks">
            <h2>Needs your attention <span className="ps-count">{tasks.length}</span></h2>
            {tasks.length===0&&<p>You’re caught up. Check the schedule for approval updates.</p>}
            {tasks.map(r=><button key={r.id} onClick={()=>show(r)}><span><strong>{job(r)[0]}</strong><b>{r.model} · {ref(r)}</b><small>{deadline(r)}</small></span><Icon name="right"/></button>)}
          </section>
          <section className="ps-card ps-balance">
            <p className="ca-tag">Open balance</p><h2>{balance}</h2><p>{due.length} unpaid invoices · {shop}</p>
            <button className="ps-link" onClick={()=>tab(billing,'Open')}>Review open invoices →</button>
          </section>
        </aside>}
      </div>
    </>}
  </div>;
}
