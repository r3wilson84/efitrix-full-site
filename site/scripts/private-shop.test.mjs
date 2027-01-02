import { policyVersion } from '../src/shop-policy.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { publicVisit,storeFile } from '../server/portal.mjs';
import { handler } from '../server/handler.mjs';
import { HOUR,transition,availability,expire,settings } from '../server/appointments.mjs';
import { begin,calendar,ownerCheck,origin,callback,config,unseal } from '../server/google.mjs';
import { slotStart } from '../src/booking-preview.mjs';
import { needsChecks, amount, needsFile } from '../src/shop-demo.mjs';

import { defaults, services, startLabel } from '../src/shop-hours.mjs';
import { alternatives } from '../src/shop-demo.mjs';
import { slots } from '../src/booking-preview.mjs';
const ctx={site:{id:'8082eb07-4619-4937-891f-2183a436cab9'},deploy:{context:'deploy-preview'}};
const fixture=JSON.stringify({web:{client_id:'sample.apps.googleusercontent.com',client_secret:'sample-configuration-only'}});
const day='2027-01-13',now=Date.parse('2027-01-04T12:00:00Z');
const customer={name:'Sample',email:'driver@example.com',phone:'4845550100',make:'Dodge',model:'Viper',year:'2014',modifications:'Test','power-estimate':'900'};
const fresh=()=>({rows:[],codes:[{code:'TEST',active:true,uses:0}],hours:{durations:{...defaults},blocked:[],busy:[]}});
const request=(state,fields={})=>transition(state,{action:'request',policyVersion,day,hour:10,service:'Hub dyno tuning',customer,...fields},now).r;
const act=(s,r,action,extra={},at=now)=>transition(s,{action,id:r.id,...extra},at);
const attach=(r,kind)=>storeFile({query:async()=>({})},r,{name:kind+'.hpt',kind,
  data:Buffer.from('sample '+kind).toString('base64')},config(fixture),kind==='source',now);

test('appointment names and email addresses can be used for signing and private links',()=>{
  for(const name of ['A','A'.repeat(121),'Driver\nTest'])
    assert.throws(()=>request(fresh(),{customer:{...customer,name}}),/name/);
  for(const email of ['a@example.com,b@example.com','a..b@example.com',''])
    assert.throws(()=>request(fresh(),{customer:{...customer,email}}),/email/);
  assert.equal(request(fresh(),{customer:{...customer,email:'TEST+shop@example.com'}}).email,'test+shop@example.com');
});

test('online requests need the current Shop Policies and record the server time',()=>{
  const state=fresh();
  for(const value of [undefined,null,false,true,'','old', [policyVersion]]){
    assert.throws(()=>request(state,{policyVersion:value}),e=>e.status===400 && /Shop Policies/.test(e.message));
    assert.equal(state.rows.length,0);
  }
  const r=request(state,{policyAcknowledgment:{acceptedAt:1,version:'old'}});
  assert.deepEqual(r.policyAcknowledgment,{version:policyVersion,acceptedAt:now});
  assert.ok(r.log.some(line=>line.includes('Shop Policies acknowledged')&&line.includes(policyVersion)));
});
test('private endpoints reject other deploys, missing sessions and cross-origin calls before DB use',async()=>{
  const fail=()=>assert.fail('DB opened');
  const post=(root=origin,from=root)=>new Request(root+'/.netlify/functions/shop',{method:'POST',headers:{origin:from,'content-type':'application/json'},body:'{"action":"read"}'});
  assert.equal((await handler(post('https://efitrix.com'),ctx,fail,fixture)).status,404);
  assert.equal((await handler(post(),{...ctx,deploy:{context:'production'}},fail,fixture)).status,404);
  assert.equal((await handler(post(origin,'https://example.org'),ctx,fail,fixture)).status,403);
  assert.equal((await handler(post(),ctx,fail,fixture)).status,401);
  assert.equal((await handler(post(),ctx,fail,'')).status,503);
  const req=post();req.headers.set('cookie','__Host-efi-session=invalid');
  assert.equal((await handler(req,ctx,()=>({query:async()=>({rowCount:0})}),fixture)).status,401);
});
test('only verified owner with the bound Google subject is allowed',()=>{
  const p={email:'efitrix@gmail.com',email_verified:true,sub:'test-owner'};
  ownerCheck(p,null);ownerCheck(p,p.sub);
  assert.throws(()=>ownerCheck({...p,email:'test@example.com'},null));
  assert.throws(()=>ownerCheck({...p,email_verified:false},null));
  assert.throws(()=>ownerCheck(p,'someone-else'));
});
test('login is separate from calendar consent, with a fixed preview callback and protected state',async()=>{
  const cfg=config(fixture),a=begin(cfg,false),b=begin(cfg,true);
  assert.equal(new URL(a.url).searchParams.get('scope'),'openid email');
  const params=new URL(b.url).searchParams;
  assert.equal(params.get('redirect_uri'),callback);
  assert.equal(params.get('code_challenge_method'),'S256');
  assert.equal(params.get('scope'),'openid email https://www.googleapis.com/auth/calendar.freebusy https://www.googleapis.com/auth/calendar.app.created');
  assert.equal(JSON.parse(unseal(b.cookie,'state:'+cfg.client_secret)).state,params.get('state'));
  assert.throws(()=>unseal(b.cookie,'incorrect'));
  const res=await handler(new Request(callback+'?action=login'),ctx,null,fixture);
  assert.match(res.headers.get('set-cookie'),/Secure; HttpOnly; SameSite=Lax/);
  assert.equal(res.status,303);
});
test('hold releases after 24 elapsed hours, blocks overlaps, and permits adjacent starts',()=>{
  const s=fresh(),r=request(s,{hour:9}),other=request(s,{hour:11});act(s,r,'approve');
  assert.equal(r.holdUntil,now+24*HOUR);
  assert.deepEqual(availability(s,now,r.service)[day],[14]);
  assert.throws(()=>act(s,other,'approve'),/unavailable/);
  assert.equal(expire(s,now+24*HOUR-1).length,0);
  assert.equal(expire(s,now+24*HOUR).length,1);
  assert.equal(r.status,'expired');assert.throws(()=>act(s,r,'pay'));
  act(s,other,'approve');assert.equal(other.status,'approved');
});
test('personal and shop blocks are checked when offering, approving and paying',()=>{
  const s=fresh(),r=request(s);
  s.hours.busy.push({id:'personal',start:r.start+HOUR,end:r.start+HOUR+60000});
  assert.throws(()=>act(s,r,'approve'));
  assert.throws(()=>act(s,r,'offer',{day,hour:11}));
  s.hours.busy=[];act(s,r,'approve');
  s.hours.busy.push({id:'shop',start:r.start,end:r.start+HOUR});
  assert.throws(()=>act(s,r,'pay'));
  assert.equal(availability(s,now,r.service)[day],undefined);
  settings(s,{action:'hours',value:{durations:defaults,blocked:[day]}});
  assert.equal(availability(s,now,r.service)[day],undefined);
});
test('confirmation is explicit, waivers persist and cancellations clean up Google',()=>{
  const s=fresh(),r=request(s);
  act(s,r,'offer',{day,hour:12});assert.equal(r.status,'offered');
  assert.throws(()=>act(s,r,'approve'));
  act(s,r,'accept',{},now+HOUR);assert.equal(r.holdUntil,now+25*HOUR);
  assert.throws(()=>act(s,r,'waive',{code:'bad'}));
  assert.equal(act(s,r,'waive',{code:'TEST'}).operation,'put');assert.equal(s.codes[0].uses,1);
  assert.equal(act(s,r,'cancel').operation,'delete');assert.equal(r.status,'cancelled');
});
test('a reschedule preserves the first confirmed time through decline and offer expiry',()=>{
  const s=fresh(),r=request(s);act(s,r,'approve');act(s,r,'pay');
  act(s,r,'reschedule',{day,hour:13});
  assert.equal(availability(s,now,r.service)[day],undefined);
  act(s,r,'decline');assert.equal(r.hour,10);assert.equal(r.status,'confirmed');
  act(s,r,'offer',{day,hour:14});expire(s,now+24*HOUR);
  assert.equal(r.hour,10);assert.equal(r.status,'confirmed');
  act(s,r,'reschedule',{day,hour:14});assert.equal(act(s,r,'approve').operation,'put');
  assert.equal(r.payment,'Paid');assert.equal(r.hour,14);
});
test('consultation and drop-off confirm without collecting a tuning deposit',()=>{
  for(const service of ['Tuning consultation','Build drop-off']){
    const s=fresh(),r=request(s,{service});assert.equal(act(s,r,'approve').operation,'put');assert.equal(r.status,'confirmed');
  }
});
test('startup requires ECU and build, readiness waits for delivery',async()=>{
  const s=fresh(),details={...customer,baseFile:true,ecu:'M150','ecu-type':'Standalone'};
  const sheet=Object.fromEntries('engine engine-build transmission injectors fuel fuel-system pressure-type induction goals power-basis nitrous source-file'.split(' ').map(k=>[k,'Test']));
  assert.throws(()=>request(s,{customer:details}));
  assert.throws(()=>request(s,{customer:{...details,ecu:''},sheet}));
  const r=request(s,{customer:details,sheet:{...sheet,'source-file':'Attach a sample calibration'}});
  assert.equal(r.received,false);assert.equal(r.source,'');
  act(s,r,'approve');act(s,r,'pay');
  assert.throws(()=>act(s,r,'checks',{sheet:{}}));
  assert.equal(amount(r),250);
  assert.equal(needsFile(r),true);assert.equal(needsChecks(r),false);
  assert.throws(()=>act(s,r,'deliver'));
  assert.throws(()=>act(s,r,'receive'));await attach(r,'source');
  assert.throws(()=>act(s,r,'deliver'));await attach(r,'shop');
  assert.throws(()=>act(s,r,'checks',{sheet:{}}));
  assert.equal(needsFile(r),false);assert.equal(needsChecks(r),true);
  const checks=Object.fromEntries('engine-healthy leak-free fresh-plugs oe-sensors pressure-verified boost-leak-free'.split(' ').map(k=>[k,'Yes']));
  act(s,r,'checks',{sheet:{...checks,'plug-number':'Test','plug-gap':'0.028','pressure-psi':'58'}});
  assert.equal(r.ready,true);assert.equal(r.sheet.ecu,'M150');assert.equal(needsChecks(r),false);
});
test('calendar returns busy ranges only, skips transparent events, and fails on permission errors',async()=>{
  const calls=[],range={start:'2027-01-13T14:00:00Z',end:'2027-01-13T15:00:00Z'};
  const cal=calendar('sample','test',async(url,opts)=>{
    calls.push([url,opts]);return Response.json(url.endsWith('freeBusy')?
      {calendars:{primary:{busy:JSON.parse(opts.body).timeMin<=range.start && range.start<JSON.parse(opts.body).timeMax?[range]:[]}}}:{items:[{summary:'Private name',start:{date:day},end:{date:'2027-01-14'}},{transparency:'transparent'}]});
  });
  const busy=await cal.busy(now);
  const windows=calls.filter(([url])=>url.endsWith('freeBusy')).map(([,o])=>JSON.parse(o.body));
  assert.equal(windows.length,7);
  assert.equal(Date.parse(windows[0].timeMin),slotStart('2027-01-04',0));
  assert.equal(Date.parse(windows.at(-1).timeMax),slotStart('2027-07-04',0));
  windows.forEach((w,i)=>{
    if(i)assert.equal(windows[i-1].timeMax,w.timeMin);
    assert.ok(Date.parse(w.timeMax)-Date.parse(w.timeMin)<=29*24*HOUR);
  });
  assert.equal(busy.length,2);assert.equal(busy[1].start,slotStart(day,0));
  assert.deepEqual(JSON.parse(calls[0][1].body).items,[{id:'primary'}]);
  assert.ok(!JSON.stringify(busy).includes('Private name'));
  await assert.rejects(calendar('sample','test',async()=>Response.json({calendars:{primary:{errors:[{}]}}})).busy(now));
});
test('calendar writes only to the test calendar, no attendees, no reminders, stable update ID',async()=>{
  const r=request(fresh()),calls=[];
  const cal=calendar('sample','test@group.calendar.google.com',async(url,opts)=>{
    calls.push([url,opts]);return opts.method==='DELETE'?new Response(null,{status:204}):Response.json({});
  });
  await cal.sync(r,'put');await cal.sync(r,'delete');
  const body=JSON.parse(calls[0][1].body);
  assert.equal(body.visibility,'private');assert.equal(body.attendees,undefined);
  assert.ok(calls[0][0].includes('test%40group.calendar.google.com/events?sendUpdates=none'));
  assert.ok(calls[1][0].endsWith('/'+body.id+'?sendUpdates=none'));assert.equal(calls[1][1].method,'DELETE');
  assert.ok(!JSON.stringify(body).includes(r.email));
});

test('calendar links restore a single appointment after sign-in and never redirect off site',()=>{
  const cfg=config(fixture),id='229b3186-b397-412c-ba38-36fe8add705a';
  const visit=value=>JSON.parse(unseal(begin(cfg,false,value).cookie,'state:'+cfg.client_secret)).visit;
  assert.equal(visit(id),id);
  for(const value of ['https://example.org','//example.org','?action=other','admin',''])assert.equal(visit(value),'');
});

test('Eastern all-day boundaries follow both daylight saving changes',()=>{
  for(const [sunday,monday,length] of [['2027-03-14','2027-03-15',23],['2027-11-07','2027-11-08',25]]){
    assert.equal(slotStart(monday,0)-slotStart(sunday,0),length*HOUR);
    assert.equal(slotStart(sunday,24),slotStart(monday,0));
  }
});
test('changing slot length never shortens a conflict check for a previous request or hold',()=>{
  const s=fresh();s.hours.durations.dyno=2;
  const r=request(s);
  s.hours.durations.dyno=1;
  const busy={id:'personal',start:r.start+HOUR,end:r.start+2*HOUR};
  s.hours.busy=[busy];
  assert.throws(()=>act(s,r,'approve'),/unavailable/);
  s.hours.busy=[];act(s,r,'approve');
  s.hours.busy=[busy];
  assert.throws(()=>act(s,r,'pay'),/unavailable/);
  assert.throws(()=>act(s,r,'waive',{code:'TEST'}),/unavailable/);
  assert.equal(r.status,'approved');assert.equal(s.codes[0].uses,0);
  s.hours.durations.dyno=3;s.hours.busy=[{...busy,start:r.start+2*HOUR,end:r.start+3*HOUR}];
  act(s,r,'pay');
  assert.equal(r.duration,2);
  act(s,r,'offer',{day,hour:13});
  assert.equal(r.duration,3);
  assert.equal(r.booked.duration,2);
});
test('a partial Google outage stops availability even when six other windows succeed',async()=>{
  let count=0;
  const cal=calendar('sample','test',async url=>{
    if(!url.endsWith('freeBusy'))return Response.json({items:[]});
    if(++count===4)return Response.json({error:'example'},{status:503});
    return Response.json({calendars:{primary:{busy:[]}}});
  });
  await assert.rejects(cal.busy(now),/Personal availability failed/);
  assert.equal(count,7);
});
test('a shop can attach an emailed source file before approval but only deliver after confirmation',async()=>{
  const s=fresh();
  const sheet=Object.fromEntries('engine engine-build transmission injectors fuel fuel-system pressure-type induction goals power-basis nitrous'.split(' ').map(k=>[k,'Test']));
  const r=request(s,{customer:{...customer,baseFile:true,ecu:'M150','ecu-type':'Standalone'},sheet:{...sheet,'source-file':'Email it separately'}});
  assert.equal(r.received,false);
  assert.throws(()=>act(s,r,'deliver'));
  await attach(r,'shop-source');assert.equal(r.received,true);
  await assert.rejects(attach(r,'shop'),/Confirm/);
  act(s,r,'approve');act(s,r,'waive',{code:'TEST'});
  await attach(r,'shop');
  assert.equal(needsChecks(r),true);
  act(s,r,'cancel');
  assert.equal(needsChecks(r),false);
});

test('all services use weekday starts from 9 through 2, including alternate and rescheduled times',async()=>{
  const expected={'Hub dyno tuning':5,'AWD chassis dyno tuning':5,'Remote tuning':1.5,
    'Remote dyno tuning':1.5,'In-shop dyno · Help me choose':5,'Tuning consultation':0.25,'Build drop-off':0.5};
  for(const service of services){
    const s=fresh(),times=availability(s,now,service);
    assert.equal(times[day][0],9);
    assert.equal(times[day].at(-1),14);
    assert.deepEqual(times[day],slots(day,service,now));
    assert.equal(times['2027-01-16'],undefined);
    for(const hour of [8.75,14.25,15])assert.throws(()=>request(s,{service,hour}));
    assert.throws(()=>request(s,{service,day:'2027-01-16'}));
    const visitor=service==='Remote dyno tuning'?{...customer,'remote-dyno':'Sample Dyno, Eastern, Alex, HP Tuners'}:customer;
    const r=request(s,{service,hour:14,duration:0.25,customer:visitor});
    assert.equal(r.duration,expected[service]);
    assert.throws(()=>act(s,r,'offer',{day,hour:15}));
    assert.throws(()=>act(s,r,'reschedule',{day,hour:14.25}));
    assert.ok(alternatives(day,r,s.rows,s.hours,now).every(t=>t.hour>=9 && t.hour<14 && t.duration===expected[service]));
    let event;
    await calendar('sample','test',async(url,opts)=>{event=JSON.parse(opts.body);return Response.json({})}).sync(r,'put');
    assert.equal(Date.parse(event.start.dateTime),slotStart(day,14));
    assert.equal(Date.parse(event.end.dateTime),slotStart(day,14+expected[service]));
  }
});
test('short appointments use exact minutes and a 2 PM dyno session checks through 7 PM',()=>{
  const s=fresh();
  const r=request(s,{service:'Tuning consultation',hour:9.25});
  act(s,r,'approve');
  assert.equal(startLabel(r.hour),'9:15 AM');
  assert.deepEqual(availability(s,now,r.service)[day].slice(0,3),[9,9.5,9.75]);
  assert.equal(startLabel(12.75),'12:45 PM');
  assert.equal(startLabel(14),'2:00 PM');
  assert.throws(()=>request(s,{service:'Build drop-off',hour:9.75}));
  const remote=request(s,{service:'Remote tuning',hour:9.5});
  act(s,remote,'approve');
  assert.equal(availability(s,now,'Build drop-off')[day][0],11);
  s.hours.busy=[{id:'personal',start:slotStart(day,18.75),end:slotStart(day,19)}];
  assert.throws(()=>request(s,{hour:14}),/unavailable/);
  assert.ok(availability(s,now,'Remote tuning')[day].includes(14));
  s.hours.busy=[{id:'personal',start:slotStart(day,19),end:slotStart(day,20)}];
  assert.equal(request(s,{hour:14}).duration,5);
});
test('only validated service durations can be saved',()=>{
  const s=fresh();
  for(const d of [0,1.1,9,'4',undefined])assert.throws(()=>settings(s,{action:'hours',value:{durations:{...defaults,dyno:d},blocked:[]}}));
  settings(s,{action:'hours',value:{durations:{...defaults,dyno:4.5},blocked:[]}});
  assert.equal(request(s).duration,4.5);
  assert.equal(request(s,{service:'Remote tuning'}).duration,1.5);
});

test('shop and PO follow an appointment through approval, the portal and a time change',()=>{
  const {s:state,key}=onFile();
  const r=request(state,{customer:{...customer,'shop-name':' Copper Ridge ','po-number':' 00-A/43 '}});
  assert.equal(r.name,customer.name);
  act(state,r,'approve',{billingKey:key});
  assert.equal(r.status,'confirmed');
  assert.equal(r.payment,'Shop billing');
  assert.throws(()=>act(state,r,'pay'));
  act(state,r,'reschedule',{day:'2027-01-14',hour:10});
  const visit=publicVisit(r);
  assert.equal(visit['shop-name'],'Copper Ridge');
  assert.equal(visit['po-number'],'00-A/43');
});

test('individual bookings are unchanged, shops can omit a PO and manual bookings use the same fields',()=>{
  const personal=request(fresh());
  assert.ok(!('shop-name' in personal) && !('po-number' in personal));
  const state=fresh();
  manageBilling(state,{...addShop,name:'A & B'},now);
  const r=transition(state,{action:'manual',billingKey:state.billing[0].key,day,hour:10,service:'Remote tuning',channel:'Phone',
    customer:{...customer,'shop-name':'A & B','po-number':''}},now).r;
  assert.equal(r['shop-name'],'A & B');
  assert.ok(!('po-number' in r));
  for(const invalid of [{'po-number':'PO-300'},{'shop-name':'  '},{'shop-name':'a'.repeat(121)},
    {'shop-name':'Test','po-number':'1'.repeat(61)},{'shop-name':'Test','po-number':'a\nb'}]){
    assert.throws(()=>request(fresh(),{customer:{...customer,...invalid}}));
  }
});

test('a startup build keeps the booking PO separate from sheet answers and deposit codes',()=>{
  const sheet=Object.fromEntries('engine engine-build transmission injectors fuel fuel-system pressure-type induction goals power-basis nitrous source-file'.split(' ').map(k=>[k,'Test']));
  const r=request(fresh(),{customer:{...customer,baseFile:true,ecu:'M150','ecu-type':'Standalone','shop-name':'Copper Ridge','po-number':'TEST'},
    sheet:{...sheet,'po-number':'other'}});
  assert.equal(amount(r),250);
  assert.equal(r['po-number'],'TEST');
  assert.ok(!r.code&&!r.payment&& !('po-number' in r.sheet));
});

import { manageBilling } from '../server/appointments.mjs';
import { messages } from '../server/mail.mjs';
import { portalLink,validatePortal } from '../server/portal.mjs';
import { paymentLabel,filters } from '../src/shop-demo.mjs';
const shopCustomer={...customer,'shop-name':'Copper Ridge','po-number':'009/A'};
const addShop={action:'add-billing',name:' Copper  Ridge ',email:'Driver@example.com'};
function onFile(){
  const s=fresh();
  manageBilling(s,addShop,now);
  return {s,key:s.billing[0].key};
}
test('billing contacts use unique name/email pairs and only the owner can manage billing',()=>{
  const {s,key}=onFile();
  assert.throws(()=>manageBilling(s,{...addShop,name:'copper ridge'}),/already/);
  for(const invalid of [{name:' '},{email:'a,b@example.com'},{email:'not-email'}])
    assert.throws(()=>manageBilling(s,{...addShop,...invalid}));
  const r=request(s,{customer:shopCustomer}),cfg=config(fixture);
  const token=new URL(portalLink(r,cfg,now).url).hash.slice(5);
  validatePortal(token,r,{action:'read',id:r.id},cfg,now);
  for(const action of ['add-billing','set-billing','bill-shop','approve','manual','offer'])
    assert.throws(()=>validatePortal(token,r,{id:r.id,action,billingKey:key},cfg,now),e=>e.status===403);
  for(const c of [customer,{...shopCustomer,email:'other@example.com'},{...shopCustomer,'shop-name':'Other'}]){
    const row=request(s,{customer:c});
    assert.throws(()=>act(s,row,'approve',{billingKey:key}),/unavailable/);
  }
  assert.throws(()=>act(s,r,'approve'),/Verify the shop/);
  assert.equal(r.status,'pending');
  assert.equal(r.payment,undefined);
  // Existing holds from before shop verification can be converted by the owner.
  r.status='approved';
  r.checkout='sample';
  assert.throws(()=>act(s,r,'bill-shop',{billingKey:key}),/unavailable/);
  delete r.checkout;
  assert.equal(act(s,r,'bill-shop',{billingKey:key}).event,'approve');
  assert.equal(r.status,'confirmed');
});
test('owner can confirm a shop request without collecting a deposit and later pause future billing',()=>{
  const {s,key}=onFile();
  const r=request(s,{customer:shopCustomer,billingKey:key});
  assert.equal(r.status,'pending');
  assert.equal(act(s,r,'approve',{billingKey:key}).operation,'put');
  assert.equal(r.status,'confirmed');assert.equal(r.holdUntil,null);
  assert.equal(r.payment,'Shop billing');assert.ok(filters['Shop billing'](r));
  assert.match(paymentLabel(r),/No deposit/);assert.equal(s.codes[0].uses,0);
  assert.ok(!r.paidAt&&!r.receipt);assert.throws(()=>act(s,r,'pay'));
  const [mail]=messages(r,'approve',now);
  assert.match(mail.body,/No deposit/);assert.match(mail.body,/build sheet/);
  assert.doesNotMatch(mail.body,/deposit due|waiver code/);
  manageBilling(s,{action:'set-billing',key,active:false},now);
  act(s,r,'reschedule',{day:'2027-01-14',hour:10});
  act(s,r,'approve');
  assert.equal(r.status,'confirmed');assert.equal(r.payment,'Shop billing');
  const next=request(s,{customer:shopCustomer});
  assert.throws(()=>act(s,next,'approve',{billingKey:key}),/unavailable/);
  assert.throws(()=>act(s,next,'approve'),/Verify the shop/);
  assert.equal(next.status,'pending');
});
test('alternate offers only apply the saved owner choice while it remains active',()=>{
  for(const mode of ['on','off','paused','resumed']){
    const {s,key}=onFile(),r=request(s,{customer:shopCustomer});
    if(mode==='off'){
      assert.throws(()=>act(s,r,'offer',{day,hour:11}),/Verify the shop/);
      assert.equal(r.status,'pending');
      continue;
    }
    act(s,r,'offer',{day,hour:11,billingKey:key});
    if(mode==='paused'||mode==='resumed')manageBilling(s,{action:'set-billing',key,active:false},now);
    if(mode==='resumed')manageBilling(s,{action:'set-billing',key:s.billing[0].key,active:true},now);
    const visit=publicVisit(r,s.billing);
    assert.equal(!!visit.billingOffer,mode==='on');
    assert.ok(!JSON.stringify(visit).includes(key));
    if(mode==='on')act(s,r,'accept',{billingKey:key});
    else assert.throws(()=>act(s,r,'accept',{billingKey:key}),/refresh the shop billing/);
    assert.equal(r.status,mode==='on'?'confirmed':'offered');
    assert.equal(r.payment,mode==='on'?'Shop billing':undefined);
  }
});
test('manual startup bookings on account still need build details and source files',()=>{
  const {s,key}=onFile();
  const input={action:'manual',channel:'Phone',service:'Remote tuning',day,hour:10,billingKey:key,
    customer:{...shopCustomer,baseFile:true,ecu:'M150','ecu-type':'Standalone'}};
  assert.throws(()=>transition(s,input,now));
  const sheet=Object.fromEntries('engine engine-build transmission injectors fuel fuel-system pressure-type induction goals power-basis nitrous source-file'.split(' ').map(k=>[k,'Test']));
  const {r,event,operation}=transition(s,{...input,sheet},now);
  assert.equal(operation,'put');assert.equal(event,'approve');assert.equal(r.payment,'Shop billing');
  assert.ok(needsFile(r));assert.equal(r['po-number'],'009/A');
  assert.match(messages(r,event,now)[0].body,/upload/);
});
