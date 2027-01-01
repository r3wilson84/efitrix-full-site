import {firstDay,slots,slotStart} from './booking-preview.mjs';
import {durationFor,needsDynoWaiver} from './shop-hours.mjs';
import {nextStep,sampleShop} from './customer-portal.mjs';

export const shop=sampleShop;
export const services=['Hub dyno tuning','AWD chassis dyno tuning','Remote tuning','Remote dyno tuning'];
const dayMs=86400000;
const people=[
  ['2015','Dodge','Viper','Taylor Reed','viper-9l','9.0 L V10','MoTeC M150','E85','Twin turbo','build'],
  ['2008','Chevrolet','Corvette Z06','Chris Bell','c6z-lingenfelter','7.0 L LS7','E38','93 octane','Cam and headers','sign'],
  ['2021','Ford','F-150','Drew Parker','f150-whipple','5.0 L V8','Factory PCM','E85','Whipple supercharger','ready'],
  ['1968','Chevrolet','Camaro','Jamie Cole','camaro-ls3','416 ci LS3','Holley Dominator','93 octane','LS swap','source'],
  ['2014','Cadillac','CTS-V','Casey Ford','ctsv-e85','6.2 L LSA','E67','E85','Supercharger pulley','offer'],
  ['2020','Ford','Mustang GT','Morgan Hill','s550-turbo','5.0 L V8','Factory PCM','E85','Single turbo','pending'],
  ['2009','Dodge','Viper','Sam Lopez','gen4-nitrous','8.4 L V10','Factory PCM','93 octane','Nitrous','open'],
  ['1985','Chevrolet','C10','Blake James','square-body','6.0 L LQ4','Holley Terminator X','93 octane','LS swap','open'],
  ['2016','Chevrolet','SS','Robin Diaz','chevy-ss','6.2 L LS3','E38','93 octane','Supercharged','paid'],
  ['2013','Ford','Shelby GT500','Pat Lane','gt500','5.8 L V8','Factory PCM','93 octane','Intake and exhaust','paid'],
  ['2004','Dodge','Viper','Jordan Wells','gen3-motec','8.3 L V10','MoTeC M150','93 octane','Headers','paid'],
  ['1986','Chevrolet','Monte Carlo','Cameron Fox','monte-carlo','6.2 L LS3','Holley HP','93 octane','LS swap','paid']
];
export const title=r=>[r.year,r.make,r.model].join(' ');
export const ref=r=>r['po-number']?'PO '+r['po-number']:'No PO';
export const active=r=>!['completed','cancelled','declined','expired'].includes(r.status);
export const matches=(r,query)=>[title(r),r.owner,ref(r),r.id,r.invoice?.number,r.service].join(' ').toLowerCase().includes(query.trim().toLowerCase());
export const vehicleList=rows=>rows.filter((r,i)=>rows.findIndex(x=>x.vehicle===r.vehicle)===i);
export const money=n=>'$'+n.toLocaleString('en-US');
const setup=r=>({engine:r.engine,ecu:r.ecu,fuel:r.fuel,modifications:r.mods});
function base(car,number,service,day,hour,po){
  const row={...car,id:'EF-'+number,'shop-name':shop,'po-number':po,name:'Morgan Lee',email:'shop@example.com',phone:'484-555-0124',
    service,day,hour,start:slotStart(day,hour),duration:durationFor(service),payment:'Shop billing',status:'confirmed',files:[],baseFile:false};
  return {...row,partnerSetup:setup(row)};
}
export function partnerRows(now=Date.now()){
  let next=firstDay(services[0],now+2*dayMs);
  return people.map(([year,make,model,owner,photo,engine,ecu,fuel,mods,state],i)=>{
    const past=i>=6;
    let day=next;
    if(past){
      const date=new Date(now-(i-5)*8*dayMs);
      while([0,6].includes(date.getUTCDay()))date.setUTCDate(date.getUTCDate()-1);
      day=date.toISOString().slice(0,10);
    }else{
      do{next=new Date(Date.parse(next+'T12:00:00Z')+dayMs).toISOString().slice(0,10)}while(!slots(next,services[0],now).length);
    }
    const service=i===2?services[1]:[3,8,10].includes(i)?services[2]:services[0];
    const r=base({vehicle:'car-'+i,year,make,model,owner,photo,engine,ecu,fuel,mods},2074-i,service,day,[10,9,11,13,10,12][i]??10,'CR-'+(4826-i));
    if(['ready','sign','source'].includes(state)||past)r.sheet=setup(r);
    if(state==='source')r.baseFile=true;
    if(state==='ready'||state==='sign'||past)r.ready=true;
    if((state==='ready'||past)&&needsDynoWaiver(service))r.waiver=true;
    if(state==='pending')r.status='pending';
    if(state==='offer'){r.status='offered';r.holdUntil=now+86400000;r.billingOffer=true}
    if(past){
      r.status='completed';
      r.invoice={number:'INV-'+(1108-i),total:[650,725,350,600,375,675][i-6],paid:state==='paid'};
    }
    return r;
  });
}
export function job(r){
  if(!active(r))return [r.status==='completed'?'Completed':'Closed','closed'];
  if(r.status==='pending')return ['Pending approval','wait'];
  if(r.status==='offered')return ['Review new time','todo'];
  const step=nextStep(r);
  if(step.action==='prep')return ['Ready','ready'];
  if(step.action==='files'&&r.received)return ['With EFItrix','wait'];
  return [{build:'Build sheet due',checks:'Vehicle checks',waiver:'Waiver due',files:'Send base file'}[step.action]||step.title,'todo'];
}
export function fileRows(r){
  const files=[];
  if(r.sheet)files.push(['Build sheet',Object.entries(r.sheet).filter(([k,v])=>v&&!['subject','source','form-name','timeframe','bot-field'].includes(k)).map(([k,v])=>[k.replaceAll('-',' '),String(v)])]);
  if(r.received)files.push(['Base / OE file','Sample source calibration received by EFItrix.']);
  if(r.delivered)files.push(['Startup file','Sample startup calibration delivered for testing.']);
  if(r.partnerLog||r.status==='completed')files.push(['Data log','Sample log with engine speed, throttle position and lambda channels.']);
  if(r.status==='completed')files.push(['Final calibration','Sample calibration for the completed '+r.service.toLowerCase()+' visit.']);
  return files;
}
export function openings(rows,day,service,now=Date.now()){
  const duration=durationFor(service)*3600000;
  return slots(day,service,now).filter(hour=>{
    const start=slotStart(day,hour);
    return !rows.some(r=>active(r)&&[r,r.booked].some(x=>x&&start<x.start+x.duration*3600000&&x.start<start+duration));
  });
}
export function requestRow(rows,car,service,day,hour,po,now=Date.now()){
  if(!services.includes(service)||!openings(rows,day,service,now).includes(hour))throw Error('Choose another sample time.');
  const {year,make,model,owner,photo,engine,ecu,fuel,mods,vehicle}=car;
  const r=base({year,make,model,owner,engine,ecu,fuel,mods,photo:photo||'itb-stacks',vehicle:vehicle||'new-'+rows.length},2063+rows.length,service,day,hour,po.trim());
  return {...r,status:'pending'};
}
