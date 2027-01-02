import test from 'node:test';
import assert from 'node:assert/strict';
import {messages,previewQueue} from '../server/mail.mjs';
import {slotStart,when} from '../src/booking-preview.mjs';
import {handler} from '../server/handler.mjs';
import {origin} from '../server/google.mjs';

const hour=3600000,day='2027-03-15',start=slotStart(day,10),due=start-72*hour;
const visit={id:'one',status:'confirmed',duration:5,service:'Hub dyno tuning',name:'Alex',start};
const sample=(scenario,date=day)=>previewQueue(null,{mode:'sample',day:date,scenario});
const drafts=(r=visit)=>messages(r,'note',start-180*hour);
const job=(m,record=visit,key='one')=>({...m,key,record,due:String(m.due)});
const check=(db,time=due)=>previewQueue(db,{action:'preview-mail',mode:'due'},time);

test('only the signed-in owner can request timing reports on Preview #1',async()=>{
  const db={release(){},async query(sql){
    if(sql.startsWith('SELECT 1 FROM shop_access'))return {rowCount:1};
    if(sql.startsWith('SELECT * FROM shop_owner'))return {rows:[{}]};
    assert.ok(['BEGIN','COMMIT','ROLLBACK'].includes(sql));
    return {rows:[]};
  }};
  const owner={cookie:'__Host-efi-session=example'};
  const call=(headers={},query='',context='deploy-preview')=>handler(new Request(origin+'/.netlify/functions/shop'+query,{
    method:'POST',headers:{origin,'content-type':'application/json',...headers},
    body:JSON.stringify({action:'preview-mail',mode:'sample',day,scenario:'late',id:'sample'})
  }),{site:{id:'8082eb07-4619-4937-891f-2183a436cab9'},deploy:{context}},
    ()=>({query:db.query,connect:async()=>db}),
    JSON.stringify({web:{client_id:'sample.apps.googleusercontent.com',client_secret:'test-configuration-only'}}));
  assert.equal((await call()).status,401);
  assert.equal((await call(owner,'','production')).status,404);
  assert.equal((await call({...owner,'x-visit-key':'example'})).status,403);
  assert.equal((await call(owner,'?action=account')).status,403);
  assert.equal((await call({...owner,'x-booking-key':'x'.repeat(43)},'?action=trial')).status,403);
  const result=await call(owner);
  assert.equal(result.status,200);
  assert.equal((await result.json()).items.length,5);
});

function mailbox(rows){
  const checked=new Set();
  return {async query(sql,[values,time]){
    assert.match(sql,/audience='customer' AND (m\.)?status='preview'/);
    assert.match(sql,/attempted_at IS NULL/);
    if(sql.startsWith('SELECT')){
      assert.match(sql,/due_ms<=\$1.*LIMIT 51 FOR UPDATE OF m SKIP LOCKED/);
      return {rows:rows.filter(m=>!checked.has(m.key)&&Number(m.due)<=values).slice(0,51)};
    }
    assert.match(sql,/^UPDATE shop_mail SET attempted_at=now\(\).*due_ms<=\$2 RETURNING mail_key/);
    const claimed=[];
    for(const key of values){
      if(checked.has(key))continue;
      assert.ok(rows.some(m=>m.key===key&&Number(m.due)<=time));
      checked.add(key);
      claimed.push({mail_key:key});
    }
    return {rows:claimed};
  }};
}

test('a sample clock never touches saved drafts or sends mail',async()=>{
  const expected={missing:[168,72],submitted:[72,24,3],late:[168,72,24,3],
    waiting:[72,24,3],checks:[72,24,3],consultation:[24],drop:[24],cancelled:[72],moved:[72]};
  for(const [scenario,hours] of Object.entries(expected)){
    const report=await sample(scenario);
    const messages=report.items.filter(i=>!i.reason);
    assert.deepEqual(messages.map(m=>(start-m.due)/hour),hours);
    assert.ok(report.items.find(i=>i.label==='48 hours before').reason);
    if(scenario==='missing'||scenario==='late'){
      const deadline=start-48*hour;
      assert.equal(report.items[2].due,deadline);
      assert.match(report.items[2].reason,/build sheet deadline/);
      assert.ok(messages.slice(0,2).every(m=>m.body.includes(when(deadline))));
    }
    assert.ok(messages.every(m=>m.body&&!m.body.includes('http')));
    if(scenario==='late'){
      assert.match(messages[1].subject,/Build sheet needed/);
      assert.match(messages[2].subject,/Appointment reminder/);
    }
    if(scenario==='waiting')assert.ok(messages.every(m=>m.body.includes('OE file')));
    if(scenario==='checks')assert.ok(messages.every(m=>m.body.includes('readiness checks')));
  }
  for(const date of ['2027-02-30','2027-03-14','invalid',null])await assert.rejects(sample('late',date),/Monday/);
  await assert.rejects(sample('invalid'),/sample visit/);
  await assert.rejects(previewQueue(null,{mode:'due',now:start}),/server clock/);
  await assert.rejects(previewQueue(null,{mode:'send'}),/server clock/);
});

test('day-of is 7 AM Eastern and elapsed deadlines stay correct across both DST changes',async()=>{
  for(const day of ['2027-03-15','2027-11-08']){
    const {items,start}=await sample('submitted',day);
    assert.equal(items[1].due,start-72*hour);
    assert.equal(items[3].due,start-24*hour);
    assert.equal(items[4].due,slotStart(day,7));
    assert.match(when(items[4].due),/7:00 AM/);
  }
});

test('the 72-hour check re-reads the sheet at processing, with one claim across concurrent tabs',async()=>{
  const stale=drafts()[1];
  assert.match(stale.subject,/Build sheet needed/);
  const db=mailbox([job(stale,{...visit,sheet:{}})]);
  assert.deepEqual((await check(db,due-1)).items,[]);
  const runs=await Promise.all([check(db),check(db)]);
  const items=runs.flatMap(r=>r.items);
  assert.equal(items.length,1);
  assert.match(items[0].subject,/Appointment reminder/);
  assert.doesNotMatch(items[0].body,/due now/);
  assert.deepEqual((await check(db)).items,[]);
});

test('expired, cancelled and moved reminders are suppressed, original time remains valid pending approval',async()=>{
  const old=drafts()[1];
  const pending={...visit,status:'pending',start:start+hour,booked:{start,duration:5}};
  const result=await check(mailbox([
    job(old,{...visit,status:'cancelled'},'cancelled'),
    job(old,{...visit,start:start+hour},'moved'),
    job(drafts()[0],visit,'stale'),
    job(drafts(pending)[1],pending,'pending')
  ]));
  assert.deepEqual(result.items.filter(i=>!i.reason).map(i=>i.key),['pending']);
  assert.match(result.items[3].body,/Hub dyno tuning/);
  assert.ok(result.items[3].body.includes(when(start)));
  assert.ok(!result.items[3].body.includes(when(pending.start)));
});

test('due transitions respect a superseding approval and reports are bounded',async()=>{
  const request={...visit,status:'pending'};
  const draft=messages(request,'request',due).find(m=>m.audience==='customer');
  const db=mailbox(Array.from({length:52},(_,i)=>job(draft,i?request:visit,String(i))));
  const first=await check(db);
  assert.equal(first.items.length,50);
  assert.equal(first.more,true);
  assert.equal(first.items[0].reason,'Booking changed');
  assert.match(first.items[1].subject,/received your appointment request/);
  const second=await check(db);
  assert.equal(second.items.length,2);
  assert.equal(second.more,false);
  assert.equal((await check(db)).items.length,0);
});
