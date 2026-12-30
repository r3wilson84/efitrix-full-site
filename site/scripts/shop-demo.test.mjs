import test from 'node:test';
import assert from 'node:assert/strict';
import { seeded, initialHours, alternatives, canBook, filters, amount, decision } from '../src/shop-demo.mjs';
import { slotStart } from '../src/booking-preview.mjs';
const rows=seeded(null,'2026-12-29');
const pending=rows.filter(filters['Pending approval']);
test('demo records include different stages, a repeat customer, and synthetic contacts',()=>{
  assert.equal(pending.length,4);
  assert.equal(rows.filter(filters.Upcoming).length,4);
  assert.equal(rows.filter(filters['Missing sheets']).length,2);
  assert.equal(rows.filter(filters['Startup files']).length,3);
  assert.equal(rows.filter(x=>x.email===rows[0].email).length,2);
  assert.ok(rows.every(r=>r.email.endsWith('@example.com')));
  assert.equal(amount(pending[0]),250);
  assert.equal(amount(pending[1]),100);
  assert.ok(pending[0].sheet.engine);
});
test('decisions leave the queue without confirming unpaid sessions',()=>{
  const r=pending[0];
  assert.equal(decision(r,'approve').status,'approved');
  assert.equal(decision({...r,payment:'Waived'},'approve').status,'confirmed');
  assert.equal(decision({...r,consultation:true},'approve').status,'confirmed');
  assert.equal(decision(r,'decline').status,'declined');
  assert.equal(decision(r,'offer',pending[1]).status,'offered');
  assert.equal(decision(r,'offer',pending[1]).original,r.start);
});
test('alternate offers respect lead time, unavailable dates, existing slots and duration',()=>{
  const day='2027-01-22', now=Date.parse('2027-01-01T00:00Z');
  const booked={...pending[0],status:'confirmed',start:slotStart(day,9)};
  const r={...pending[1],start:slotStart(day,12)};
  const options=hours=>alternatives(day,r,[booked,r],hours,now).map(s=>s.hour);
  assert.deepEqual(options(initialHours),[14]);
  assert.deepEqual(options({...initialHours,blocked:[day]}),[]);
  assert.deepEqual(options({...initialHours,durations:{...initialHours.durations,dyno:3}}),[13,14]);
  assert.equal(canBook(slotStart(day,10),[booked],initialHours,r.id,5),false);
  assert.deepEqual(alternatives(day,r,[],initialHours,slotStart(day,8)),[]);
});
test('an in-page preview booking keeps its build data and can be approved',()=>{
  const source=rows.find(r=>r.status==='confirmed');
  const demo=seeded({customer:{name:'Example',baseFile:true},start:source.start,sheet:{engine:'Test'}},'2026-12-29');
  assert.equal(demo[0].id,'Current');
  assert.equal(demo[0].sheet.engine,'Test');
  assert.ok(canBook(source.start,demo,initialHours,'Current',5));
});
