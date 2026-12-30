import { recordMail,dispatch,outbox,testApproval } from './mail.mjs';
import { origin,config,random,digest,begin,finish,calendar,calendarClient } from './google.mjs';
import { Problem,check,settings,expire,transition,availability,services } from './appointments.mjs';
import { defaults, durationFor } from '../src/shop-hours.mjs';

const headers={'Cache-Control':'private, no-store','Netlify-CDN-Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
const json=(obj,status=200)=>Response.json(obj,{status,headers});
const sid='__Host-efi-session',flow='__Host-efi-login';
const cookie=(key,val,seconds)=>key+'='+val+'; Max-Age='+seconds+'; Path=/; Secure; HttpOnly; SameSite=Lax';
function redirect(url,...cookies){
  const h=new Headers({...headers,Location:url});
  for(const value of cookies)h.append('Set-Cookie',value);
  return new Response(null,{status:303,headers:h});
}
export function inPreview(url,context){
  return url.origin===origin && context?.deploy?.context==='deploy-preview' &&
    context.site?.id==='8082eb07-4619-4937-891f-2183a436cab9';
}
async function transaction(pool,work){
  const db=await pool.connect();
  try{
    await db.query('BEGIN');
    // One shop, one shared schedule. Serialize mutations and recheck the version inside the lock.
    const {rows:[owner]}=await db.query('SELECT * FROM shop_owner WHERE singleton FOR UPDATE');
    const result=await work(db,owner);
    await db.query('COMMIT');
    return result;
  }catch(e){await db.query('ROLLBACK');throw e}
  finally{db.release()}
}
async function session(db,hash){
  return (await db.query('SELECT 1 FROM shop_access a JOIN shop_owner o USING (google_sub) WHERE sid_hash=$1 AND expires_at>now()',[hash])).rowCount===1;
}
async function save(db,row){
  await db.query('INSERT INTO shop_appointments(id,record) VALUES($1,$2) ON CONFLICT(id) DO UPDATE SET record=excluded.record,updated_at=now()',[row.id,row]);
}
async function sync(db,client){
  if(!client)return;
  const queue=await db.query('SELECT id,operation,record FROM shop_sync JOIN shop_appointments USING(id) LIMIT 5');
  for(const item of queue.rows){
    await client.sync(item.record,item.operation);
    await db.query('DELETE FROM shop_sync WHERE id=$1',[item.id]);
  }
}
async function schedule(db,owner,input,cfg){
  // Carry blocked dates forward from the former one-length schedule.
  const hours={blocked:owner.hours.blocked, durations:owner.hours.durations??defaults};
  const state={hours,codes:owner.codes,rows:(await db.query('SELECT record FROM shop_appointments ORDER BY updated_at DESC')).rows.map(x=>x.record)};
  const now=Date.now(),expired=expire(state,now);
  for(const row of expired){
    await save(db,row);
    await recordMail(db,row,'expire',now,owner.version);
  }
  let client,busy=[],error='';
  const linked=!!owner.calendar_id;
  const write=!['read','slots','retry','retry-mail','test-approval'].includes(input.action);
  if(write)check(input.version===owner.version,'This schedule has changed. Refresh before continuing.',409);
  if(linked){
    try{
      client=await calendarClient(owner,cfg);
      await sync(db,client);
      busy=await client.busy(now);
    }catch(e){error=e instanceof Problem?e.message:'Calendar check failed. Reconnect or retry before booking.'}
  }
  const guarded=['slots','request','approve','offer','accept','pay','waive','reschedule'];
  if(guarded.includes(input.action))check(linked&&!error,error||'Connect your test calendar first.',503);
  let result,alert,version=owner.version;
  if(write){
    if(['hours','codes'].includes(input.action))settings(state,input);
    else{
      const effective={...state,hours:{...state.hours,busy}};
      result=transition(effective,input,now);
      await save(db,result.r);
      alert=await recordMail(db,result.r,input.action,now,version);
      if(result.operation){
        await db.query('INSERT INTO shop_sync(id,operation) VALUES ($1,$2) ON CONFLICT(id) DO UPDATE SET operation=excluded.operation',[result.r.id,result.operation]);
      }
    }
  }
  if(write||expired.length){
    version++;
    await db.query('UPDATE shop_owner SET hours=$1,codes=$2,version=$3 WHERE singleton',[state.hours,JSON.stringify(state.codes),version]);
  }
  if(input.action==='slots'){
    check(services.includes(input.service));
    const times=availability({...state,hours:{...state.hours,busy}},now,input.service);
    return json({times,version,duration:durationFor(input.service,state.hours)});
  }
  return {state,alert,version,linked,busy,error,changed:result?.r.id,description:result?.description,flush:!!result?.operation};
}

export async function handler(req,ctx,getPool,raw){
  const url=new URL(req.url);
  if(!inPreview(url,ctx))return json({error:'Unavailable outside Preview #1.'},404);
  const cfg=config(raw),q=url.searchParams;
  const cookies=Object.fromEntries((req.headers.get('cookie')||'').split(/; */).map(s=>s.split('=')));
  const hash=digest(cookies[sid]||'');
  const callback=q.has('code')||q.has('error');
  try{
    if(req.method==='GET' && q.get('action')==='status'){
      let ready=false,authenticated=false;
      try{
        const db=getPool();
        ready=(await db.query('SELECT 1 FROM shop_owner WHERE singleton')).rowCount===1;
        authenticated=!!cfg&&!!cookies[sid]&&await session(db,hash);
      }catch{}
      return json({ready,configured:!!cfg,authenticated});
    }
    check(cfg,'Google sign-in has not been configured.',503);
    if(req.method==='GET'&&q.get('action')==='login'){
      const start=begin(cfg,false,q.get('visit')||'');
      return redirect(start.url,cookie(flow,start.cookie,600));
    }
    if(req.method==='GET'&&callback){
      check(cookies[flow]&&!q.has('error'),'Authorization cancelled.',403);
      return await transaction(getPool(),async(db,owner)=>{
        const valid=!!cookies[sid]&&await session(db,hash);
        const result=await finish(cfg,q,cookies[flow],owner.google_sub,valid);
        if(result.gmail){
          await db.query('UPDATE shop_owner SET gmail_refresh=$1 WHERE singleton',[result.gmail]);
        }
        if(result.refresh){
          const calId=owner.calendar_id||await calendar(result.token).create();
          await db.query('UPDATE shop_owner SET calendar_id=$1,encrypted_refresh=$2,version=version+1 WHERE singleton',[calId,result.refresh]);
        }
        await db.query('UPDATE shop_owner SET google_sub=$1 WHERE singleton',[result.sub]);
        const newId=random();
        await db.query('DELETE FROM shop_access WHERE sid_hash=$1 OR expires_at<=now()',[hash]);
        await db.query("INSERT INTO shop_access VALUES ($1,$2,now()+interval '12 hours')",[digest(newId),result.sub]);
        return redirect(origin+'/admin?access=ok'+(result.visit?'#'+result.visit:''),cookie(sid,newId,43200),cookie(flow,'',0));
      });
    }
    check(req.method==='POST'&&req.headers.get('origin')===origin&&req.headers.get('content-type')==='application/json','Invalid request.',403);
    check(cookies[sid],'Sign in again.',401);
    const pool=getPool();
    check(await session(pool,hash),'Sign in again.',401);
    const body=await req.text();check(body.length<65536,'Submission too large.',413);
    const input=JSON.parse(body);
    if(input.action==='logout'){
      await pool.query('DELETE FROM shop_access WHERE sid_hash=$1',[hash]);
      return new Response(null,{status:204,headers:{...headers,'Set-Cookie':cookie(sid,'',0)}});
    }
    if(input.action==='connect'||input.action==='connect-mail'){
      const start=begin(cfg,input.action==='connect-mail'?'gmail':true);
      return new Response(JSON.stringify({url:start.url}),{headers:{...headers,'Content-Type':'application/json','Set-Cookie':cookie(flow,start.cookie,600)}});
    }
    const result=await transaction(pool,async(db,owner)=>{
      check(await session(db,hash),'Sign in again.',401);
      return schedule(db,owner,input,cfg);
    });
    if(result instanceof Response)return result;
    if(input.action==='test-approval'){
      check(typeof input.key==='string'&&input.key.length<160);
      const sent=await testApproval(pool,input.key,cfg);
      result.description=sent==='accepted'?'Gmail accepted the approval test for efitrix@gmail.com.':
        sent==='failed'?'Gmail test failed. Check your connection before retrying.':
        sent==='unknown'?'Delivery uncertain. Check your inbox. No automatic retry.':
        'No new email sent. Check the hold and test status.';
    }
    if(result.alert||input.action==='retry-mail'){
      const retry=input.action==='retry-mail';
      try{await dispatch(pool,retry?String(input.key):result.alert,cfg,retry)}
      catch{result.description='Appointment saved. Check the email outbox for alert status.'}
      if(retry)result.description='Review the alert status below.';
    }
    // Sync after commit. A failed Google write is retried by ID on next read.
    if(result.flush){
      try{
        await transaction(pool,async(db,owner)=>sync(db,await calendarClient(owner,cfg)));
      }catch{result.error='Saved in Preview #1. Calendar update pending. Retry sync.'}
    }
    const queued=(await pool.query('SELECT id FROM shop_sync')).rows.map(r=>r.id);
    const mail=await outbox(pool);
    return json({...result.state,mail,version:result.version,linked:result.linked,error:result.error,busy:result.busy,
      queued,changed:result.changed,description:result.description});
  }catch(err){
    if(callback)return redirect(origin+'/admin?signin=retry',cookie(flow,'',0));
    if(err instanceof Problem)return json({error:err.message},err.status);
    return json({error:'Shop unavailable. Refresh to verify the latest saved state.'},503);
  }
}
