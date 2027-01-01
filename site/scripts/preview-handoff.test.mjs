import test from 'node:test';
import assert from 'node:assert/strict';
import {fixtures,customer,service} from './booking-fixture.mjs';
import {firstDay,slotStart} from '../src/booking-preview.mjs';
import {examples} from '../server/mail.mjs';
import {renderCustomerMail} from '../src/customer-mail.mjs';
import {publicVisit} from '../server/portal.mjs';

test('email examples render the message without live buttons or links',()=>{
  const samples=examples();
  const byKey=k=>samples.find(m=>m.key==='sample/'+k+'/0');
  assert.match(renderCustomerMail(byKey('base')),/\$250/);
  assert.match(renderCustomerMail(byKey('approval')),/\$100/);
  assert.match(renderCustomerMail(byKey('partner')),/No deposit is required. Made-to-order parts have a separate deposit/);
  for(const message of samples){
    const html=renderCustomerMail(message);
    assert.match(html,/Appointment button disabled/);
    assert.doesNotMatch(html,/https?:|href=|undefined|<script|<a /i);
    assert.ok(html.includes(message.subject));
  }
});

test('customer copy escapes submitted text and checks the destination against the body',()=>{
  const sample=examples()[0];
  const link=sample.body.split('\n\nView appointment\n')[1].split('\n')[0];
  const html=renderCustomerMail({...sample,body:sample.body.replace('Alex Taylor','<b>"Test"</b> & Co.')},link);
  assert.match(html,/&lt;b&gt;&quot;Test&quot;&lt;\/b&gt; &amp; Co./);
  assert.doesNotMatch(html,/<b>/);
  assert.throws(()=>renderCustomerMail(sample,link+'/other'),/Missing appointment link/);
});

test('customer comments survive the portal round trip and internal notes stay private',()=>{
  const record=publicVisit({comments:'Arriving with a trailer',notes:'Internal only',log:['Shop history']});
  assert.equal(record.comments,'Arriving with a trailer');
  assert.doesNotMatch(JSON.stringify(record),/Internal only|Shop history/);
});

test('shop and authorized customer see the same available moves while other visitors see occupied time',async t=>{
  const {data,send,visit,issue}=fixtures(t);
  const day=firstDay(service,Date.now()+7*86400000);
  const row={id:'visit-1',service,day,hour:9,start:slotStart(day,9),...customer,status:'confirmed',duration:5,revision:1,payment:'Paid',log:[]};
  data.rows.push(row);
  const link=await send('portal-link',{id:row.id},'',true);
  assert.equal(link.status,200);
  const token=new URL(link.body.url).hash.slice(5);
  const owner=await send('slots',{id:row.id,service},'',true);
  const guest=await visit(token,'slots',{id:row.id,service});
  assert.equal(owner.status,200);
  assert.equal(guest.status,200);
  assert.deepEqual(owner.body.times[day],[10,11,12,13,14]);
  assert.deepEqual(guest.body.times,owner.body.times);
  const key=await issue();
  const other=await send('slots',{service},key);
  assert.deepEqual(other.body.times[day],[14]);
  assert.equal((await send('slots',{service,id:row.id},key)).status,403);
});
