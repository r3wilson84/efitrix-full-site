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
  assert.match(demo,/Complete build sheet/);
  assert.match(build,/data-step="3"/);
  for (const key of ['engine-healthy','leak-free','fresh-plugs','pressure-verified','oe-sensors','boost-leak-free']) {
    assert.ok(build.includes('<Check name="'+key+'">'));
  }
});
