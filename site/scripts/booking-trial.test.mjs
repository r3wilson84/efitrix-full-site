import test from 'node:test';
import assert from 'node:assert/strict';
import {policyVersion} from '../src/shop-policy.mjs';
import {services} from '../src/shop-hours.mjs';
import {slotStart} from '../src/booking-preview.mjs';
import {ctx,customer,service,fixtures} from './booking-fixture.mjs';

test('one-use booking links are owner-issued, time-limited, replaceable and revocable',async t=>{
  const {issue,send,data}=fixtures(t);
  assert.equal((await send('issue-trial')).status,401);
  const key=await issue(),second=await issue();
  assert.equal((await send('slots',{service},key)).status,403);
  data.owner.booking_trial.expires=Date.now()-1;
  assert.equal((await send('slots',{service},second)).status,403);
  const third=await issue();
  await send('revoke-trial',{},'',true);
  assert.equal((await send('slots',{service},third)).status,403);
  assert.equal((await send('issue-trial',{},'',true,{...ctx,deploy:{context:'production'}})).status,404);
});

test('trial is limited to new requests, even with an owner cookie, and respects all session lengths',async t=>{
  const {issue,send,prepare,data}=fixtures(t),key=await issue();
  for(const action of ['issue-trial','revoke-trial','preview-mail','read','approve','retry-mail','upload','test-approval','inbox','portal-link','manual','checkout','connect','account-read']){
    assert.equal((await send(action,{},key,true)).status,403,action);
  }
  assert.equal((await send('slots',{service,id:'another'},key)).status,403);
  assert.equal((await send('request',{service},key)).status,403);
  for(const [i,type] of services.entries()){
    const slot=await send('slots',{service:type},key);
    assert.equal(slot.body.duration,[5,5,1.5,1.5,5,.25,.5][i]);
    assert.ok(Object.keys(slot.body.times).length>0);
  }
  await prepare(key);
  data.owner.booking_trial.views=30;
  assert.equal((await send('slots',{service},key)).status,429);
});

test('a conflict anywhere inside the session blocks the booking without consuming the link',async t=>{
  const {issue,prepare,send,data}=fixtures(t),key=await issue(),req=await prepare(key);
  const conflict=slotStart(req.day,req.hour)+4*3600000;
  data.events.push({start:new Date(conflict).toISOString(),end:new Date(conflict+60000).toISOString()});
  assert.equal((await send('request',req,key)).status,409);
  const slots=await send('slots',{service},key);
  assert.ok(!slots.body.times[req.day]?.includes(req.hour));
  data.owner.calendar_id=null;
  assert.equal((await send('slots',{service},key)).status,409);
  assert.equal(data.rows.length,1);
});

test('a signed-out request saves once, returns just its private link and holds alerts without email or calendar writes',async t=>{
  const {issue,send,data,prepare}=fixtures(t),key=await issue(),req=await prepare(key);
  assert.equal((await send('request',{...req,policyVersion:''},key)).status,400);
  assert.equal((await send('request',{...req,customer:{...customer,email:'no@invalid.test'}},key)).status,400);
  assert.equal((await send('request',{...req,version:0},key)).status,409);
  assert.equal((await send('request',{...req,billingKey:'wrong'},key)).status,403);
  assert.equal(data.rows.length,1);
  const saved=await send('request',req,key);
  assert.equal(saved.status,200);
  assert.deepEqual(Object.keys(saved.body).sort(),['expires','url']);
  const url=new URL(saved.body.url),r=data.rows[1];
  assert.equal(url.searchParams.get('portal'),r.id);
  assert.match(url.hash,/^#key=.+/);
  assert.equal(r.status,'pending');
  assert.equal(r.policyAcknowledgment.version,policyVersion);
  assert.equal(r.bookingTrial,true);
  assert.deepEqual(data.mail.map(job=>[job[2],job.at(-1)]),[['owner','queued'],['customer','preview']]);
  assert.equal((await send('request',req,key)).status,403);
  assert.equal(data.rows.length,2);
});
