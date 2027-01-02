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
    const payload = appointmentPayload(data,type,Date.parse('2027-01-01T16:00Z'));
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
  const now=Date.parse('2027-01-01T16:00Z');
  for(const t of ['09:00','12:15','14:00',''])assert.equal(validPreference('2027-01-04',t,now),true);
  for(const t of ['08:59','14:01','15:30'])assert.equal(validPreference('2027-01-04',t,now),false);
  assert.equal(validPreference('2027-01-03','12:15',now),false);
});

test('new time preferences require 24 hours, including flexible dates, while cancellations stay open',()=>{
  const change=appointmentTypes.find(t=>t.id==='change');
  const fields=new FormData(),date='2027-01-04';
  fields.set('action','Reschedule');
  fields.set('date',date);
  for(const [time,cutoff] of [['09:15','2027-01-03T14:15Z'],['','2027-01-03T19:00Z']]){
    const now=Date.parse(cutoff);
    fields.set('time',time);
    assert.equal(validPreference(date,time,now),true);
    const requested=appointmentPayload(fields,change,now).get('timeframe');
    assert.ok(requested.includes(date));
    assert.ok(requested.includes(time || 'Flexible from 14:00'));
    assert.equal(validPreference(date,time,now+1),false);
    assert.throws(()=>appointmentPayload(fields,change,now+1),/24/);
  }
  fields.set('action','Cancel');
  assert.equal(appointmentPayload(fields,change,Date.parse('2027-01-04T15:00Z')).has('timeframe'),false);
});

test('a parts quote carries the shop, PO and project into registered fields without a booking', async () => {
  const fields = new FormData();
  for(const [k,v] of Object.entries({work:'Custom parts',vehicle:'2004 Dodge Viper',platform:'Dodge Viper',timeline:'Spring',shop:'Copper Ridge',po:'CR-23/A',details:'One front cover',date:'2027-01-04'}))fields.set(k,v);
  const data=appointmentPayload(fields,appointmentTypes.find(t=>t.id==='quote'));
  await submitTuneRequest(data, async (url,options)=>{
    const body=new URLSearchParams(options.body);
    assert.equal(body.get('goals'),'Vehicle: 2004 Dodge Viper\nWork requested: Custom parts\nBuild category: Dodge Viper\nTarget timeline: Spring\nShop: Copper Ridge\nPurchase order: CR-23/A\nOne front cover');
    assert.equal(body.get('timeframe'),'');
    return {ok:true};
  });
  fields.set('action','Cancel');
  const change=appointmentPayload(fields,appointmentTypes.find(t=>t.id==='change'));
  assert.doesNotMatch(change.get('goals'),/Copper Ridge|CR-23|Custom parts/);
});
