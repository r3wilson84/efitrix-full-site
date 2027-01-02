import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {portalLink,publicVisit,validatePortal,storeFile,getFile,fileDetails} from '../server/portal.mjs';
import {testKey,checkout,readPayment,refund,verifyEvent,markPaid,stripeClient} from '../server/payments.mjs';
import {examples,messages,envelope,testApproval} from '../server/mail.mjs';
import {handler} from '../server/handler.mjs';
import {origin,callback} from '../server/google.mjs';
import {transition,expire} from '../server/appointments.mjs';

const cfg={client_secret:'sample-configuration-only',client_id:'example.apps.googleusercontent.com'};
const now=Date.parse('2027-01-04T14:00:00Z'),day=86400000;
const sample={id:'visit1',name:'Alex',service:'Hub dyno tuning',notes:'internal',code:'private',status:'approved',start:now+7*day,duration:5,holdUntil:now+day,log:[],year:'2017',model:'Corvette',make:'Chevrolet'};
const token=(r=sample,time=now)=>new URL(portalLink(r,cfg,time).url).hash.slice(5);

test('private links bind to one visit, expire, rotate and never grant shop actions',()=>{
  const key=token(),read={action:'read',id:sample.id};
  validatePortal(key,sample,read,cfg,now);
  for(const row of [{...sample,id:'visit2'},{...sample,generation:1},undefined])
    assert.throws(()=>validatePortal(key,row,read,cfg,now));
  assert.throws(()=>validatePortal(key,sample,read,cfg,now+7*day));
  for(const action of ['refund','approve','offer','receive','deliver','revoke','portal-link','note','settings','request','test-approval','retry-mail','connect','stripe-event'])
    assert.throws(()=>validatePortal(key,sample,{...read,action},cfg,now));
  const clean=publicVisit({...sample,intent:'pi_123',generation:1});
  for(const key of ['notes','code','log','intent','generation'])assert.ok(!(key in clean));
});
test('a portal read without an owner session returns a single record and no other shop data',async()=>{
  const db={release(){},async query(sql){
    if(sql.startsWith('SELECT * FROM shop_owner'))return {rows:[{version:3,codes:[{code:'private'}],hours:{blocked:[]}}]};
    if(sql.startsWith('SELECT record'))return {rows:[{record:{...sample,status:'confirmed'}},{record:{...sample,id:'visit2'}}]};
    return {rows:[]};
  }};
  const send=action=>handler(new Request(callback,{method:'POST',headers:{'content-type':'application/json',origin,'x-visit-key':token(sample,Date.now())},body:JSON.stringify({action,id:'visit1'})}),
    {deploy:{context:'deploy-preview'},site:{id:'8082eb07-4619-4937-891f-2183a436cab9'}},()=>({connect:async()=>db}),JSON.stringify({web:cfg}));
  const response=await send('read');
  assert.equal(response.status,200);
  const data=await response.json();
  assert.equal(data.rows.length,1);
  assert.doesNotMatch(JSON.stringify(data),/internal|private|visit2|busy|codes|mail|notes/);
  assert.equal((await send('approve')).status,403);
});
test('file uploads validate limits, encrypt data, bind downloads and gate readiness',async()=>{
  const r={...sample,log:[],baseFile:true,status:'confirmed'},input={data:Buffer.from('fictional calibration').toString('base64'),name:'test.hpt',kind:'source'};
  let payload;
  const db={query:async(sql,args)=>{if(sql.startsWith('INSERT'))payload=args[2];return {rows:[{payload}]}}};
  for(const name of ['../sample.bin','script.exe','index.html'])assert.throws(()=>fileDetails({...input,name}));
  assert.throws(()=>fileDetails({...input,data:'a'.repeat(4194305)}));
  await assert.rejects(storeFile(db,r,{...input,kind:'shop'},cfg,true,now));
  assert.equal((await storeFile(db,r,input,cfg,true,now)).event,'receive');
  assert.ok(r.received&&!r.delivered);
  assert.notEqual(payload,input.data);
  const file=r.files[0].id;
  assert.equal((await getFile(db,r,{file},cfg)).data,input.data);
  await assert.rejects(getFile(db,{...r,id:'other'},{file},cfg));
  assert.equal((await storeFile(db,r,{...input,kind:'shop'},cfg,false,now)).event,'deliver');
  assert.equal(r.delivered,true);
});
test('a checkout uses exactly the server amount, expires with the hold, and verifies the payment',async()=>{
  assert.equal(testKey('sk_live_invalid'),'');
  assert.throws(()=>stripeClient('sk_live_invalid'));
  for(const baseFile of [true,false]){
    const r={...sample,baseFile,log:[]},amount=baseFile?25000:10000;
    const session={livemode:false,status:'open',id:'cs_test_123',amount_total:amount,currency:'usd',client_reference_id:r.id,url:'https://checkout.stripe.com/test',metadata:{hold:String(r.holdUntil)}};
    await checkout(r,async(path,p,key)=>{
      assert.equal(p['allowed_payment_method_types[0]'],'card');
      assert.ok(!('payment_method_types[0]' in p));
      assert.match(key,/^efi-v2-/); // Never replay the old parameter error.
      assert.equal(p['line_items[0][price_data][unit_amount]'],amount);
      assert.equal(p.expires_at,r.holdUntil/1000);
      assert.ok(key.includes(r.id));assert.doesNotMatch(p.success_url,/key=/);
      return session;
    },true,now);
    for(const bad of [{livemode:true},{amount_total:1},{currency:'cad'},{client_reference_id:'other'}])
      await assert.rejects(readPayment(r,async()=>({...session,...bad})));
    assert.equal(await readPayment(r,async()=>({...session,status:'complete',payment_status:'paid',payment_intent:'pi_123'})),'paid');
    markPaid(r,now);
    await refund(r,async(path,p)=>{assert.equal(p.amount,amount);return {id:'re_example',...p,currency:'usd',status:'succeeded'}},now);
    assert.equal(r.payment,'Refunded');
    await assert.rejects(refund(r,null,now));
  }
});
test('webhooks reject stale or altered payloads',()=>{
  const secret='whsec_example',text='{}',t=now/1000;
  const header='t='+t+',v1='+createHmac('sha256',secret).update(t+'.'+text).digest('hex');
  assert.ok(verifyEvent(text,header,secret,now));
  assert.ok(!verifyEvent(text+' ',header,secret,now));
  assert.ok(!verifyEvent(text,header,secret,now+301000));
});
test('preview refunds and expired holds produce distinct email events',async()=>{
  const r={...sample,log:[]};
  assert.equal(expire({rows:[r]},r.holdUntil).length,1);
  assert.match(messages(r,'expire',now)[0].subject,/expired/);
  r.status='confirmed';markPaid(r,now);
  transition({rows:[r]},{action:'cancel',id:r.id},now);
  await refund(r,null,now);
  assert.match(messages(r,'refund',now)[0].body,/\$100/);
  assert.equal(r.status,'cancelled');
});
test('every sample renders branded HTML and text for one fixed recipient, without private links',()=>{
  const samples=examples(now);
  assert.ok(samples.length>=22);
  assert.equal(samples.length,new Set(samples.map(x=>x.key)).size);
  for(const m of samples){
    const raw=Buffer.from(envelope({...m,kind:'approval-copy',audience:'owner',appointment_id:'example'}),'base64url').toString();
    assert.deepEqual(raw.split('\r\n').filter(l=>/^(to|cc|bcc):/i.test(l)),['To: efitrix@gmail.com']);
    const html=Buffer.from(raw.split('--efi-preview-alternative')[2].split('\r\n\r\n')[1],'base64').toString();
    assert.match(html,/Example only/);assert.doesNotMatch(html,/href=/);
  }
});
test('manual copies replace the shop-only link with expiring appointment access',async()=>{
  const m=messages(sample,'approve',now)[0];
  const pool={async query(sql){
    if(sql.startsWith('INSERT'))return {rows:[{...m,mail_key:'copy/1',kind:'approval-copy',audience:'owner',appointment_id:sample.id}]};
    if(sql.startsWith('SELECT'))return {rows:[{gmail_refresh:'demo',record:sample}]};
    return {};
  }};
  await testApproval(pool,'sample',cfg,async job=>{
    const url=new URL(job.privateUrl);
    assert.equal(url.searchParams.get('portal'),sample.id);
    validatePortal(url.hash.slice(5),sample,{id:sample.id,action:'read'},cfg);
    assert.ok(job.body.includes(job.privateUrl));
    assert.doesNotMatch(job.body,/\?visit=/);
    assert.ok(envelope(job));
    return 'accepted';
  });
});
