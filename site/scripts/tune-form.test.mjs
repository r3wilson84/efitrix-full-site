import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { submitTuneRequest, TUNE_FIELDS, TUNE_FORM_NAME } from '../src/tune-form.mjs';

test('static Netlify form registers exactly the submitted field contract', () => {
  const html = readFileSync(new URL('../public/__forms.html', import.meta.url), 'utf8');
  const fields = [...html.matchAll(/<(?:input|textarea)\b[^>]*\bname="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(fields.sort(), [...TUNE_FIELDS].sort());
  assert.match(html, /data-netlify="true"/);
  assert.match(html, /netlify-honeypot="bot-field"/);
});

test('submits URL-encoded fields to the static endpoint, preserving characters', async () => {
  const data = new FormData();
  data.set('service', 'AWD chassis dyno tuning');
  data.set('name', 'Build & calibration check');
  data.set('goals', 'Street + track\nE85 / flex fuel');
  await submitTuneRequest(data, async (url, options) => {
    assert.equal(url, '/__forms.html');
    assert.equal(options.method, 'POST');
    const body = new URLSearchParams(options.body);
    assert.equal(body.get('form-name'), TUNE_FORM_NAME);
    assert.equal(body.get('name'), data.get('name'));
    assert.equal(body.get('goals'), data.get('goals'));
    assert.equal(body.get('service'), 'AWD chassis dyno tuning');
    assert.equal(body.get('bot-field'), '');
    assert.equal(body.size, TUNE_FIELDS.length);
    return { ok: true, status: 200 };
  });
});

test('HTTP failures and network failures do not report successful submission', async () => {
  const data = new FormData();
  await assert.rejects(submitTuneRequest(data, async () => ({ ok: false, status: 404 })), /404/);
  await assert.rejects(submitTuneRequest(data, async () => { throw new TypeError('Network unavailable'); }), /Network unavailable/);
});
