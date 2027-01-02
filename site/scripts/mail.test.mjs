import test from 'node:test';
import assert from 'node:assert/strict';
import { begin,origin } from '../server/google.mjs';
import { messages,envelope,sendApproval,recordMail,dispatch,testApproval } from '../server/mail.mjs';
import { slotStart } from '../src/booking-preview.mjs';

const hour=3600000,start=slotStart('2027-03-17',10),now=start-180*hour;
const r={id:'sample',service:'Hub dyno tuning',start,duration:5,status:'pending',name:'Test\r\nCc: other@example.com',email:'driver@example.com',year:'2017',make:'Chevy',model:'Corvette'};
const [owner,preview]=messages(r,'request',now);
const confirmed={...r,status:'confirmed'};
const notices=(row,time=now)=>messages(row,'sheet',time).filter(m=>m.kind==='reminder').map(m=>[(start-m.due)/hour,m.subject]);
test('Gmail consent is separate from sign-in and Calendar',()=>{
  const scopes=mode=>new URL(begin({client_id:'test',client_secret:'sample'},mode).url).searchParams.get('scope');
  assert.equal(scopes('gmail'),'openid email https://www.googleapis.com/auth/gmail.send');
  assert.doesNotMatch(scopes(true)+scopes(false),/gmail/);
});
test('only pending requests and changes generate an owner message',()=>{
  assert.equal(owner.audience,'owner');
  assert.ok(owner.body.includes(origin+'/admin#sample'));
  assert.equal(preview.audience,'customer');
  assert.equal(messages(r,'reschedule',now).filter(m=>m.audience==='owner').length,1);
  for(const a of ['approve','request','offer','pay','waive','accept','decline','sheet','cancel','complete','expire','note','deliver']){
    assert.ok(messages(confirmed,a,now).every(m=>m.audience==='customer'));
  }
});
test('approval MIME has a fixed destination and cannot forward customer copy',async()=>{
  assert.throws(()=>envelope(preview));
  const decoded=Buffer.from(envelope(owner),'base64url').toString();
  const [head,body]=decoded.split('\r\n\r\n');
  assert.deepEqual(head.split('\r\n').filter(l=>/^(?:to|cc|bcc):/i.test(l)),['To: efitrix@gmail.com']);
  assert.doesNotMatch(head,/example.com/i);
  assert.match(Buffer.from(body,'base64').toString(),/admin#sample/);
  let count=0;
  const send=async()=>{count++;return Response.json({id:'one'})};
  const stub=async()=> 'sample';
  assert.equal(await sendApproval(preview,'',{},send,stub),'failed');
  assert.equal(await sendApproval(owner,'',{},send,stub),'accepted');
  assert.equal(count,1);
  assert.equal(await sendApproval(owner,'',{},async()=>{throw Error()},stub),'unknown');
  assert.equal(await sendApproval(owner,'',{},async()=>new Response(null,{status:403}),stub),'failed');
});
test('reminder windows are exclusive, skip missed times and respect the original booking',()=>{
  assert.deepEqual(notices(confirmed).map(([t])=>t),[168,72]);
  const submitted={...confirmed,sheet:{}};
  assert.deepEqual(notices(submitted).map(([t])=>t),[72,24,3]);
  assert.deepEqual(notices(submitted,start-72*hour).map(([t])=>t),[24,3]);
  assert.deepEqual(notices({...r,start:start+24*hour,booked:{start,duration:5}}),notices(confirmed));
  assert.deepEqual(notices({...confirmed,consultation:true}).map(([t])=>t),[24]);
  assert.deepEqual(notices({...submitted,status:'cancelled'}),[]);
});
test('deposit, startup file, readiness and completed follow-ups are distinct',()=>{
  const approved={...r,status:'approved',holdUntil:now+24*hour};
  assert.match(messages(approved,'approve',now)[0].body,/\$100/);
  assert.match(messages({...approved,baseFile:true},'approve',now)[0].body,/\$250/);
  const base={...confirmed,baseFile:true,sheet:{}};
  assert.match(messages(base,'pay',now)[0].body,/base or OE/);
  assert.match(messages({...base,received:true,delivered:true},'deliver',now)[1].body,/readiness/);
  const checked=messages({...base,received:true,delivered:true,ready:true},'checks',now);
  assert.match(checked[0].subject,/checks received/);
  for(const m of checked.filter(x=>x.kind==='reminder'))assert.doesNotMatch(m.body,/readiness/);
  assert.equal(messages({...base,status:'completed'},'complete',now).length,1);
});
test('repeated event produces only one dispatch key and a superseded claim cannot send',async()=>{
  const seen=new Set();
  const db={query:async(sql,args)=>{
    if(!sql.startsWith('INSERT'))return {rows:[]};
    const before=seen.size;seen.add(args[0]);return {rowCount:seen.size-before};
  }};
  const key=await recordMail(db,r,'request',now,1);
  assert.ok(key);
  assert.equal(await recordMail(db,r,'request',now,1),undefined);
  assert.equal(seen.size,2);
  assert.equal(await dispatch(db,key,{}),undefined);
});

test('approval test renders saved copy in both formats with one fixed recipient',()=>{
  for(const baseFile of [false,true]){
    const [draft]=messages({...r,name:'Alex',model:'<Z06>',baseFile,status:'approved',holdUntil:now+24*hour},'approve',now);
    assert.throws(()=>envelope(draft));
    const raw=Buffer.from(envelope({...draft,audience:'owner',kind:'approval-copy',appointment_id:r.id}),'base64url').toString();
    const [head,text,html]=raw.split('--efi-preview-alternative');
    const decode=part=>Buffer.from(part.split('\r\n\r\n')[1],'base64').toString();
    assert.deepEqual(head.split('\r\n').filter(l=>/^(?:to|cc|bcc):/i.test(l)),['To: efitrix@gmail.com']);
    assert.match(head,/multipart\/alternative/);
    assert.ok(decode(text).replaceAll('\r\n','\n').includes(draft.body));
    const content=decode(html);
    assert.ok(content.includes('href="'+origin+'/request-tune?visit=sample#tune-details"'));
    assert.ok(content.includes(baseFile?'$250':'$100'));
    assert.ok(content.includes('&lt;Z06&gt;'));
    assert.doesNotMatch(content,/<Z06>|driver@example.com|\/admin/);
    assert.match(content,/waiver code/);
    assert.match(content,/24 hours/);
  }
});
test('manual test only delivers a successful database claim once',async()=>{
  let claimed=false,count=0;
  const pool={query:async(sql,args)=>{
    if(sql.startsWith('INSERT')){
      assert.match(sql,/m.audience='customer' AND m.status='preview'/);
      assert.match(sql,/shop_mail.status='failed'/);
      if(claimed)return {rows:[]};
      claimed=true;
      return {rows:[{mail_key:'copy/sample',kind:'approval-copy',audience:'owner'}]};
    }
    if(sql.startsWith('SELECT'))return {rows:[{gmail_refresh:'sample'}]};
    assert.deepEqual(args,['copy/sample','accepted']);return {};
  }};
  const deliver=async()=>{count++;return 'accepted'};
  const send=()=>testApproval(pool,'sample',{},deliver);
  assert.deepEqual(await Promise.all([send(),send()]),['accepted','skipped']);
  assert.equal(count,1);
});
