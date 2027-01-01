import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {history,garage,visitOptions,bookingServices} from '../src/account-demo.mjs';
import {sampleVisit} from '../src/customer-portal.mjs';
import {slotStart} from '../src/booking-preview.mjs';
import {durationFor} from '../src/shop-hours.mjs';

test('dashboard is a sample without customer lookup, storage or mail',()=>{
  const read=name=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');
  const code=read('CustomerAccount.jsx');
  assert.doesNotMatch(code+read('account-demo.mjs'),/fetch\(|shopCall|visitCall|localStorage|sessionStorage|mailto:|data-netlify/);
  assert.match(code,/<BookingPreview demo /);
  assert.match(read('BookingPreview.jsx'),/if\(account\).*return/);
  assert.ok(history.every(h=>garage.includes(h.vehicle)&&h.files.length));
});
test('return visits use shop hours and avoid existing appointments',()=>{
  const now=Date.parse('2026-12-31T23:30:00Z');
  const row=sampleVisit('build',now);
  for(const service of bookingServices){
    const days=visitOptions(service,row,now);
    assert.equal(days.length,10);
    for(const {day,times} of days){
      assert.ok(times.length);
      for(const hour of times){
        const start=slotStart(day,hour);
        assert.ok(hour>=9&&hour<=14&&start>=now+24*3600000);
        assert.ok(start>=row.start+row.duration*3600000||start+durationFor(service)*3600000<=row.start);
      }
    }
  }
});
