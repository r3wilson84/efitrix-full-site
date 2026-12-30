import { randomUUID } from 'node:crypto';
import { shopDate } from '../src/scheduling.mjs';
import { slotStart, when } from '../src/booking-preview.mjs';
import { canBook, offsetDay } from '../src/shop-demo.mjs';

export const HOUR=3600000;
export const services=['Hub dyno tuning','AWD chassis dyno tuning','Remote tuning','Remote dyno tuning','In-shop dyno · Help me choose','Tuning consultation','Build drop-off'];
export const noDeposit=s=>services.slice(-2).includes(s);
export class Problem extends Error {
  constructor(message,status=409){super(message);this.status=status}
}
export function check(ok,message='Check the submitted details.',status=400){
  if(!ok) throw new Problem(message,status);
}
function validDay(day){
  return typeof day==='string' && /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    Number.isFinite(Date.parse(day)) && offsetDay(day,0)===day;
}
function fields(obj){
  check(obj && typeof obj==='object' && !Array.isArray(obj) && Object.keys(obj).length<=80);
  return Object.fromEntries(Object.entries(obj).map(([k,v])=>{
    check(/^[a-z][a-z0-9-]{0,45}$/.test(k) && typeof v==='string' && v.length<=4000);
    return [k,v.trim()];
  }));
}
function build(data,checks,onlyChecks=false,induction){
  const b=fields(data);
  if(!onlyChecks) {
    for(const key of ['engine','engine-build','transmission','injectors','fuel','fuel-system','pressure-type','induction','goals','power-basis','nitrous'])
      check(b[key],'Missing '+key);
    check(checks?b['ecu-type']:b['source-file'],'Provide your ECU or file details.');
  }
  if(checks) {
    for(const key of ['engine-healthy','leak-free','fresh-plugs','oe-sensors','pressure-verified',...((induction||b.induction)==='Naturally aspirated'?[]:['boost-leak-free'])])
      check(b[key]==='Yes','Complete the vehicle checks.');
    check(b['plug-number'] && +b['plug-gap']>0 && +b['pressure-psi']>0,'Enter plug and fuel pressure details.');
  }
  return b;
}
export function customerRow(input){
  const {baseFile,...details}=input.customer||{};
  const c=fields(details);
  check(services.includes(input.service) && c.name && c.phone && c.year && c.model && c.make && c.modifications && /^\S+@\S+\.\S+$/.test(c.email));
  const consultation=noDeposit(input.service);
  check(consultation || Number(c['power-estimate'])>0);
  check(!baseFile || (!consultation && c.ecu && c['ecu-type']));
  const sheet=baseFile ? {...c,...build(input.sheet,false)} : null;
  const source=sheet?.['source-file'] || '';
  return {id:randomUUID(),name:c.name,phone:c.phone,email:c.email.toLowerCase(),year:c.year,make:c.make,model:c.model,service:input.service,consultation,
    ecu:c.ecu||'', 'ecu-type':c['ecu-type']||'',hp:c['power-estimate']||'',mods:c.modifications,comments:c.comments||'','remote-dyno':c['remote-dyno']||'',
    baseFile:!!baseFile,sheet,source,received:!!source && source!=='Email it separately',notes:'',status:'pending',log:[]};
}
export function getSlot(input,now,consultation,hours,rows,id,lead=true){
  const {day,hour}=input;
  check(validDay(day) && Number.isInteger(hour));
  const start=slotStart(day,hour);
  check(day<=offsetDay(shopDate(new Date(now)),180) && ![0,6].includes(new Date(day).getUTCDay()) &&
    hour>=hours.open && hour+hours.duration<=hours.close && start>now+(lead&&!consultation?72:0)*HOUR &&
    canBook(start,rows,hours,id),'That time is unavailable. Refresh and choose another time.',409);
  return {day,hour,start,duration:hours.duration};
}
export function availability(state,now,consultation){
  const result={};
  const today=shopDate(new Date(now));
  for(let i=0;i<=180;i++){
    const d=offsetDay(today,i);
    if([0,6].includes(new Date(d).getUTCDay()))continue;
    for(let h=state.hours.open;h+state.hours.duration<=state.hours.close;h++){
      const t=slotStart(d,h);
      if(t>now+(consultation?0:72)*HOUR && canBook(t,state.rows,state.hours,'')) (result[d]??=[]).push(h);
    }
  }
  return result;
}
function log(r,msg,now){r.log.unshift(when(now)+' · '+msg)}
function release(r,status){
  if(r.booked) Object.assign(r,r.booked,{booked:null,status:'confirmed'});
  else r.status=status;
  r.holdUntil=null;
}
export function expire(state,now){
  return state.rows.filter(r=>{
    if(!['approved','offered'].includes(r.status)||r.holdUntil>now)return false;
    release(r,'expired'); log(r,'24-hour hold expired',now);return true;
  });
}
export function settings(state,input){
  if(input.action==='hours'){
    const {open,close,duration,blocked}=input.value;
    check([open,close,duration].every(Number.isInteger)&&open>=6&&close<=22&&duration>=1&&duration<=8&&open+duration<=close&&
      Array.isArray(blocked)&&blocked.every(validDay));
    state.hours={open,close,duration,blocked};
  }else{
    const codes=input.value;
    check(Array.isArray(codes)&&codes.length<=200&&new Set(codes.map(c=>c.code)).size===codes.length);
    state.codes=codes.map(c=>{
      check(/^[A-Z0-9]{3,20}$/.test(c.code)&&typeof c.active==='boolean');
      return {code:c.code,active:c.active,uses:state.codes.find(x=>x.code===c.code)?.uses||0};
    });
  }
}
// All actions here are restricted to an authenticated test owner, including customer simulations.
export function transition(state,input,now=Date.now()){
  const {action,id}=input;
  const r=action==='request'?customerRow(input):state.rows.find(row=>row.id===id);
  check(r,'Appointment not found.',404);
  const is=(...allowed)=>check(allowed.includes(r.status),'The appointment has changed. Refresh to review it.',409);
  // Recheck the entire interval originally requested or offered. The default
  // length may have changed since then. Only new time choices use today's default.
  const slot=(data,lead=true)=>getSlot(data,now,r.consultation,
    data===r ? {...state.hours,duration:r.duration} : state.hours,state.rows,r.id,lead);
  const confirm=()=>{r.status='confirmed';r.holdUntil=null;r.booked=null};
  let operation=null,description;
  switch(action){
    case 'request':
      Object.assign(r,slot(input));state.rows.unshift(r);description='Request received';break;
    case 'reschedule':
    case 'offer': {
      if(action==='offer')is('pending','offered','confirmed','approved');
      else is('confirmed','offered','declined','expired','pending');
      const next=slot(input);
      check((['expired','declined'].includes(r.status)||next.start!==r.start) && next.start!==r.booked?.start,'Pick a different time.');
      if(r.status==='confirmed')r.booked={day:r.day,hour:r.hour,start:r.start,duration:r.duration};
      r.original??=r.start;
      Object.assign(r,next);r.status=action==='offer'?'offered':'pending';
      r.holdUntil=action==='offer'?now+24*HOUR:null;
      description=(action==='offer'?'Offered ':'Requested ')+when(r.start);break;
    }
    case 'accept':
    case 'approve':
      is(action==='accept'?'offered':'pending');
      slot(r,action==='approve');
      if(r.consultation || r.booked || r.payment){confirm();operation='put';description='Time confirmed'}
      else {r.status='approved';r.holdUntil=now+24*HOUR;description='Approved · deposit due within 24 hours'}
      break;
    case 'decline':
      is('pending','offered');release(r,'declined');description='Requested time declined';break;
    case 'cancel':
      is('pending','offered','approved','confirmed');
      if(r.status==='confirmed'||r.booked)operation='delete';
      r.booked=null;r.holdUntil=null;r.status='cancelled';description='Appointment cancelled';break;
    case 'pay':
    case 'waive':
      is('approved');slot(r,false);
      if(action==='waive'){
        const c=state.codes.find(c=>c.code===input.code&&c.active);check(c,'Enter an active waiver code.');
        c.uses++;r.code=c.code;r.payment='Waived';
      }else r.payment='Paid';
      confirm();operation='put';description=action==='pay'?'Test deposit confirmed':'Deposit waived';break;
    case 'sheet':
      is('confirmed');check(!r.sheet&&!r.consultation&&!r.baseFile);
      r.sheet=build(input.sheet,true);r.ready=true;description='Build sheet received';break;
    case 'checks':
      is('confirmed');check(r.delivered&&!r.ready);
      r.sheet={...r.sheet,...build(input.sheet,true,true,r.sheet.induction)};r.ready=true;description='Checks received';break;
    case 'note':
      check(typeof input.notes==='string'&&input.notes.length<=1800);r.notes=input.notes;description='Note saved';break;
    case 'receive':
      check(r.baseFile&&!r.received);r.received=true;r.source='OE file · sample';description='Source received';break;
    case 'deliver':
      is('confirmed');check(r.baseFile&&r.received);r.delivered=true;description='Startup file delivered · simulated';break;
    case 'waiver':
      is('confirmed');r.waiver=!!input.value;description='Waiver status updated';break;
    case 'complete':
      is('confirmed');check(r.start<=now,'The session hasn’t started yet.');r.status='completed';description='Session completed';break;
    default:throw new Problem('Unknown action.',400);
  }
  log(r,description,now);
  return {r,operation,description};
}
