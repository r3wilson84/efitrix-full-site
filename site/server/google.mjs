import {randomBytes, createHash, createCipheriv, createDecipheriv} from 'node:crypto';
import {Problem, check} from './appointments.mjs';
import {slotStart} from '../src/booking-preview.mjs';
import {offsetDay} from '../src/shop-demo.mjs';
import {shopDate} from '../src/scheduling.mjs';

export const origin='https://deploy-preview-1--efitrix-recovery-preview.netlify.app';
export const callback=origin+'/.netlify/functions/shop';
const sendScope='https://www.googleapis.com/auth/gmail.send';
const calendarApi='https://www.googleapis.com/calendar/v3';
const calendarScopes=['calendar.freebusy','calendar.app.created'].map(s=>'https://www.googleapis.com/auth/'+s);
export const random=()=>randomBytes(32).toString('base64url');
export const digest=s=>createHash('sha256').update(s).digest('base64url');
export function config(raw){
  try{
    const {client_id,client_secret}=JSON.parse(raw).web;
    if(client_id?.endsWith('.apps.googleusercontent.com')&&client_secret?.length>=16)return {client_id,client_secret};
  }catch{}
  return null;
}
export function seal(value,secret){
  const iv=randomBytes(12),key=createHash('sha256').update(secret).digest();
  const cipher=createCipheriv('aes-256-gcm',key,iv);
  return Buffer.concat([iv,cipher.update(value,'utf8'),cipher.final(),cipher.getAuthTag()]).toString('base64url');
}
export function unseal(data,secret){
  const b=Buffer.from(data,'base64url'),key=createHash('sha256').update(secret).digest();
  const cipher=createDecipheriv('aes-256-gcm',key,b.subarray(0,12));
  cipher.setAuthTag(b.subarray(-16));
  return Buffer.concat([cipher.update(b.subarray(12,-16)),cipher.final()]).toString();
}
export function begin(cfg,connect,visit=''){
  if(!['emails','billing'].includes(visit)&&!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(visit))visit='';
  const verifier=random(),state=random();
  const params=new URLSearchParams({client_id:cfg.client_id,redirect_uri:callback,response_type:'code',
    code_challenge_method:'S256',code_challenge:digest(verifier),state,
    scope:['openid','email',...(connect==='gmail'?[sendScope]:connect?calendarScopes:[])].join(' '),
    ...(connect?{access_type:'offline',prompt:'consent'}:{prompt:'select_account'})});
  return {url:'https://accounts.google.com/o/oauth2/v2/auth?'+params,
    cookie:seal(JSON.stringify({verifier,state,connect,visit,expires:Date.now()+600000}),'state:'+cfg.client_secret)};
}
async function oauth(cfg,params){
  const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',signal:AbortSignal.timeout(6500),
    body:new URLSearchParams({...cfg,...params})});
  const data=await r.json();
  check(r.ok&&data.access_token,'Reconnect Google Calendar to continue.',503);
  return data;
}
export function ownerCheck(profile,sub){
  check(profile?.email_verified===true && profile.email?.toLowerCase()==='efitrix@gmail.com' &&
    !!profile.sub && (!sub||sub===profile.sub),'This Google account cannot access the shop.',403);
}
export async function finish(cfg,params,cookie,sub,session){
  const flow=JSON.parse(unseal(cookie,'state:'+cfg.client_secret));
  check(flow.expires>Date.now() && flow.state===params.get('state') && params.get('code') &&
    (!flow.connect || session),'Sign-in expired.',403);
  const token=await oauth(cfg,{grant_type:'authorization_code',code:params.get('code'),code_verifier:flow.verifier,redirect_uri:callback});
  const identity=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{
    headers:{Authorization:'Bearer '+token.access_token},signal:AbortSignal.timeout(6000)});
  check(identity.ok,'Google sign-in failed.',403);
  const profile=await identity.json();
  ownerCheck(profile,sub);
  if(!flow.connect) return {sub:profile.sub,visit:flow.visit};
  if(flow.connect==='gmail'){
    check(sub && token.refresh_token && token.scope?.split(' ').includes(sendScope),'Gmail send permission is missing.',403);
    return {sub:profile.sub,gmail:seal(token.refresh_token,'gmail:'+cfg.client_secret),visit:'emails'};
  }
  check(token.refresh_token && calendarScopes.every(s=>token.scope?.split(' ').includes(s)),'Calendar access is incomplete.',403);
  return {sub:profile.sub,refresh:seal(token.refresh_token,'refresh:'+cfg.client_secret),token:token.access_token};
}
export async function gmailToken(encrypted,cfg){
  const token=await oauth(cfg,{grant_type:'refresh_token',refresh_token:unseal(encrypted,'gmail:'+cfg.client_secret)});
  check(token.scope?.split(' ').includes(sendScope),'Reconnect Gmail for approval alerts.',503);
  return token.access_token;
}
export async function calendarClient(owner,cfg){
  if(!owner.calendar_id)return null;
  const token=await oauth(cfg,{grant_type:'refresh_token',refresh_token:unseal(owner.encrypted_refresh,'refresh:'+cfg.client_secret)});
  return calendar(token.access_token,owner.calendar_id);
}
export function calendar(token,id,send=fetch){
  async function request(path,method='GET',data,allow=[]){
    const res=await send(calendarApi+path,{method,signal:AbortSignal.timeout(6000),
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:data?JSON.stringify(data):undefined});
    if(allow.includes(res.status))return {statusCode:res.status};
    if(!res.ok) {
      const source=path==='/freeBusy'?'Personal availability':method==='GET'?'Shop calendar lookup':'Shop calendar update';
      throw new Problem(source+' failed (Google '+res.status+'). Retry or reconnect.',503);
    }
    return res.status===204?{}:res.json();
  }
  const base='/calendars/'+encodeURIComponent(id)+'/events';
  const iso=t=>new Date(t).toISOString();
  const stamp=point=>point.dateTime?Date.parse(point.dateTime):slotStart(point.date,0);
  return {
    async create(){
      const result=await request('/calendars','POST',{summary:'EFItrix Appointments · Preview 1',timeZone:'America/New_York',
        description:'Private test schedule. No customer notifications.'});
      check(result.id,'Could not create test calendar.',503);
      return result.id;
    },
    async busy(now){
      const day=shopDate(new Date(now));
      const range={timeMin:iso(slotStart(day,0)),timeMax:iso(slotStart(offsetDay(day,181),0))};
      // Split the 181-day booking horizon at Eastern midnight. Never assume that
      // a failed or missing window means the corresponding dates are free.
      const windows=[];
      for(let i=0;i<181;i+=28)windows.push({
        timeMin:iso(slotStart(offsetDay(day,i),0)),
        timeMax:iso(slotStart(offsetDay(day,Math.min(i+28,181)),0))
      });
      const blocks=(await Promise.all(windows.map(async window=>{
        const free=await request('/freeBusy','POST',{...window,items:[{id:'primary'}]});
        const entries=Object.values(free.calendars||{});
        const p=free.calendars?.primary || (entries.length===1?entries[0]:null);
        check(p&&!p.errors?.length&&Array.isArray(p.busy),'Google could not return personal availability. Reconnect Calendar.',503);
        return p.busy.map(b=>({start:Date.parse(b.start),end:Date.parse(b.end),id:'personal'}));
      }))).flat();
      let pageToken;
      do{
        const page=await request(base+'?'+new URLSearchParams({...range,singleEvents:'true',maxResults:'2500',...(pageToken?{pageToken}:{})}));
        check(Array.isArray(page.items),'Shop calendar unavailable.',503);
        for(const item of page.items){
          if(item.status==='cancelled'||item.transparency==='transparent')continue;
          blocks.push({start:stamp(item.start),end:stamp(item.end),id:item.extendedProperties?.private?.efitrixId||'shop'});
        }
        pageToken=page.nextPageToken;
      }while(pageToken);
      check(blocks.every(b=>Number.isFinite(b.start)&&b.end>b.start),'Check calendar times.',503);
      return blocks;
    },
    async sync(r,op){
      const key='ef1'+r.id.replaceAll('-','');
      const event=base+'/'+key;
      const path=event+'?sendUpdates=none';
      if(op==='delete')return request(path,'DELETE',undefined,[404,410]);
      const data={summary:'[Preview] '+r.service+' · '+r.year+' '+r.make+' '+r.model,visibility:'private',
        description:origin+'/admin#'+r.id,extendedProperties:{private:{efitrixId:r.id}},
        start:{dateTime:iso(r.start)},end:{dateTime:iso(r.start+r.duration*3600000)},reminders:{useDefault:false,overrides:[]}};
      const response=await request(base+'?sendUpdates=none','POST',{...data,id:key},[409]);
      if(response.statusCode===409){
        const current=await request(event);
        check(current.extendedProperties?.private?.efitrixId===r.id,'Calendar item could not be verified.',409);
        await request(path,'PATCH',data);
      }
    }
  };
}
