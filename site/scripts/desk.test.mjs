import test from 'node:test';
import assert from 'node:assert/strict';
import {sampleDesk,editSample} from '../src/desk-demo.mjs';
import {filters,amount} from '../src/shop-demo.mjs';

const now=Date.parse('2026-12-31T13:00Z');
test('shop demo isolates approvals, deposits and shop billing',()=>{
  const data=sampleDesk(now);
  const [startup,partner]=data.rows;
  assert.equal(data.rows.filter(filters['Pending approval']).length,4);
  assert.ok(data.rows.every(r=>r.email.endsWith('@example.com')));
  const approved=editSample(data,'approve',{id:startup.id},now);
  assert.equal(approved.rows[0].status,'approved');
  assert.equal(startup.holdUntil,null);
  assert.equal(approved.rows[0].holdUntil,now+86400000);
  assert.equal(amount(approved.rows[0]),250);
  assert.equal(editSample(approved,'pay',{id:startup.id}).rows[0].status,'confirmed');
  assert.throws(()=>editSample(data,'approve',{id:partner.id}),/Verify the shop/);
  const billed=editSample(data,'approve',{id:partner.id,billingKey:data.billing[0].key},now);
  assert.equal(billed.rows[1].status,'confirmed');
  assert.equal(billed.rows[1].holdUntil,undefined);
  assert.equal(billed.rows[1].payment,'Shop billing');
  assert.equal(billed.rows[1]['po-number'],'CR-4826');
  assert.deepEqual(data,sampleDesk(now));
});
test('sample blocked time prevents approval until cleared',()=>{
  const data=sampleDesk(now);
  const {id,day}=data.rows[0];
  const blocked=editSample(data,'block-time',{first:day,last:day,from:0,to:1440},now);
  assert.throws(()=>editSample(blocked,'approve',{id}),/blocked/);
  const free=editSample(blocked,'unblock-time',{key:String(now)});
  assert.equal(editSample(free,'approve',{id}).rows[0].status,'approved');
});
test('inquiries with an appointment point to the correct customer',()=>{
  const {rows,inquiries}=sampleDesk(now);
  for(const i of inquiries.filter(i=>i.visit))assert.equal(rows.find(r=>r.id===i.visit)?.name,i.name);
});
