import React,{useState} from 'react';
import {firstDay,when} from './booking-preview.mjs';
import {shopCall} from './shop-api.mjs';
import {renderCustomerMail} from './customer-mail.mjs';
import './email-timing.css';

function CustomerView({message}){
  const [format,setFormat]=useState('Text');
  return <section className="et-customer">
    <section role="group" aria-label="Preview format" className="et-format">
      {['Text','Desktop','Phone'].map(label=>
        <button key={label} type="button" aria-pressed={format===label} onClick={()=>setFormat(label)}>{label}</button>)}
    </section>
    {format==='Text'?<div>{message.body.split('\n\nView appointment')[0]}</div>:
      <iframe title={format+' email preview · '+message.subject} sandbox="" referrerPolicy="no-referrer"
        className={format==='Phone'?'et-phone':''} srcDoc={renderCustomerMail(message)}/>}
  </section>;
}

const labels={queued:'Unsent',sending:'Sending',accepted:'Accepted by Gmail',failed:'Send failed',unknown:'Check Gmail',retired:'Superseded'};
const cases=[
  ['late','Sheet submitted 60 hours before'],
  ['submitted','Sheet already submitted'],
  ['missing','Sheet missing'],
  ['waiting','Startup file · Waiting for OE file'],
  ['checks','Startup file · Checks pending'],
  ['consultation','Consultation'],
  ['drop','Build drop-off'],
  ['cancelled','Cancelled 60 hours before'],
  ['moved','Moved 60 hours before']
];
function TimingCheck({saving,mark}){
  const [day,setDay]=useState(()=>firstDay('Hub dyno tuning',Date.now()+7*86400000));
  const [scenario,setScenario]=useState('late');
  const [busy,setBusy]=useState(false),[report,setReport]=useState(null),[error,setError]=useState('');
  async function test(mode){
    if(busy||saving)return;
    setBusy(true);setError('');setReport(null);
    try{
      const data=await shopCall('preview-mail',mode==='sample'?{mode,day,scenario}:{mode});
      if(mode==='due')mark(data);
      setReport(data);
    }catch(e){
      setError(e.status===401?'Sign back in to preview reminders.':e.message);
    }finally{setBusy(false)}
  }
  const sample=report?.mode==='sample';
  const count=report?.items.filter(m=>!m.reason).length;
  const clear=()=>{setReport(null);setError('')};
  return <section className="sd-panel et-panel" aria-busy={busy}>
    <header><h2>Reminder timing</h2><small className="sd-warm">Preview only · No emails sent</small></header>
    <form onSubmit={event=>{event.preventDefault();test('sample')}}>
      <p>Pick a weekday to see which emails a 10 AM Eastern visit would trigger. Sample visits leave the schedule and outbox unchanged.</p>
      <div className="et-controls">
        <label>Sample visit date<input type="date" required value={day} disabled={busy}
          onChange={e=>{clear();setDay(e.target.value)}}/></label>
        <label>What happens<select disabled={busy} value={scenario} onChange={e=>{clear();setScenario(e.target.value)}}>
          {cases.map(([id,label])=><option key={id} value={id}>{label}</option>)}
        </select></label>
        <button className="sd-primary" type="submit" disabled={saving||busy}>Preview timeline</button>
      </div>
    </form>
    <div className="et-due">
      <p><strong>Saved test visits</strong><br/>Check up to 50 due drafts once each. This records a check in the outbox. The preview skips outdated drafts and those an hour or more past due.</p>
      <button type="button" onClick={()=>test('due')} disabled={saving||busy}>Check due drafts</button>
    </div>
    {error&&<p role="alert">{error}</p>}
    <div role="status">
      {busy&&<p>Checking timing…</p>}
      {report&&<div className="et-heading">
        <strong>{sample?report.service+' · '+when(report.start):'Outbox checked · '+when(report.at)}</strong>
        {report.items.length?<p>{count} would send · {report.items.length-count} skipped · 0 sent</p>:<p>No unchecked drafts are due.</p>}
        {sample&&scenario==='moved'&&<p>Showing the original time only. The new time has its own reminders.</p>}
        {report.more&&<p>More drafts are due. Check again for the next group.</p>}
      </div>}
    </div>
    {report?.items.map(m=>{
      const title=<span><strong>{sample?m.label:m.name}</strong><small>{when(m.due)}</small></span>;
      if(m.reason)return <div className="et-skip" key={m.key||m.label}>{title}
        <span>{sample?'No email':m.subject}<small>{m.reason}</small></span>
      </div>;
      return <details key={m.key||m.label}>
        <summary>{title}<span>{m.subject}</span></summary>
        <div className="sd-mail-body"><div>{m.body}</div></div>
      </details>;
    })}
  </section>;
}

export default function EmailOutbox({mail,rows,open,run,saving}){
  const [filter,setFilter]=useState('Shop alerts');
  const [checked,setChecked]=useState({});
  const mark=data=>setChecked(old=>({...old,...Object.fromEntries(data.items.map(m=>[m.key,data.at]))}));
  const now=Date.now();
  const groups={
    'Email samples':mail.examples||[],
    'Shop alerts':mail.items.filter(m=>m.audience==='owner'&&m.kind!=='approval-copy'),
    'Customer previews':mail.items.filter(m=>m.audience==='customer'&&m.due<=now),
    'Upcoming reminders':mail.items.filter(m=>m.audience==='customer'&&m.due>now).reverse()
  };
  const copies=new Map(mail.items.filter(m=>m.kind==='approval-copy').map(m=>[m.key,m.status]));
  const entries=groups[filter];
  const records=new Map(rows.map(r=>[r.id,r]));
  return <div className="sd-mail">
    <section className="sd-panel sd-mail-intro">
      <div><small className="sd-warm">OWNER ONLY &nbsp; / &nbsp; {mail.connected?'GMAIL CONNECTED':'SETUP REQUIRED'}</small>
        <h2>Approval alerts</h2>
        <p>{mail.connected?'Gmail sends':'Connect Gmail to send'} approval alerts to <strong>efitrix@gmail.com</strong>. Requests made with a one-use booking test link stay here until you choose to send an alert.</p>
        <p>Open a customer message to preview it on a phone or desktop. The preview buttons are inactive. Only your Gmail can receive a test copy.</p>
      </div>
      <button className={mail.connected?'':'sd-primary'} disabled={saving} onClick={()=>run('connect-mail')}>{mail.connected?'Reconnect Gmail':'Connect Gmail'} →</button>
    </section>
    <div className="sd-mail-filters">{Object.entries(groups).map(([name,items])=>
      <button key={name} aria-pressed={filter===name} onClick={()=>setFilter(name)}>{name} · {items.length}</button>)}
      <button aria-pressed={filter==='Timing check'} onClick={()=>setFilter('Timing check')}>Timing check</button>
    </div>
    {filter==='Timing check'?<TimingCheck saving={saving} mark={mark}/>:<section className="sd-panel">
      <header><h2>{filter}</h2><small>{filter==='Shop alerts'?'Gmail · Owner only':'No customer delivery'}</small></header>
      {filter==='Email samples'&&<p>Fictional examples with fixed dates. These samples have no active appointment links. To test a private link, choose Customer previews.</p>}
      {filter==='Upcoming reminders'&&<>
        <p>Standard build sheets are due 48 hours before tuning. If the sheet is missing, reminders go out 7 days and 72 hours before the appointment. No extra email goes out at the deadline.</p>
        <p>Once the sheet is in, appointment reminders take over at 72 hours, 24 hours and 7 AM Eastern on the day. Startup files require the sheet with the request. Consultations and drop-offs get a 24-hour reminder.</p>
      </>}
      {!entries.length&&<p className="sd-empty">{filter==='Shop alerts'?'New approval requests will appear here.':filter==='Customer previews'?'Start a test booking to see the customer’s first message.':'Confirm a future test appointment to see its reminders.'}</p>}
      {entries.map(m=>{
        const r=records.get(m.id);
        const sample=mail.tests?.find(x=>x.sample===m.key);
        const copy=m.sample?sample?.status:copies.get('copy/'+m.key);
        const eligible=m.audience==='customer'&&(m.sample||r);
        const reviewed=m.audience==='customer'&&(m.checked||checked[m.key]);
        const retry=['queued','failed'].includes(m.status)&&r?.status==='pending'&&r.start>now;
        return <details key={m.key}>
          <summary>
            <span><strong>{m.subject}</strong><small>{m.sample?'Sample · '+m.key.split('/')[1]:r?.name+' · '+when(m.due)}</small></span>
            <b className={'sd-status '+(m.status==='accepted'?'confirmed':m.status==='preview'?'':m.status==='retired'?'cancelled':'pending')}>{labels[m.status]||(m.due>now?'Upcoming':'Preview')}</b>
          </summary>
          <div className="sd-mail-body">
            {m.audience==='customer'?<CustomerView message={m}/>:<div>{m.body}</div>}
            {reviewed&&<p>Timing checked {when(reviewed)} · No customer delivery</p>}
            {m.status==='unknown'&&<p role="alert">Gmail didn’t confirm delivery. Check your inbox before taking any action. No automatic retry.</p>}
            {retry&&<p>{r?.bookingTrial&&m.status==='queued'?'Held for your signed-out booking test. No alert was sent.':mail.connected?'If access expired, reconnect Gmail above before retrying.':'Connect Gmail above to send this alert.'}</p>}
            {retry&&mail.connected&&<button disabled={saving} onClick={()=>run('retry-mail',{key:m.key})}>{m.status==='failed'?'Retry alert':'Send alert to owner'}</button>}
            {copy&&<p role="status">Owner test · {labels[copy]}{copy==='unknown'?' · Check your inbox before taking any action.':''}</p>}
            {eligible&&(!copy||copy==='failed'||(m.sample&&copy==='accepted'&&now-Date.parse(sample.attempted_at)>60000))&&mail.connected&&
              <button className="sd-primary" disabled={saving} onClick={()=>run('test-approval',{key:m.key})}>
                {copy==='failed'?'Retry':'Send'} test to efitrix@gmail.com
              </button>}
            {r&&<button onClick={()=>open(r)}>Open appointment →</button>}
          </div>
        </details>;
      })}
    </section>}
  </div>;
}
