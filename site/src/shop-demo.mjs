import { defaults, durationFor, startOptions, isWeekday } from './shop-hours.mjs';
import { shopDate } from './scheduling.mjs';
import { slotStart, depositFor, demoCode, needsSheetNow } from './booking-preview.mjs';

export const statuses = {
  'payment-review':'Review payment',expired:'Hold expired',pending:'Pending review', offered:'Time offered', approved:'Deposit due',
  confirmed:'Confirmed', completed:'Completed', declined:'Declined', cancelled:'Cancelled'
};
export const initialHours = { durations:defaults, blocked:[] };
export const initialCodes = [{ code:demoCode, active:true, uses:1 }];
export const amount = r => depositFor(r,r.consultation);
export const vehicle = r => [r.year,r.make,r.model].join(' ');
export const active = r => ['pending','offered','approved','confirmed'].includes(r.status);
export const needsFile = r => active(r) && r.baseFile && !r.delivered;
export const needsSheet = r => r.status==='confirmed' && !r.consultation && !r.sheet;
export const needsChecks = r => r.status==='confirmed' && !!r.baseFile && !!r.delivered && !r.ready;
export const filters = {
  'All appointments':()=>true,
  'Pending approval':r=>r.status==='pending',
  'Upcoming':r=>r.status==='confirmed'||!!r.booked,
  'Missing sheets':needsSheet,
  'Startup files':needsFile,
  'Needs payment review':r=>r.status==='payment-review'||r.refundStatus==='failed'||r.refundStatus==='pending'||(r.status==='cancelled'&&r.payment==='Paid'),
  'Refunded':r=>r.payment==='Refunded',
  'Shop billing':r=>r.payment==='Shop billing',
  'Awaiting deposit':r=>r.status==='approved',
  'Time offered':r=>r.status==='offered',
  'Completed':r=>r.status==='completed',
  'Closed':r=>['cancelled','declined','expired'].includes(r.status)
};
export function offsetDay(day, delta) {
  return new Date(Date.parse(day+'T12:00Z')+delta*86400000).toISOString().slice(0,10);
}
export function stamp(time,opts={month:'short',day:'numeric'}) {
  return new Date(time).toLocaleString('en-US',{timeZone:'America/New_York',...opts});
}
export const timeLabel = time => stamp(time,{hour:'numeric',minute:'2-digit'});
export const dateLabel = time => stamp(time,{weekday:'short',month:'short',day:'numeric'});
// A match offers the authenticated owner a choice. It never authorizes credit on its own.
const canonical = value => (value || '').trim().replace(/\s+/g,' ').toLowerCase();
export function billingContact(accounts=[],r) {
  if(!r['shop-name'] || !r.email)return;
  return accounts.find(a=>canonical(a.name)===canonical(r['shop-name']) && a.email===r.email.trim().toLowerCase());
}
export const paymentLabel = r => r['shop-name']&&!r.consultation&&!r.payment&&r.status!=='approved' ? 'Shop request · No tuning deposit' : r.payment==='Shop billing'?'Shop billing · No deposit': r.refundStatus==='pending'?'Refund pending':r.payment==='Refunded'?'$'+amount(r)+' refunded':r.refundStatus==='failed'?'Refund failed':r.consultation ? 'No deposit' : r.payment==='Waived' ? 'Waived' :
  '$'+amount(r)+(r.payment==='Paid' ? ' paid' : r.status==='approved' ? ' due' : '');
export function seeded(incoming, today=shopDate()) {
  const days=[];
  for(let n=1;days.length<17;n++) {
    const day=offsetDay(today,n);
    if (![0,6].includes(new Date(day+'T12:00Z').getUTCDay())) days.push(day);
  }
  const seed=[
    ['Alex Mercer','2017','Chevrolet','Corvette Z06','Hub dyno',5,9,'pending','MoTeC M150','LT4 · 6.2 L','Supercharged','E85',820,'Pulley upgrade, headers and flex fuel. Check drivability on the new injectors.','base'],
    ['Jamie Ortiz','2016','Dodge','Viper ACR','Hub dyno',6,13,'pending','Factory PCM','V10 · 8.4 L','Naturally aspirated','93 octane',630,'Intake, long-tube headers and ported heads. Track days and weekend use.'],
    ['Morgan Ellis','2019','Nissan','GT-R','AWD chassis',7,11,'pending','Haltech Nexus R5','VR38 · 3.8 L','Twin turbo','E85',950,'Built engine, upgraded turbos and fuel pumps. Verify AWD fitment.','missing'],
    ['Jordan Reed','2020','Ford','Shelby GT500','Remote tuning',8,9,'pending','Factory PCM','Predator · 5.2 L','Supercharged','93 octane',740,'Intake and exhaust. Review idle and part-throttle response.'],
    ['Avery Quinn','2015','Chevrolet','Corvette Stingray','Hub dyno',0,9,'confirmed','GM E92','LT1 · 6.2 L','Naturally aspirated','93 octane',475,'Intake and headers. Check warm idle.','ready'],
    ['Sam Park','2018','Audi','RS 3','AWD chassis',1,13,'confirmed','Factory ECU','2.5 L','Turbocharged','E85',520,'Flex fuel, intake and intercooler.'],
    ['Taylor Lane','2004','Dodge','Viper SRT-10','Hub dyno',3,9,'confirmed','FuelTech FT600','V10 · 8.3 L','Naturally aspirated','E85',660,'New standalone harness and individual throttles.','base'],
    ['Cameron Blake','2012','Chevrolet','Camaro SS','Remote tuning',4,11,'confirmed','GM E38','LS3 · 6.2 L','Naturally aspirated','93 octane',490,'Cam and spring package. Check cold start.','waived'],
    ['Blair West','2017','Ford','Mustang GT','Remote tuning',9,13,'approved','Factory PCM','Coyote · 5.0 L','Naturally aspirated','93 octane',460,'Intake manifold and headers.'],
    ['Devon Hayes','2009','Dodge','Viper','Hub dyno',10,9,'offered','Factory PCM','V10 · 8.4 L','Naturally aspirated','93 octane',580,'Baseline testing.'],
    ['Alex Mercer','2017','Chevrolet','Corvette Z06','Hub dyno',-1,9,'completed','GM E92','LT4 · 6.2 L','Supercharged','93 octane',615,'Stock fuel system. Baseline before upgrades.','ready']
  ];
  const rows=seed.map(([name,year,make,model,service,i,hour,status,ecu,engine,induction,fuel,hp,mods,kind],idx)=>{
    const day=i<0 ? offsetDay(today,-35) : days[i];
    const start=slotStart(day,hour);
    const baseFile=['base','missing'].includes(kind), ready=kind==='ready';
    const received=baseFile && kind==='base';
    const sheet=baseFile||ready ? {
      engine, 'engine-build':make==='Nissan' ? 'Built · forged internals, 9.0:1 compression' : 'Stock long block',
      transmission:make==='Nissan' ? 'DCT · AWD' : '6-speed manual · RWD', ecu, induction, fuel,
      injectors:baseFile ? 'ID1300X · 1,300 cc/min' : 'Stock / OEM',
      'fuel-system':baseFile ? 'Return system, dual pumps' : 'Stock',
      modifications:mods, goals:'Street drivability and repeatable dyno pulls',
      'power-estimate':hp+' whp', 'current-issues':'No codes reported',
      ...(ready ? {'plug-number':'Sample OE plug','plug-gap':'0.032 in','pressure-psi':'58 psi · sample','readiness':'Checks submitted'} : {})
    } : null;
    return {id:'EF-'+(1048-idx),name,year,make,model,service,day,hour,start,status,mods,ecu:sheet?ecu:'',hp,
      email:name.toLowerCase().replace(' ','.')+'@example.com',phone:'(484) 555-01'+(10+seed.findIndex(row=>row[0]===name)),
      baseFile,received,delivered:false,ready,sheet,waiver:ready,source:received ? 'Base calibration' : '',
      payment:kind==='waived'?'Waived':['completed','confirmed'].includes(status)?'Paid':'',
      code:kind==='waived'?demoCode:'',notes:idx===0?'Returning customer. Review the previous baseline before preparing the startup file.':'',
      log:[status==='offered' ? 'Alternate time offered' : statuses[status]]};
  });
  if (incoming) {
    const {customer:c,booked,deposit,...request}=incoming;
    // A demo fixture should never block a time chosen in the customer preview.
    for(const row of rows) {
      if(Math.abs(row.start-incoming.start)<durationFor(row.service)*3600000) {
        row.day=days[13];row.start=slotStart(row.day,row.hour);
      }
    }
    rows.unshift({...request,...c,id:'Current',status:'pending',hp:c['power-estimate'],mods:c.modifications,
      source:incoming.received?'Customer calibration':'', payment:deposit?.startsWith('$')?'Paid':deposit,
      booked,log:[booked?'Change requested':'Request received'],notes:''});
  }
  return rows;
}

// Block times are wall-clock minutes in Eastern time, repeated on each date.
// Bookable sessions are weekdays and always finish before local midnight.
export function applies(block,day){
  return block.first<=day && day<=block.last;
}
export function intersects(block,day,start,duration){
  if(!applies(block,day))return false;
  const minute=(start-slotStart(day,0))/60000;
  return minute<block.to && block.from<minute+duration*60;
}
export function conflicts(block,rows){
  return rows.filter(r=>[r.booked,...(['confirmed','approved','offered'].includes(r.status)?[r]:[])]
    .some(s=>s && intersects(block,s.day,s.start,s.duration)));
}

export function canBook(time, rows, hours, id, duration, day=shopDate(new Date(time))) {
  const overlaps=(start,end)=>time < end && start < time+duration*3600000;
  return !hours.blocked.includes(day) &&
    !(hours.blocks||[]).some(b=>intersects(b,day,time,duration)) &&
    !(hours.busy||[]).some(b=>b.id!==id && overlaps(b.start,b.end)) &&
    !rows.some(r=>r.id!==id && [r.booked,...(['confirmed','approved','offered'].includes(r.status)?[r]:[])]
      .some(slot=>slot && overlaps(slot.start,slot.start+(slot.duration||durationFor(r.service,hours))*3600000)));
}
export function alternatives(day, record, rows, hours, now=Date.now()) {
  if(!day || !isWeekday(day) || day>offsetDay(shopDate(new Date(now)),180)) return [];
  const options=[];
  const duration=durationFor(record.service,hours);
  for(const hour of startOptions(record.service)){
    const start=slotStart(day,hour);
    if(start>now && (record.consultation || record.sheet || !needsSheetNow(record.service,start,now)) && start!==record.start && start!==record.booked?.start &&
       canBook(start,rows,hours,record.id,duration)) options.push({day,hour,start,duration});
  }
  return options;
}

export function decision(r, action, offer) {
  if(action==='decline') return {status:'declined'};
  if(action==='offer') return {...offer, original:r.original || r.start,status:'offered'};
  if(action==='approve') return {status:r.consultation || r.payment ? 'confirmed':'approved'};
  throw Error('Unknown decision');
}
