import {check} from './appointments.mjs';
import {digest,origin,random} from './google.mjs';
import {publicVisit,validateVisitAction} from './portal.mjs';
import {billingContact} from '../src/shop-demo.mjs';
import {singleAddress} from '../src/fuel-request.mjs';
import {when} from '../src/booking-preview.mjs';

const minute=60000;
export const accountTTL=3600;
const invalid='This sign-in link was used, revoked or expired. Request a fresh link.';
const ended='This dashboard session has ended. Open a fresh sign-in link.';
const identity=(email,shop)=>({email,'shop-name':shop});
const matches=(a,r)=>a.shop
  ? !!billingContact([{name:a.shop,email:a.email}],r)
  : !r['shop-name'] && r.email?.trim().toLowerCase()===a.email;
const validKey=value=>typeof value==='string'&&/^[a-zA-Z0-9_-]{43}$/.test(value);

export function contactFor(input,billing=[]){
  const email=typeof input.email==='string'?input.email.trim().toLowerCase():'';
  const shop=typeof input.shop==='string'?input.shop.trim().replace(/ +/g,' '):'';
  check(singleAddress(email)&&typeof input.shop==='string'&&shop.length<=120&&!/[\x00-\x1f\x7f]/.test(shop),'Enter a booking email and, for partners, the approved shop name.');
  if(!shop)return {email,shop,billing_key:''};
  const contact=billingContact(billing,identity(email,shop));
  check(contact?.active,'Approve this shop name and booking email in Shop billing first.',409);
  return {email,shop:contact.name,billing_key:contact.key};
}
function authorizeContact(a,billing){
  check(a,ended,401);
  if(a.shop){
    const contact=billingContact(billing,identity(a.email,a.shop));
    check(contact?.active&&contact.key===a.billing_key,'Shop access has changed. Ask EFItrix for a new sign-in link.',403);
  }
}
async function store(db,kind,a,expires){
  const token=random();
  await db.query('INSERT INTO shop_portal_access(digest,kind,email,shop,billing_key,expires_ms) VALUES ($1,$2,$3,$4,$5,$6)',
    [digest(token),kind,a.email,a.shop,a.billing_key,expires]);
  return token;
}
export async function issueAccount(db,billing,input,now=Date.now()){
  const a=contactFor(input,billing);
  const expires=now+15*minute;
  await db.query('DELETE FROM shop_portal_access WHERE expires_ms <= $1',[now]);
  const key=await store(db,'link',a,expires);
  return {url:origin+'/customer-portal'+(a.shop?'?shop=1':'')+'#access='+key,expires};
}
export async function revokeAccount(db,row){
  check(row,'Appointment not found.',404);
  await db.query("DELETE FROM shop_portal_access WHERE email=$1 AND lower(shop)=lower($2)",
    [row.email.trim().toLowerCase(),(row['shop-name']||'').trim().replace(/\s+/g,' ')]);
}
export function accountMail(url){
  return {audience:'owner',kind:'account-access',subject:'[EFItrix test] Your private dashboard link',
    body:'Open your EFItrix dashboard\n\n'+url+'\n\nUse this private link once within 15 minutes. Do not forward it. Sign out after reviewing your visits.\n\nPreview #1 · Owner test only. Use fictional details and sample files.'};
}
// The browser tab keeps a public binding to its own session. Switching accounts in
// another tab must not redirect an in-progress form into the new account.
const binding=token=>digest('account-tab:'+token);
export async function redeem(db,billing,key,oldToken,now=Date.now()){
  check(validKey(key),invalid,403);
  const {rows:[a]}=await db.query("DELETE FROM shop_portal_access WHERE digest=$1 AND kind='link' AND expires_ms>$2 RETURNING email,shop,billing_key",[digest(key),now]);
  check(a,invalid,403);
  authorizeContact(a,billing);
  if(validKey(oldToken))await logout(db,oldToken);
  const token=await store(db,'session',a,now+accountTTL*1000);
  return {account:a,token,binding:binding(token)};
}
export async function logout(db,token){
  await db.query("DELETE FROM shop_portal_access WHERE digest=$1 AND kind='session'",[digest(token)]);
}
export async function memberSession(db,billing,token,tab,now=Date.now()){
  check(validKey(token)&&tab===binding(token),ended,401);
  const {rows:[a]}=await db.query("SELECT email,shop,billing_key FROM shop_portal_access WHERE digest=$1 AND kind='session' AND expires_ms>$2",[digest(token),now]);
  authorizeContact(a,billing);
  return a;
}
export function accountData(a,state){
  const rows=state.rows.filter(r=>matches(a,r)).map(r=>({...publicVisit(r,state.billing),revision:r.revision||0}));
  return {email:a.email,shop:a.shop,name:rows[0]?.name||'',rows};
}
const editablePo=row=>['pending','confirmed','approved','offered'].includes(row.status);
export function validateMemberAction(a,row,input){
  if(input.action==='account-read'){
    check(input.id===undefined,'Dashboard requests cannot select a visit.',400);
    return;
  }
  if(input.action==='request'||(input.action==='slots'&&input.id===undefined)){
    check(input.id===undefined,'Choose a new visit.',400);
    if(input.action==='request'){
      const c=input.customer;
      check(typeof c?.email==='string'&&typeof (c['shop-name']??'')==='string'&&matches(a,c),
        'Use the contact details linked to this dashboard.',403);
      // Canonical identity is fixed for the lifetime of the session.
      c.email=a.email;
      if(a.shop)c['shop-name']=a.shop;
      else check(!Object.hasOwn(c,'shop-name')&&!Object.hasOwn(c,'po-number'),'Use an approved shop account.',403);
    }
    return;
  }
  check(row&&matches(a,row),'This visit is unavailable.',403);
  if(input.action==='edit-po'){
    check(a.shop&&editablePo(row),'This purchase order cannot be edited.',403);
    return;
  }
  validateVisitAction(row,input);
}
export function editPo(row,input,now){
  // Expiring a hold after authorization can close this visit or restore a previous booking.
  check(editablePo(row)&&(row.revision||0)===input.version,'This visit has changed. Refresh before editing the PO.',409);
  check(typeof input.po==='string'&&input.po.length<=60&&!/[\x00-\x1f\x7f]/.test(input.po),'Enter a PO of up to 60 characters.');
  const po=input.po.trim();
  if(po)row['po-number']=po;
  else delete row['po-number'];
  row.log.unshift(when(now)+' · Partner shop '+(po?'updated':'removed')+' the PO');
  return {r:row,event:'edit-po'};
}
