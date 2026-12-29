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
