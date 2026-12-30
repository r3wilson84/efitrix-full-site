import {endpoint,unpack,shopCall} from './shop-api.mjs';

const id=new URLSearchParams(location.search).get('portal');
export const inPortal=!!id;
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
