import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { submitTuneRequest, TUNE_FIELDS } from '../src/tune-form.mjs';
const read = file => readFileSync(new URL('../src/' + file, import.meta.url), 'utf8');
const build = read('RequestTune.jsx');

test('intake inputs reach the registered form, including both halves of twin-charged builds', async () => {
  const fields = [...build.matchAll(/\bname="([a-z-]+)"/g)].map(m=>m[1]);
  // These two fields belong only to the simulated startup workflow.
  const previewOnly = ['source-file','pressure-conditions'];
  for (const field of previewOnly) assert.ok(fields.includes(field));
  const keys = fields.filter(name=>!previewOnly.includes(name));
  for (const unit of ['turbo','supercharger']) keys.push(unit + '-model', unit + '-oem');
  assert.deepEqual([...new Set(keys)].sort(), [...TUNE_FIELDS].sort());
  const data = new FormData();
  for (const key of keys) data.set(key, key+' & test');
  await submitTuneRequest(data, async (url, options)=>{
    const body = new URLSearchParams(options.body);
    for (const key of keys.filter(k=>k!=='form-name')) assert.equal(body.get(key),data.get(key));
    return {ok:true};
  });
});

test('dyno and remote scheduling use the preview without sending real files or email', () => {
  const schedule=read('Schedule.jsx');
  assert.match(schedule,/tuning \? <DynoStart/);
  assert.match(schedule,/requestLink\(remote \? 2 : option\)/);
  assert.match(schedule,/appointment=1/);
  const demo = read('BookingPreview.jsx');
  assert.doesNotMatch(demo+build,/submitTuneRequest|fetch\(|localStorage|sessionStorage|data-netlify/);
  assert.doesNotMatch(demo,/Approve time|ShopDemo|createPortal/);
  assert.match(read('ShopRecord.jsx'),/Approve time/);
  assert.match(demo,/shopCall\('slots'/);
  assert.match(demo,/<CustomerPortal/);
  assert.match(read('customer-portal.mjs'),/Complete build sheet/);
  assert.match(build,/data-step="3"/);
  for (const key of ['engine-healthy','leak-free','fresh-plugs','pressure-verified','oe-sensors','boost-leak-free']) {
    assert.ok(build.includes('<Check name="'+key+'">'));
  }
});

import {sampleVisit, tryAction, checklist, nextStep, samples} from '../src/customer-portal.mjs';

test('each sample visit has a next step and stays isolated from the shop',()=>{
  for(const type of Object.keys(samples)){
    const r=sampleVisit(type);
    assert.ok(nextStep(r).title);
    assert.ok(checklist(r).length);
  }
  assert.doesNotMatch(read('CustomerPortal.jsx')+read('customer-portal.mjs'),/shopCall|fetch\(|localStorage|sessionStorage/);
  assert.match(read('BookingPreview.jsx'),/demo\?\{rows:\[tryAction/);
  assert.match(build,/!visit && params.get\('demo'\)===\x27portal\x27/);
});

test('appointment approval, deposit and shop billing lead into the build sheet',()=>{
  const due=tryAction(sampleVisit('offer'),'accept');
  assert.equal(nextStep(due).action,'pay');
  assert.throws(()=>tryAction(due,'waive',{code:'NO'}));
  assert.equal(tryAction(due,'waive',{code:'DEMO100'}).payment,'Waived');
  const paid=tryAction(due,'pay');
  assert.equal(nextStep(paid).action,'build');
  assert.equal(nextStep(tryAction(paid,'sheet')).action,'waiver');
  assert.equal(nextStep(sampleVisit('billing')).action,'build');
  assert.equal(nextStep(tryAction(paid,'cancel')).action,'new');
  assert.equal(due.status,'approved');
});

test('startup file delivery precedes checks and on-site signing',()=>{
  const source=sampleVisit('startup');
  assert.equal(nextStep(source).action,'files');
  const sent=tryAction(source,'sample-source');
  assert.equal(nextStep(sent).action,'files');
  const received=tryAction(sent,'sample-delivery');
  assert.equal(nextStep(received).action,'checks');
  assert.equal(nextStep(tryAction(received,'checks')).action,'waiver');
  for(const type of ['ready','remote']){
    const r=sampleVisit(type);
    assert.equal(nextStep(r).action,'prep');
    assert.ok(checklist(r).every(t=>t.done));
    assert.equal(checklist(r).some(t=>t.name==='Dyno waiver'),type==='ready');
  }
});
