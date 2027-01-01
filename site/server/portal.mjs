import { createHash,randomUUID } from 'node:crypto';
import { seal,unseal,origin } from './google.mjs';
import { check,Problem } from './appointments.mjs';
import { billingContact } from '../src/shop-demo.mjs';
import { when } from '../src/booking-preview.mjs';
import { maxBytes,perSide,fileIssue,contentIssue,normalizeSavedFiles,reserveIssue } from '../src/transfer.mjs';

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
  'comments','baseFile','sheet','received','delivered','ready','status','day','hour','start','duration','booked','payment','holdUntil','waiver','waiverDemo','previousDemos','signedWaiver','waiverHistory'];
export function publicVisit(row,billing=[]){
  row=normalizeSavedFiles(row);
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

export { maxBytes };
export function fileDetails(input){
  const {name,data,kind}=input;
  check(typeof data==='string'&&data.length<=maxBytes*4/3&&data.length>0,'Choose a file up to 3 MB.',413);
  const bytes=Buffer.from(data,'base64');
  check(bytes.length>0&&bytes.toString('base64')===data,'File could not be read.');
  const issue=fileIssue({name,size:bytes.length},kind)||contentIssue(bytes,name);
  check(!issue,issue);
  const sha256=createHash('sha256').update(bytes).digest('hex');
  check(input.sha256===undefined||input.sha256===sha256,'The file changed in transit. Choose the original file again.');
  return {name,size:bytes.length,sha256};
}
export async function storeFile(db,r,input,cfg,portal,now){
  check(r&&!r.consultation&&['pending','offered','approved','confirmed'].includes(r.status),'Uploads are closed for this appointment.');
  const {kind}=input;
  check(['source','log','shop','shop-log','shop-source'].includes(kind),'Choose a file type.');
  const shop=kind.startsWith('shop');
  // The signed-in owner's private test visit can exercise the customer form.
  // Scoped customer sessions can never send a file as EFItrix.
  check(!shop||!portal,'Only the shop can share calibrations.',403);
  const current=normalizeSavedFiles(r);
  const source=current.baseFile&&!current.received&&(kind==='source'||kind==='shop-source');
  check(!shop||source||current.status==='confirmed','Confirm the appointment before sharing a shop file.');
  const files=r.files||[];
  const side=files.filter(x=>x.shop===shop);
  check(side.length<perSide,'The file limit for this appointment has been reached.');
  const reserved=reserveIssue(current,kind,side.length);
  check(!reserved,reserved);
  const info=fileDetails(input);
  check(!side.some(f=>f.sha256===info.sha256&&f.kind===kind),
    'This file is already saved on this appointment. Check the file list before uploading another version.',409);
  const id=randomUUID();
  const delivery=kind==='shop'&&current.baseFile&&!current.delivered;
  if(delivery)check(current.received,'Receive the source calibration first.');
  const meta={...info,id,shop,kind,at:now};
  const encrypted=seal(JSON.stringify({...meta,data:input.data}),'files:'+r.id+':'+id+':'+cfg.client_secret);
  await db.query('INSERT INTO shop_calibrations(file_id,visit,payload) VALUES ($1,$2,$3)',[id,r.id,encrypted]);
  Object.assign(r,normalizeSavedFiles({...current,files:[meta,...files]}));
  const description=source?'Source calibration received':delivery?'Startup calibration shared':shop?'Shop file shared':'File received';
  r.log.unshift(when(now)+' · '+description+' · '+info.name);
  return {r,description,event:delivery?'deliver':source?'receive':'upload'};
}
export async function getFile(db,r,input,cfg){
  const info=r?.files?.find(x=>x.id===input.file);
  check(info,'File not found.',404);
  const {rows:[file]}=await db.query('SELECT payload FROM shop_calibrations WHERE file_id=$1 AND visit=$2',[info.id,r.id]);
  if(!file)throw new Problem('File unavailable.',404);
  try{
    const saved=unseal(file.payload,'files:'+r.id+':'+info.id+':'+cfg.client_secret);
    // Legacy records held only the encrypted base64. Revalidate them too.
    const sealed=saved.startsWith('{')?JSON.parse(saved):null;
    if(sealed){
      check(['name','size','id','at','sha256','kind','shop'].every(k=>sealed[k]===info[k]));
    }else check(!info.sha256&&!info.kind);
    const data=sealed?sealed.data:saved;
    const verified=fileDetails({name:info.name,kind:info.kind,sha256:info.sha256,data});
    check(verified.size===info.size);
    return {...verified,id:info.id,data};
  }catch{
    throw new Problem('This file could not be verified. Ask EFItrix for a new copy.',409);
  }
}
