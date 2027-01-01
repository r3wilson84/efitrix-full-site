import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {transition} from '../server/appointments.mjs';
import {portalLink,publicVisit,validatePortal} from '../server/portal.mjs';
import {canSimulate,currentDemo,currentSigned,edition,pages,uses,setups,templateHash} from '../src/waiver.mjs';

const start=Date.parse('2027-02-10T15:00:00Z'),now=start-8*86400000;
const row=(changes={})=>({id:'example',name:'Alex Example',year:'2017',make:'Chevrolet',model:'Z06',
  service:'Hub dyno tuning',log:[],status:'confirmed',start,sheet:{},ready:true,...changes});
const mark={edition,start,reviewed:true,consent:true,mark:'SAMPLE',use:uses[0],setup:setups[0]};
const act=(r,params={},action='waiver-demo')=>transition({rows:[r]},{id:r.id,action,...params},now);
const checks=Object.fromEntries('engine-healthy leak-free fresh-plugs oe-sensors pressure-verified boost-leak-free'.split(' ').map(k=>[k,'Yes']));
const sheet={...checks,'plug-number':'Test','plug-gap':'0.028','pressure-psi':'58'};
const files=[
  {id:'shop',name:'startup.hpt',size:42,shop:true,kind:'shop'},
  {id:'customer',name:'oe.hpt',size:51,shop:false,kind:'source'}
];

test('sample edition is pinned to the reviewed three-page template',()=>{
  assert.equal(pages.length,3);
  assert.equal(createHash('sha256').update(readFileSync(new URL('../public/shop/efitrix-dyno-waiver.pdf',import.meta.url))).digest('hex'),templateHash);
});
test('a submitted in-shop sheet opens the demo, using server details and time, never a real signature',()=>{
  const r=row({sheet:null,ready:false});
  assert.throws(()=>act(r,mark));
  const fields=Object.fromEntries('engine engine-build transmission injectors fuel fuel-system pressure-type induction goals power-basis nitrous ecu-type'.split(' ').map(k=>[k,'Test']));
  act(r,{sheet:{...fields,...sheet}},'sheet');
  assert.ok(canSimulate(r));
  assert.equal(act(r,{...mark,name:'Wrong',at:1,ink:'Discard',waiver:true}).event,'waiver');
  const record=currentDemo(r);
  assert.equal(record.name,r.name);assert.equal(record.at,now);assert.equal(record.ink,undefined);
  assert.ok(!r.waiver);assert.deepEqual(publicVisit(r).waiverDemo,record);
  assert.throws(()=>act(r,mark));
});
test('AWD startup file waits for delivery and final checks',()=>{
  const r=row({service:'AWD chassis dyno tuning',baseFile:true,ready:false,received:true});
  const input={...mark,setup:setups[1],use:uses[1]};
  assert.throws(()=>act(r,input));assert.throws(()=>act(r,{},'deliver'));
  r.files=files;assert.throws(()=>act(r,input));
  act(r,{sheet},'checks');assert.throws(()=>act(r,mark));act(r,input);
  assert.equal(currentDemo(r).setup,setups[1]);
});
test('only eligible services, complete consent and matching choices can save a sample',()=>{
  for(const service of ['Remote tuning','Remote dyno tuning','Tuning consultation','Build drop-off'])
    assert.throws(()=>act(row({service}),mark));
  for(const change of [{status:'pending'},{status:'cancelled'},{waiver:true},{ready:false},{baseFile:true,delivered:false}])
    assert.throws(()=>act(row(change),mark));
  for(const change of [{mark:'John'},{setup:'Other'},{reviewed:false},{consent:false},{use:''},{edition:'old'},{start:0}])
    assert.throws(()=>act(row(),{...mark,...change}));
  const r=row({service:'In-shop dyno · Help me choose'});
  act(r,{...mark,setup:setups[1]});assert.equal(currentDemo(r).setup,setups[1]);
});
test('a moved visit keeps the previous sample and requires another review',()=>{
  const r=row();act(r,mark);const copy=currentDemo(r);
  r.start+=86400000;assert.equal(currentDemo(r),null);assert.throws(()=>act(r,mark));
  act(r,{...mark,start:r.start});assert.deepEqual(r.previousDemos,[copy]);
  assert.equal(currentDemo(r).start,r.start);
});
test('private visit can save only its own simulation and cannot mark a paper waiver',()=>{
  const r=row(),cfg={client_secret:'sample-only'};
  const key=new URL(portalLink(r,cfg,now).url).hash.slice(5);
  validatePortal(key,r,{id:r.id,action:'waiver-demo'},cfg,now);
  assert.throws(()=>validatePortal(key,r,{id:'other',action:'waiver-demo'},cfg,now));
  assert.throws(()=>validatePortal(key,r,{id:r.id,action:'waiver'},cfg,now));
});

const testSignature={...mark,previewOnly:true,templateHash,method:'type',signer:'Alex Example',
  concerns:'Replaced plugs',county:'Test County',region:'PA'};
const sign=(r,changes={})=>act(r,{...testSignature,...changes},'sign-waiver');
test('typed signatures save the server transcript, vehicle and time with no calendar or email change',()=>{
  const r=row({revision:3,notes:'private note'});
  const result=sign(r,{at:1,model:'wrong',pages:[],consentText:'wrong'});
  const copy=currentSigned(r);
  assert.equal(result.operation,null);
  assert.equal(result.event,'waiver');
  assert.equal(copy.at,now);
  assert.equal(copy.model,r.model);
  assert.deepEqual(copy.pages,pages);
  assert.equal(copy.signer,r.name);
  assert.match(copy.consentText,/no legal effect/);
  assert.equal(copy.ink,undefined);
  assert.deepEqual(currentSigned(publicVisit(r)),copy);
  assert.equal(publicVisit(r).notes,undefined);
  assert.equal(canSimulate(r),false);
  assert.throws(()=>sign(r));
  act(r,{value:true},'waiver');act(r,{value:false},'waiver');
  assert.deepEqual(r.signedWaiver,copy);
});
test('new time requires another signature and keeps the prior signed copy',()=>{
  const r=row({service:'AWD chassis dyno tuning',baseFile:true,delivered:false});
  const ink=[[[0,120],[200,15],[799,170]],[[7,12],[99,154]]];
  const data={method:'draw',ink,setup:setups[1],use:uses[1]};
  assert.throws(()=>sign(r,data));
  r.files=files;act(r,{sheet},'checks');sign(r,data);
  const original=currentSigned(r);
  ink[0][0][0]=98;
  assert.equal(original.ink[0][0][0],0);
  r.start+=86400000;
  assert.equal(currentSigned(r),null);
  assert.throws(()=>sign(r,data));
  sign(r,{...data,start:r.start});
  assert.deepEqual(publicVisit(r).waiverHistory,[original]);
  assert.equal(currentSigned(r).start,r.start);
});
test('only a scoped private visit can access signing and only eligible test signatures are accepted',()=>{
  const r=row(),cfg={client_secret:'sample-only'};
  const key=new URL(portalLink(r,cfg,now).url).hash.slice(5);
  validatePortal(key,r,{id:r.id,action:'sign-waiver'},cfg,now);
  assert.throws(()=>validatePortal(key,r,{id:'different',action:'sign-waiver'},cfg,now));
  for(const change of [{previewOnly:false},{consent:false},{reviewed:false},{templateHash:'changed'},{setup:setups[1]},
    {use:'other'},{signer:'wrong name'},{county:''},{concerns:' '},{region:'\n'},{method:'photo'},{ink:[]}]){
    assert.throws(()=>sign(row(),change));
  }
  for(const ink of [[],[[[1,1],[1,2]]],[[[0,1],[800,181]]],[[[1,1],[14,60,'test']]],'image', [Array(1601).fill([5,7])]]){
    assert.throws(()=>sign(row(),{ink,method:'draw'}));
  }
  for(const change of [{service:'Remote tuning'},{status:'pending'},{waiver:true},{ready:false},{sheet:null}])
    assert.throws(()=>sign(row(change)));
});
test('old saved sample copies remain available without completing signed paperwork',()=>{
  const r=row();
  act(r,mark);
  r.revision=1;
  const customer=publicVisit(r);
  assert.ok(canSimulate(customer));
  assert.ok(canSimulate(r));
  assert.deepEqual(customer.previousDemos,[r.waiverDemo]);
  sign(r);
  assert.ok(currentSigned(publicVisit(r)));
});
