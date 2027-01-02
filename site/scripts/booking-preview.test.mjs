import test from 'node:test';
import assert from 'node:assert/strict';
import { services } from '../src/shop-hours.mjs';
import { firstDay, slots, slotStart, dueAt, reminders, acceptsCode, startupStatus, depositFor, requestDeposit, availableSlots } from '../src/booking-preview.mjs';

test('appointment clock stays Eastern and deadlines are 48 elapsed hours across DST',()=>{
  const spring = slotStart('2027-03-15',9);
  const fall = slotStart('2027-11-08',9);
  assert.equal(spring,Date.parse('2027-03-15T13:00Z'));
  assert.equal(fall,Date.parse('2027-11-08T14:00Z'));
  assert.equal(dueAt(spring),Date.parse('2027-03-13T13:00Z'));
  assert.equal(dueAt(fall),Date.parse('2027-11-06T14:00Z'));
});

test('every customer service requires 24 elapsed hours of notice and skips weekends',()=>{
  const now=Date.parse('2027-01-27T20:00Z');
  for(const service of services){
    assert.equal(firstDay(service,now),'2027-01-29',service);
    assert.deepEqual(slots('2027-01-30',service,now),[]);
    const cutoff=slotStart('2027-01-28',14)-86400000;
    assert.deepEqual(slots('2027-01-28',service,cutoff),[14],service);
    assert.deepEqual(slots('2027-01-28',service,cutoff+1),[],service);
  }
  assert.deepEqual(slots('2027-02-01','Hub dyno tuning',Date.parse('2027-01-31T14:01Z')),[10,11,12,13,14]);
});

test('one email per window, no 48-hour alert, only submitted sheets get tuning reminders',()=>{
  const at=slotStart('2027-01-15',9);
  const schedule=(hours,done)=>reminders(at,done,at-hours*3600000).map(r=>(at-r.time)/3600000 || 'followup');
  assert.deepEqual(schedule(200,false),[168,72,'followup']);
  assert.deepEqual(schedule(100,false),[72,'followup']);
  assert.deepEqual(schedule(200,true),[72,24,2,'followup']);
  assert.deepEqual(schedule(50,false),['followup']);
  assert.deepEqual(schedule(50,true),[24,2,'followup']);
  assert.deepEqual(schedule(5,true),[2,'followup']);
  assert.deepEqual(schedule(1,true),['followup']);
  assert.match(reminders(at,false,0)[1].copy,/due by/);
  assert.match(reminders(at,true,0)[0].copy,/Thanks for sending/);
});
test('same-day email is at 7 AM Eastern and consultation has no sheet notices',()=>{
  const summer=slotStart('2027-07-15',16);
  assert.equal(reminders(summer,true,0)[2].time,Date.parse('2027-07-15T11:00Z'));
  assert.deepEqual(reminders(summer,false,0,true).map(r=>r.label),['24 hours before','After the session']);
});
test('demo waiver code ignores casing and rejects partial codes',()=>{
  assert.ok(acceptsCode(' demo100 '));
  for (const invalid of ['', 'DEMO', 'DEMO1000']) assert.equal(acceptsCode(invalid),false);
});

test('startup file replaces the standard deposit and never charges consultations',()=>{
  assert.equal(depositFor({}),100);
  assert.equal(depositFor({baseFile:true}),250);
  assert.equal(depositFor({baseFile:false, ecu:'E92'}),100);
  assert.equal(depositFor({baseFile:true},true),0);
});
test('alternate times exclude requested and booked slots and retain lead time',()=>{
  const day='2027-01-19', now=Date.parse('2027-01-01T14:00Z');
  const booked={start:slotStart(day,10)}, requested={start:slotStart(day,14)};
  assert.deepEqual(availableSlots(day,'Hub dyno tuning',null,requested,now),[9,10,11,12,13]);
  assert.deepEqual(availableSlots(day,'Hub dyno tuning',booked,requested,now),[9,11,12,13]);
  assert.deepEqual(availableSlots(day,'Hub dyno tuning',booked,requested,slotStart(day,16)-24*3600000),[]);
  assert.deepEqual(availableSlots(day,'Tuning consultation',booked,requested,slotStart(day,13.5)),[]);
  assert.deepEqual(availableSlots(day,'Tuning consultation',booked,requested,slotStart(day,13.75)-86400000),[13.75]);
  assert.deepEqual(availableSlots('2027-01-20','Hub dyno tuning',booked,requested,now),[9,10,11,12,13,14]);
});

test('startup details come first, then file receipt, delivery and vehicle checks',()=>{
  const build={induction:'Turbocharged'};
  assert.equal(startupStatus(null,false,false,false),'Build details due now');
  assert.equal(startupStatus(build,false,false,false),'Waiting for your base or OE file');
  assert.equal(startupStatus(build,true,false,false),'With EFItrix for preparation');
  assert.equal(startupStatus(build,true,true,false),'Ready for vehicle checks');
  assert.equal(startupStatus(build,true,true,true),'Readiness submitted');
});
test('startup messages use existing windows without requesting a completed build again',()=>{
  const start=slotStart('2027-01-15',9);
  const schedule = (received,delivered,ready)=>reminders(start,true,0,false,startupStatus({},received,delivered,ready));
  assert.match(schedule(false,false,false)[0].copy,/upload your current base or OE/);
  assert.match(schedule(true,false,false)[0].copy,/startup file is ready/);
  assert.match(schedule(true,true,false)[0].copy,/finish your readiness/);
  assert.doesNotMatch(schedule(true,true,true)[0].copy,/finish your readiness/);
  assert.deepEqual(schedule(true,true,false).map(item=>item.label),['72 hours before','24 hours before','Appointment day','After the session']);
});

test('both booking summaries show shop terms immediately, even before the shop name is typed',()=>{
  for (const baseFile of [true,false]){
    const customer={baseFile};
    assert.equal(requestDeposit(customer).amount,baseFile?250:100);
    for(const name of ['', 'Example Garage', '']){
      customer['shop-name']=name;
      assert.deepEqual(requestDeposit(customer),{shop:true,label:'Shop billing',amount:0});
    }
    delete customer['shop-name'];
    assert.equal(requestDeposit(customer).amount,baseFile?250:100);
  }
});
