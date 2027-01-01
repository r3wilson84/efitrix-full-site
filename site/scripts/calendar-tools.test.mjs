import { policyVersion } from '../src/shop-policy.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { availability, editBlocks, settings, transition, HOUR } from '../server/appointments.mjs';
import { messages } from '../server/mail.mjs';
import { portalLink, validatePortal } from '../server/portal.mjs';
import { slotStart } from '../src/booking-preview.mjs';
import { defaults } from '../src/shop-hours.mjs';

const day='2027-03-15', now=slotStart('2027-03-01',10);
const fresh=()=>({rows:[],hours:{durations:defaults,blocked:[],busy:[]},codes:[{code:'SHOP',active:true,uses:0}]});
const block={action:'block-time',first:day,last:day,from:0,to:1440};
const manual={action:'manual',day,hour:9,service:'Hub dyno tuning',channel:'Phone',
  customer:{name:'Test Customer',email:'test@example.com',phone:'5555551234',year:'2017',
    make:'Dodge',model:'Viper',modifications:'Headers','power-estimate':'600'}};

test('inclusive range crosses DST, survives settings edits and releases independently',()=>{
  const s=fresh();
  s.hours.blocked.push('2027-03-18');
  editBlocks(s,{...block,first:'2027-03-12',last:'2027-03-16'},now);
  settings(s,{action:'hours',value:{durations:defaults,blocked:s.hours.blocked}});
  const open=()=>availability(s,now,'Remote tuning');
  const times=open();
  for(const d of ['2027-03-12',day,'2027-03-16','2027-03-18'])assert.equal(times[d],undefined);
  assert.ok(times['2027-03-17']);
  editBlocks(s,{action:'unblock-time',key:s.hours.blocks[0].key},now);
  assert.ok(open()[day]);assert.equal(open()['2027-03-18'],undefined);
  editBlocks(s,{action:'unblock-time',legacy:'2027-03-18'},now);
  assert.ok(open()['2027-03-18']);
});

test('a partial block excludes crossing sessions on each day, allowing exact boundaries',()=>{
  const s=fresh();
  const b={...block,last:'2027-03-16',from:12*60,to:13*60};
  editBlocks(s,b,now);
  for(const d of [day,b.last]){
    assert.deepEqual(availability(s,now,'Hub dyno tuning')[d],[13,14]);
    const remote=availability(s,now,'Remote tuning')[d];
    assert.ok(remote.includes(10.5)&&!remote.includes(11)&&remote.includes(13));
  }
  assert.throws(()=>transition(s,manual,now),/unavailable/);
  assert.throws(()=>editBlocks(s,b,now),/already/);
  for(const invalid of [{first:'2027-02-29'},{last:'2027-03-14'},{last:'2028-02-01'},{to:1441},{from:1.3},{from:640,to:640}]){
    assert.throws(()=>editBlocks(s,{...block,...invalid},now));
  }
});
test('pending requests survive blocks but cannot be approved over them',()=>{
  const s=fresh(),{r}=transition(s,{...manual,action:'request',policyVersion},now);
  editBlocks(s,block,now);
  assert.throws(()=>transition(s,{action:'approve',id:r.id},now),/unavailable/);
  assert.equal(r.status,'pending');
});
test('protect both an alternate hold and the original confirmed visit',()=>{
  const s=fresh(),other='2027-03-17';
  const {r,operation}=transition(s,{...manual,channel:'Text',service:'Build drop-off'},now);
  assert.equal(r.status,'confirmed');assert.equal(operation,'put');
  transition(s,{action:'offer',id:r.id,day:other,hour:11},now);
  for(const d of [day,other])assert.throws(()=>editBlocks(s,{...block,first:d,last:d},now),/overlaps/);
});
test('manual approval uses a normal hold and waiver, then sends build reminders to preview only',()=>{
  const s=fresh(),{r,event}=transition(s,manual,now);
  assert.equal(r.status,'approved');assert.equal(r.holdUntil,now+24*HOUR);
  assert.equal(r.channel,'Phone');assert.equal(event,'approve');
  const mail=messages(r,event,now);
  assert.equal(mail.length,1);assert.equal(mail[0].audience,'customer');assert.match(mail[0].body,/\$100/);
  assert.throws(()=>editBlocks(s,block,now),/overlaps/);
  assert.throws(()=>transition(s,manual,now),/unavailable/);
  const result=transition(s,{action:'waive',id:r.id,code:'SHOP'},now);
  assert.equal(result.operation,'put');assert.equal(r.status,'confirmed');
  assert.equal(messages(r,'waive',now).filter(m=>m.subject.startsWith('Build sheet needed')).length,2);
  const sheet=Object.fromEntries('engine engine-build transmission injectors fuel fuel-system pressure-type induction goals power-basis nitrous ecu-type engine-healthy leak-free fresh-plugs oe-sensors pressure-verified boost-leak-free plug-number'.split(' ').map(k=>[k,'Yes']));
  transition(s,{action:'sheet',id:r.id,sheet:{...sheet,'plug-gap':'0.030','pressure-psi':'58'}},now);
  const reminders=messages(r,'sheet',now).filter(m=>m.kind==='reminder');
  assert.equal(reminders.length,3);
  assert.ok(reminders.every(m=>m.subject.startsWith('Appointment reminder')));
});
test('manual appointment requires a valid source, full session availability and the correct lead time',()=>{
  const s=fresh();
  s.hours.busy=[{id:'personal',start:slotStart(day,13),end:slotStart(day,14)}];
  assert.throws(()=>transition(s,manual,now),/unavailable/);
  assert.throws(()=>transition(s,{...manual,channel:'wrong'},now),/how this was booked/);
  assert.throws(()=>transition(s,{...manual,service:'Remote dyno tuning'},now),/remote dyno/);
  assert.throws(()=>transition(s,{...manual,day:'2027-03-02'},now),/build sheet/i);
  assert.equal(s.rows.length,0);
  const {r}=transition(s,{...manual,day:'2027-03-02',service:'Tuning consultation'},now);
  assert.equal(r.status,'confirmed');
});
test('startup file needs ECU and immediate build sheet, with checks left for later',()=>{
  const s=fresh(),input={...manual,customer:{...manual.customer,baseFile:true,ecu:'E92','ecu-type':'Stock / OEM'}};
  assert.throws(()=>transition(s,input,now));
  const sheet=Object.fromEntries('engine engine-build transmission injectors fuel fuel-system pressure-type induction goals power-basis nitrous source-file'.split(' ').map(k=>[k,'Test']));
  const {r,event}=transition(s,{...input,sheet},now);
  assert.equal(r.sheet.engine,'Test');assert.ok(!r.ready);
  assert.match(messages(r,event,now)[0].body,/\$250/);
});
test('customer links cannot add manual appointments or change shop blocks',()=>{
  const {r}=transition(fresh(),manual,now),cfg={client_secret:'test-only'};
  const token=portalLink(r,cfg,now).url.split('#key=')[1];
  for(const action of ['manual','block-time','unblock-time']){
    assert.throws(()=>validatePortal(token,r,{id:r.id,action},cfg,now),/only to the shop/);
  }
});
