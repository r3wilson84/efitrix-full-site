import { singleAddress } from '../src/fuel-request.mjs';
import { portalLink } from './portal.mjs';
import { origin, gmailToken } from './google.mjs';
import { depositFor, dueAt, reminders, slotStart, startupStatus, when } from '../src/booking-preview.mjs';
import { durationFor, isWeekday, noDeposit, sessionLength } from '../src/shop-hours.mjs';
import { check, HOUR } from './appointments.mjs';

const inbox='efitrix@gmail.com';
const short=s=>String(s||'').replace(/[\x00-\x1f\x7f\s]+/g,' ').trim().slice(0,80);
const card=r=>r.service+' · '+sessionLength(r.duration)+'\n'+when(r.start);
const source='Please upload the current base or OE file from your ECU through your private appointment link so we can prepare your startup file.';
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
        (r.billingOffer?' No tuning deposit is required. If shop billing changes before acceptance, contact us to verify your booking.':amount&&!r.payment&&!r.booked?' After you accept, you’ll have 24 hours to place your $'+amount+' deposit.':''));
      break;
    case 'approve': case 'accept': case 'pay': case 'waive':
      if(r.status==='approved'){
        const vehicle=[r.year,r.make,r.model].map(short).join(' ').trim();
        const hold='We’ve approved your requested time'+(vehicle?' for your '+vehicle:'')+'. We’ll hold it for 24 hours.';
        const pay='To confirm your appointment, place a $'+amount+' deposit or enter your waiver code by '+when(r.holdUntil)+'. Your deposit goes toward the final invoice.';
        customer('Time approved · $'+amount+' deposit due',hold+'\n\n'+pay);
      }else if(r.status==='confirmed'){
        customer('Your EFItrix appointment is confirmed',
          (r.payment==='Shop billing'?'This visit is on your shop account. No deposit is required. ':action==='waive'?'Your deposit was waived. ':action==='pay'?'We received your $'+amount+' deposit. ':'')+confirmation(r,now));
      }
      break;
    case 'decline': case 'expire':
      customer(action==='expire'?'Your 24-hour hold expired':'Requested time unavailable',
        (action==='expire'?'The hold has expired.':'We couldn’t accommodate your requested time.')+
        (r.status==='confirmed'?' Your original booking below is still confirmed.':' Please request a different time.'));
      break;
    case 'sheet':
      customer('Build sheet received','Thanks for sending your build sheet. We’ll review the details before your session. Please let us know if your setup changes.');
      break;
    case 'receive':
      customer('Calibration received','Your source file is in. We’ll let you know when your startup file is ready. Please wait until then to finish the vehicle checks.');
      break;
    case 'checks':
      customer('Vehicle checks received','We have your readiness checks. Let us know if the vehicle changes before your appointment.');
      break;
    case 'refund':
      customer('Deposit refunded','Your $'+amount+' deposit has been refunded to the original payment method.');
      break;
    case 'payment-review':
      customer('Deposit received · time under review','We received your deposit. We need to recheck availability and will contact you before confirming the time. Please do not pay again.');
      break;
    case 'deliver':
      customer('Your startup file is ready','Open your appointment to find your startup file. After testing, complete the vehicle readiness checks before your session.');
      break;
    case 'cancel': customer('Appointment cancelled','Your appointment request and any associated booking have been cancelled.');break;
    case 'complete': customer('How did your visit go?','Thanks for choosing EFItrix. How did the car feel on your first drive? Reply with your feedback or a review of your experience.');break;
  }
  // A change request leaves the original time confirmed. Its slot stores
  // date and duration only, so carry the service into the reminder card.
  const booked=r.status==='confirmed'?r:
    (['pending','offered'].includes(r.status)&&r.booked?{...r,...r.booked}:null);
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

// No transport here. The preview evaluates the same deadlines as the outbox
// but only shows a report to the owner. A slot is identified by time, not by
// the type of notice: the sheet can arrive just as the 72-hour job becomes due.
function evaluateDraft(row,job,now){
  const due=Number(job.due);
  const item={due,name:short(row.name),subject:job.subject};
  const skip=reason=>({...item,reason});
  if(due>now)return skip('Not due yet');
  if(now-due>=HOUR)return skip('Outside the one-hour preview window');
  if(job.kind==='reminder'){
    const slot=row.status==='confirmed'?row:row.booked;
    if(!slot||slot.start<=now)return skip('No upcoming confirmed time');
    if(job.body&&!job.body.includes(when(slot.start)))return skip('Appointment time changed');
  }else if(['approve','accept','offer'].includes(job.kind)&&row.holdUntil&&row.holdUntil<=now){
    return skip('Hold expired');
  }
  const current=messages(row,job.kind==='reminder'?'note':job.kind,due-1)
    .find(m=>m.audience==='customer'&&m.kind===job.kind&&
      (m.kind==='reminder'?m.due===due:m.subject===job.subject&&m.body===job.body));
  if(!current)return skip(job.kind==='reminder'?'No reminder due for this status':'Booking changed');
  return {...item,subject:current.subject,body:current.body.split('\n\nView appointment')[0]};
}

function timingExample({day,scenario}){
  const date=typeof day==='string'&&/^20\d\d-\d\d-\d\d$/.test(day)&&Date.parse(day);
  check(Number.isFinite(date)&&new Date(date).toISOString().slice(0,10)===day&&isWeekday(day),
    'Choose a valid Monday through Friday.');
  check(['missing','submitted','late','waiting','checks','consultation','drop','cancelled','moved'].includes(scenario),
    'Choose a sample visit.');
  const service=scenario==='consultation'?'Tuning consultation':scenario==='drop'?'Build drop-off':'Hub dyno tuning';
  const start=slotStart(day,10);
  const visit={id:'example',name:'Alex Taylor',service,duration:durationFor(service),
    consultation:noDeposit(service),start,status:'confirmed'};
  if(['waiting','checks'].includes(scenario)){
    visit.baseFile=true;
    visit.received=visit.delivered=scenario==='checks';
  }
  // Exercise the actual reminder generator at each deadline, plus the
  // intentionally empty 48-hour window. No sample touches stored records.
  const slots=[['7 days before',start-168*HOUR],['72 hours before',dueAt(start)],
    ['48 hours before',start-48*HOUR],['24 hours before',start-24*HOUR],['Appointment day',slotStart(day,7)]];
  const items=slots.map(([label,due])=>{
    const row={...visit};
    if(['submitted','waiting','checks','cancelled','moved'].includes(scenario)||
      (scenario==='late'&&due>=start-60*HOUR))row.sheet={};
    if(due>=start-60*HOUR){
      if(scenario==='cancelled')row.status='cancelled';
      if(scenario==='moved')row.start=start+2*HOUR;
    }
    const result=evaluateDraft(row,{kind:'reminder',due,body:card(visit)},due);
    return {...result,label};
  });
  return {mode:'sample',start,service,items};
}

// Called only from the signed-in owner route inside the shop transaction.
// Customer rows have no Gmail delivery state. attempted_at records one owner
// rehearsal per draft, including skipped ones. Saved copies remain unchanged.
export async function previewQueue(db,input,now=Date.now()){
  if(input.mode==='sample')return timingExample(input);
  check(input.mode==='due'&&Object.keys(input).every(key=>['action','mode'].includes(key)),
    'Use the server clock for saved visits.');
  const {rows}=await db.query(
    "SELECT m.mail_key AS key,m.kind,m.due_ms AS due,m.subject,m.body,a.record "+
    "FROM shop_mail m JOIN shop_appointments a ON a.id=m.appointment_id "+
    "WHERE m.audience='customer' AND m.status='preview' AND m.attempted_at IS NULL AND m.due_ms<=$1 "+
    "ORDER BY m.due_ms DESC,m.mail_key LIMIT 51 FOR UPDATE OF m SKIP LOCKED",[now]);
  const batch=rows.slice(0,50);
  if(!batch.length)return {mode:'due',at:now,more:false,items:[]};
  const checked=await db.query(
    "UPDATE shop_mail SET attempted_at=now() WHERE mail_key=ANY($1::text[]) "+
    "AND audience='customer' AND status='preview' AND attempted_at IS NULL AND due_ms<=$2 RETURNING mail_key",
    [batch.map(m=>m.key),now]);
  const keys=new Set(checked.rows.map(m=>m.mail_key));
  return {mode:'due',at:now,more:rows.length>batch.length,
    items:batch.filter(m=>keys.has(m.key)).map(m=>({key:m.key,...evaluateDraft(m.record,m,now)}))};
}

// The preview sends a copy of the saved customer text only to the fixed shop inbox.
// Use the stored appointment ID for the button, never a URL from a request field.
function htmlCopy(message){
  const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const link=message.privateUrl||origin+'/request-tune?visit='+encodeURIComponent(message.appointment_id)+'#tune-details';
  const heading=escape(message.subject.replace(/^\[EFItrix test\] /,''));
  const cta=heading.startsWith('Time approved')?'Review appointment &amp; deposit':
    heading.includes('sheet needed')?'Complete build sheet':heading.includes('startup file')?'View files &amp; checks':'View appointment';
  const [intro,tail]=message.body.split('\n\nView appointment\n');
  if(!tail?.startsWith(link+'\n'))throw Error('Missing appointment link');
  const parts=intro.split('\n\n').map(s=>escape(s).replaceAll('\n','<br>'));
  const slot=parts.pop();
  const greeting=parts.shift();
  return [
    '<!doctype html><html lang="en"><body style="margin:0;background:#edf0f2;font:16px Arial,sans-serif;color:#20262b">',
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:20px 10px">',
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:570px;background:#fff;text-align:left;border-radius:10px">',
    '<tr><td style="background:#141a1f;border-top:4px solid #ff772c;padding:20px 24px;font:bold italic 25px Arial;color:white">EFI<span style="color:#ff883e">trix</span></td></tr>',
    '<tr><td style="padding:22px 24px;color:#20262b;font:16px/1.55 Arial,sans-serif">',
    '<h1 style="font:bold 25px/1.2 Arial;margin:0 0 18px">'+heading+'</h1>',
    greeting+'<p>'+parts.shift()+'</p>',
    '<div style="background:#eef3f6;border-left:4px solid #f67529;padding:14px 16px;font-weight:bold">'+slot+'</div>',
    parts.map(p=>'<p>'+p+'</p>').join(''),
    message.sample?'<p style="font-size:14px;color:#506070">Example only · Appointment button disabled</p>':'<a style="background:#ff812f;color:#10161b;display:inline-block;text-decoration:none;border-radius:5px;padding:14px 20px;font:bold 16px Arial" href="'+escape(link)+'">'+cta+'</a>',
    message.privateUrl?'<p style="font-size:13px;color:#52606a">This link is private and expires in seven days. Please don’t forward it.</p>':'',
    '<p style="margin:22px 0 0">EFItrix<br><span style="font-size:13px;color:#52606a">Professional Tuning &amp; Airflow Research</span></p>',
    '</td></tr></table><p style="font:12px Arial;color:#596671">Preview #1 · Owner test only · No payment will be taken</p>',
    '</td></tr></table></body></html>'
  ].join('');
}

export function envelope(message){
  const copy=message.kind==='approval-copy';
  const fuel=message.kind==='fuel-availability';
  if(fuel&&!singleAddress(message.replyTo))throw Error('Invalid reply address');
  if(message.audience!=='owner'||(!copy&&!fuel&&!['request','reschedule','account-access'].includes(message.kind)))throw Error('Only owner messages can leave Preview #1');
  const lines=(s,n)=>Buffer.from(s).toString('base64').match(new RegExp('.{1,'+n+'}','g'));
  const subject=message.subject.match(/.{1,24}/gu).map(s=>'=?UTF-8?B?'+Buffer.from(s).toString('base64')+'?=').join('\r\n ');
  const raw=['From: EFItrix Shop <'+inbox+'>','To: '+inbox,'Subject: '+subject,
    'MIME-Version: 1.0'];
  if(fuel)raw.push('Reply-To: '+message.replyTo);
  const boundary='efi-preview-alternative';
  if(copy)raw.push('Content-Type: multipart/alternative; boundary="'+boundary+'"','','--'+boundary);
  const plain=(message.sample?message.body.split('\n\nView appointment')[0]:message.body)+(copy?'\n\nPreview #1 · Owner test only · No payment will be taken':'');
  raw.push('Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',
    ...lines(plain.replace(/\r?\n/g,'\r\n'),76),'');
  if(copy)raw.push('--'+boundary,'Content-Type: text/html; charset=UTF-8','Content-Transfer-Encoding: base64','',
    ...lines(htmlCopy(message),76),'','--'+boundary+'--','');
  return Buffer.from(raw.join('\r\n')).toString('base64url');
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

// Manual owner test only. Claim a live approval once, even across tabs.
// Only a definite send failure may be retried. Never change the customer draft.
export async function testApproval(pool,key,cfg,deliver=sendApproval){
  const claim=await pool.query(
    "INSERT INTO shop_mail(mail_key,appointment_id,audience,kind,due_ms,subject,body,status,attempted_at) "+
    "SELECT 'copy/'||m.mail_key,m.appointment_id,'owner','approval-copy',$2,'[EFItrix test] '||m.subject,m.body,'sending',now() "+
    "FROM shop_mail m JOIN shop_appointments a ON m.appointment_id=a.id "+
    "WHERE m.mail_key=$1 AND m.audience='customer' AND m.status='preview' "+
    "AND EXISTS (SELECT 1 FROM shop_owner WHERE singleton AND gmail_refresh IS NOT NULL) "+
    "ON CONFLICT(mail_key) DO UPDATE SET status='sending',attempted_at=now(),due_ms=excluded.due_ms "+
    "WHERE shop_mail.status='failed' AND shop_mail.kind='approval-copy' "+
    "RETURNING mail_key,appointment_id,audience,kind,subject,body",
    [key,Date.now()]);
  const job=claim.rows[0];
  if(!job)return 'skipped';
  const account=await pool.query('SELECT gmail_refresh,record FROM shop_owner CROSS JOIN shop_appointments WHERE singleton AND id=$1',[job.appointment_id]);
  const row=account.rows[0].record;
  if(row){
    job.privateUrl=portalLink(row,cfg).url;
    job.body=job.body.replace(origin+'/request-tune?visit='+row.id+'#tune-details',job.privateUrl);
  }
  const state=await deliver(job,account.rows[0].gmail_refresh,cfg);
  await pool.query("UPDATE shop_mail SET status=$2 WHERE mail_key=$1 AND status='sending'",[job.mail_key,state]);
  return state;
}

// Sample scenarios are independent of stored visits, calendars and payment state.
export function examples(now=Date.now()){
  const day=86400000;
  const r={id:'example',name:'Alex Taylor',make:'Chevrolet',year:'2017',model:'Corvette Z06',
    service:'Hub dyno tuning',duration:5,status:'confirmed',start:Date.parse('2027-02-10T15:00:00Z'),
    holdUntil:Date.parse('2027-02-02T17:00:00Z')};
  const base={baseFile:true,sheet:{},ecu:'E92'};
  const items=[];
  const add=(key,action,params={},all=false)=>{
    const generated=messages({...r,...params},action,r.holdUntil-day).filter(m=>m.audience==='customer');
    const list=all?generated.filter(m=>m.kind==='reminder'):generated.slice(0,1);
    list.forEach((m,i)=>items.push({...m,key:'sample/'+key+'/'+i,sample:true,due:now}));
  };
  add('request','request',{status:'pending'});
  add('approval','approve',{status:'approved'});
  add('startup','request',{...base,status:'pending'});
  add('base','approve',{...base,status:'approved'});
  add('paid','pay');add('waived','waive');add('sheet','sheet',{sheet:{}});
  add('file','receive',{...base,received:true});add('deliver','deliver',{...base,delivered:true,received:true});
  add('checks','checks',{...base,ready:true});
  add('move','reschedule',{status:'pending',booked:{start:r.start-day,duration:5}});
  add('offer','offer',{status:'offered'});add('declined','decline',{status:'declined'});
  add('expired','expire',{status:'expired'});add('cancel','cancel',{status:'cancelled'});
  add('refund','refund',{status:'cancelled'});add('review','payment-review',{status:'payment-review'});
  add('due','note',{},true);add('reminder','note',{sheet:{}},true);
  add('thanks','complete',{status:'completed'});
  return items;
}
export async function sampleTest(pool,key,cfg,deliver=sendApproval){
  const m=examples().find(x=>x.key===key);
  if(!m)return 'skipped';
  const {rows:[account]}=await pool.query('SELECT gmail_refresh FROM shop_owner WHERE singleton');
  if(!account?.gmail_refresh)return 'skipped';
  const claim=await pool.query("INSERT INTO shop_sample_mail(sample,status) VALUES($1,'sending') ON CONFLICT(sample) DO UPDATE SET attempted_at=now(),status='sending' WHERE shop_sample_mail.status='failed' OR (shop_sample_mail.status='accepted' AND shop_sample_mail.attempted_at<now()-interval '1 minute')",[key]);
  if(!claim.rowCount)return 'skipped';
  const state=await deliver({...m,appointment_id:'example',subject:'[EFItrix test] '+m.subject,kind:'approval-copy',audience:'owner'},account.gmail_refresh,cfg);
  await pool.query('UPDATE shop_sample_mail SET status=$2 WHERE sample=$1',[key,state]);
  return state;
}

export async function outbox(pool){
  const {rows:[account]}=await pool.query('SELECT gmail_refresh IS NOT NULL AS connected FROM shop_owner WHERE singleton');
  const {rows}=await pool.query(
    "SELECT mail_key AS key, appointment_id AS id, audience,kind,due_ms AS due,subject,body, attempted_at AS checked, "+
    "CASE WHEN status='sending' AND attempted_at<now()-interval '1 minute' THEN 'unknown' ELSE status END AS status "+
    "FROM shop_mail ORDER BY due_ms DESC,audience DESC");
  const tests=(await pool.query("SELECT sample,CASE WHEN status='sending' AND attempted_at<now()-interval '1 minute' THEN 'unknown' ELSE status END AS status,attempted_at FROM shop_sample_mail")).rows;
  return {connected:account.connected,examples:examples(),tests,items:rows.map(row=>({...row,due:Number(row.due)}))};
}
