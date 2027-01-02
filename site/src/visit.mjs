import {endpoint,unpack,shopCall} from './shop-api.mjs';

const id=new URLSearchParams(location.search).get('portal');
export const inPortal=!!id;
export const inTrial=!inPortal&&new URLSearchParams(location.search).get('trial')==='1';
const trialKey='efi-trial';
let pass='';
if(inTrial){
  const incoming=new URLSearchParams(location.hash.slice(1)).get('booking');
  if(incoming)history.replaceState(null,'',location.pathname+location.search);
  try{
    if(incoming)sessionStorage.setItem(trialKey,incoming);
    pass=sessionStorage.getItem(trialKey)||'';
  }catch{pass=incoming||''}
}
export async function trialCall(action,params){
  if(!pass)throw Error('Open the original booking test link in a browser that allows session storage.');
  const data=await unpack(await fetch(endpoint+'?action=trial',{method:'POST',cache:'no-store',credentials:'omit',
    headers:{'Content-Type':'application/json','X-Booking-Key':pass},body:JSON.stringify({...params,action})}));
  if(data.url){
    pass='';
    try{sessionStorage.removeItem(trialKey)}catch{}
  }
  return data;
}
const key='efi-visit:'+id;
let token='';
if(id){
  const fresh=new URLSearchParams(location.hash.slice(1)).get('key');
  if(fresh)history.replaceState(null,'',location.pathname+location.search);
  token=fresh||'';
  try{
    if(fresh)sessionStorage.setItem(key,fresh);
    else token=sessionStorage.getItem(key)||'';
  }catch{}
}
export async function visitCall(action,params={}){
  if(!id)return shopCall(action,params);
  if(!token)throw Error('Open the original private appointment link or request a new one.');
  const response=await fetch(endpoint,{method:'POST',cache:'no-store',credentials:'omit',
    headers:{'Content-Type':'application/json','X-Visit-Key':token},
    body:JSON.stringify({...params,id,action})});
  return unpack(response);
}
export function closeVisit(){
  try{sessionStorage.removeItem(key)}catch{}
  token='';location.replace('/request-tune');
}
