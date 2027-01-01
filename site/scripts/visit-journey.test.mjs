import test from 'node:test';
import assert from 'node:assert/strict';
import {fixtures} from './booking-fixture.mjs';
import {currentSigned,edition,setups,templateHash,uses} from '../src/waiver.mjs';

test('signed-out trial through owner approval, simulated deposit, build sheet and private test waiver',async t=>{
  const now=Date.parse('2027-01-04T15:30:00Z');
  t.mock.method(Date,'now',()=>now);
  const {data,issue,prepare,send,visit}=fixtures(t,{calendarWrites:true});
  const ok=async request=>{
    const {status,body}=await request;
    assert.equal(status,200,body.error);
    return body;
  };
  const admin=(action,args={})=>ok(send(action,args,'',true));
  const trial=await issue(),request=await prepare(trial);
  const {url}=await ok(send('request',request,trial));
  const link=new URL(url),id=link.searchParams.get('portal'),token=new URLSearchParams(link.hash.slice(1)).get('key');
  const portal=(action,fields={})=>ok(visit(token,action,{id,...fields}));
  const dashboard=await admin('read');
  assert.equal(dashboard.rows.find(r=>r.id===id).status,'pending');
  const approved=await admin('approve',{id,version:dashboard.version});
  assert.ok(approved.mail.items.some(m=>m.id===id&&m.kind==='approve'&&m.subject.includes('$100')));
  assert.equal(data.calendar.length,0);

  const view=await portal('read');
  assert.deepEqual(view.rows.map(r=>r.id),[id]);
  assert.equal(view.rows[0].status,'approved');
  assert.equal(view.rows[0].holdUntil,now+86400000);
  assert.equal(view.stripe,false);
  const paid=await portal('pay',{version:view.version});
  assert.equal(paid.rows[0].status,'confirmed');
  assert.equal(paid.rows[0].payment,'Paid');
  assert.equal((await visit(token,'pay',{id,version:view.version})).status,409);
  const start=paid.rows[0].start;
  const sheet={engine:'LT1','engine-build':'Stock',transmission:'Manual',injectors:'OE',fuel:'93',
    'fuel-system':'OE','pressure-type':'Stock',induction:'Naturally aspirated',goals:'Drivability',
    'power-basis':'Wheel',nitrous:'No','ecu-type':'Stock','engine-healthy':'Yes','leak-free':'Yes',
    'fresh-plugs':'Yes','oe-sensors':'Yes','pressure-verified':'Yes','plug-number':'Test','plug-gap':'0.028','pressure-psi':'58'};
  const built=await portal('sheet',{version:paid.version,sheet});
  const signed=await portal('sign-waiver',{version:built.version,start,edition,templateHash,
    signer:request.customer.name,method:'type',use:uses[0],setup:setups[0],county:'Test County',
    region:'PA',concerns:'Fictional visit',reviewed:true,consent:true,previewOnly:true});
  const copy=currentSigned(signed.rows[0]);
  assert.equal(copy.signer,request.customer.name);
  assert.equal(copy.at,now);
  const saved=await admin('read'),row=saved.rows.find(r=>r.id===id);
  assert.deepEqual(row.sheet,sheet);
  assert.deepEqual(currentSigned(row),copy);
  assert.match(row.receipt,/^TEST-/);
  assert.deepEqual(saved.queued,[]);
  assert.equal(data.calendar.length,1);
  assert.equal(data.calendar[0].extendedProperties.private.efitrixId,id);
  assert.equal(Date.parse(data.calendar[0].start.dateTime),start);
  assert.ok(saved.mail.items.filter(m=>m.audience==='customer').every(m=>m.status==='preview'));
});
