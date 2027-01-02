import {active,vehicle,statuses,paymentLabel} from './shop-demo.mjs';
import {nextStep} from './customer-portal.mjs';
import {depositFor} from './booking-preview.mjs';

export const isCurrent=r=>active(r)||r.status==='payment-review';
export const canEditPO=r=>!!r['shop-name']&&active(r);
export const title=r=>vehicle(r).trim()||r.service;
export const po=r=>r['po-number']?'PO '+r['po-number']:'No PO';
export function payment(r){
  if(r.payment||r.refundStatus||r.consultation)return paymentLabel(r);
  if(!isCurrent(r))return 'No deposit paid';
  if(r['shop-name'])return 'No tuning deposit';
  if(r.status==='payment-review')return 'Payment under review';
  if(r.status==='approved')return paymentLabel(r);
  return '$'+depositFor(r)+' after approval';
}
export function actionLabel(r){
  if(!isCurrent(r))return '';
  if(r.status==='offered')return 'Review new time';
  if(r.status==='approved')return 'Confirm deposit';
  if(r.status==='pending'&&!r.baseFile)return '';
  const step=nextStep(r);
  if(step.action==='files'&&!r.received)return 'Send base file';
  return {build:'Build sheet due',checks:'Vehicle checks',waiver:'Review waiver',contact:'Contact EFItrix'}[step.action]||'';
}
export function visitStatus(r){
  return actionLabel(r)||statuses[r.status]||r.status;
}
export function projectVisits(rows,query=''){
  const needle=query.trim().toLowerCase();
  const all=rows.filter(r=>[title(r),r.name,r.service,po(r),r.status,r.day,...(r.files||[]).map(f=>f.name)]
    .join(' ').toLowerCase().includes(needle));
  const current=all.filter(isCurrent).sort((a,b)=>a.start-b.start);
  const past=all.filter(r=>!isCurrent(r)).sort((a,b)=>b.start-a.start);
  const tasks=current.filter(actionLabel).sort((a,b)=>(a.holdUntil||a.start)-(b.holdUntil||b.start));
  return {current,past,tasks,all:[...current,...past]};
}
