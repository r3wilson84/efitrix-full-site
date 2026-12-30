import test from 'node:test';
import assert from 'node:assert/strict';
import { bookingPages, validPreference, appointmentTypes, shopDate, monthCells, appointmentPayload, wantsDate } from '../src/scheduling.mjs';
import { submitTuneRequest } from '../src/tune-form.mjs';

test('calendar uses Eastern dates, including leap years and both sides of DST', () => {
  assert.equal(shopDate(new Date('2027-01-01T04:50Z')), '2026-12-31');
  assert.equal(shopDate(new Date('2027-06-01T04:50Z')), '2027-06-01');
  assert.equal(monthCells('2028-02').at(-1), '2028-02-29');
  assert.equal(monthCells('2027-02').filter(Boolean).length, 28);
  assert.equal(monthCells('2027-01').indexOf('2027-01-01'), 5);
});

test('only appointment and reschedule requests ask for new times', () => {
  assert.deepEqual(appointmentTypes.filter(t=>wantsDate(t.id, 'Reschedule')).map(t=>t.id),
    ['consultation','dyno','remote','drop-off','change']);
  assert.equal(wantsDate('change','Cancel'),false);
});

test('request details reach the existing preview form without sending email during tests', async () => {
  const data = new FormData();
  for (const [k,v] of Object.entries({name:'Preview',email:'test@example.org',vehicle:'2015 Corvette',date:'2027-01-04',
    time:'10:00',details:'Track & street',original:'2027-01-03T11:30',dyno:'Hub dyno',action:'Cancel'})) data.set(k,v);
  for (const type of appointmentTypes) {
    if (['dyno','remote'].includes(type.id)) {
      assert.throws(() => appointmentPayload(data,type), /full build sheet/);
      continue;
    }
    const payload = appointmentPayload(data,type);
    await submitTuneRequest(payload, async (url,options) => {
      const posted = new URLSearchParams(options.body);
      assert.equal(url,'/__forms.html');
      assert.ok(posted.get('subject').includes(type.label));
      assert.equal(posted.get('email'),'test@example.org');
      assert.match(posted.get('goals'),/2015 Corvette\n/);
      assert.ok(posted.get('goals').includes('Track & street'));
      if (type.id === 'change') assert.ok(posted.get('goals').includes('2027-01-03T11:30'));
      if (['change','quote'].includes(type.id)) assert.equal(posted.get('timeframe'),'');
      else assert.ok(posted.get('timeframe').includes('10:00 ET'));
      return {ok:true};
    });
  }
});

test('consultation and drop-off use the picker, change requests respect weekday starts',()=>{
  assert.ok(bookingPages.consultation.includes('Help%20me%20choose'));
  assert.ok(bookingPages['drop-off'].includes('Build%20drop-off'));
  for(const t of ['09:00','12:15','14:00',''])assert.equal(validPreference('2027-01-04',t),true);
  for(const t of ['08:59','14:01','15:30'])assert.equal(validPreference('2027-01-04',t),false);
  assert.equal(validPreference('2027-01-03','12:15'),false);
});
