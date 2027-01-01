import test from 'node:test';
import assert from 'node:assert/strict';
import { needsDynoWaiver, services } from '../src/shop-hours.mjs';
import { sessions, prepGroups } from '../src/prep.mjs';
import { requestLink, tuningOptions } from '../src/site.mjs';

test('each appointment has the correct paperwork, remote instructions and booking destination', () => {
  sessions.forEach((name, session) => {
    const keys = prepGroups({session}).flatMap(g => g.items.map(([id]) => id));
    assert.deepEqual(keys.filter(k => ['hub', 'awd', 'logs'].includes(k)), [['hub'], ['awd'], ['logs']][session]);
    assert.equal(new URL(requestLink(session), 'https://example.test').searchParams.get('service'), tuningOptions[session]);
    assert.ok(tuningOptions[session].startsWith(name.split(' ')[0]));
  });
});

test('all 24 prep configurations keep distinct checks and the correct fuel and startup timing', () => {
  for (const session of sessions.keys()) for (const flex of [true,false])
    for (const boost of [true,false]) for (const startup of [true,false]) {
      const entries = prepGroups({session, flex, boost, startup}).flatMap(g => g.items);
      const items = Object.fromEntries(entries);
      assert.equal(Object.keys(items).length, entries.length);
      assert.equal('boost' in items, boost);
      assert.equal('sensor' in items, flex);
      assert.equal('gas' in items, flex && session !== 2);
      assert.equal('blend' in items, flex && session === 2);
      assert.equal('sheet' in items, !startup);
      assert.equal('source' in items, startup);
      if (startup) {
        assert.match(items.early, /with your appointment request/);
        assert.match(items.later, /After you receive/);
      } else assert.match(items.sheet, /48 hours/);
    }
});

test('only in-shop dyno visits require the shared waiver', () => {
  assert.ok(needsDynoWaiver('Hub dyno') && needsDynoWaiver('AWD chassis'));
  assert.deepEqual(services.filter(needsDynoWaiver), [
    'Hub dyno tuning', 'AWD chassis dyno tuning', 'In-shop dyno · Help me choose'
  ]);
  for (const session of sessions.keys()) {
    const text = prepGroups({session}).flatMap(g => g.items.map(([,line])=>line)).join(' ');
    assert.equal(text.includes('dyno waiver'), session !== 2);
    if (session < 2) assert.ok(text.includes(session ? 'mark AWD chassis dyno' : 'mark Hub dyno'));
  }
});
