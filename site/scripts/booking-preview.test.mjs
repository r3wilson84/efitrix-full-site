import test from 'node:test';
import assert from 'node:assert/strict';
import { firstDay, slots, slotStart, dueAt, reminders, acceptsCode } from '../src/booking-preview.mjs';

test('appointment clock stays Eastern and deadlines are 72 elapsed hours across DST',()=>{
  const spring = slotStart('2027-03-15',9);
  const fall = slotStart('2027-11-08',9);
  assert.equal(spring,Date.parse('2027-03-15T13:00Z'));
  assert.equal(fall,Date.parse('2027-11-08T14:00Z'));
  assert.equal(dueAt(spring),Date.parse('2027-03-12T13:00Z'));
  assert.equal(dueAt(fall),Date.parse('2027-11-05T14:00Z'));
});

test('first sample appointment leaves time for the sheet and skips weekends',()=>{
  const now=Date.parse('2027-01-27T20:00Z');
  assert.equal(firstDay(false,now),'2027-02-01');
  assert.equal(firstDay(true,now),'2027-01-28');
  assert.deepEqual(slots('2027-01-30',false,now),[]);
  assert.deepEqual(slots('2027-02-01',false,Date.parse('2027-01-29T14:00Z')),[13]);
});

test('no 48-hour alert, no late or redundant paperwork reminders',()=>{
  const at=slotStart('2027-01-15',9);
  const schedule=(hours,done)=>reminders(at,done,at-hours*3600000).map(r=>(at-r.time)/3600000 || 'followup');
  assert.deepEqual(schedule(200,false),[168,72,24,'followup']);
  assert.deepEqual(schedule(100,false),[72,24,'followup']);
  assert.deepEqual(schedule(200,true),[24,'followup']);
});
test('demo waiver code ignores casing and rejects partial codes',()=>{
  assert.ok(acceptsCode(' demo100 '));
  for (const invalid of ['', 'DEMO', 'DEMO1000']) assert.equal(acceptsCode(invalid),false);
});
