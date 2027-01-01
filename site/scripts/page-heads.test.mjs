import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {headFiles} from './page-heads.mjs';
import {titles} from '../src/site.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const template=read('index.html');
const preview=headFiles(template);
const launch=headFiles(template,true);
const origin='https://efitrix.com';
const files=path=>path==='/'?'index.html':'page-heads/'+path.slice(1).replaceAll('/','-')+'.html';

test('regular builds always keep the preview unindexed and off the launch domain',()=>{
  assert.match(read('public/_headers'),/\/\*\s+X-Robots-Tag: noindex, nofollow/);
  assert.match(read('public/__forms.html'),/name="robots" content="noindex,nofollow"/);
  assert.equal(preview.has('sitemap.xml'),false);
  assert.equal(preview.has('robots.txt'),false);
  assert.equal(preview.has('_headers'),false);
  assert.throws(()=>headFiles(template.replace('noindex, nofollow','index, follow')));
  for(const route of Object.keys(titles)){
    const html=preview.get(files(route));
    assert.match(html,/name="robots" content="noindex, nofollow"/);
    assert.match(html,/rel="canonical" href="https:\/\/deploy-preview-1--efitrix-recovery-preview\.netlify\.app\//);
    assert.doesNotMatch(html,/https:\/\/efitrix\.com|application\/ld\+json/);
  }
  const repeated=headFiles(preview.get('index.html')).get(files('/race-fuels/vp'));
  for(const tag of ['name="description"','rel="canonical"','property="og:url"','name="twitter:image"']){
    assert.equal(repeated.split(tag).length,2,tag);
  }
});

test('offline launch rehearsal has a clean sitemap and matching public sharing cards',()=>{
  const expected=Object.keys(titles).filter(path=>!['/admin','/customer-portal'].includes(path));
  const sitemap=launch.get('sitemap.xml');
  const urls=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match=>match[1]);
  assert.deepEqual(urls,expected.map(path=>origin+path));
  assert.doesNotMatch(sitemap,/netlify\.app|\/admin|customer-portal|__forms|page-heads|demo=|#|\?visit/);
  assert.equal(launch.get('robots.txt'),'User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n');
  const descriptions=new Set();
  for(const path of expected){
    const page=launch.get(files(path));
    assert.match(page,/name="robots" content="index, follow"/);
    assert.doesNotMatch(page,/netlify\.app|noindex|[?&](?:visit|checkout|portal|demo)=/);
    assert.ok(page.includes('rel="canonical" href="'+origin+path+'"'));
    assert.ok(page.includes('property="og:url" content="'+origin+path+'"'));
    const image=page.match(/property="og:image" content="([^"]+)"/)[1];
    assert.equal(new URL(image).origin,origin);
    assert.ok(page.includes('name="twitter:image" content="'+image+'"'));
    assert.match(page,/property="og:image:alt" content="[^"]+"/);
    assert.match(page,/name="twitter:image:alt" content="[^"]+"/);
    descriptions.add(page.match(/name="description" content="([^"]+)"/)[1]);
  }
  assert.equal(descriptions.size,expected.length);
});

test('private pages, private booking parameters and demos have no indexable launch head',()=>{
  for(const path of ['page-heads/private.html',files('/customer-portal'),files('/admin'),'404.html']){
    const html=launch.get(path);
    assert.match(html,/name="robots" content="noindex, nofollow"/);
    assert.doesNotMatch(html,/rel="canonical"|property="og:|name="twitter:|application\/ld\+json/);
    if(path!=='404.html')assert.match(html,/name="referrer" content="no-referrer"/);
  }
  const rules=launch.get('_redirects').split('\n');
  for(const [path,keys] of [['/request-tune',['visit','portal','checkout','demo','trial']],['/dyno',['demo']]]){
    for(const key of keys){
      const target=rules.indexOf(path+' '+key+'=:'+key+' /page-heads/private.html 200');
      assert.ok(target>=0&&target<rules.indexOf(path+' /'+files(path)+' 200'));
    }
  }
  assert.match(launch.get('_headers'),/\/admin\n  X-Robots-Tag: noindex, nofollow/);
  assert.match(launch.get('_headers'),/\/customer-portal\n  X-Robots-Tag: noindex, nofollow/);
});

test('organization data matches only verified public contact details',()=>{
  const source=read('src/SiteLayout.jsx');
  const info=JSON.parse(launch.get('index.html').match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
  assert.equal(info['@type'],'Organization');
  assert.equal(info.url,origin+'/');
  for(const value of [info.name,info.address.addressLocality,'tel:'+info.telephone,new URL(info.logo).pathname,...info.sameAs]){
    assert.ok(source.includes(value),value);
  }
  for(const key of ['email','openingHours','streetAddress','aggregateRating','priceRange']){
    assert.equal(JSON.stringify(info).includes(key),false);
  }
});
