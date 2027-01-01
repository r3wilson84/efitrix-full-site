import React,{useState} from 'react';
import {visitCall} from './visit.mjs';
import {shopCall} from './shop-api.mjs';
import {issueAccount,sendAccount,accountCall} from './account-api.mjs';
import {when} from './booking-preview.mjs';
import './visit.css';

export function LinkTools({r,change,saving}){
  const [link,set]=useState(null),[message,tell]=useState('');
  const [working,setWorking]=useState(false),[dashboard,setDashboard]=useState(null);
  async function accountAction(action){
    if(working)return;
    setWorking(true);tell('');
    try{
      if(action==='revoke'){
        await shopCall('revoke-account',{id:r.id});
        setDashboard(null);
        tell('Dashboard links and sessions revoked. Single-visit links are separate.');
      }else if(action==='email'){
        await sendAccount(r.email,r['shop-name']||'');
        tell('Test link sent to the EFItrix inbox only.');
      }else{
        setDashboard(await issueAccount(r.email,r['shop-name']||''));
      }
    }catch(e){tell(e.message)}finally{setWorking(false)}
  }
  async function issue(){
    try{set(await shopCall('portal-link',{id:r.id}));tell('')}
    catch(e){tell(e.message)}
  }
  return <section className="vt-box" key={r.id}>
    <strong>Private customer link</strong>
    <p>Anyone with this link can manage this visit for 7 days. Only share it with your test account.</p>
    <div className="vt-actions">
      <button disabled={saving} onClick={issue}>Create private link</button>
      <button disabled={saving} onClick={async()=>{if(await change('revoke')){set(null);tell('All earlier links revoked.')}}}>Revoke links</button>
    </div>
    {link&&<><small>Expires {when(link.expires)}</small><div className="vt-actions">
      <button onClick={async()=>{try{await navigator.clipboard.writeText(link.url);tell('Copied private link.')}catch{tell('Right-click Open portal to copy the private link.')}}}>Copy link</button>
      <a href={link.url} rel="noreferrer" target="_blank">Open portal ↗</a>
    </div></>}
    <hr/>
    <strong>{r['shop-name']?'Partner shop':'Returning customer'} dashboard</strong>
    <p>All visits for {r['shop-name']&&r['shop-name']+' · '}{r.email}. The link opens once within 15 minutes. Test with fictional records only.</p>
    <div className="vt-actions">
      <button disabled={saving||working} onClick={()=>accountAction('issue')}>Create dashboard link</button>
      <button disabled={saving||working} onClick={()=>accountAction('email')}>Email test to EFItrix</button>
      <button disabled={saving||working} onClick={()=>accountAction('revoke')}>Revoke dashboard access</button>
    </div>
    {dashboard&&<div className="vt-actions">
      <a href={dashboard.url} rel="noreferrer" target="_blank">Open dashboard ↗</a>
      <small>Use by {when(dashboard.expires)}</small>
    </div>}
    {message&&<p role="status">{message}</p>}
  </section>;
}
const read=file=>new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>resolve(reader.result.split(',')[1]);
  reader.onerror=()=>reject(Error('Could not read this file.'));
  reader.readAsDataURL(file);
});
export function FilePanel({r,shop=false,member,change,saving}){
  const [message,tell]=useState(''),[busy,setBusy]=useState(false);
  const [kind,select]=useState(shop?'shop':r.baseFile&&!r.received?'source':'log');
  const [chosen,setFile]=useState(null);
  const can=shop?r.status==='confirmed':['pending','confirmed','offered','approved'].includes(r.status);
  async function upload(e){
    e.preventDefault();
    const form=e.currentTarget;
    if(!chosen||!chosen.size||chosen.size>3145728){tell('Choose a nonempty file up to 3 MB.');return}
    setBusy(true);tell('');
    try{
      const ok=await change('upload',{name:chosen.name,data:await read(chosen),kind});
      if(ok){tell('Saved to this appointment.');form.reset();setFile(null)}
    }catch(e){tell(e.message)}finally{setBusy(false)}
  }
  async function download(file){
    setBusy(true);tell('');
    try{
      const data=await (shop?shopCall:member?accountCall:visitCall)('download',{id:r.id,file:file.id});
      const blob=new Blob([Uint8Array.from(atob(data.data),c=>c.charCodeAt(0))],{type:'application/octet-stream'});
      const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=data.name;a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    }catch(e){tell(e.message)}finally{setBusy(false)}
  }
  return <section className="vt-box">
    <strong>Calibration files &amp; logs</strong>
    {(r.files||[]).map(f=><div className="vt-file" key={f.id}>
      <small>{f.shop?'EFItrix':'Customer'} · {Math.ceil(f.size/1024)} KB · {when(f.at)}</small>
      <button disabled={busy} onClick={()=>download(f)}>Download {f.name} ↓</button></div>)}
    {can?<form onSubmit={upload}>
      <label>File type<select value={kind} onChange={e=>select(e.target.value)}>
        {shop&&<option value="shop">Share shop calibration with customer</option>}
        <option value="source">Base or OE calibration</option><option value="log">Log or supporting file</option>
      </select></label>
      <label>Test file<input type="file" required onChange={e=>setFile(e.target.files[0])} accept=".hpt,.bin,.cal,.m1pkg,.m1arch,.hcf,.esp,.map,.ftm,.ftm2,.hefi,.gcf,.terx,.csv,.log,.txt,.hpl,.m1log,.mot,.hex"/></label>
      <small>Up to 3 MB each · 10 per side. Use sample files only. Both sides can download them. Files are stored without malware scanning.</small>
      <button disabled={saving||busy||!chosen}>{busy?'Working…':shop&&kind==='shop'?'Share file with customer':'Upload file'}</button>
    </form>:<p>{shop&&!['cancelled','completed','expired','declined'].includes(r.status)?'Shop sharing opens after confirmation.':'Uploads are closed.'}</p>}
    {message&&<p role="status">{message}</p>}
  </section>;
}
