import React,{useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {when} from './booking-preview.mjs';
import {needsDynoWaiver} from './shop-hours.mjs';
import {edition,uses,setups,setupFor,pages,canSimulate,currentDemo,specimen} from './waiver.mjs';
import './waiver.css';

function Download({record}) {
  const [busy,setBusy]=useState(false),[error,setError]=useState(false);
  async function save(){
    setBusy(true);setError(false);
    try{
      const [module,res]=await Promise.all([import('./waiver-pdf.mjs'),fetch('/shop/efitrix-dyno-waiver.pdf')]);
      if(!res.ok)throw Error();
      const bytes=await module.samplePDF(await res.arrayBuffer(),record);
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
      a.download='EFItrix-sample-'+record.id.slice(0,8)+'.pdf';
      document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    }catch{setError(true)}finally{setBusy(false)}
  }
  return <><button className="ew-btn" type="button" disabled={busy} onClick={save}>{busy?'Preparing copy…':'Download sample PDF ↓'}</button>
    {error&&<p role="alert">Couldn’t create this copy. Check the draft version and appointment fields, then try again.</p>}</>;
}

const vehicle=r=>[r.year,r.make,r.model].join(' ');
const shortId=r=>r.id.slice(0,8).toUpperCase();
function Detail({label,children}) {
  return <div><dt>{label}</dt><dd>{children}</dd></div>;
}
function Summary({r,doc,setup,use}){
  const item=doc||r;
  return <aside className="ew-summary">
    <span className="ew-small">Appointment &nbsp; / &nbsp; {shortId(item)}</span>
    <h3>{item.name}</h3><p>{vehicle(item)}</p>
    <dl>
      <Detail label="Session">{when(item.start)}</Detail>
      <Detail label="Dyno">{setup||'Choose a dyno'}</Detail>
      <Detail label="Vehicle use">{use||'Select on page 3'}</Detail>
      <Detail label="Document">EFItrix dyno waiver · {edition}</Detail>
      {doc&&<><Detail label="Sample recorded">{when(doc.at)}</Detail>
        <Detail label="Activity">Review and electronic consent simulated</Detail></>}
    </dl>
    {doc?<><div className="ew-stamp">Sample only</div><Download record={doc}/></>:
      <a className="ew-link" href="/shop/efitrix-dyno-waiver.pdf" target="_blank" rel="noopener">View original draft ↗</a>}
  </aside>;
}

function Practice({marked,setMarked}) {
  const pad=useRef(null),point=useRef(null);
  const xy=e=>{const rect=e.currentTarget.getBoundingClientRect();return [(e.clientX-rect.left)*800/rect.width,(e.clientY-rect.top)*180/rect.height]};
  const clear=()=>{pad.current.getContext('2d').clearRect(0,0,800,180);point.current=null;setMarked('')};
  function draw(e){
    if(!point.current||e.pointerId!==point.current.id)return;
    const [x,y]=xy(e),ctx=pad.current.getContext('2d');
    ctx.lineWidth=4;ctx.lineCap='round';ctx.strokeStyle='#163e5a';
    ctx.beginPath();ctx.moveTo(...point.current.xy);ctx.lineTo(x,y);ctx.stroke();
    point.current.xy=[x,y];setMarked('draw');
  }
  return <div className="ew-practice">
    <b>Practice signature</b>
    <p>Try a scribble or use the sample. Don’t sign your real name. Your strokes stay on this screen. The PDF always says “Sample only.”</p>
    <div className="ew-pad">
      <canvas width="800" height="180" ref={pad} aria-label="Practice drawing area. You can also use the sample button."
        onPointerDown={e=>{if(!e.isPrimary)return;clear();e.currentTarget.setPointerCapture(e.pointerId);point.current={id:e.pointerId,xy:xy(e)}}}
        onPointerMove={draw} onLostPointerCapture={()=>{point.current=null}}/>
      {marked!=='draw'&&<span className={marked?'ew-script':''}>{marked?'Sample only':'Draw a test mark here'}</span>}
    </div>
    <div className="ew-row"><button type="button" onClick={()=>{clear();setMarked('sample')}}>Use sample signature</button>
      <button type="button" disabled={!marked} onClick={clear}>Clear</button></div>
  </div>;
}

const titles=['Vehicle & authorization','Risks & fees','Use & signature'];
export function WaiverReview({r,doc,onSave,close,busy,error}){
  const [page,setPage]=useState(0),[setup,setSetup]=useState(doc?.setup||setupFor(r.service));
  const [use,setUse]=useState(doc?.use||''),[reviewed,setReviewed]=useState(false),[consent,setConsent]=useState(false),[marked,setMarked]=useState('');
  const top=useRef(null),sheet=pages[page];
  function go(index){
    setPage(index);setMarked('');
    requestAnimationFrame(()=>{top.current?.focus({preventScroll:true});top.current?.scrollIntoView({block:'start',behavior:'instant'})});
  }
  function submit(e){
    e.preventDefault();
    if(page<2){go(page+1);return}
    if(!doc&&marked&&reviewed&&consent&&use&&setup&&!busy)
      onSave({start:r.start,setup,use,edition,reviewed,consent,mark:'SAMPLE'});
  }
  function choices(items,value,set,group) {
    return <div role="group" aria-label={group} className="ew-choices">
      {items.map(item=><button type="button" key={item} aria-pressed={item===value} onClick={()=>set(item)}>{item}</button>)}
    </div>;
  }
  return <section className="ew ew-review" ref={top} tabIndex="-1">
    <div className="ew-title"><div><span className="ew-small">{doc?'Shop records / simulated copy':'Build sheet / final step'}</span>
      <h2>{doc?'Dyno waiver':'Review & sign'}</h2></div>
      {close&&<button type="button" disabled={busy} onClick={close}>{doc?'Close viewer':'Finish later'}</button>}</div>
    {!doc&&<p className="ew-hint">Preview only. Read the three pages, then try a sample mark. No legal signature will be collected.</p>}
    <div className="ew-layout">
      <form onSubmit={submit}>
        <div className="ew-steps" aria-label="Document pages">{titles.map((s,i)=>
          <button type="button" key={s} aria-current={i===page?'step':undefined} disabled={!doc&&i>page} onClick={()=>go(i)}>0{i+1}<span>{s}</span></button>)}</div>
        <article className="ew-paper">
          <div className="ew-paperhead"><img src="/assets/efitrix-logo.png" alt="EFItrix"/><span>Review draft · {edition}<br/>Page {page+1} of 3</span></div>
          <h2>{sheet.title}</h2>
          {sheet.lines.map(([Tag,line],i)=><React.Fragment key={i}>
            <Tag>{line}</Tag>
            {page===0&&i===0&&<div className="ew-fields"><b>{(doc||r).name} · {vehicle(doc||r)}</b><br/>{when((doc||r).start)}</div>}
            {page===0&&i===1&&(doc||setupFor(r.service)?<div className="ew-fields">{setup}</div>:choices(setups,setup,setSetup,'Dyno'))}
            {page===2&&i===0&&(doc?<div className="ew-fields">{use}</div>:choices(uses,use,setUse,'Vehicle use'))}
          </React.Fragment>)}
          {page===0&&<div className="ew-fields">{r.sheet?.['current-issues']||'No extra notes in this preview. Share any concerns with the operator.'}</div>}
          {page===2&&doc&&<div className="ew-fields"><div className="ew-stamp">Sample only</div>{doc.name} · {when(doc.at)} · Simulation only</div>}
        </article>
        {!doc&&page===2&&<div className="ew-accept">
          <h3>Simulate signing</h3>
          <label><input type="checkbox" checked={reviewed} onChange={e=>setReviewed(e.target.checked)}/>I reviewed all three pages and my vehicle details for this demo.</label>
          <label><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/>I agree to try electronic signing with a sample mark only.</label>
          <Practice marked={marked} setMarked={setMarked}/>
          {!use&&<p role="status">Select street or competition use at the top of page 3.</p>}
        </div>}
        <div className="ew-foot">
          {page>0&&<button type="button" disabled={busy} onClick={()=>go(page-1)}>← Back</button>}
          {page<2?<button type="submit" className="ew-btn" disabled={!setup&&!doc}>Next page →</button>:
            !doc?<button type="submit" className="ew-btn" disabled={busy||!marked||!reviewed||!consent||!use}>{busy?'Saving…':'Save simulated waiver'}</button>:<Download record={doc}/>}
        </div>
        {doc&&close&&<div className="ew-row" style={{marginTop:16}}><button type="button" onClick={close}>Return to appointment</button></div>}
        {error&&<p role="alert">{error}</p>}
      </form>
      <Summary r={r} doc={doc} setup={setup} use={use}/>
    </div>
  </section>;
}

function Modal({r,doc,close}){
  const ref=useRef(null);
  useEffect(()=>{const el=ref.current;el.showModal();return ()=>el.close()},[]);
  return createPortal(<dialog ref={ref} className="ew-dialog" aria-label="Simulated waiver viewer" onCancel={e=>{e.preventDefault();close()}}>
    <WaiverReview r={r} doc={doc} close={close}/>
  </dialog>,document.body);
}

export function WaiverStatus({r,review,manual,shop=false}){
  const [view,setView]=useState(null);
  if(!needsDynoWaiver(r.service)||r.consultation)return null;
  const doc=currentDemo(r),ready=canSimulate(r);
  const history=[...(r.previousDemos||[]),...(!doc&&r.waiverDemo?[r.waiverDemo]:[])];
  const status=doc?'Signed · simulation':r.waiver?'Paper copy received':'Waiver not signed';
  return <section className={'ew ew-status '+(doc||r.waiver?'ew-ok':'')}>
    <span className="ew-small">Dyno waiver</span><h3>{status}</h3>
    <p>{doc?when(doc.at)+' · '+doc.use:r.waiver?'Recorded by the shop.':ready?
      (shop?'Waiting for the customer to review the waiver.':'Your build sheet is saved. Try the final step with a sample mark.'):
      r.status!=='confirmed'?'Signing is available for confirmed visits after vehicle checks.':
      r.baseFile?'Available after startup file delivery and readiness checks.':'Available after the build sheet and vehicle checks.'}</p>
    <div className="ew-row">
      {doc&&<><button type="button" onClick={()=>setView(doc)}>View waiver</button><Download record={doc}/></>}
      {ready&&review&&<button className="ew-btn" type="button" onClick={review}>Review &amp; sign demo →</button>}
    </div>
    {manual}
    {!!history.length&&<details><summary>Earlier sample copies ({history.length})</summary>
      {history.map(d=><button type="button" key={d.at} onClick={()=>setView(d)}>{when(d.start)} · {d.edition}</button>)}</details>}
    {view&&<Modal r={r} doc={view} close={()=>setView(null)}/>}
  </section>;
}

const example={id:'EF-2048',name:'Alex Mercer',year:'2017',make:'Chevrolet',model:'Corvette Z06',
  service:'Hub dyno tuning',start:Date.parse('2027-02-10T15:00:00Z'),status:'confirmed',sheet:{},ready:true};
const storage='efi-waiver-example-'+edition;
function sample(shop){
  try{
    const data=JSON.parse(sessionStorage.getItem(storage));
    if(data?.at&&uses.includes(data.use))return specimen(example,data,data.at);
  }catch{}
  return shop?specimen(example,{edition,start:example.start,setup:setups[0],use:uses[0],mark:'SAMPLE',reviewed:true,consent:true},Date.parse('2027-02-04T16:30:00Z')):null;
}
export function WaiverDemo({shop}){
  const [tab,setTab]=useState(shop?'shop':'sign');
  const [doc,setDoc]=useState(()=>sample(shop));
  const top=useRef(null),r={...example,waiverDemo:doc};
  const move=page=>{setTab(page);requestAnimationFrame(()=>top.current?.scrollIntoView({block:'start',behavior:'instant'}))};
  function save(input){
    const record=specimen(example,input,Date.now());
    if(!record)return;
    setDoc(record);
    try{sessionStorage.setItem(storage,JSON.stringify(record))}catch{}
    move('done');
  }
  function reset(){
    try{sessionStorage.removeItem(storage)}catch{}
    setDoc(null);move('sign');
  }
  return <div className="ew ew-demo" ref={top}>
    <div className="ew-strip"><div><h1 className="ew-small">EFItrix / Dyno waiver preview</h1>
      <p>Fictional appointment. No legal signature, emails or calendar changes.</p></div>
      <div className="ew-row">
        <button aria-pressed={tab!=='shop'} onClick={()=>move(doc?'done':'sign')}>Customer</button>
        <button aria-pressed={tab==='shop'} onClick={()=>move('shop')}>Shop dashboard</button>
      </div></div>
    {tab==='sign'?<WaiverReview r={example} onSave={save}/>:
      <div className="ew-example">
        <span className="ew-small">{tab==='shop'?'Shop dashboard / Appointments / EF-2048':'Customer portal / EF-2048'}</span>
        <h2>{tab==='shop'?example.name:'Sample waiver saved'}</h2>
        <p>{vehicle(example)} · {example.service}</p>
        <p>{when(example.start)}</p>
        <div className="ew-stats">{[['Deposit','Paid'],['Build sheet','Submitted'],['Readiness','Complete']].map(([name,status])=>
          <div key={name}><span>{name}</span><b>✓ {status}</b></div>)}</div>
        <WaiverStatus r={r} shop={tab==='shop'}/>
        <div className="ew-row">
          {tab==='done'&&<button className="ew-btn" onClick={()=>move('shop')}>See it in the dashboard →</button>}
          {doc?<button onClick={reset}>Restart demo</button>:<button onClick={()=>move('sign')}>Try customer signing →</button>}
          <a href="/dyno">Back to dyno waiver</a>
        </div>
      </div>}
  </div>;
}
