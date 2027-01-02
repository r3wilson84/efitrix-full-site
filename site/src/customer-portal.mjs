import { depositFor, dueAt, firstDay, slotStart, when, acceptsCode } from './booking-preview.mjs';
import { currentSigned, currentDemo, canSimulate, specimen, edition, setups, uses } from './waiver.mjs';
import { needsDynoWaiver } from './shop-hours.mjs';

export const sampleShop='Copper Ridge';
export const samples={
  build:'Build sheet due',deposit:'Deposit due',startup:'Startup file requested',checks:'Startup file delivered',
  waiver:'Ready to sign',ready:'Ready for the dyno',billing:'Shop billing',offer:'Alternate time',pending:'Pending approval',remote:'Remote tuning'
};

export function nextStep(r,now=Date.now()){
  const step=(title,text,button,action)=>({title,text,button,action});
  const source=()=>step('Send your base or OE file','We have your build sheet. Send the current calibration from your '+(r.ecu||'ECU')+' so we can prepare your startup file.','Add calibration file','files');
  switch(r.status){
    case 'offered':return step('Does this time work?', 'Respond by '+when(r.holdUntil)+'. '+(r.booked?'Your original time stays reserved until you accept.':r.consultation?'Accept to confirm your time.':r.billingOffer?'Accept to confirm without a tuning deposit.':r['shop-name']?'Contact us to verify your shop billing before accepting.':'After you accept, confirm with a deposit or waiver code within 24 hours or before your session, whichever comes first.'),'Accept alternate time','accept');
    case 'pending':return r.baseFile&&!r.received?source():step('We’re reviewing your request',r.booked?'Keep your original appointment unless we confirm the change.':'Please wait for confirmation before making travel plans.');
    case 'approved':return step('Confirm your appointment','Your $'+depositFor(r)+' deposit is due by '+when(r.holdUntil)+'.','Confirm deposit','pay');
    case 'payment-review':return step('Payment under review','We received your test deposit and need to confirm availability. Please don’t pay again.','Contact EFItrix','contact');
    case 'declined':case 'expired':return step(r.status==='declined'?'That time didn’t work out':'The hold has expired','Choose another opening and we’ll review it.','Choose a time','move');
    case 'cancelled':case 'completed':return step(r.status==='cancelled'?'Appointment cancelled':'Thanks for choosing EFItrix',r.status==='completed'?'Your visit details are below.':'This appointment is no longer on the schedule.','New request','new');
  }
  if(r.status!=='confirmed')return step('Check with the shop','Please contact EFItrix about this appointment.','Contact EFItrix','contact');
  if(r.consultation)return step('Your time is confirmed','No deposit or tuning paperwork is needed. Contact us if your plans change.');
  if(!r.sheet)return step('Complete your build sheet',dueAt(r.start)<=now?'Your sheet is due now. Send your setup and vehicle checks so we can review them.':'Send your setup and vehicle checks by '+when(dueAt(r.start))+'.','Complete build sheet','build');
  if(r.baseFile&&!r.received)return source();
  if(r.baseFile&&!r.delivered)return step('We’re preparing your startup file','Your source file is in. Return here for the calibration and finish the vehicle checks after testing.','View files','files');
  if(!r.ready)return r.delivered?step('Finish your readiness checks','Review the startup file under Files & logs. Complete the remaining checks after startup testing.','Complete checks','checks'):step('Check your vehicle details','Ask EFItrix to review the remaining checks.','Contact EFItrix','contact');
  if(canSimulate(r))return step('Review your dyno waiver','Your build sheet and vehicle checks are in. Review all three pages and sign with fictional details.','Review & sign','waiver');
  return step('You’re all set',needsDynoWaiver(r.service)?'Your paperwork is complete. Review the prep checklist before heading to the shop.':'Your vehicle details are in. Review the checklist before your session.','View prep checklist','prep');
}

export function checklist(r){
  const rows=[];
  const add=(name,done,note,action)=>rows.push({name,done,note,action});
  const confirmed=['confirmed','completed'].includes(r.status);
  add('Appointment',confirmed,confirmed?'Confirmed':r.status==='approved'?'Time approved':r.status==='offered'?'Response needed':'Awaiting review');
  if(r.consultation)return rows;
  const deposit=r.payment==='Shop billing'?'Shop billing · No tuning deposit':r.payment==='Paid'?'$'+depositFor(r)+' paid':r.payment==='Waived'?'Waived':r.status==='approved'?'$'+depositFor(r)+' due':r['shop-name']?'Shop billing · No tuning deposit':r.billingOffer?'On offer':'After approval';
  add('Deposit',!!r.payment,deposit);
  add('Build sheet',!!r.sheet,r.sheet?'Submitted':confirmed?'Due before tuning':'After confirmation',r.sheet?'sheet':confirmed?'build':null);
  if(r.baseFile){
    add('Base or OE file',!!r.received,r.received?'Received':'Upload needed','files');
    add('Startup file',!!r.delivered,r.delivered?'Delivered':r.received?'With EFItrix':'Awaiting source',r.delivered?'files':null);
  }
  add('Vehicle checks',!!r.ready,r.ready?'Complete':r.baseFile?(r.delivered?'Ready to complete':'After startup'):'In build sheet',r.delivered&&!r.ready&&confirmed?'checks':null);
  if(needsDynoWaiver(r.service)){
    const signed=!!(r.waiver||currentSigned(r)||currentDemo(r));
    add('Dyno waiver',signed,currentSigned(r)?'Signed · preview':currentDemo(r)?'Signed in demo':r.waiver?'Paper copy':canSimulate(r)?'Ready to sign':'After checks',signed?'copy':canSimulate(r)?'waiver':null);
  }
  return rows;
}

const sampleSetup={engine:'8.4 L V10','engine-build':'Stock',induction:'Naturally aspirated',transmission:'6-speed manual',injectors:'OEM',fuel:'93 octane',goals:'Street drivability and track days'};
export function sampleVisit(type,now=Date.now()){
  const service=type==='remote'?'Remote tuning':'Hub dyno tuning';
  const day=firstDay(service,now+5*86400000);
  const r={id:'EF-2048',name:'Alex Mercer',year:'2017',make:'Dodge',model:'Viper',email:'alex@example.com',phone:'484-555-0124',mods:'Headers and intake',service,
    day,hour:10,start:slotStart(day,10),duration:type==='remote'?1.5:5,status:'confirmed',payment:'Paid',files:[],baseFile:false};
  if(['pending','offer','deposit'].includes(type)){
    r.status={pending:'pending',offer:'offered',deposit:'approved'}[type];delete r.payment;
    if(type!=='pending')r.holdUntil=now+24*3600000;
  }
  if(type==='billing')Object.assign(r,{'shop-name':sampleShop,'po-number':'0042/A',payment:'Shop billing'});
  if(['startup','checks','ready','waiver','remote'].includes(type))r.sheet={...sampleSetup};
  if(['startup','checks'].includes(type))Object.assign(r,{baseFile:true,ecu:'MoTeC M150','ecu-type':'Standalone',received:type==='checks',delivered:type==='checks'});
  if(['ready','waiver','remote'].includes(type))r.ready=true;
  if(type==='ready')r.waiverDemo=specimen(r,{start:r.start,edition,setup:setups[0],use:uses[0],reviewed:true,consent:true,mark:'SAMPLE'},now);
  return r;
}

// The public design preview works entirely in memory, even when a shop owner is signed in.
export function tryAction(row,action,data={},now=Date.now()){
  const r={...row};
  switch(action){
    case 'pay':case 'waive':
      if(action==='waive'&&!acceptsCode(data.code))throw Error('Use DEMO100 for this sample visit.');
      r.payment=action==='pay'?'Paid':'Waived';r.status='confirmed';break;
    case 'accept':r.status=r.payment?'confirmed':'approved';r.holdUntil=now+24*3600000;break;
    case 'decline':r.status='declined';break;
    case 'cancel':r.status='cancelled';r.booked=null;break;
    case 'reschedule':
      if(row.status==='confirmed')r.booked={day:r.day,hour:r.hour,start:r.start,duration:r.duration};
      Object.assign(r,{day:data.day,hour:data.hour,start:slotStart(data.day,data.hour),status:'pending'});break;
    case 'sheet':case 'checks':
      r.sheet={...r.sheet,...(data.sheet||r.partnerSetup||sampleSetup)};r.ready=true;break;
    case 'sample-log':r.partnerLog=true;break;
    case 'sample-source':r.received=true;break;
    case 'sample-delivery':r.delivered=true;break;
    case 'waiver-demo':
      r.waiverDemo=specimen(r,data,now);
      if(!r.waiverDemo)throw Error('Review each page to finish the demo.');break;
    default:throw Error('Choose another sample visit.');
  }
  return r;
}
