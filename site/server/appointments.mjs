import { policyVersion } from '../src/shop-policy.mjs';
import { specimen,canSimulate,edition,templateHash,pages,setups,uses,setupFor,validInk,matchesSigner,reviewText,consentText } from '../src/waiver.mjs';
import { randomUUID } from 'node:crypto';
import { shopDate } from '../src/scheduling.mjs';
import { needsSheetNow, slots, slotStart, when } from '../src/booking-preview.mjs';
import { singleAddress } from '../src/fuel-request.mjs';
import { normalizeSavedFiles } from '../src/transfer.mjs';
import { billingContact, canBook, offsetDay, conflicts } from '../src/shop-demo.mjs';

export const HOUR=3600000;
import { services, noDeposit, defaults, durationFor, startOptions, isWeekday } from '../src/shop-hours.mjs';
export { services };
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
  // The booking owns the billing reference. A later build sheet cannot replace it.
  delete b['shop-name'];
  delete b['po-number'];
  return b;
}
export function customerRow(input){
  const {baseFile,...details}=input.customer||{};
  const c=fields(details);
  check(services.includes(input.service) && c.phone && c.year && c.model && c.make && c.modifications);
  check(matchesSigner(c.name,c.name),'Enter a name between 2 and 120 characters on one line.');
  check(singleAddress(c.email),'Enter a single valid email address.');
  check(input.service!=='Remote dyno tuning'||c['remote-dyno'],'Enter remote dyno details.');
  const shop=c['shop-name'],po=c['po-number'];
  delete c['shop-name'];
  delete c['po-number'];
  const reference={};
  if(shop!==undefined || po!==undefined){
    check(shop && shop.length<=120 && !/[\r\n]/.test(shop),'Enter a shop name up to 120 characters.');
    check(!po || (po.length<=60 && !/[\r\n]/.test(po)), 'Enter a PO number up to 60 characters.');
    reference['shop-name']=shop;
    if(po)reference['po-number']=po;
  }
  const consultation=noDeposit(input.service);
  check(consultation || Number(c['power-estimate'])>0);
  check(!baseFile || (!consultation && c.ecu && c['ecu-type']));
  const sheet=baseFile ? {...c,...build(input.sheet,false)} : null;
  // The build sheet records how the customer plans to send the calibration.
  // Receipt and delivery are recorded only when the files have been saved.
  return {id:randomUUID(),...reference,name:c.name,phone:c.phone,email:c.email.toLowerCase(),year:c.year,make:c.make,model:c.model,service:input.service,consultation,
    ecu:c.ecu||'', 'ecu-type':c['ecu-type']||'',hp:c['power-estimate']||'',mods:c.modifications,comments:c.comments||'','remote-dyno':c['remote-dyno']||'',
    baseFile:!!baseFile,sheet,source:'',received:false,delivered:false,notes:'',status:'pending',log:[]};
}
function collectDueSheet(r,input,now){
  // Startup details were collected by customerRow. Vehicle checks must wait
  // for the startup file. A standard short-notice visit needs both now.
  if(r.sheet||!needsSheetNow(r.service,r.start,now))return;
  check(input.sheet,'Complete the build sheet and vehicle checks for this appointment.');
  r.sheet=build(input.sheet,true);
  r.ready=true;
}
export function getSlot(input,now,service,hours,rows,id,lead=true,duration=durationFor(service,hours)){
  const {day,hour}=input;
  check(validDay(day) && startOptions(service).includes(hour),'Choose an available start from 9 AM through 2 PM Eastern.');
  const start=slotStart(day,hour);
  check(day<=offsetDay(shopDate(new Date(now)),180) &&
    slots(day,service,now,!lead).includes(hour) &&
    canBook(start,rows,hours,id,duration),'That time is unavailable. Refresh and choose another time.',409);
  return {day,hour,start,duration};
}
export function availability(state,now,service,movingVisit=null){
  const result={}, duration=durationFor(service,state.hours);
  // An authorized move may overlap its own current booking or alternate hold.
  // Keep both exact start times off the list, as transition() does on submit.
  const moving=movingVisit?.service===service&&['confirmed','pending','offered'].includes(movingVisit.status)
    ? movingVisit : null;
  const today=shopDate(new Date(now));
  for(let i=0;i<=180;i++){
    const d=offsetDay(today,i);
    if(!isWeekday(d) || state.hours.blocked.includes(d))continue;
    const midnight=slotStart(d,0);
    for(const h of slots(d,service,now)){
      const t=midnight+h*HOUR;
      if(movingVisit?.service===service&&!movingVisit.sheet&&needsSheetNow(service,t,now))continue;
      if(t!==moving?.start && t!==moving?.booked?.start &&
        canBook(t,state.rows,state.hours,moving?.id||'',duration,d)) (result[d]??=[]).push(h);
    }
  }
  return result;
}
function log(r,msg,now){r.log.unshift(when(now)+' · '+msg)}
function release(r,status){
  delete r.billingOffer;
  if(r.booked) Object.assign(r,r.booked,{booked:null,status:'confirmed'});
  else r.status=status;
  r.holdUntil=null;
}
export function expire(state,now){
  return state.rows.filter(r=>{
    if(!['approved','offered'].includes(r.status)||(r.holdUntil>now&&r.start>now)||r.checkout)return false;
    release(r,'expired'); log(r,'Appointment hold expired',now);return true;
  });
}
export function editBlocks(state,input,now=Date.now()){
  const {hours,rows}=state;
  const blocks=hours.blocks||[];
  if(input.action==='unblock-time'){
    if(input.legacy){
      check(hours.blocked.includes(input.legacy),'That date is already open.',409);
      hours.blocked=hours.blocked.filter(day=>day!==input.legacy);
    }else{
      check(blocks.some(b=>b.key===input.key),'Block already removed.',409);
      hours.blocks=blocks.filter(b=>b.key!==input.key);
    }
    return 'Block removed. Other calendar conflicts still apply.';
  }
  check(input.action==='block-time');
  const {first,last,from,to}=input;
  const today=shopDate(new Date(now));
  check(validDay(first)&&validDay(last)&&today<=first&&first<=last&&last<=offsetDay(today,180),
    'Choose dates within the next 180 days, in order.');
  check(Number.isInteger(from)&&Number.isInteger(to)&&from>=0&&from<to&&to<=1440,
    'End time must be after start time.');
  check(!blocks.some(b=>b.first===first&&b.last===last&&b.from===from&&b.to===to),
    'This time is already blocked.',409);
  const block={first,last,from,to,key:randomUUID()};
  check(!conflicts(block,rows).length,'A confirmed appointment or hold overlaps. Move it first.',409);
  hours.blocks=[...blocks,block].sort((a,b)=>a.first.localeCompare(b.first)||a.from-b.from);
  return 'Time blocked on the shop schedule.';
}

export function manageBilling(state,input,now=Date.now()){
  const accounts=state.billing??=[];
  if(input.action==='add-billing'){
    const name=typeof input.name==='string'?input.name.trim().replace(/ +/g,' '):'';
    const email=typeof input.email==='string'?input.email.trim().toLowerCase():'';
    check(name && name.length<=120 && !/[\x00-\x1f\x7f]/.test(name),'Enter a shop name up to 120 characters.');
    check(singleAddress(email),'Enter one valid booking email.');
    check(!billingContact(accounts,{'shop-name':name,email}),'This contact is already listed. Check Shop billing.',409);
    accounts.unshift({name,email,key:randomUUID(),active:true,updated:now});
    return 'Shop billing approved for '+name+'. Review each booking before billing the shop.';
  }
  const contact=accounts.find(a=>a.key===input.key);
  check(input.action==='set-billing' && contact && typeof input.active==='boolean' && input.active!==contact.active,
    'Billing status changed. Refresh before continuing.',409);
  // A paused authorization cannot be reused by an outstanding offer, even after reinstatement.
  contact.key=randomUUID();
  contact.active=input.active;
  contact.updated=now;
  return 'Shop billing '+(contact.active?'resumed':'paused')+' for '+contact.name+'. Confirmed appointments are unchanged.';
}

export function settings(state,input){
  if(input.action==='hours'){
    const {durations,blocked}=input.value||{};
    check(Array.isArray(blocked)&&blocked.every(validDay));
    const lengths={};
    for(const key of Object.keys(defaults)){
      const d=durations?.[key];
      check(typeof d==='number'&&Number.isInteger(d*4)&&d>=0.25&&d<=8,'Check appointment lengths.');
      lengths[key]=d;
    }
    state.hours={...state.hours,durations:lengths,blocked};
  }else{
    const codes=input.value;
    check(Array.isArray(codes)&&codes.length<=200&&new Set(codes.map(c=>c.code)).size===codes.length);
    state.codes=codes.map(c=>{
      check(/^[A-Z0-9]{3,20}$/.test(c.code)&&typeof c.active==='boolean');
      return {code:c.code,active:c.active,uses:state.codes.find(x=>x.code===c.code)?.uses||0};
    });
  }
}
function signWaiver(r,input,now) {
  check(canSimulate(r) && input.start===r.start && input.edition===edition && input.templateHash===templateHash,
    'Refresh this visit and check the waiver version, session time and readiness.',409);
  check(input.reviewed===true && input.consent===true && input.previewOnly===true &&
    setups.includes(input.setup) && (!setupFor(r.service)||input.setup===setupFor(r.service)) && uses.includes(input.use),
    'Review the waiver, dyno, vehicle use and both acknowledgments.');
  check(matchesSigner(r.name,input.signer),'Enter the fictional name shown on the appointment.');
  for(const key of ['county','region']){
    const text=input[key];
    check(typeof text==='string' && text.trim() && text.length<=60 && !/[\x00-\x1f\x7f]/.test(text),
      'Enter a fictional signing county and state.');
  }
  check(typeof input.concerns==='string' && input.concerns.trim() && input.concerns.length<=4000 &&
    !/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(input.concerns),'Enter any concerns or write None.');
  const drawn=input.method==='draw';
  check(drawn?validInk(input.ink):input.method==='type' && input.ink===undefined,
    'Type the test signature or draw it again.');
  // Store an independent copy of the terms and session as presented. No client-supplied
  // timestamps, PDF contents, appointment details, HTML or signature images are accepted.
  const {id,start,service,name,year,make,model}=r;
  const record={id,start,service,name,year,make,model,edition,templateHash,pages:structuredClone(pages),
    reviewed:true,reviewText,consent:true,consentText,previewOnly:true,at:now,
    setup:input.setup,use:input.use,concerns:input.concerns.trim(),county:input.county.trim(),region:input.region.trim(),
    signer:input.signer.trim(),method:input.method,...(drawn?{ink:structuredClone(input.ink)}:{})};
  if(r.signedWaiver)r.waiverHistory=[...(r.waiverHistory||[]),r.signedWaiver];
  r.signedWaiver=record;
  return record;
}

export function transition(state,input,now=Date.now()){
  const {action,id}=input;
  const r=['request','manual'].includes(action)?customerRow(input):state.rows.find(row=>row.id===id);
  check(r,'Appointment not found.',404);
  if(r.baseFile)Object.assign(r,normalizeSavedFiles(r));
  const is=(...allowed)=>check(allowed.includes(r.status),'The appointment has changed. Refresh to review it.',409);
  // Recheck the entire interval originally requested or offered. The default
  // length may have changed since then. Only new time choices use today's default.
  const slot=(data,lead=true)=>getSlot(data,now,r.service,state.hours,state.rows,r.id,lead,
    data===r ? r.duration : durationFor(r.service,state.hours));
  const holdDeadline=()=>Math.min(now+24*HOUR,r.start);
  const confirm=()=>{
    if(r.waiver&&r.booked&&r.booked.start!==r.start){
      log(r,'Paper waiver received for '+when(r.booked.start)+'. A new waiver is needed for the new time.',now);
      r.waiver=false;
    }
    r.status='confirmed';r.holdUntil=null;r.booked=null;
  };
  const account=billingContact(state.billing,r);
  const eligible=account?.active && !r.consultation && !r.payment && !r.booked && !r.checkout;
  // Only an owner decision can grant billing. Customer acceptance uses the saved offer only.
  const bill=['manual','approve','offer','bill-shop'].includes(action) && input.billingKey!==undefined;
  if(bill || action==='bill-shop')check(eligible && account.key===input.billingKey,
    'Shop billing is unavailable. Check the approved name, email and deposit status.',409);
  // Never convert a shop request into a personal deposit hold. Explicit owner
  // approval and the current verified billing contact are both required.
  if(r['shop-name']&&!r.consultation&&!r.payment&&!r.booked){
    if(['manual','approve','offer'].includes(action))check(bill,'Verify the shop contact and select shop billing first.',409);
    if(action==='accept')check(eligible&&r.billingOffer===account.key,'Contact EFItrix to refresh the shop billing offer.',409);
  }
  const onAccount=()=>{
    r.payment='Shop billing';
    r.billingApprovedAt=now;
    description='Shop billing approved for '+account.name+' · No deposit collected';
    confirm();operation='put';
  };
  let operation=null,description;
  switch(action){
    case 'manual': {
      check(['Phone','Text','In person','Other'].includes(input.channel),'Select how this was booked.');
      Object.assign(r,slot(input,false),{channel:input.channel});
      collectDueSheet(r,input,now);
      state.rows.unshift(r);
      log(r,'Entered by shop · '+input.channel,now);
      // The owner has explicitly approved the time. Keep normal deposit, sync and reminder rules.
      const result=transition(state,{action:'approve',id:r.id,billingKey:input.billingKey},now);
      return {...result,event:'approve'};
    }
    case 'request':
      check(input.policyVersion===policyVersion,'Please review and agree to the current Shop Policies before requesting an appointment.');
      Object.assign(r,slot(input));
      collectDueSheet(r,input,now);
      r.policyAcknowledgment={version:policyVersion,acceptedAt:now};
      state.rows.unshift(r);
      description='Request received · Shop Policies acknowledged (revision '+policyVersion+')';
      break;
    case 'reschedule':
    case 'offer': {
      if(action==='offer')is('pending','offered','confirmed','approved');
      else is('confirmed','offered','declined','expired','pending');
      const next=slot(input,action!=='offer');
      check((['expired','declined'].includes(r.status)||next.start!==r.start) && next.start!==r.booked?.start,'Pick a different time.');
      check(r.sheet||!needsSheetNow(r.service,next.start,now),'A saved build sheet is required to move this appointment to that time.',409);
      if(r.status==='confirmed')r.booked={day:r.day,hour:r.hour,start:r.start,duration:r.duration};
      delete r.billingOffer;
      if(bill)r.billingOffer=account.key;
      r.original??=r.start;
      Object.assign(r,next);r.status=action==='offer'?'offered':'pending';
      r.holdUntil=action==='offer'?holdDeadline():null;
      description=(action==='offer'?'Offered ':'Requested ')+when(r.start)+(bill?' · Shop billing offered':'');break;
    }
    case 'accept':
    case 'approve':
      is(action==='accept'?'offered':'pending');
      // Review time can put an existing request inside the paperwork window.
      // Still recheck the original duration, availability and future start.
      slot(r,false);
      if(bill || (action==='accept' && eligible && r.billingOffer===account.key)){
        delete r.billingOffer;
        onAccount();break;
      }
      delete r.billingOffer;
      if(r.consultation || r.booked || r.payment){confirm();operation='put';description='Time confirmed'}
      else {r.status='approved';r.holdUntil=holdDeadline();description='Approved · deposit due by '+when(r.holdUntil)}
      break;
    case 'bill-shop':
      is('approved');slot(r,false);onAccount();break;
    case 'decline':
      is('pending','offered');release(r,'declined');description='Requested time declined';break;
    case 'cancel':
      is('pending','offered','approved','confirmed');
      if(r.status==='confirmed'||r.booked)operation='delete';
      delete r.billingOffer;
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
      is('confirmed');check(r.baseFile&&r.delivered&&!r.ready,'Attach a source and a startup calibration before submitting vehicle checks.');
      r.sheet={...r.sheet,...build(input.sheet,true,true,r.sheet.induction)};r.ready=true;description='Checks received';break;
    case 'note':
      check(typeof input.notes==='string'&&input.notes.length<=1800);r.notes=input.notes;description='Note saved';break;
    case 'receive':
    case 'deliver':
      throw new Problem('Attach the sample calibration to this appointment to record receipt or delivery.');
    case 'sign-waiver': {
      const copy=signWaiver(r,input,now);
      description='Electronic test waiver signed · '+copy.edition+' · '+copy.setup+' · '+copy.use;
      break;
    }
    case 'waiver-demo': {
      is('confirmed');
      const copy=specimen(r,input,now);
      check(copy,'This sample waiver cannot be saved. Check the visit, readiness and draft version.',409);
      if(r.waiverDemo)r.previousDemos=[...(r.previousDemos||[]),r.waiverDemo];
      r.waiverDemo=copy;
      description='Waiver simulation saved · '+copy.edition+' · '+copy.setup+' · '+copy.use;
      break;
    }
    case 'waiver':
      is('confirmed');r.waiver=!!input.value;description='Waiver status updated';break;
    case 'complete':
      is('confirmed');check(r.start<=now,'The session hasn’t started yet.');r.status='completed';description='Session completed';break;
    default:throw new Problem('Unknown action.',400);
  }
  log(r,description,now);
  // Waiver records leave appointment mail and reminders unchanged.
  return {r,operation,description,...(['waiver-demo','sign-waiver'].includes(action)?{event:'waiver'}:action==='bill-shop'?{event:'approve'}:{})};
}
