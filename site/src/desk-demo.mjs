import {shopDate} from './scheduling.mjs';
import {demoCode,slotStart} from './booking-preview.mjs';
import {durationFor,isWeekday,noDeposit} from './shop-hours.mjs';
import {initialHours,seeded,canBook,billingContact,decision,statuses} from './shop-demo.mjs';

// Only suggest an appointment to review when both the address and original
// Eastern start time agree. The owner must still verify the request.
export function inquiryMatch(item,rows){
  if(item?.visit)return rows.find(r=>r.id===item.visit);
  if(item?.type!=='Change'||!item.original)return;
  const matches=rows.filter(r=>r.email.toLowerCase()===item.email.toLowerCase() &&
    [r.booked,r].some(slot=>slot && slot.day+'T'+String(Math.floor(slot.hour)).padStart(2,'0')+
      ':'+String((slot.hour%1)*60).padStart(2,'0')===item.original));
  if(matches.length===1)return matches[0];
}

export function sampleDesk(now=Date.now()){
  const today=shopDate(new Date(now));
  const rows=seeded(null,today).map(r=>({...r,files:[],duration:durationFor(r.service),holdUntil:['approved','offered'].includes(r.status)?now+86400000:null}));
  const billing=[{key:'partner',name:'Copper Ridge',email:'shop@example.com',active:true}];
  Object.assign(rows[1],{'shop-name':billing[0].name,email:billing[0].email,'po-number':'CR-4826'});
  const day=isWeekday(today)?today:rows[4].day;
  Object.assign(rows[4],{day,start:slotStart(day,9)});
  rows.push({...rows[4],id:'EF-1037',name:'Chris Bell',email:'bell@example.com',phone:'484-555-0121',year:'2008',
    model:'Corvette Z06',day,hour:14,start:slotStart(day,14),duration:.5,service:'Build drop-off',
    consultation:true,mods:'Trailer drop-off for a planned engine build.',ecu:'',hp:'',payment:'',sheet:null,waiver:false});
  const inquiries=[
    ['Quote','Jules Miller','LS3 cylinder head porting','2011 Camaro SS · LS3','I have a spare pair of factory heads. Can you quote porting and let me know what you need with the castings?'],
    ['Race fuel','Chris Bell','C85 pickup this Friday','VP Racing · 10 gallons','Do you have two five-gallon pails of C85 for pickup on Friday?'],
    ['Change','Avery Quinn','Move my hub session','2015 Corvette Stingray','Can we move the car to next week? I’m waiting on a replacement pump.','EF-1044'],
    ['Quote','Morgan Lee','Custom valve covers','Copper Ridge · PO CR-4832','Can you quote a pair of custom valve covers? Please include the deposit required and the expected lead time.'],
    ['Question','Toby Reed','Standalone ECU wiring','1991 Mustang · Holley','Can I bring the harness in with the car to go over the wiring before we schedule tuning?']
  ].map(([type,name,subject,context,body,visit],i)=>({id:'Q-'+(580-i),type,name,subject,context,body,visit,
    email:name.toLowerCase().replace(' ','.')+'@example.com',at:now-(12+i*i*17)*60000,status:i===4?'In progress':'New',draft:''}));
  return {rows,billing,inquiries,codes:[{code:demoCode,uses:1,active:true}],hours:{...initialHours,blocks:[]},busy:[],queued:[]};
}
const day=86400000;
export function editSample(data,action,args={},now=Date.now()){
  const next=structuredClone(data);
  const {rows,hours,billing}=next;
  delete next.changed;
  const until=now+day;
  if(action==='codes')next.codes=args.value;
  else if(action==='hours')hours.durations=args.value.durations;
  else if(action==='block-time')hours.blocks.push({...args,key:String(now)});
  else if(action==='unblock-time')hours.blocks=hours.blocks.filter(b=>b.key!==args.key);
  else if(action==='set-billing')Object.assign(billing.find(a=>a.key===args.key),{active:args.active,key:'shop-'+now+'-'+args.active});
  else if(action==='add-billing')billing.push({key:String(now),name:args.name.trim(),email:args.email.trim().toLowerCase(),active:true});
  else if(action==='manual'){
    const {customer,service,day,hour,sheet}=args;
    const free=noDeposit(service),bill=!!args.billingKey;
    const contact=billingContact(billing,customer);
    if(!free&&customer['shop-name']&&(!contact?.active||contact.key!==args.billingKey))throw Error('Verify the shop contact first.');
    next.changed='NEW-'+rows.length;
    rows.push({...customer,service,day,hour,sheet,id:next.changed,consultation:free,start:slotStart(day,hour),
      duration:durationFor(service,hours),status:free||bill?'confirmed':'approved',holdUntil:free||bill?null:until,
      payment:bill?'Shop billing':'',notes:'',log:['Added by phone or in person'],files:[]});
  }else{
    const r=rows.find(x=>x.id===args.id);
    if(!r)throw Error('Choose a sample appointment.');
    const shop=billingContact(billing,r);
    if(r['shop-name']&&!r.consultation&&!r.payment&&!r.booked&&['approve','offer','accept','bill-shop'].includes(action)){
      const key=action==='accept'?r.billingOffer:args.billingKey;
      if(!shop?.active||key!==shop.key)throw Error('Verify the shop contact and select shop billing first.');
    }
    if(action==='approve'||action==='offer'){
      const slot=action==='offer'?args:r;
      if(!canBook(slot.start,rows,hours,r.id,slot.duration)) throw Error('That time is blocked. Choose another start.');
      if(action==='offer'&&r.status==='confirmed')r.booked={start:r.start,day:r.day,hour:r.hour,duration:r.duration};
      if(args.billingKey && shop?.active){
        if(action==='approve')r.payment='Shop billing';
        else r.billingOffer=shop.key;
      }else delete r.billingOffer;
      const {start,day,hour,duration}=slot;
      Object.assign(r,decision(r,action,{start,day,hour,duration}),{holdUntil:until});
    }else if(action==='decline'&&r.booked){Object.assign(r,r.booked,{status:'confirmed'});delete r.booked}
    else if(action==='accept'){
      if(shop?.active&&r.billingOffer===shop.key)r.payment='Shop billing';
      r.status=r.consultation||r.payment?'confirmed':'approved';r.holdUntil=until;delete r.booked;
    }else if(['cancel','complete','decline'].includes(action)){
      r.status={cancel:'cancelled',decline:'declined',complete:'completed'}[action];delete r.booked;
    }else if(['pay','waive','bill-shop'].includes(action)){
      r.status='confirmed';r.payment={pay:'Paid',waive:'Waived','bill-shop':'Shop billing'}[action];
      if(action==='waive'){r.code=args.code;next.codes.find(c=>c.code===args.code).uses++}
    }else if(action==='note')r.notes=args.notes;
    else if(action==='waiver')r.waiver=args.value;
    else if(action==='receive'){r.received=true;r.source='Sample calibration'}
    else if(action==='deliver')r.delivered=true;
    else if(action==='refund'){r.payment='Refunded';r.refundStatus='succeeded'}
    else throw Error('This action is only available in the private dashboard.');
    if(!['approved','offered'].includes(r.status))delete r.holdUntil;
    r.log.unshift('Sample '+action+' · '+statuses[r.status]);
  }
  return next;
}
