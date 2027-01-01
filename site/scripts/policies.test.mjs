import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { depositFor } from '../src/booking-preview.mjs';

const read=name=>readFileSync(new URL('../src/'+name+'.jsx',import.meta.url),'utf8');
const guide=read('Policies');
test('policy references match tuning deposits and the combined dyno waiver',()=>{
  for(const baseFile of [true,false])assert.ok(guide.includes('<dd>$'+depositFor({baseFile})+'</dd>'));
  assert.match(guide,/less than 24 hours before your dyno appointment/);
  assert.match(guide,/first-time customers/);
  assert.match(guide,/48 hours before/);
  for(const fee of [125,200]){
    assert.ok(guide.includes('$'+fee));
    assert.ok(readFileSync(new URL('../src/waiver.mjs',import.meta.url),'utf8').includes('$'+fee+'.00'));
  }
});
test('policy links preserve customer form state and point at existing topics',()=>{
  for(const name of ['PolicyCheck','Schedule','BookingPreview','RequestTune','CustomerAccount','FuelAvailability']){
    const links=[...read(name).matchAll(/<a href="\/(privacy|shop-policies)(?:#([\w-]+))?"[^>]+>/g)];
    assert.ok(links.length,name);
    for(const [tag,,id] of links){
      assert.match(tag,/target="_blank" rel="noreferrer"/);
      if(id)assert.ok(guide.includes("['"+id+"',"),id);
    }
  }
  for(const page of ['/privacy','/shop-policies'])assert.ok(read('SiteLayout').includes('href="'+page+'"'));
});

test('new requests acknowledge policies once, including the final startup file step',()=>{
  const control=read('PolicyCheck');
  assert.match(control,/type="checkbox" required name="policyVersion" value=\{policyVersion\}/);
  assert.doesNotMatch(control,/defaultChecked|checked=/);
  assert.match(control,/href="\/shop-policies" target="_blank" rel="noreferrer"/);
  for(const name of ['PartnerShop','CustomerAccount'])assert.match(read(name),/<PolicyCheck\/>/);
  assert.ok(read('BookingPreview').includes('const collectSheet=values.baseFile || immediate;'));
  assert.ok(read('BookingPreview').includes('!manual&&!collectSheet&&<PolicyCheck/>'));
  assert.match(read('RequestTune'),/<\/fieldset> : <fieldset data-step="3"[^]*?newRequest&&!manual&&<PolicyCheck\/>[^]*?<\/fieldset>/);
  assert.match(read('RequestTune'),/startup \? <fieldset data-step="3"[^]*?newRequest&&!manual&&<PolicyCheck\/>[^]*?<\/fieldset> :/);
});
