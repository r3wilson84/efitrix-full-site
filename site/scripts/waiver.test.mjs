import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {transition} from '../server/appointments.mjs';
import {portalLink,publicVisit,validatePortal} from '../server/portal.mjs';
import {canSimulate,currentDemo,edition,pages,uses,setups,templateHash} from '../src/waiver.mjs';

const start=Date.parse('2027-02-10T15:00:00Z'),now=start-8*86400000;
const row=(changes={})=>({id:'example',name:'Alex Example',year:'2017',make:'Chevrolet',model:'Z06',
  service:'Hub dyno tuning',log:[],status:'confirmed',start,sheet:{},ready:true,...changes});
const mark={edition,start,reviewed:true,consent:true,mark:'SAMPLE',use:uses[0],setup:setups[0]};
const act=(r,params={},action='waiver-demo')=>transition({rows:[r]},{id:r.id,action,...params},now);
const checks=Object.fromEntries('engine-healthy leak-free fresh-plugs oe-sensors pressure-verified boost-leak-free'.split(' ').map(k=>[k,'Yes']));
const sheet={...checks,'plug-number':'Test','plug-gap':'0.028','pressure-psi':'58'};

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
  assert.throws(()=>act(r,input));act(r,{},'deliver');assert.throws(()=>act(r,input));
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
