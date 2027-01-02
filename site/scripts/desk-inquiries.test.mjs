import test from 'node:test';
import assert from 'node:assert/strict';
import {appointmentPayload,appointmentTypes} from '../src/scheduling.mjs';
import {inquiryMatch} from '../src/desk-demo.mjs';
import {formInquiry,fileInquiry,manageInbox} from '../server/inquiries.mjs';
import {handler} from '../server/handler.mjs';
import {fuelRequest} from '../server/fuel-request.mjs';
import {origin} from '../server/google.mjs';

const ctx={site:{id:'8082eb07-4619-4937-891f-2183a436cab9'},deploy:{context:'deploy-preview'}};
const cfg=JSON.stringify({web:{client_id:'sample.apps.googleusercontent.com',client_secret:'sample-configuration-only'}});
const driver={name:'Sample Driver',email:'Driver@example.com'};
function form(kind='quote',details={}){
  const data=new FormData();
  for(const [k,v] of Object.entries({...driver,vehicle:'Viper',details:'Need assistance',...details}))data.set(k,v);
  return Object.fromEntries(appointmentPayload(data,appointmentTypes.find(t=>t.id===kind)));
}
test('a quote copies the PO, project and contact, with no trusted IDs or status',async()=>{
  const message=formInquiry({...form('quote',{shop:'Sample Motors',po:'ABC123'}),visit:'not-trusted',draft:'untrusted',status:'Closed'});
  assert.equal(message.email,'driver@example.com');
  assert.equal(message.context,'Viper');
  assert.equal(message.type,'Quote');
  assert.match(message.body,/Shop: Sample Motors\nPurchase order: ABC123/);
  for(const field of ['visit','draft','status'])assert.ok(!(field in message));
  const keys=[];
  const pool={query:async(sql,[id])=>{assert.match(sql,/ON CONFLICT\(id\) DO NOTHING/);keys.push(id)}};
  await fileInquiry(pool,message,300050);
  await fileInquiry(pool,message,300100);
  await fileInquiry(pool,{...message,context:'Camaro'},300150);
  assert.equal(keys[0],keys[1]);
  assert.notEqual(keys[0],keys[2]);
});
test('a change can suggest one matching appointment while the original booking is still held',()=>{
  const item=formInquiry(form('change',{action:'Reschedule',original:'2027-01-04T09:15',date:'2027-01-05',time:'10:00'}));
  const row={id:'held',email:driver.email,day:'2027-01-05',hour:10,booked:{day:'2027-01-04',hour:9.25}};
  assert.match(item.body,/Requested: 2027-01-05/);
  assert.equal(inquiryMatch(item,[row]),row);
  assert.equal(inquiryMatch(item,[row,{...row,id:'other'}]),undefined);
  assert.equal(inquiryMatch(item,[{...row,email:'other@example.com'}]),undefined);
  assert.equal(inquiryMatch(item,[{...row,booked:null}]),undefined);
});
test('malformed form copies cannot populate the inbox',()=>{
  for(const patch of [{'bot-field':'spam'},{email:'driver@example.com\nBcc: abc@example.com'},{goals:'x'},{phone:{number:1}},
    {service:'Hub dyno tuning'},{name:'x'.repeat(121)},{goals:'Vehicle: Viper\n'+ 'x'.repeat(5000)}]){
    assert.throws(()=>formInquiry({...form(),...patch}));
  }
});
test('inbox and draft edits require an active owner session before access to messages',async()=>{
  for(const action of ['inbox','edit-inquiry']){
    const request=(cookie='')=>new Request(origin+'/.netlify/functions/shop',{method:'POST',
      headers:{origin,'content-type':'application/json',cookie},body:JSON.stringify({action})});
    const fail=()=>assert.fail('Must not open database');
    assert.equal((await handler(request(),ctx,fail,cfg)).status,401);
    const pool=()=>({query:async sql=>{assert.match(sql,/FROM shop_access/);return {rowCount:0}}});
    assert.equal((await handler(request('__Host-efi-session=expired'),ctx,pool,cfg)).status,401);
  }
});
test('owner can retrieve requests and update draft and status without editing or overwriting a newer message',async()=>{
  const message=formInquiry(form());
  const row={id:'a'.repeat(43),message,draft:'',status:'New',revision:0,received_at:new Date('2027-01-01T12:00Z')};
  const pool={query:async(sql,args)=>{
    if(sql.includes('FROM shop_access'))return {rowCount:1};
    if(sql.startsWith('SELECT')){assert.match(sql,/FROM shop_inquiries/);return {rows:[row]}}
    assert.match(sql,/UPDATE shop_inquiries .* revision=\$4/);
    const [draft,status,id,revision]=args;
    if(row.revision!==revision || row.id!==id)return {rows:[]};
    Object.assign(row,{status,draft,revision:revision+1});
    return {rows:[row]};
  }};
  const req=new Request(origin+'/.netlify/functions/shop',{method:'POST',headers:{origin,
    'content-type':'application/json',cookie:'__Host-efi-session=sample'},body:'{"action":"inbox"}'});
  const response=await handler(req,ctx,()=>pool,cfg);
  assert.equal(response.status,200);
  assert.match(response.headers.get('cache-control'),/no-store/);
  const {items}=await response.json();
  assert.equal(items[0].name,driver.name);
  assert.equal(items[0].at,row.received_at.getTime());
  const args={action:'edit-inquiry',revision:0,id:row.id,draft:'Review test quote',status:'In progress'};
  const {item}=await manageInbox(pool,args);
  assert.equal(item.revision,1);
  assert.equal(item.draft,args.draft);
  assert.equal(item.status,'In progress');
  await assert.rejects(manageInbox(pool,args),e=>e.status===409);
  for(const patch of [{status:'Sent'},{draft:'x'.repeat(3001)},{revision:-1},{id:'a'}])
    await assert.rejects(manageInbox(pool,{...args,...patch}),e=>e.status===400);
});
test('accepted fuel inquiry mirrors once, only after Gmail success',async()=>{
  const body=JSON.stringify({...driver,brand:'VP',blend:'C85',date:'',qty:5,unit:'gallons'});
  const req=()=>new Request(origin+'/.netlify/functions/fuel-availability',{method:'POST',headers:{origin,'content-type':'application/json'},body});
  let mailed=0;
  const saved=[];
  const pool=()=>({query:async(sql,args)=>{
    if(sql.includes('gmail_refresh'))return {rows:[{gmail_refresh:'sample'}]};
    saved.push(args[1]);
  }});
  const res=await fuelRequest(req(),ctx,pool,cfg,async()=>{mailed++;return 'accepted'});
  assert.equal(res.status,200);
  assert.equal(mailed,1);
  assert.equal(saved[0].type,'Race fuel');
  assert.match(saved[0].body,/VP C85/);
  await fuelRequest(req(),ctx,pool,cfg,async()=>'failed');
  assert.equal(saved.length,1);
});
