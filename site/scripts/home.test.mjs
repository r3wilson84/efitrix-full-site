import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {titles,quoteFromSearch,quoteLink} from '../src/site.mjs';
const read=name=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');
const home=read('Home.jsx');
test('homepage shortcuts and parts guide target real routes and sections',()=>{
  assert.match(home,/viper-gt500-c7-z06\.jpg/);
  assert.match(home,/href=\{quoteLink\(\)\}>Request a quote/);
  assert.ok(quoteFromSearch(new URL(quoteLink(),'https://example.org').search));
  const sections=home+read('ShopGallery.jsx')+read('RaceFuels.jsx');
  for(const id of ['services','our-work','race-fuels','viper-covers','dry-sump','viper-itb']){
    assert.ok(sections.includes('id="'+id+'"'));
    assert.ok(home.includes('#'+id));
  }
  for(const [,url] of home.matchAll(/["'](\/[a-z-]+(?:#[a-z-]+)?)["']/g))assert.ok(Object.hasOwn(titles,url.split('#')[0]),url);
});
test('customer and partner booking screens include both policy links',()=>{
  for(const name of ['CustomerAccount','PartnerShop','BookingPreview','Schedule']){
    const source=read(name+'.jsx');
    const page=source.includes('<PolicyCheck/>')?read('PolicyCheck.jsx'):source;
    for(const path of ['/privacy','/shop-policies'])assert.ok(page.includes('href="'+path),name+' '+path);
  }
});
