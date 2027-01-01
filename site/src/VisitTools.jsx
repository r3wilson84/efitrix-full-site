import React,{useState} from 'react';
import {visitCall} from './visit.mjs';
import {shopCall} from './shop-api.mjs';
import {issueAccount,sendAccount,accountCall} from './account-api.mjs';
import {when} from './booking-preview.mjs';
import {acceptFiles,checksum,contentIssue,fileIssue,perSide,reserveIssue,verifiedBytes} from './transfer.mjs';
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
const names={source:'Base or OE calibration','shop-source':'Base or OE calibration',shop:'EFItrix calibration',log:'Supporting file','shop-log':'Supporting file'};
function base64(bytes){
  let raw='';
  for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(raw);
}
export function FilePanel({r,shop=false,member,change,saving}){
  const [message,tell]=useState(''),[busy,setBusy]=useState(false);
  const needSource=r.baseFile&&!r.received;
  const sourceOnly=shop&&needSource&&['pending','offered','approved'].includes(r.status);
  const [selected,select]=useState(needSource?(shop?'shop-source':'source'):shop?'shop':'log');
  const kind=sourceOnly?'shop-source':selected;
  const [chosen,setFile]=useState(null);
  const can=shop?sourceOnly||r.status==='confirmed':['pending','confirmed','offered','approved'].includes(r.status);
  const mine=(r.files||[]).filter(f=>f.shop===shop);
  const issue=reserveIssue(r,kind,mine.length)||(chosen&&fileIssue(chosen,kind));
  async function upload(e){
    e.preventDefault();
    const form=e.currentTarget;
    if(!chosen||issue||saving||busy||mine.length>=perSide)return;
    setBusy(true);tell('Checking sample file…');
    try{
      const bytes=new Uint8Array(await chosen.arrayBuffer());
      const blocked=contentIssue(bytes,chosen.name);
      if(blocked){tell(blocked);return}
      const sha256=await checksum(bytes);
      const previous=mine.find(f=>f.kind===kind&&f.sha256===sha256);
      if(previous){tell('Already saved as '+previous.name+'. No new copy added.');return}
      tell('Saving sample file…');
      const ok=await change('upload',{name:chosen.name,data:base64(bytes),kind,sha256});
      if(ok){
        tell('Saved '+chosen.name+' to this appointment.');form.reset();setFile(null);
        select(shop?(needSource&&kind==='shop-log'?'shop-source':'shop'):(needSource&&kind==='log'?'source':'log'));
      }else tell('Save unconfirmed. Check the appointment before trying again.');
    }catch(e){tell(e.message)}finally{setBusy(false)}
  }
  async function download(file){
    if(busy||saving)return;
    setBusy(true);tell('Verifying the download…');
    try{
      const data=await (shop?shopCall:member?accountCall:visitCall)('download',{id:r.id,file:file.id});
      const bytes=await verifiedBytes(file,data);
      const blob=new Blob([bytes],{type:'application/octet-stream'});
      const a=document.createElement('a'),url=URL.createObjectURL(blob);
      try{
        a.href=url;a.download=file.name;document.body.appendChild(a);a.click();
        tell('Download requested for '+file.name+'. Scan it before opening.');
      }finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
    }catch(e){tell(e.message)}finally{setBusy(false)}
  }
  return <section className="vt-box">
    <strong>Calibration files &amp; logs</strong>
    <p>Use sample files only. Both sides can download them. This preview has no malware scanner. Scan downloads before opening.</p>
    {(r.files||[]).map(f=><div className="vt-file" key={f.id}>
      <small>{f.shop?'EFItrix':'Customer'} · {names[f.kind]||'File'} · {Math.ceil(f.size/1024)} KB · {when(f.at)}</small>
      <button type="button" disabled={busy||saving} onClick={()=>download(f)}>Download {f.name} ↓</button></div>)}
    {can&&mine.length>=perSide?<p>You’ve reached the {perSide}-file limit for your side of this appointment.</p>:can?<form onSubmit={upload}>
      <label>File type<select value={kind} disabled={busy||saving} onChange={e=>{select(e.target.value);tell('')}}>
        {shop&&!sourceOnly&&<option value="shop" disabled={!!needSource}>Share EFItrix calibration with customer</option>}
        <option value={shop?'shop-source':'source'}>Base or OE calibration</option>
        {!sourceOnly&&<option value={shop?'shop-log':'log'}>Log or supporting file</option>}
      </select></label>
      {needSource&&<small>{shop?'If the customer emailed a sample, attach it here as Base or OE calibration. They can also upload it through their appointment.':'Upload your current base or OE calibration here so EFItrix can prepare the startup file. Choose Base or OE calibration and select a sample file below.'}</small>}
      {kind==='shop'&&r.baseFile&&!r.delivered&&!needSource&&<small>Sharing this calibration marks the startup file delivered and unlocks vehicle checks.</small>}
      <label>Sample file<input type="file" required disabled={busy||saving}
        onChange={e=>{setFile(e.target.files[0]);tell('')}} accept={acceptFiles(kind)}/></label>
      <small>Up to 3 MB each · {mine.length} of {perSide} uploads used on your side</small>
      <details className="vt-formats"><summary>Supported formats</summary><small>{acceptFiles(kind).replaceAll(',',', ')}</small></details>
      {issue&&<p role="alert">{issue}</p>}
      <button disabled={saving||busy||!chosen||!!issue||(kind==='shop'&&!!needSource)}>{busy?'Working…':shop&&kind==='shop'?'Share file with customer':'Upload sample file'}</button>
    </form>:<p>{shop&&!['cancelled','completed','expired','declined'].includes(r.status)?'Shop sharing opens after confirmation.':'Uploads are closed.'}</p>}
    {message&&<p role="status">{message}</p>}
  </section>;
}
