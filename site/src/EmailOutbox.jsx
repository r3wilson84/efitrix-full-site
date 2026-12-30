import React,{useState} from 'react';
import {when} from './booking-preview.mjs';

const labels={queued:'Unsent',sending:'Sending',accepted:'Accepted by Gmail',failed:'Send failed',unknown:'Check Gmail',retired:'Superseded'};
export default function EmailOutbox({mail,rows,open,run,saving}){
  const [filter,setFilter]=useState('Shop alerts');
  const now=Date.now();
  const groups={
    'Shop alerts':mail.items.filter(m=>m.audience==='owner'),
    'Customer previews':mail.items.filter(m=>m.audience==='customer'&&m.due<=now),
    'Upcoming reminders':mail.items.filter(m=>m.audience==='customer'&&m.due>now).reverse()
  };
  const entries=groups[filter];
  const records=new Map(rows.map(r=>[r.id,r]));
  return <div className="sd-mail">
    <section className="sd-panel sd-mail-intro">
      <div><small className="sd-warm">OWNER ONLY &nbsp; / &nbsp; {mail.connected?'GMAIL CONNECTED':'SETUP REQUIRED'}</small>
        <h2>Approval alerts</h2>
        <p>{mail.connected?'Gmail sends':'Connect Gmail to send'} an alert to <strong>efitrix@gmail.com</strong> for each new request or time change that needs your approval. Each alert links directly to the appointment.</p>
        <p>Send-only access. Customer messages stay here in Preview #1.</p>
      </div>
      <button className={mail.connected?'':'sd-primary'} disabled={saving} onClick={()=>run('connect-mail')}>{mail.connected?'Reconnect Gmail':'Connect Gmail'} →</button>
    </section>
    <div className="sd-mail-filters">{Object.entries(groups).map(([name,items])=>
      <button key={name} aria-pressed={filter===name} onClick={()=>setFilter(name)}>{name} · {items.length}</button>)}</div>
    <section className="sd-panel">
      <header><h2>{filter}</h2><small>{filter==='Shop alerts'?'Gmail · Owner only':'Preview only · Never sent'}</small></header>
      {filter==='Upcoming reminders'&&<p>Missing sheets get a 7-day heads-up and a 72-hour notice. Submitted sheets switch to appointment reminders at 72 hours, 24 hours and 7 AM on the day. Consultations and drop-offs get a 24-hour reminder.</p>}
      {!entries.length&&<p className="sd-empty">{filter==='Shop alerts'?'New approval requests will appear here.':filter==='Customer previews'?'Start a test booking to see the customer’s first message.':'Confirm a future test appointment to see its reminders.'}</p>}
      {entries.map(m=>{
        const r=records.get(m.id);
        const retry=['queued','failed'].includes(m.status)&&r?.status==='pending'&&r.start>now;
        return <details key={m.key}>
          <summary>
            <span><strong>{m.subject}</strong><small>{r?.name} · {when(m.due)}</small></span>
            <b className={'sd-status '+(m.status==='accepted'?'confirmed':m.status==='preview'?'':m.status==='retired'?'cancelled':'pending')}>{labels[m.status]||(m.due>now?'Upcoming':'Preview')}</b>
          </summary>
          <div className="sd-mail-body">
            <div>{m.body}</div>
            {m.status==='unknown'&&<p role="alert">Gmail didn’t confirm delivery. Check your inbox before taking any action. No automatic retry.</p>}
            {retry&&<p>{mail.connected?'If access expired, reconnect Gmail above before retrying.':'Connect Gmail above to send this alert.'}</p>}
            {retry&&mail.connected&&<button disabled={saving} onClick={()=>run('retry-mail',{key:m.key})}>{m.status==='failed'?'Retry alert':'Send alert to owner'}</button>}
            {r&&<button onClick={()=>open(r)}>Open appointment →</button>}
          </div>
        </details>;
      })}
    </section>
  </div>;
}
