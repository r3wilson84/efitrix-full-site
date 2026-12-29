import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { emailLink, fuelIndex, fuelTabs, inbox, normalizePath, requestLink, titles, tuningOptions } from '../src/site.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('each page has a title, component, and direct Netlify route', () => {
  const routes = read('public/_redirects').trim().split(/\r?\n/);
  const entry = read('src/main.jsx');
  assert.equal(routes.pop(), '/* /index.html 404');
  assert.equal(routes.length, Object.keys(titles).length - 1);
  for (const path of Object.keys(titles)) {
    if (path !== '/') assert.ok(routes.includes(path + ' /index.html 200'), path);
    assert.ok(entry.includes("'" + path + "':"), path);
    assert.equal(normalizePath(path + '/'), path);
  }
  assert.doesNotMatch(entry, /legacy\/assets/);
  assert.match(read('public/_headers'), /noindex/);
});

test('tuning requests preselect the intended option', () => {
  assert.equal(tuningOptions[1], 'AWD chassis dyno tuning');
  tuningOptions.forEach((name, i) => {
    const link = new URL(requestLink(i), 'https://example.org/');
    assert.equal(link.pathname, '/request-tune');
    assert.equal(link.hash, '#tune-details');
    assert.match(read('src/RequestTune.jsx'), /id="tune-details"/);
    assert.equal(link.searchParams.get('service'), name);
  });
});

test('fuel links retain quote and comparison tabs, with a safe default', () => {
  fuelTabs.forEach((name, i) => assert.equal(fuelIndex('?fuel=' + name), i));
  assert.equal(fuelIndex('?fuel=quote'), 1);
  assert.equal(fuelIndex('?fuel=e85'), 2);
  assert.equal(fuelIndex('?fuel=unknown'), 0);
});

test('mail links preserve the inbox, topic and setup prompts', () => {
  for (const type of Object.keys(inbox)) {
    const url = new URL(emailLink('VP & Fuel Factory + quote', type, 'Build:\nFuel:'));
    assert.equal(url.protocol, 'mailto:');
    assert.equal(url.pathname, inbox[type]);
    assert.equal(url.searchParams.get('subject'), 'VP & Fuel Factory + quote');
    assert.equal(url.searchParams.get('body'), 'Build:\r\nFuel:');
  }
});

test('customer links resolve to known paths and named page sections', () => {
  const pages = ['Home', 'SiteLayout', 'RequestTune', 'Pages', 'RaceFuels', 'FuelSupport', 'ShopGallery', 'main'];
  const sources = pages.map(page => read('src/' + page + '.jsx')).join('\n');
  const targets = new Set([...sources.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
  // Rows take their id from the first item in each entry.
  for (const row of sources.matchAll(/^ +\['([a-z-]+)', '/gm)) targets.add(row[1]);
  for (const match of sources.matchAll(/(?:href=|, )["']([/#][^"']*)["']/g)) {
    const [path, id] = match[1].split('#');
    if (path === '/shop/efitrix-dyno-waiver.pdf') {
      assert.ok(read('public' + path).startsWith('%PDF-'));
      continue;
    }
    if (path) assert.ok(Object.hasOwn(titles, path.split('?')[0]), match[1]);
    if (id) assert.ok(targets.has(id), match[1]);
  }
  assert.doesNotMatch(sources, /href=["']#["']|mailto:[^"']+@efitrix\.com|Replace placeholders|Swap in real PDF/);
});

test('gallery has all 27 distinct photos, paired Holley views and working waiver links', () => {
  const gallery = read('src/ShopGallery.jsx');
  const ids = [...gallery.matchAll(/^  \['([a-z0-9-]+)', '/gm)].map(m => m[1]);
  assert.equal(ids.length, 27);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.includes('holley-port'));
  assert.equal(ids[ids.indexOf('holley-port') + 1], 'holley-finished');
  assert.equal(ids.filter(id => id.startsWith('cover-')).length, 4);
  for (const id of ids) {
    const bytes = readFileSync(new URL('../public/shop/' + id + '.jpg', import.meta.url));
    assert.equal(bytes.readUInt16BE(), 0xffd8);
    assert.equal(bytes.readUInt16BE(bytes.length - 2), 0xffd9);
  }
  assert.match(gallery, /Availability depends on the results/);
  assert.match(read('src/Pages.jsx'), /efitrix-dyno-waiver.pdf" download/);
  assert.match(read('src/Pages.jsx'), /efitrix-dyno-waiver.pdf" target="_blank"/);
});
