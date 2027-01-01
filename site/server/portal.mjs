import { randomUUID } from 'node:crypto';
import { seal,unseal,origin } from './google.mjs';
import { check,Problem } from './appointments.mjs';
import { billingContact } from '../src/shop-demo.mjs';
import { when } from '../src/booking-preview.mjs';

const week=7*24*3600000;
const publicActions=['read','slots','accept','decline','reschedule','cancel','sheet','checks','waiver-demo','sign-waiver','waive','pay','upload','download','checkout'];
export function portalLink(row,cfg,now=Date.now()){
  const expires=now+week;
  const token=seal(JSON.stringify({id:row.id,generation:row.generation||0,expires}),'visit:'+cfg.client_secret);
  return {url:origin+'/request-tune?portal='+row.id+'#key='+token,expires};
}
export function validatePortal(token,row,input,cfg,now=Date.now()){
  let proof;
  try{proof=JSON.parse(unseal(token,'visit:'+cfg.client_secret))}catch{}
  check(row && proof?.id===row.id && input.id===row.id && proof.generation===(row.generation||0) && proof.expires>now,
    'This private link is invalid or expired. Ask EFItrix for a new link.',403);
  validateVisitAction(row,input);
}
export function validateVisitAction(row,input){
  check(row && row.id===input.id && publicActions.includes(input.action),'That action is available only to the shop.',403);
  if(input.action==='decline')check(row.status==='offered','Only an alternate time can be declined.',409);
  if(input.action==='slots')check(input.service===row.service,'Wrong service.',403);
  if(input.action==='reschedule')check(['confirmed','offered','expired','declined'].includes(row.status),'Choose a new time from your appointment.',409);
}

const allowed=['id','name','shop-name','po-number','email','phone','year','make','model','service','consultation','ecu','ecu-type','hp','mods','remote-dyno',
  'baseFile','sheet','received','delivered','ready','status','day','hour','start','duration','booked','payment','holdUntil','waiver','waiverDemo','previousDemos','signedWaiver','waiverHistory'];
export function publicVisit(row,billing=[]){
  const r=Object.fromEntries(allowed.filter(k=>Object.hasOwn(row,k)).map(k=>[k,row[k]]));
  if(row.revision && r.waiverDemo){
    r.previousDemos=[...(r.previousDemos||[]),r.waiverDemo];
    delete r.waiverDemo;
  }
  if(row.status==='offered'&&row.billingOffer){
    const contact=billingContact(billing,row);
    if(contact?.active&&contact.key===row.billingOffer)r.billingOffer=true;
  }
  r.files=row.files||[];
  if(row.refundStatus)r.refundStatus=row.refundStatus;
  if(row.checkout)r.checkoutPending=true;
  return r;
}

export const maxBytes=3*1024*1024;
export function fileDetails(input){
  const {name,data}=input;
  check(typeof name==='string'&&/^[a-z0-9][a-z0-9 _().+-]{0,90}\.(hpt|bin|cal|m1pkg|m1arch|hcf|esp|map|ftm|ftm2|hefi|gcf|terx|csv|log|txt|hpl|m1log|mot|hex)$/i.test(name),
    'Use a supported calibration or log file with a short, plain filename.');
  check(typeof data==='string'&&data.length<=maxBytes*4/3&&data.length>0,'Choose a file up to 3 MB.',413);
  const bytes=Buffer.from(data,'base64');
  check(bytes.length>0&&bytes.toString('base64')===data,'File could not be read.');
  check(bytes.subarray(0,2).toString()!=='MZ'&&!bytes.subarray(0,4).equals(Buffer.from([127,69,76,70])),'Unsupported file.');
  return {name,size:bytes.length};
}
export async function storeFile(db,r,input,cfg,portal,now){
  check(r&&!r.consultation&&['pending','offered','approved','confirmed'].includes(r.status),'Uploads are closed for this appointment.');
  const shop=input.kind==='shop';
  check(!shop||!portal,'Only the shop can share calibrations.',403);
  check(!shop||r.status==='confirmed','Confirm the appointment before sharing a shop file.');
  const info=fileDetails(input);
  const id=randomUUID();
  const files=r.files||[];
  check(files.filter(x=>x.shop===shop).length<10,'The file limit for this appointment has been reached.');
  const delivery=shop&&r.baseFile&&!r.delivered;
  if(delivery)check(r.received,'Receive the source calibration first.');
  const encrypted=seal(input.data,'files:'+r.id+':'+id+':'+cfg.client_secret);
  await db.query('INSERT INTO shop_calibrations(file_id,visit,payload) VALUES ($1,$2,$3)',[id,r.id,encrypted]);
  r.files=[{...info,id,shop,at:now},...files];
  const source=!shop&&r.baseFile&&!r.received&&input.kind==='source';
  if(source){r.received=true;r.source=info.name}
  if(delivery)r.delivered=true;
  const description=shop?'Shop file shared':'File received';
  r.log.unshift(when(now)+' · '+description+' · '+info.name);
  return {r,description,event:delivery?'deliver':source?'receive':'upload'};
}
export async function getFile(db,r,input,cfg){
  const info=r?.files?.find(x=>x.id===input.file);
  check(info,'File not found.',404);
  const {rows:[file]}=await db.query('SELECT payload FROM shop_calibrations WHERE file_id=$1 AND visit=$2',[info.id,r.id]);
  if(!file)throw new Problem('File unavailable.',404);
  return {name:info.name,data:unseal(file.payload,'files:'+r.id+':'+info.id+':'+cfg.client_secret)};
}
