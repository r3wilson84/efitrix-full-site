import test from 'node:test';
import assert from 'node:assert/strict';
import {availability,expire,transition,HOUR} from '../server/appointments.mjs';
import {slotStart} from '../src/booking-preview.mjs';
import {nextStep} from '../src/customer-portal.mjs';
import {policyVersion} from '../src/shop-policy.mjs';

const day='2027-02-08',now=slotStart('2027-01-20',9),service='Hub dyno tuning';
function booking(){
  const r={id:'visit-1',service,status:'confirmed',day,hour:9,start:slotStart(day,9),duration:5,
    sheet:{engine:'V10'},ready:true,waiver:true,payment:'Paid',log:[]};
  const state={rows:[r],hours:{blocked:[],busy:[{id:r.id,start:r.start,end:r.start+r.duration*HOUR}]}};
  const act=(action,hour=10)=>transition(state,{id:r.id,action,day,hour},now);
  const slots=()=>availability(state,now,service,r)[day];
  return {r,state,act,slots};
}

test('a move can overlap its original event while other visits and personal time remain blocked',()=>{
  const {r,state,act,slots}=booking();
  assert.deepEqual(availability(state,now,service)[day],[14]);
  assert.deepEqual(availability(state,now,service,{...r,service:'Remote tuning'})[day],[14]);
  assert.deepEqual(slots(),[10,11,12,13,14]);
  act('offer',11);
  assert.deepEqual(slots(),[10,12,13,14]);
  assert.equal(availability(state,now,service)[day],undefined);
  state.hours.busy.push({id:'personal',start:slotStart(day,17),end:slotStart(day,18)});
  assert.deepEqual(slots(),[10,12]);
  state.rows.push({id:'visit-2',status:'confirmed',start:slotStart(day,16),duration:1});
  assert.deepEqual(slots(),[10]);
  assert.throws(()=>act('reschedule',12),/unavailable/);
  assert.throws(()=>act('reschedule',9),/different time/);
  assert.throws(()=>act('reschedule',11),/different time/);
  act('reschedule',10);
  assert.equal(r.hour,10);
  assert.equal(r.booked.hour,9);
});

test('paper waiver applies only to the original session until a move is confirmed',()=>{
  for(const [propose,confirm] of [['offer','accept'],['reschedule','approve']]){
    const {act,r}=booking();
    act(propose);
    assert.equal(r.waiver,true);
    act(confirm);
    assert.equal(r.status,'confirmed');
    assert.equal(r.waiver,false);
    assert.equal(nextStep(r,now).action,'waiver');
    assert.ok(r.log.some(line=>line.includes('Paper waiver received')));
  }
  for(const action of ['decline','expire']){
    const {act,r,state}=booking();
    act('offer');
    if(action==='expire')expire(state,now+24*HOUR);
    else act('decline');
    assert.equal(r.start,slotStart(day,9));
    assert.equal(r.waiver,true);
    assert.equal(nextStep(r,now).action,'prep');
  }
});

test('a released request can reuse its original start if still free',()=>{
  for(const status of ['expired','declined']){
    const {state,r,slots,act}=booking();
    state.hours.busy=[];
    Object.assign(r,{status,payment:null,waiver:false});
    assert.equal(slots()[0],9);
    act('reschedule',9);
    assert.equal(r.status,'pending');
  }
});

test('both manual and online remote dyno bookings require local operator details',()=>{
  const customer={name:'Example Driver',email:'test@example.com',phone:'4845550100',make:'Dodge',
    model:'Viper',year:'2014',modifications:'Stock','power-estimate':'500','remote-dyno':'  '};
  for(const action of ['manual','request']){
    const state={rows:[],hours:{blocked:[]}};
    const input={action,service:'Remote dyno tuning',day,hour:10,customer,channel:'Phone',policyVersion};
    assert.throws(()=>transition(state,input,now),/remote dyno details/);
    assert.equal(state.rows.length,0);
    const info='Sample Dyno, Eastern, Alex, HP Tuners';
    const {r}=transition(state,{...input,customer:{...customer,'remote-dyno':info}},now);
    assert.equal(r['remote-dyno'],info);
    assert.equal(r.duration,1.5);
  }
});
