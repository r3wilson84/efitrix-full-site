import React,{useState,useMemo,useEffect,useRef} from 'react';
import PolicyCheck from './PolicyCheck.jsx';
import {ShopPhoto} from './ShopGallery.jsx';
import {BuildSheet} from './RequestTune.jsx';
import BookingPreview from './BookingPreview.jsx';
import {sampleVisit,nextStep,checklist} from './customer-portal.mjs';
import {garage,history,bookingServices,visitOptions} from './account-demo.mjs';
import {dateLabel,timeLabel} from './shop-demo.mjs';
import {startLabel,sessionLength,durationFor} from './shop-hours.mjs';
import {formatDate} from './Preference.jsx';
import {when,slotStart,needsSheetNow} from './booking-preview.mjs';
import {canIssue,issueAccount,sendAccount,openAccount,closeAccount} from './account-api.mjs';
import './customer-account.css';

const line={
  arrow:'M3 12h17m-6-6 6 6-6 6',
  email:'M2 5h20v14H2zM2 6l10 7 10-7',
  calendar:'M3 6h18v15H3zM7 3v5m10-5v5M3 11h18M8 15h2m4 0h2m-8 3h2',
  garage:'M2 20V8l10-5 10 5v12M6 20V10h12v10M6 14h12M6 18h12',
  folder:'M2 5h8l2 3h10v12H2zM2 11h20',
  invoice:'M5 3h14v18l-4-2-3 2-3-2-4 2zM9 8h6M9 12h4',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  plus:'M4 12h16M12 4v16',down:'m6 9 6 6 6-6',out:'M10 4H3v16h7M9 12h12m-5-5 5 5-5 5'
};
function Icon({id}){
  return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={line[id]}/></svg>;
}
const PartnerShop=React.lazy(()=>import('./PartnerShop.jsx'));
const MemberDashboard=React.lazy(()=>import('./MemberDashboard.jsx'));
function PrivateAccess({partner}){
  const [working,setWorking]=useState(false),[error,setError]=useState(''),[result,setResult]=useState(null);
  async function submit(event){
    event.preventDefault();
    if(working)return;
    const fields=new FormData(event.currentTarget);
    const email=fields.get('email').trim(),shop=partner?fields.get('shop').trim():'';
    const mail=event.nativeEvent.submitter?.value==='mail';
    setWorking(true);setError('');
    try{
      if(mail){
        await sendAccount(email,shop);
        setResult({mail:true});
      }else{
        const link=await issueAccount(email,shop);
        setResult(link);
      }
    }catch(e){setError(e.message)}
    finally{setWorking(false)}
  }
  return <div className="ca-private">
    <p className="ca-tag">Owner access · Preview #1</p>
    <h2>{result?'Your test link':'Open a private portal'}</h2>
    {result?<section className="ca-mail" role="status">
      {result.mail?<p>Check the EFItrix inbox for your one-time sign-in link. It expires in 15 minutes.</p>:<>
        <p>This private link works once and expires {when(result.expires)}. Keep it in your test account.</p>
        <a href={result.url} className="ca-btn" rel="noreferrer" target="_blank">Open {partner?'shop':'customer'} portal ↗</a>
      </>}
      <button className="ca-text" onClick={()=>setResult(null)}>Create another link</button>
    </section>:<>
      <p>{partner?'Use the shop name and email you approved for billing.':'Use the email from a saved test visit or start with a fictional address.'}</p>
      <form onSubmit={submit} autoComplete="off">
        {partner&&<label>Approved shop name<input name="shop" required pattern=".*\S.*" maxLength={120}/></label>}
        <label>Booking email<input name="email" type="email" maxLength={180} required placeholder={partner?'shop@example.com':'alex@example.com'}/></label>
        <button className="ca-btn" disabled={working}>Create private link <Icon id="arrow"/></button>
        <button className="ca-text" value="mail" disabled={working}><Icon id="email"/> Email test link to EFItrix</button>
        {working&&<p role="status">Preparing your link…</p>}
        {error&&<p role="alert">{error}</p>}
      </form>
      <p className="ca-fine">One use · 15 minutes. Test email goes only to the EFItrix inbox.</p>
    </>}
  </div>;
}
function Access({partner,owner=false}){
  const dashboard=partner?'/customer-portal?demo=partner':'/customer-portal?demo=dashboard';
  const [sent,setSent]=useState(false),[address,setAddress]=useState(partner?'shop@example.com':'alex@example.com');
  const heading=useRef();
  function toggle(value){
    setSent(value);
    requestAnimationFrame(()=>heading.current?.focus({preventScroll:true}));
  }
  return <div className="ca shell">
    <section className="ca-access">
      <div className="ca-cover">
        <img className="ca-pair" src="/shop/shelby-viper-portal.jpg" alt="White Shelby GT500 and Dodge Viper staged together outside EFItrix in an edited photo" width="1586" height="992" fetchPriority="high"/>
        <div><p className="work-label">{partner?'Partner shop portal':'Customer portal'}</p><h1>Welcome <em>back.</em></h1>
          <p>{partner?'Schedule customer vehicles, track purchase orders and review your shop’s appointments.':'Manage your appointments, pick up a tune file or book another session with a saved vehicle.'}</p>
        </div>
      </div>
      <div className="ca-login">
        {owner?<PrivateAccess partner={partner}/>:<>
        <Icon id="email"/>
        <h2 ref={heading} tabIndex="-1">{sent?'Your sample email':'Try a sample sign-in'}</h2>
        {sent?<><p role="status">This is a sample email for <strong>{address}</strong>. Nothing was sent.</p>
          <section className="ca-mail">
            <p className="ca-tag">EFItrix · Email preview</p>
            <h3>Your EFItrix sign-in link</h3>
            <p>Open your dashboard to review your next visit and manage your vehicles. Keep this link private.</p>
            <a className="ca-btn" href={dashboard}>Open my dashboard <Icon id="arrow"/></a>
          </section>
          <button className="ca-text" onClick={()=>toggle(false)}>Use a different email</button>
        </>:<>
          <p>Explore the {partner?'partner':'customer'} dashboard with fictional records. For a saved appointment, open the private link from EFItrix.</p>
          <form autoComplete="off" onSubmit={e=>{e.preventDefault();toggle(true)}}>
            <label>Email address<input required autoComplete="off" type="email" value={address} maxLength={180} onChange={e=>setAddress(e.target.value)}/></label>
            <button className="ca-btn">Preview sign-in email <Icon id="arrow"/></button>
          </form>
          <p className="ca-fine">Use the sample address above. This demo sends no email.</p>
        </>}
        </>}
        <div className="policy-inline"><a href="/privacy#files" target="_blank" rel="noreferrer">Portal access &amp; privacy ↗</a></div>
        <a className="ca-text" href={dashboard}>Explore the sample {partner?'shop ':''}dashboard <Icon id="arrow"/></a>
      </div>
    </section>
    <div className="ca-support"><span>{partner?'Personal vehicle?':'Booking for a shop?'} <a href={partner?'/customer-portal':'/customer-portal?shop=1'}>{partner?'Customer access':'Partner shop access'} →</a></span>
      <span>First visit? <a href="/request-tune">Request a tune →</a></span><span>Need help signing in? <a href="/contact">Contact EFItrix →</a></span></div>
  </div>;
}

function Setup({car}){
  return <dl className="ca-spec">{[['Engine',car.engine],['ECU',car.ecu],['Fuel',car.fuel],['Transmission',car.gearbox],['Modifications',car.mods]].map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>;
}
function Archive({item,book,queued}){
  return <details className="ca-archive"><summary>
    <span className="ca-thumb"><ShopPhoto id={item.vehicle.photo}/></span>
    <span><strong>{item.vehicle.title}</strong><small>{item.service}</small></span>
    <span className="ca-day">{item.date}</span><Icon id="down"/>
  </summary>
  <div className="ca-inside"><p>{item.note}</p>
    <h3>Submitted build sheet</h3><Setup car={item.vehicle}/>
    <button className="ca-text" onClick={()=>book(item.vehicle)}>{queued?'View pending request':'Book this vehicle again'} <Icon id="arrow"/></button>
  </div></details>;
}

function Repeat({initial,record,submit,close}){
  const [car,setCar]=useState(initial),[service,setService]=useState(bookingServices[0]);
  const choices=useMemo(()=>visitOptions(service,record).map(d=>({...d,times:d.times.filter(h=>!needsSheetNow(service,slotStart(d.day,h)))})).filter(d=>d.times.length),[service,record]);
  const [date,setDate]=useState(''),[hour,setHour]=useState(''),[mods,setMods]=useState(car.mods);
  const day=choices.find(d=>d.day===date)||choices[0];
  return <section className="ca-panel ca-book">
    <div><p className="ca-tag">New request</p><h2>Book another session</h2>
      <p>We’ve filled in your last setup. Update anything that’s changed. You’ll complete fresh vehicle checks for this visit.</p>
      <p>For tuning within 48 hours, <a className="inline-action" href="/request-tune">use the full request form</a> to include your build sheet.</p>
      <div className="ca-mini"><ShopPhoto id={car.photo}/></div><Setup car={car}/>
    </div>
    <form onSubmit={e=>{e.preventDefault();if(day.times.includes(Number(hour))&&hour!=='')submit({car,service,mods,start:slotStart(day.day,Number(hour))})}}>
      <label>Saved vehicle<select value={car.id} onChange={e=>{const next=garage.find(v=>v.id===e.target.value);setCar(next);setMods(next.mods)}}>
        {garage.map(v=><option key={v.id} value={v.id}>{v.title}</option>)}
      </select></label>
      <label>Modifications or changes<textarea required rows={2} value={mods} maxLength={500} onChange={e=>setMods(e.target.value)}/></label>
      <label>Service<select value={service} onChange={e=>{setService(e.target.value);setDate('');setHour('')}}>{bookingServices.map(s=><option key={s}>{s}</option>)}</select></label>
      <label>Preferred date<select value={day.day} onChange={e=>{setDate(e.target.value);setHour('')}}>{choices.map(d=><option key={d.day} value={d.day}>{formatDate(d.day)}</option>)}</select></label>
      <label>Start time · Eastern<select required value={hour} onChange={e=>setHour(e.target.value)}><option value="">Choose a time</option>{day.times.map(t=><option key={t} value={t}>{startLabel(t)}</option>)}</select></label>
      <p className="ca-fine">{sessionLength(durationFor(service))} · Sample availability only. EFItrix reviews each request before confirming.</p>
      <PolicyCheck/>
      <div className="ca-actions"><button className="ca-btn">Preview request <Icon id="arrow"/></button><button type="button" className="ca-text" onClick={close}>Cancel</button></div>
    </form>
  </section>;
}
const sections=[['Overview','grid'],['My garage','garage'],['Files & logs','folder'],['Billing','invoice']];
function Dashboard(){
  const [page,setPage]=useState('Overview'),[record,update]=useState(()=>sampleVisit('build'));
  const [initial,setInitial]=useState(garage[0]),[request,setRequest]=useState(null);
  const top=useRef();
  const rows=checklist(record),done=rows.filter(t=>t.done).length,step=nextStep(record);
  function go(next){setPage(next)}
  useEffect(()=>{if(top.current){top.current.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'})}},[page]);
  function book(car){if(request){window.scrollTo({top:0,behavior:'instant'});home();return}setInitial(car);go('Book')}
  function manage(){go('Visit')}
  const home=()=>go('Overview');
  if(page==='Visit')return <div className="tune-page"><section className="tune-shell build-head">
    <BookingPreview demo service={record.service} BuildSheet={BuildSheet} account={{record,update,back:home}}/>
  </section></div>;
  return <div className="ca shell" ref={top} tabIndex="-1">
    <div className="ca-line"><p className="work-label">Customer portal</p><a href="/customer-portal"><Icon id="out"/> Sign out</a></div>
    <div className="ca-intro"><div><h1>Welcome back, <em>Alex.</em></h1>
      <p>Sample dashboard · Fictional records and prices. Changes reset on reload.</p></div>
      {page!=='Book'&&!request&&<button className="ca-btn" onClick={()=>book(garage[0])}><Icon id="plus"/> Book another session</button>}
    </div>
    <nav className="ca-tabs" aria-label="Customer dashboard">{sections.map(([name,id])=>
      <button key={id} aria-current={page===name?'page':undefined} onClick={()=>go(name)}><Icon id={id}/>{name}</button>)}</nav>
    {request&&<section className="ca-panel ca-queued" role="status"><div><p className="ca-tag">Pending approval · Sample request</p>
      <h3>{request.car.title} · {request.service}</h3><p>{when(request.start)}</p><p>{request.mods}</p>
      <p className="ca-fine">No time was reserved and the shop was not contacted.</p></div>
      <button className="ca-text" onClick={()=>setRequest(null)}>Clear sample request</button></section>}
    {page==='Book'&&<Repeat initial={initial} record={record} close={home} submit={r=>{setRequest(r);home()}}/>}
    {page==='Overview'&&<>
      <section className="ca-visit">
        <div className="ca-vehicle"><ShopPhoto id="viper-special" first/>
          <div><p className="ca-tag">{record.status==='cancelled'?'Cancelled':record.status==='pending'?'Change requested':'Next appointment'}</p>
            <h2>2017 Dodge Viper</h2><p><Icon id="calendar"/>{dateLabel(record.start)} · {timeLabel(record.start)} ET <span> / </span> <b>Hub dyno tuning</b></p></div>
        </div>
        <div className="ca-next">
          <div className="ca-line"><p className="ca-tag">Appointment {record.id}</p><span className={'ca-state '+record.status}>{record.status==='pending'?'Pending review':record.status==='cancelled'?'Cancelled':'Confirmed'}</span></div>
          <h2>{step.title}</h2><p>{step.text}</p>
          {record.status==='confirmed'&&<><progress max={rows.length} value={done} aria-label="Visit progress"/><small>{done} of {rows.length} steps complete</small></>}
          {record.booked&&<p>Original time · {when(record.booked.start)}</p>}
          <button className="ca-btn" onClick={manage}>Manage appointment <Icon id="arrow"/></button>
        </div>
      </section>
      <div className="ca-lower">
        <section className="ca-panel"><h2>Past visits</h2>{history.map(item=><Archive key={item.invoice} item={item} book={book} queued={!!request}/>)}</section>
        <section className="ca-panel"><h2>Quick links</h2>
          <button className="ca-row" onClick={()=>go('Files & logs')}>Tune files &amp; logs <Icon id="arrow"/></button>
          <button className="ca-row" onClick={()=>go('Billing')}>Invoices &amp; deposits <Icon id="arrow"/></button>
          <a className="ca-row" href="/tuning-prep">Tuning prep checklist <Icon id="arrow"/></a>
          <a className="ca-row" href="/contact">Contact the shop <Icon id="arrow"/></a>
        </section>
      </div>
    </>}
    {page==='My garage'&&<div className="ca-cars">{garage.map(car=><section key={car.id} className="ca-panel">
      <div className="ca-mini"><ShopPhoto id={car.photo}/></div>
      <h2>{car.title}</h2><Setup car={car}/>
      {request?<button className="ca-text" onClick={home}>View pending request →</button>:<button className="ca-btn" onClick={()=>book(car)}>Book this vehicle <Icon id="arrow"/></button>}
    </section>)}</div>}
    {page==='Files & logs'&&<section className="ca-panel"><h2>Files &amp; logs</h2>
      <p>Open a file for visit notes. These examples contain no downloadable calibration data.</p>
      {history.map(item=><section key={item.invoice} className="ca-group"><h3>{item.vehicle.title} · {item.date}</h3>
        {item.files.map(([name,kind,info])=><details key={name}><summary><span className="ca-type">{kind}</span>{name}<Icon id="down"/></summary><p>{info}</p></details>)}
      </section>)}
      {record.status!=='cancelled'&&<button className="ca-text" onClick={manage}>Manage files for your upcoming visit <Icon id="arrow"/></button>}
    </section>}
    {page==='Billing'&&<section className="ca-panel"><h2>Invoices &amp; deposits</h2>
      <p>Sample amounts only. These are fictional transactions.</p>
      <div className="ca-group"><h3>Deposit history</h3><div className="ca-row"><span>2017 Dodge Viper · {record.id}</span><strong>$100 paid</strong></div></div>
      <div className="ca-group"><h3>Past invoices</h3>
        {history.map(item=><details key={item.invoice}><summary><span>{item.invoice} · {item.vehicle.title}<small>{item.date}</small></span><strong>Paid</strong><Icon id="down"/></summary>
          <dl className="ca-spec">{[[item.service,item.total],['Deposit applied',100],['Final payment',item.total-100],['Balance due',0]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>${v}</dd></div>)}</dl>
        </details>)}
      </div>
    </section>}
  </div>;
}
function PortalEntry({partner}){
  const [account,setAccount]=useState(null),[owner,setOwner]=useState(false);
  const [opening,setOpening]=useState(true),[error,setError]=useState('');
  useEffect(()=>{
    let mounted=true;
    const restore=event=>{if(event.persisted)location.reload()};
    window.addEventListener('pageshow',restore);
    async function load(){
      try{
        const saved=await openAccount();
        if(!mounted)return;
        if(saved)setAccount(saved);
        else{
          const allowed=await canIssue().catch(()=>false);
          if(mounted)setOwner(allowed);
        }
      }catch(e){if(mounted)setError(e.message)}
      finally{if(mounted)setOpening(false)}
    }
    load();
    return ()=>{mounted=false;window.removeEventListener('pageshow',restore)};
  },[]);
  async function signOut(){
    const shop=account?.shop||partner;
    setOpening(true);setAccount(null);setError('');
    try{
      await closeAccount();
      location.replace('/customer-portal'+(shop?'?shop=1':''));
    }catch(e){setOpening(false);setError(e.message)}
  }
  if(opening)return <div className="ca shell"><p role="status">Checking portal access…</p></div>;
  if(error)return <div className="ca shell"><section className="ca-panel">
    <h1>Private portal</h1><p role="alert">{error}</p>
    <p>For a new sign-in link, <a className="inline-action" href="/contact">contact EFItrix</a>.</p>
    <button className="ca-text" onClick={signOut}>Close private session</button>
  </section></div>;
  if(account)return <React.Suspense fallback={<div className="ca shell" role="status">Loading appointments…</div>}>
    <MemberDashboard profile={account} setProfile={setAccount} signOut={signOut} onError={setError} Icon={Icon}/>
  </React.Suspense>;
  return <Access partner={partner} owner={owner}/>;
}
export default function CustomerAccount(){
  const params=new URLSearchParams(location.search);
  if(params.get('demo')==='partner')return <React.Suspense fallback={<p role="status">Loading sample shop…</p>}><PartnerShop/></React.Suspense>;
  return params.get('demo')==='dashboard'?<Dashboard/>:<PortalEntry partner={params.get('shop')==='1'}/>;
}
