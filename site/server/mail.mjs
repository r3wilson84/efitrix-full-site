import { origin, gmailToken } from './google.mjs';
import { depositFor, dueAt, reminders, startupStatus, when } from '../src/booking-preview.mjs';
import { sessionLength } from '../src/shop-hours.mjs';

const inbox='efitrix@gmail.com';
const short=s=>String(s||'').replace(/[\x00-\x1f\x7f\s]+/g,' ').trim().slice(0,80);
const card=r=>r.service+' · '+sessionLength(r.duration)+'\n'+when(r.start);
const source='Please reply with the current base or OE file from your ECU so we can prepare your startup file.';
function confirmation(r,now){
  if(r.consultation)return 'If your plans change, please request another time as soon as you can.';
  if(!r.sheet)return dueAt(r.start)>now?'Please submit your build sheet by '+when(dueAt(r.start))+' so we can review your setup.':'Please submit your build sheet now so we can review it before your appointment.';
  if(r.baseFile&&!r.ready){
    if(!r.received)return 'We have your build sheet. '+source+' Your readiness checks can wait until you receive the startup file.';
    if(!r.delivered)return 'We have your build sheet and source file. We’ll let you know when to complete the vehicle checks.';
    return 'Please finish your vehicle readiness checks before the session.';
  }
  return 'We have your build sheet. Please review the tuning prep checklist before your session.';
}

// Preview copy is generated from the saved transition, never supplied by the browser.
export function messages(r,action,now){
  const list=[];
  const prior=r.booked?' Your original appointment on '+when(r.booked.start)+' stays in place.':'';
  const amount=depositFor(r,r.consultation);
  const link=origin+'/request-tune?visit='+r.id+'#tune-details';
  function customer(subject,copy,slot=r,due=now,kind=action){
    list.push({audience:'customer',kind,due,subject,body:'Hi '+short(r.name)+',\n\n'+copy+'\n\n'+card(slot)+'\n\nView appointment\n'+link+'\n\nEFItrix'});
  }
  switch(action){
    case 'request':
    case 'reschedule': {
      if(r.status!=='pending')break;
      const move=action==='reschedule';
      list.push({audience:'owner',kind:action,due:now,
        subject:'[EFItrix Preview #1] Approval needed for '+(move?'a time change':'a new appointment')+' · '+r.service+' · '+when(r.start),
        body:'Ryan,\n\n'+short(r.name)+' requested '+(move?'a different time':'an appointment')+'.\n\n'+
          card(r)+'\n'+[r.year,r.make,r.model].map(short).join(' ')+
          (r.booked?'\nCurrent booking · '+when(r.booked.start):'')+
          (r.baseFile?'\nStartup file requested · '+short(r.ecu):'')+
          '\n\nApprove, decline or offer another time\n'+origin+'/admin#'+r.id+
          '\n\nPrivate test request from EFItrix Preview #1. No customer email was sent.'});
      customer(move?'We received your time change request':'We received your appointment request',
        'We’ll review the requested time below and get back to you. It’s pending approval.'+prior+
        (r.baseFile&&!r.received?' We have your build sheet. '+source:''));
      break;
    }
    case 'offer':
      customer('Another time is available','Can you make the time below? Please respond by '+when(r.holdUntil)+'.'+prior+
        (amount&&!r.payment&&!r.booked?' After you accept, you’ll have 24 hours to place your $'+amount+' deposit.':''));
      break;
    case 'approve': case 'accept': case 'pay': case 'waive':
      if(r.status==='approved'){
        customer('Time approved · $'+amount+' deposit due','Please place your $'+amount+' deposit or enter your waiver code by '+when(r.holdUntil)+' to confirm your appointment. This hold expires after 24 hours.');
      }else if(r.status==='confirmed'){
        customer('Your EFItrix appointment is confirmed',
          (action==='waive'?'Your deposit was waived. ':action==='pay'?'We received your $'+amount+' deposit. ':'')+confirmation(r,now));
      }
      break;
    case 'decline': case 'expire':
      customer(action==='expire'?'Your 24-hour hold expired':'Requested time unavailable',
        (action==='expire'?'The hold has expired.':'We couldn’t accommodate your requested time.')+
        (r.status==='confirmed'?' Your original booking below is still confirmed.':' Please request a different time.'));
      break;
    case 'deliver':
      customer('Your startup file is ready','Once you have tested the vehicle, please complete the readiness checks before your tuning session.');
      break;
    case 'cancel': customer('Appointment cancelled','Your appointment request and any associated booking have been cancelled.');break;
    case 'complete': customer('How did your visit go?','Thanks for choosing EFItrix. We’d appreciate a review of your experience.');break;
  }
  const booked=r.status==='confirmed'?r:r.booked;
  if(booked){
    const startup=r.baseFile?startupStatus(r.sheet,r.received,r.delivered,r.ready):'';
    for(const item of reminders(booked.start,!!r.sheet,now,r.consultation,startup)){
      if(!item.time)continue; // Thank-you requires a completed session.
      const paperwork=!r.consultation&&!r.sheet;
      customer((paperwork?'Build sheet needed':'Appointment reminder')+' · '+item.label,item.copy,booked,item.time,'reminder');
    }
  }
  return list;
}

export async function recordMail(db,r,action,now,version){
  if(['note','waiver'].includes(action))return;
  // Retain elapsed previews. Rebuild only future reminders from the current booking.
  await db.query("DELETE FROM shop_mail WHERE appointment_id=$1 AND kind='reminder' AND due_ms>$2",[r.id,now]);
  if(['reschedule','approve','offer','decline','cancel'].includes(action)){
    await db.query("UPDATE shop_mail SET status='retired' WHERE appointment_id=$1 AND status IN ('queued','failed')",[r.id]);
  }
  let alert;
  for(const m of messages(r,action,now)){
    const key=[r.id,m.audience,m.kind,m.kind==='reminder'?m.due:version].join('/');
    const added=await db.query(
      'INSERT INTO shop_mail(mail_key,appointment_id,audience,kind,due_ms,subject,body,status) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT DO NOTHING',
      [key,r.id,m.audience,m.kind,m.due,m.subject,m.body,m.audience==='owner'?'queued':'preview']);
    if(added.rowCount&&m.audience==='owner')alert=key;
  }
  return alert;
}

export function envelope(message){
  if(message.audience!=='owner'||!['request','reschedule'].includes(message.kind))throw Error('Only approval alerts can leave Preview #1');
  const lines=(s,n)=>Buffer.from(s).toString('base64').match(new RegExp('.{1,'+n+'}','g'));
  const subject=message.subject.match(/.{1,24}/gu).map(s=>'=?UTF-8?B?'+Buffer.from(s).toString('base64')+'?=').join('\r\n ');
  const raw=['From: EFItrix Shop <'+inbox+'>','To: '+inbox,'Subject: '+subject,
    'MIME-Version: 1.0','Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',
    ...lines(message.body.replace(/\r?\n/g,'\r\n'),76),''].join('\r\n');
  return Buffer.from(raw).toString('base64url');
}

export async function sendApproval(message,encrypted,cfg,send=fetch,tokenFor=gmailToken){
  let token,raw;
  try{
    raw=envelope(message);
    token=await tokenFor(encrypted,cfg);
  }catch{return 'failed'}
  try{
    const response=await send('https://gmail.googleapis.com/gmail/v1/users/me/messages/send',{
      method:'POST',signal:AbortSignal.timeout(7000),redirect:'error',
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify({raw})});
    if(response.ok&&(await response.json()).id)return 'accepted';
    if([400,401,403,404,429].includes(response.status))return 'failed';
  }catch{}
  return 'unknown'; // A timeout after transmission must never cause an automatic duplicate.
}

// Claim in autocommit after the appointment commits. Only a pending owner alert can be sent.
export async function dispatch(pool,key,cfg,retry=false){
  const {rows:[job]}=await pool.query(
    "UPDATE shop_mail m SET status='sending', attempted_at=now() FROM shop_appointments a, shop_owner o "+
    "WHERE m.mail_key=$1 AND m.appointment_id=a.id AND m.audience='owner' AND m.kind IN ('request','reschedule') "+
    "AND a.record->>'status'='pending' AND (a.record->>'start')::bigint>$2 AND o.singleton AND o.gmail_refresh IS NOT NULL "+
    "AND (m.status='queued' OR ($3 AND m.status='failed')) RETURNING m.audience,m.kind,m.subject,m.body,o.gmail_refresh",
    [key,Date.now(),retry]);
  if(!job)return;
  const state=await sendApproval(job,job.gmail_refresh,cfg);
  await pool.query("UPDATE shop_mail SET status=$2 WHERE mail_key=$1 AND status='sending'",[key,state]);
}

export async function outbox(pool){
  const {rows:[account]}=await pool.query('SELECT gmail_refresh IS NOT NULL AS connected FROM shop_owner WHERE singleton');
  const {rows}=await pool.query(
    "SELECT mail_key AS key, appointment_id AS id, audience,kind,due_ms AS due,subject,body, "+
    "CASE WHEN status='sending' AND attempted_at<now()-interval '1 minute' THEN 'unknown' ELSE status END AS status "+
    "FROM shop_mail ORDER BY due_ms DESC,audience DESC");
  return {connected:account.connected,items:rows.map(row=>({...row,due:Number(row.due)}))};
}
