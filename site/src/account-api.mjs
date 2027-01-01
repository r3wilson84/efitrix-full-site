import {access,endpoint,shopCall,unpack} from './shop-api.mjs';

const tabKey='efi-dashboard-tab';
let tab='';
export const canIssue=async()=> (await access()).authenticated;
export const issueAccount=(email,shop='')=>shopCall('issue-account',{email,shop});
export const sendAccount=(email,shop='')=>shopCall('email-account',{email,shop});

function remember(value){
  tab=value;
  try{if(value)sessionStorage.setItem(tabKey,value);else sessionStorage.removeItem(tabKey)}catch{}
}

export async function accountCall(action,params={}){
  if(!tab&&action!=='exchange')throw Error('Open a fresh dashboard sign-in link.');
  const response=await fetch(endpoint+'?action=account',{
    method:'POST',credentials:'same-origin',cache:'no-store',
    headers:{'Content-Type':'application/json','X-Account-Tab':tab},
    body:JSON.stringify({...params,action})
  });
  if(response.status===401||(response.status===403&&action==='account-read'))remember('');
  return unpack(response);
}

export async function openAccount(){
  const key=new URLSearchParams(location.hash.slice(1)).get('access');
  if(key){
    history.replaceState(null,'',location.pathname+location.search);
    remember('');
    const {binding,...profile}=await accountCall('exchange',{key});
    remember(binding);
    return profile;
  }
  try{tab=sessionStorage.getItem(tabKey)||''}catch{}
  return tab?refreshAccount():null;
}
export const refreshAccount=()=>accountCall('account-read');
export async function closeAccount(){
  try{if(tab)await accountCall('account-logout')}
  catch(e){if(![401,403].includes(e.status))throw e}
  finally{remember('')}
}
export const savePO=(row,po)=>accountCall('edit-po',{id:row.id,version:row.revision,po});
