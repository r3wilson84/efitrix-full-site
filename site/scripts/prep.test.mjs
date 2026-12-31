import test from 'node:test';
import assert from 'node:assert/strict';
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
      } else assert.match(items.sheet, /72 hours/);
    }
});
