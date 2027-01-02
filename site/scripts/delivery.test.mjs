// Run with node --test scripts/delivery.test.mjs. No external accounts or sockets.
// Exercise the real templates and owner-copy claim with an in-memory mailbox.
import test from 'node:test';
import assert from 'node:assert/strict';
import {transition,HOUR} from '../server/appointments.mjs';
import {origin} from '../server/google.mjs';
import {envelope,messages,sendApproval,testApproval} from '../server/mail.mjs';
import {validatePortal} from '../server/portal.mjs';
import {remotePolicy,slotStart,when} from '../src/booking-preview.mjs';
import {durationFor} from '../src/shop-hours.mjs';

const cfg={client_secret:'local-rehearsal-only'};
const start=slotStart('2027-03-15',10),now=start-216*HOUR;
const customer={name:'Alex Taylor',email:'driver@example.com',id:'fixture',year:'2017',make:'Chevrolet',model:'Corvette',
  service:'Hub dyno tuning',day:'2027-03-15',hour:10,duration:5,start,status:'pending',log:[]};
function approve({startup=false,partner=false}={}){
  const row={...customer,log:[],...(startup?{baseFile:true,sheet:{},ecu:'E92'}:{})};
  const shop={name:'Copper Ridge',email:row.email,key:'demo',active:true};
  if(partner)row['shop-name']=shop.name;
  const state={rows:[row],hours:{blocked:[]},billing:[shop]};
  transition(state,{action:'approve',id:row.id,billingKey:partner?shop.key:undefined},now);
  return row;
}

// Model the claim constraint and bounce suppression locally. A successful
// transport response is acceptance only. A bounce arrives as a separate event.
function rehearsal(row){
  const states=new Map(),copies=[],bounced=new Set();
  function rejectAddress(id){
    const copy=copies.find(c=>c.id===id);
    if(copy)bounced.add(copy.address);
  }
  async function run(draft,outcome='accept'){
    assert.equal(draft.audience,'customer');
    assert.throws(()=>envelope(draft),/Only owner/);
    if(bounced.has(row.email))return 'suppressed';
    const key=[row.id,draft.kind,draft.due].join('/');
    const pool={async query(sql,[id,status]){
      if(sql.startsWith('INSERT')){
        assert.match(sql,/shop_mail.status='failed'/);
        if(states.has(id)&&states.get(id)!=='failed')return {rows:[]};
        states.set(id,'sending');
        return {rows:[{...draft,appointment_id:row.id,mail_key:id,kind:'approval-copy',audience:'owner'}]};
      }
      if(sql.startsWith('SELECT'))return {rows:[{record:row,gmail_refresh:'fixture'}]};
      assert.match(sql,/^UPDATE shop_mail/);
      states.set(id,status);
      return {};
    }};
    async function capture(_url,options){
      const raw=Buffer.from(JSON.parse(options.body).raw,'base64url').toString();
      const [headers,plain,html]=raw.split('--efi-preview-alternative');
      const decode=part=>Buffer.from(part.split('\r\n\r\n')[1],'base64').toString();
      const copy={headers,plain:decode(plain),html:decode(html),address:row.email};
      copies.push(copy);
      if(outcome==='throttle')return new Response(null,{status:429});
      if(outcome==='timeout')throw Error('Response lost after submission');
      copy.id='synthetic-'+copies.length;
      return Response.json({id:copy.id});
    }
    return testApproval(pool,key,cfg,(job,refresh,config)=>sendApproval(job,refresh,config,capture,async()=>'fixture'));
  }
  return {run,copies,rejectAddress};
}

async function inspect(row,draft){
  const box=rehearsal(row),before=Date.now();
  assert.equal(await box.run(draft),'accepted');
  const {headers,plain,html}=box.copies[0];
  assert.deepEqual(headers.split('\r\n').filter(line=>/^(to|bcc|cc):/i.test(line)),['To: efitrix@gmail.com']);
  const [href]=[...html.matchAll(/href="([^"]+)"/g)].map(m=>m[1]);
  assert.ok(plain.includes(href));
  assert.doesNotMatch(html+plain,/\/admin|\?visit=|undefined|Invalid Date/);
  const url=new URL(href),token=url.hash.slice(5),request={id:row.id,action:'read'};
  assert.equal(url.origin,origin);
  assert.equal(url.pathname,'/request-tune');
  assert.equal(url.search,'?portal='+row.id);
  assert.ok(url.hash.startsWith('#key='));
  validatePortal(token,row,request,cfg,before+167*HOUR);
  assert.throws(()=>validatePortal(token,row,request,cfg,Date.now()+168*HOUR));
  assert.throws(()=>validatePortal(token,{...row,generation:1},request,cfg));
  for(const format of [plain,html])assert.ok(format.includes(when(row.start)));
  return [plain,html];
}

test('approved personal visits carry one correct deposit, a 24-hour deadline and expiring private access',async()=>{
  for(const startup of [false,true]){
    const row=approve({startup});
    const [draft]=messages(row,'approve',now);
    assert.equal(row.holdUntil,now+24*HOUR);
    for(const part of [draft.subject,...await inspect(row,draft)]){
      assert.match(part,startup?/\$250/:/\$100/);
      assert.doesNotMatch(part,startup?/\$100/:/\$250/);
      if(part!==draft.subject)assert.ok(part.includes(when(row.holdUntil)));
    }
  }
});

test('shop approval confirms even a startup booking without asking for a deposit',async()=>{
  for(const startup of [false,true]){
    const row=approve({partner:true,startup});
    assert.equal(row.status,'confirmed');
    const [draft]=messages(row,'approve',now);
    for(const part of await inspect(row,draft)){
      assert.match(part,/No deposit is required/);
      assert.doesNotMatch(part,/\$\d|waiver code/);
      if(startup){
        assert.match(part,/base or OE file/);
        assert.doesNotMatch(part,/48 hours/);
      }else assert.ok(part.includes(when(start-48*HOUR)));
    }
  }
});

test('remote approvals and confirmations give the policy and both services reserve 90 minutes',async()=>{
  for(const service of ['Remote tuning','Remote dyno tuning']){
    const row={...approve(),service,duration:durationFor(service)};
    const [approval]=messages(row,'approve',now);
    const [confirmation]=messages({...row,status:'confirmed',payment:'Paid'},'pay',now);
    for(const draft of [approval,confirmation]){
      assert.ok(draft.body.includes(remotePolicy));
      for(const part of await inspect(row,draft))assert.ok(part.includes(service+' · 90 minutes'));
    }
    assert.ok(confirmation.body.includes(when(start-48*HOUR)));
  }
  assert.ok(!messages(approve(),'approve',now)[0].body.includes(remotePolicy));
});

test('short-notice approvals show the actual cutoff and confirmations ask for immediate paperwork',async()=>{
  const row={...approve(),holdUntil:start};
  const [approval]=messages(row,'approve',start-5*HOUR);
  assert.ok(approval.body.includes(when(start)));
  assert.match(approval.body,/up to 24 hours/);
  const [confirmation,...reminders]=messages({...row,status:'confirmed',payment:'Paid'},'pay',start-5*HOUR);
  assert.match(confirmation.body,/submit your build sheet now/);
  assert.deepEqual(reminders,[]);
});

test('customer reminder copies match Eastern time across both clock changes, including the empty 48-hour window',async()=>{
  for(const [day,zone,dueLabel] of [['2027-03-15','EDT','9:00 AM EST'],['2027-11-08','EST','11:00 AM EDT']]){
    const start=slotStart(day,10);
    for(const [visit,hours] of [[{},[168,72]],[{sheet:{}},[72,24,3]],[{sheet:{},baseFile:true},[72,24,3]],
      [{consultation:true,service:'Tuning consultation',duration:.25},[24]],[{consultation:true,service:'Build drop-off',duration:.5},[24]]]){
      const row={...customer,...visit,day,start,status:'confirmed'};
      const drafts=messages(row,'note',start-216*HOUR);
      assert.deepEqual(drafts.map(m=>(start-m.due)/HOUR),hours);
      for(const draft of drafts){
        assert.equal(draft.kind,'reminder');
        if(draft.due===start-72*HOUR)assert.ok(when(draft.due).endsWith(dueLabel));
        if(draft.due===start-3*HOUR)assert.ok(when(draft.due).endsWith('7:00 AM '+zone));
        for(const part of await inspect(row,draft)){
          assert.ok(part.includes('10:00 AM '+zone));
          if(row.sheet||row.consultation)assert.doesNotMatch(part,/submit your build sheet|sheet is due/i);
          else{
            assert.ok(part.includes(when(start-48*HOUR)));
            assert.doesNotMatch(part,/due now/);
          }
          if(row.baseFile)assert.match(part,/base or OE file/);
        }
      }
    }
  }
});

test('a throttled owner copy permits a manual retry once, while an ambiguous delivery requires review',async()=>{
  const row=approve(),[draft]=messages(row,'approve',now);
  const box=rehearsal(row);
  assert.equal(await box.run(draft,'throttle'),'failed');
  assert.deepEqual(await Promise.all([box.run(draft),box.run(draft)]),['accepted','skipped']);
  assert.equal(box.copies.length,2);
  const uncertain=rehearsal(row);
  assert.equal(await uncertain.run(draft,'timeout'),'unknown');
  assert.equal(await uncertain.run(draft),'skipped');
  assert.equal(uncertain.copies.length,1);
});

test('simulated hard bounce suppresses subsequent reminders for the fictional address',async()=>{
  const row=approve({partner:true}),[confirmation,...reminders]=messages(row,'approve',now);
  const box=rehearsal(row);
  assert.equal(await box.run(confirmation),'accepted');
  box.rejectAddress(box.copies[0].id);
  assert.equal(reminders.length,2);
  for(const draft of reminders)assert.equal(await box.run(draft),'suppressed');
  assert.equal(box.copies.length,1);
});
