import test from 'node:test';
import assert from 'node:assert/strict';
import {availability,expire,HOUR,transition} from '../server/appointments.mjs';
import {depositFor,slotStart} from '../src/booking-preview.mjs';
import {policyVersion} from '../src/shop-policy.mjs';
import {customer,fixtures,service} from './booking-fixture.mjs';

const day='2027-02-10',hour=11,start=slotStart(day,hour);
const fresh=()=>({rows:[],hours:{blocked:[],busy:[]}});
const request={action:'request',service,day,hour,customer,policyVersion};
const manual={...request,action:'manual',channel:'Phone'};
const details={engine:'LT4','engine-build':'Stock',transmission:'Manual',injectors:'Stock',
  fuel:'93','fuel-system':'Stock','pressure-type':'Fixed',induction:'Supercharged',
  goals:'Road course','power-basis':'Wheel',nitrous:'No','ecu-type':'Stock'};
const sheet={...details,'engine-healthy':'Yes','leak-free':'Yes','fresh-plugs':'Yes',
  'oe-sensors':'Yes','pressure-verified':'Yes','boost-leak-free':'Yes',
  'plug-number':'Test','plug-gap':'0.030','pressure-psi':'58'};

test('customer slots open at exactly 24 hours and require a complete sheet through 48 hours',()=>{
  for(const notice of [24*HOUR-1,24*HOUR,36*HOUR,48*HOUR,48*HOUR+1]){
    const now=start-notice,s=fresh();
    const offered=availability(s,now,service)[day]||[];
    assert.equal(offered.includes(hour),notice>=24*HOUR);
    if(notice<24*HOUR){
      assert.throws(()=>transition(s,{...request,sheet,manual:true,allowShortNotice:true},now),/unavailable/);
      assert.equal(s.rows.length,0);
    }else if(notice<=48*HOUR){
      assert.throws(()=>transition(s,request,now),/build sheet/);
      assert.throws(()=>transition(s,{...request,sheet:details},now),/vehicle checks/);
      assert.equal(s.rows.length,0);
      const {r}=transition(s,{...request,sheet},now);
      assert.equal(r.status,'pending');
      assert.equal(r.ready,true);
      assert.deepEqual(r.sheet,sheet);
    }else{
      assert.equal(transition(s,request,now).r.sheet,null);
    }
  }
});

test('trial access cannot use owner actions or override the customer lead time',async t=>{
  t.mock.method(Date,'now',()=>start-23*HOUR);
  const {issue,send,data}=fixtures(t),key=await issue();
  const slots=await send('slots',{service,manual:true},key);
  assert.equal(slots.status,200);
  assert.ok(!slots.body.times[day]?.includes(hour));
  const input={...request,channel:'Phone',version:slots.body.version,sheet,allowShortNotice:true};
  for(const action of ['manual','offer','approve']){
    assert.equal((await send(action,input,key,true)).status,403);
  }
  assert.equal((await send('request',input,key)).status,409);
  assert.equal(data.rows.length,1);
  assert.equal(data.mail.length,0);
});

test('owner entry requires the full standard sheet and cannot override conflicts or a past start',()=>{
  const s=fresh(),now=start-2*HOUR;
  assert.throws(()=>transition(s,manual,now),/build sheet/);
  assert.throws(()=>transition(s,{...manual,sheet:{...sheet,'boost-leak-free':'No'}},now),/vehicle checks/);
  for(const at of [start,start+1])assert.throws(()=>transition(s,{...manual,sheet},at),/unavailable/);
  s.hours.busy=[{start:start+4*HOUR,end:start+5*HOUR}];
  assert.throws(()=>transition(s,{...manual,sheet},now),/unavailable/);
  s.hours.busy=[];
  assert.equal(s.rows.length,0);
  const {r}=transition(s,{...manual,sheet},now);
  assert.equal(r.status,'approved');
  assert.equal(r.ready,true);
  assert.equal(r.holdUntil,start);
  assert.equal(depositFor(r),100);
  assert.deepEqual(expire(s,start-1),[]);
  assert.deepEqual(expire(s,start),[r]);
  assert.equal(r.status,'expired');
});

test('startup visits collect details immediately and leave readiness until after file delivery',()=>{
  const startup={...customer,baseFile:true,ecu:'E92','ecu-type':'Stock'};
  for(const [input,notice] of [[manual,2],[request,30],[request,72]]){
    const now=start-notice*HOUR,s=fresh();
    assert.throws(()=>transition(s,{...input,customer:startup,sheet:details},now),/file details/);
    const {r}=transition(s,{...input,customer:startup,sheet:{...details,'source-file':'Upload'}},now);
    assert.equal(r.sheet.engine,details.engine);
    assert.equal(r.ready,false);
    assert.equal(r.received,false);
    assert.equal(depositFor(r),250);
  }
});

test('pending requests can age into the paperwork window and still require a future, available start',()=>{
  const s=fresh(),r=transition(s,request,start-72*HOUR).r;
  const approve={id:r.id,action:'approve'};
  assert.throws(()=>transition(s,approve,start),/unavailable/);
  s.hours.blocked=[day];
  assert.throws(()=>transition(s,approve,start-HOUR),/unavailable/);
  s.hours.blocked=[];
  transition(s,approve,start-HOUR);
  assert.equal(r.status,'approved');
  assert.equal(r.holdUntil,start);
  assert.equal(r.sheet,null);
  transition(s,{action:'pay',id:r.id},start-HOUR);
  transition(s,{action:'sheet',id:r.id,sheet},start-HOUR);
  assert.equal(r.ready,true);
});

test('moves respect the saved sheet, original time, customer cutoff and owner hold deadline',()=>{
  const s=fresh(),r=transition(s,{...request,day:'2027-02-15'},start-72*HOUR).r;
  const move={id:r.id,action:'reschedule',day,hour};
  const offer={...move,action:'offer'},original=r.start;
  assert.ok(!availability(s,start-36*HOUR,service,r)[day]?.includes(hour));
  assert.throws(()=>transition(s,{...move,sheet},start-36*HOUR),/saved build sheet/);
  assert.throws(()=>transition(s,{...offer,sheet},start-2*HOUR),/saved build sheet/);
  assert.equal(r.start,original);
  Object.assign(r,{status:'confirmed',payment:'Paid',sheet,ready:true});
  assert.ok(availability(s,start-24*HOUR,service,r)[day].includes(hour));
  assert.throws(()=>transition(s,move,start-24*HOUR+1),/unavailable/);
  assert.throws(()=>transition(s,offer,start),/unavailable/);
  transition(s,offer,start-2*HOUR);
  assert.equal(r.holdUntil,start);
  assert.equal(r.booked.start,original);
  transition(s,{id:r.id,action:'accept'},start-HOUR);
  assert.equal(r.start,start);
  assert.equal(r.status,'confirmed');
  assert.deepEqual(r.sheet,sheet);
});

test('both remote sessions use 90 minutes while existing longer bookings retain their conflict checks',()=>{
  const now=start-80*HOUR;
  for(const type of ['Remote tuning','Remote dyno tuning']){
    const s=fresh();
    const {r}=transition(s,{...request,service:type,customer:{...customer,'remote-dyno':'Sample shop'}},now);
    assert.equal(r.duration,1.5);
    r.duration=5;
    s.hours.busy=[{start:start+4*HOUR,end:start+5*HOUR}];
    assert.throws(()=>transition(s,{action:'approve',id:r.id},now),/unavailable/);
    s.hours.busy=[];
    transition(s,{action:'approve',id:r.id},now);
    assert.equal(r.duration,5);
    assert.equal(r.holdUntil,now+24*HOUR);
  }
});

for(const [type,duration] of [['Tuning consultation',0.25],['Build drop-off',0.5]]){
  test(type+' requires 24 hours for customer requests and moves, without paperwork or deposits',()=>{
    const s=fresh(),cutoff=start-24*HOUR;
    const input={...request,service:type};
    assert.ok(availability(s,cutoff,type)[day].includes(hour));
    assert.ok(!availability(s,cutoff+1,type)[day]?.includes(hour));
    assert.throws(()=>transition(s,{...input,allowShortNotice:true},cutoff+1),/unavailable/);
    const {r}=transition(s,input,cutoff);
    transition(s,{action:'approve',id:r.id},cutoff+1);
    assert.equal(r.duration,duration);
    assert.equal(r.status,'confirmed');
    assert.equal(r.sheet,null);
    assert.equal(r.holdUntil,null);
    const move={action:'reschedule',id:r.id,day,hour:hour+duration};
    const moveCutoff=cutoff+duration*HOUR;
    assert.ok(availability(s,moveCutoff,type,r)[day].includes(move.hour));
    assert.ok(!availability(s,moveCutoff+1,type,r)[day]?.includes(move.hour));
    assert.throws(()=>transition(s,move,moveCutoff+1),/unavailable/);
    assert.equal(r.start,start);
    transition(s,{...move,action:'offer'},start-HOUR);
    transition(s,{action:'accept',id:r.id},start-HOUR);
    assert.equal(r.start,start+duration*HOUR);
    assert.equal(r.status,'confirmed');
    assert.equal(r.holdUntil,null);
  });

  test(type+' same-day entry requires the authenticated shop, including when testing with an owner cookie',async t=>{
    t.mock.method(Date,'now',()=>start-HOUR);
    const {issue,send,data}=fixtures(t,{calendarWrites:true}),key=await issue();
    const available=await send('slots',{service:type,manual:true},key,true);
    assert.equal(available.status,200);
    assert.ok(!available.body.times[day]?.includes(hour));
    const input={...manual,service:type,version:available.body.version,allowShortNotice:true};
    assert.equal((await send('request',input,key,true)).status,409);
    assert.equal((await send('manual',input,key,true)).status,403);
    assert.equal((await send('manual',input)).status,401);
    assert.equal(data.rows.length,1);
    const saved=await send('manual',input,'',true);
    assert.equal(saved.status,200,saved.body.error);
    const row=data.rows.find(r=>r.id===saved.body.changed);
    assert.equal(row.status,'confirmed');
    assert.equal(row.start,start);
    assert.equal(row.sheet,null);
    assert.equal(row.holdUntil,null);
    assert.equal(data.calendar.length,1);
  });
}
