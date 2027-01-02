import { portalLink,validatePortal,publicVisit,storeFile,getFile } from './portal.mjs';
import { testKey,stripeClient,verifyEvent,checkout,closeCheckout,readPayment,refund,markPaid } from './payments.mjs';
import { recordMail,dispatch,outbox,testApproval,sampleTest,sendApproval,previewQueue } from './mail.mjs';
import { origin,config,random,digest,begin,finish,calendar,calendarClient } from './google.mjs';
import { Problem,check,manageBilling,settings,editBlocks,expire,transition,availability,services } from './appointments.mjs';
import { defaults, durationFor } from '../src/shop-hours.mjs';
import { normalizeSavedFiles } from '../src/transfer.mjs';
import { accountTTL,issueAccount,revokeAccount,accountMail,redeem,logout,memberSession,accountData,validateMemberAction,editPo } from './accounts.mjs';
import { manageInbox } from './inquiries.mjs';

const headers={'Cache-Control':'private, no-store','Netlify-CDN-Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
const json=(obj,status=200)=>Response.json(obj,{status,headers});
const sid='__Host-efi-session',flow='__Host-efi-login';
const memberCookie='__Host-efi-member';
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
// An owner-issued trial allows one signed-out request. Consume it in the
// same transaction as the appointment so a failed validation can be retried.
async function trialAccess(db,owner,input,token,cfg){
  const now=Date.now();
  if(input.action==='revoke-trial'){
    await db.query('UPDATE shop_owner SET booking_trial=$1 WHERE singleton',[null]);
    return json({revoked:true});
  }
  check(owner.calendar_id,'Connect the preview calendar first.',409);
  if(input.action==='issue-trial'){
    const key=random(),expires=now+3600000;
    await db.query('UPDATE shop_owner SET booking_trial=$1 WHERE singleton',[{hash:digest(key),expires,views:0}]);
    return json({url:origin+'/request-tune?trial=1#booking='+key,expires});
  }
  const pass=owner.booking_trial;
  check(pass&&pass.hash===digest(token)&&pass.expires>now,
    'This booking link expired, was replaced or has already been used. Ask the shop for a new link.',403);
  check(services.includes(input.service),'Choose a session.');
  if(input.action==='slots'){
    check(pass.views<30,'This link has reached its limit. Ask the shop for a new link.',429);
    await db.query('UPDATE shop_owner SET booking_trial=$1 WHERE singleton',[{...pass,views:pass.views+1}]);
  }else{
    check(input.action==='request'&&pass.views>0,'Check availability first.',403);
    check(typeof input.customer?.email==='string'&&/^[a-z0-9._+-]{1,64}@example\.(com|org|net)$/i.test(input.customer.email.trim()),
      'Use a fictional email such as alex@example.com for this test.');
    await db.query('UPDATE shop_owner SET booking_trial=$1 WHERE singleton',[null]);
  }
  const result=await schedule(db,owner,input,cfg,null,null,null,true);
  if(result instanceof Response)return result;
  return json(portalLink(result.state.rows.find(row=>row.id===result.changed),cfg));
}
async function schedule(db,owner,input,cfg,portal,api,member,trial=false){
  const action=input.action;
  // Carry blocked dates forward from the former one-length schedule.
  const hours={blocked:owner.hours.blocked,blocks:owner.hours.blocks||[], durations:owner.hours.durations??defaults};
  const state={hours,billing:owner.hours.billing||[],codes:owner.codes,rows:(await db.query('SELECT record FROM shop_appointments ORDER BY updated_at DESC')).rows.map(x=>normalizeSavedFiles(x.record))};
  const row=state.rows.find(r=>r.id===input.id);
  const scoped=!!(portal||member||trial);
  if(member)validateMemberAction(member,row,input);
  if(portal)validatePortal(portal,row,input,cfg);
  if(action==='download')return json(await getFile(db,row,input,cfg));
  if(action==='portal-link'){
    check(row,'Appointment not found.',404);
    return json(portalLink(row,cfg));
  }
  let flush=false,updated=false,checkoutUrl;
  const persist=async(result,event)=>{
    const r=result.r;
    r.revision=(r.revision||0)+1;
    updated=true;
    await save(db,r);
    if(result.operation){
      flush=true;
      await db.query('INSERT INTO shop_sync(id,operation) VALUES ($1,$2) ON CONFLICT(id) DO UPDATE SET operation=excluded.operation',[r.id,result.operation]);
    }
    if(['checkout','revoke','payment-update','upload','edit-po'].includes(event))return;
    return recordMail(db,r,event,now,owner.version);
  };
  let client,busy=[],error='';
  const linked=!!owner.calendar_id;
  const write=!['read','account-read','slots','retry','retry-mail','test-approval','stripe-event'].includes(action);
  if(write)check(input.version===(scoped&&row?(row.revision||0):owner.version),'This schedule has changed. Refresh before continuing.',409);
  if(linked && (!scoped||['slots','request','reschedule','accept','pay','waive','checkout','read'].includes(action))){
    try{
      client=await calendarClient(owner,cfg);
      if(!trial)await sync(db,client);
      busy=await client.busy(Date.now());
    }catch(e){error=e instanceof Problem?e.message:'Calendar check failed. Reconnect or retry before booking.'}
  }
  // A short-notice start can pass while Calendar is syncing.
  const now=Date.now();
  const effective={...state,hours:{...state.hours,busy}};
  if(!write&&api&&action!=='account-read'){
    for(const r of state.rows.filter(r=>(!scoped||row===r)&&(r.checkout||r.refundStatus==='pending')&&
      (action!=='stripe-event'||r.checkout===input.reference||r.refundId===input.reference)).slice(0,6)){
      try{
        if(r.checkout){
          const status=await readPayment(r,api);
          if(status==='paid'){
            markPaid(r,now);
            let payment;
            try{
              check(!error&&linked,'Verify the schedule.');
              payment=transition(effective,{action:'pay',id:r.id},now);
            }catch{
              r.status='payment-review';r.holdUntil=null;
              r.log.unshift('Stripe test deposit received · time needs review');
              payment={r};
            }
            await persist(payment,r.status==='confirmed'?'pay':'payment-review');
          }else if(status==='expired')await persist({r},'payment-update');
        }else{
          const update=await refund(r,api,now,true);
          if(update)await persist(update,update.event);
        }
      }catch(e){
        if(!(e instanceof Problem)||action==='stripe-event')throw e;
        error=error||'Stripe test status pending. Refresh to retry.';
      }
    }
  }
  for(const r of expire(state,now))if(!trial)await persist({r},'expire');
  const guarded=['bill-shop','manual','slots','request','approve','offer','accept','pay','waive','reschedule','checkout'];
  if(guarded.includes(input.action))check(linked&&!error,trial?'The shop calendar is unavailable. Please try later.':error||'Connect your test calendar first.',503);
  let result,alert,version=owner.version;
  if(write){
    if(['add-billing','set-billing'].includes(action)){
      check(!portal,'Shop access required.',403);
      result={description:manageBilling(state,input,now)};
    }else if(['block-time','unblock-time'].includes(action)){
      result={description:editBlocks(state,input,now)};
    }else if(['hours','codes'].includes(input.action))settings(state,input);
    else{
      if(!['request','manual'].includes(action))check(row,'Appointment not found.',404);
      if(row?.checkout&&['waive','cancel','offer'].includes(action)){
        check(api,'Stripe test access is required.');
        await closeCheckout(row,api);
      }
      if(action==='pay')check(!api&&!row.checkout,'Use Stripe test checkout.',403);
      if(action==='checkout'){
        check(api,'Stripe test checkout is not connected.');
        checkoutUrl=await checkout(row,api,member?'account':!!portal,now);
        result={r:row,description:'Stripe test checkout opened'};
      }else if(action==='revoke'){
        row.generation=(row.generation||0)+1;
        row.log.unshift('Private appointment links revoked');
        result={r:row,description:'Previous private links revoked'};
      }else if(action==='edit-po'){
        check(member,'Partner portal access required.',403);
        result=editPo(row,input,now);
      }
      else if(action==='upload')result=await storeFile(db,row,input,cfg,scoped,now);
      else if(action==='refund'){
        check(['cancelled','completed','payment-review'].includes(row.status),'Cancel the appointment or complete the session before refunding.');
        result=await refund(row,api,now);
        if(row.status==='payment-review'&&row.payment==='Refunded')row.status='cancelled';
      }else{
        result=transition(effective,input,now);
        if(action==='pay')markPaid(result.r,now);
      }
      if(trial){
        result.r.bookingTrial=true;
        result.r.log.unshift('Signed-out booking test · owner alert held for review');
      }
      alert=await persist(result,result.event||action);
      if(result.r.bookingTrial)alert=undefined;
    }
  }
  if(write||updated){
    version++;
    await db.query('UPDATE shop_owner SET hours=$1,codes=$2,version=$3 WHERE singleton',[{...state.hours,billing:state.billing},JSON.stringify(state.codes),version]);
  }
  if(input.action==='slots'){
    check(services.includes(input.service));
    const times=availability({...state,hours:{...state.hours,busy}},now,input.service,row);
    return json({times,version:scoped&&row?row.revision||0:version,duration:durationFor(input.service,state.hours)});
  }
  if(member&&['account-read','edit-po'].includes(action))return json(accountData(member,state));
  return {state,alert,version,linked,busy,error,changed:result?.r?.id,description:result?.description,flush,checkoutUrl};
}

export async function handler(req,ctx,getPool,raw,stripe={}){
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
    const hook=q.get('action')==='stripe-event',portal=req.headers.get('x-visit-key');
    const memberRoute=q.get('action')==='account',trial=q.get('action')==='trial';
    if(trial)check(!portal&&req.headers.get('x-booking-key')?.length===43,'Open your booking test link.',403);
    check(!memberRoute||!portal,'Choose a single sign-in method.',403);
    const api=testKey(stripe.key)?stripeClient(stripe.key):null;
    check(req.method==='POST'&&(hook||req.headers.get('origin')===origin&&req.headers.get('content-type')==='application/json'),'Invalid request.',403);
    const admin=!portal&&!hook&&!memberRoute&&!trial;
    if(admin)check(cookies[sid],'Sign in again.',401);
    if(hook)check(api&&stripe.webhook&&!portal,'Unavailable.',404);
    const pool=getPool();
    if(admin)check(await session(pool,hash),'Sign in again.',401);
    const body=await req.text();check(body.length<4300000,'Submission too large.',413);
    if(hook)check(verifyEvent(body,req.headers.get('stripe-signature'),stripe.webhook),'Invalid event.',403);
    let input=JSON.parse(body);
    if(hook){
      if(input.livemode!==false||!['checkout.session.completed','checkout.session.expired','refund.updated','refund.failed'].includes(input.type))return json({ok:true});
      input={action:'stripe-event',reference:input.data.object.id};
    }
    if(portal)check(typeof input.id==='string'&&!['logout','connect','connect-mail'].includes(input.action),'Invalid request.',403);
    // Only these owner actions may initiate or approve a short-notice visit.
    if(['manual','offer','approve'].includes(input.action))check(admin,'Owner sign-in required.',403);
    if(input.action!=='upload')check(body.length<65536,'Submission too large.',413);
    if(trial){
      check(['slots','request'].includes(input.action)&&input.id===undefined&&input.billingKey===undefined,'Booking tests only.',403);
      return await transaction(pool,(db,owner)=>trialAccess(db,owner,input,req.headers.get('x-booking-key'),cfg));
    }
    if(['issue-trial','revoke-trial','preview-mail'].includes(input.action)){
      check(admin,'Owner sign-in required.',403);
      return await transaction(pool,async(db,owner)=>{
        check(await session(db,hash),'Sign in again.',401);
        if(input.action==='preview-mail')return json(await previewQueue(db,input));
        return trialAccess(db,owner,input,null,cfg);
      });
    }
    check(input.action!=='waiver-demo','Use the signing form for saved visits.',403);
    if(admin&&['inbox','edit-inquiry'].includes(input.action))return json(await manageInbox(pool,input));
    if(admin&&['issue-account','email-account','revoke-account'].includes(input.action)){
      const link=await transaction(pool,async(db,owner)=>{
        check(await session(db,hash),'Sign in again.',401);
        if(input.action==='revoke-account'){
          const {rows:[item]}=await db.query('SELECT record FROM shop_appointments WHERE id=$1',[input.id]);
          await revokeAccount(db,item?.record);
          return {};
        }
        const issued=await issueAccount(db,owner.hours.billing,input);
        if(input.action==='email-account'){
          check(owner.gmail_refresh,'Connect owner Gmail first.',409);
          return {...issued,gmail:owner.gmail_refresh};
        }
        return issued;
      });
      if(input.action!=='email-account')return json(link);
      const sent=await sendApproval(accountMail(link.url),link.gmail,cfg);
      check(sent==='accepted',sent==='unknown'?'Check the owner inbox before trying again.':'Gmail could not send the test link.',503);
      return json({sent:true});
    }
    const memberToken=cookies[memberCookie];
    if(memberRoute&&input.action==='exchange'){
      const result=await transaction(pool,async(db,owner)=>{
        const {token,binding,account}=await redeem(db,owner.hours.billing,input.key,memberToken);
        const response=await schedule(db,owner,{action:'account-read'},cfg,null,null,account);
        return {response,token,binding};
      });
      const response=json({...await result.response.json(),binding:result.binding});
      response.headers.set('Set-Cookie',cookie(memberCookie,result.token,accountTTL));
      return response;
    }
    if(memberRoute){
      check(memberToken,'Open your dashboard sign-in link.',401);
      check(!['connect','connect-mail','logout','retry-mail','test-approval'].includes(input.action),'Unavailable.',403);
    }
    if(input.action==='logout'){
      await pool.query('DELETE FROM shop_access WHERE sid_hash=$1',[hash]);
      return new Response(null,{status:204,headers:{...headers,'Set-Cookie':cookie(sid,'',0)}});
    }
    if(input.action==='connect'||input.action==='connect-mail'){
      const start=begin(cfg,input.action==='connect-mail'?'gmail':true);
      return new Response(JSON.stringify({url:start.url}),{headers:{...headers,'Content-Type':'application/json','Set-Cookie':cookie(flow,start.cookie,600)}});
    }
    const result=await transaction(pool,async(db,owner)=>{
      if(admin)check(await session(db,hash),'Sign in again.',401);
      const member=memberRoute?await memberSession(db,owner.hours.billing,memberToken,req.headers.get('x-account-tab')):null;
      if(member&&input.action==='account-logout'){
        await logout(db,memberToken);
        return new Response(null,{status:204,headers:{...headers,'Set-Cookie':cookie(memberCookie,'',0)}});
      }
      return schedule(db,owner,input,cfg,portal,api,member);
    });
    if(result instanceof Response)return result;
    if(input.action==='test-approval'){
      check(typeof input.key==='string'&&input.key.length<160);
      const sent=await (input.key.startsWith('sample/')?sampleTest:testApproval)(pool,input.key,cfg);
      result.description=sent==='accepted'?'Gmail accepted the test email for efitrix@gmail.com.':
        sent==='failed'?'Gmail test failed. Check your connection before retrying.':
        sent==='unknown'?'Delivery uncertain. Check your inbox. No automatic retry.':
        'No new email sent. Check Gmail and the previous test status.';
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
    if(hook)return json({ok:true});
    if(portal||memberRoute){
      const id=input.action==='request'?result.changed:input.id;
      const row=result.state.rows.find(r=>r.id===id);
      return json({rows:[publicVisit(row,result.state.billing)],version:row.revision||0,changed:row.id,stripe:!!api,checkoutUrl:result.checkoutUrl,
        error:result.error?'The shop is checking the schedule. Refresh before continuing.':''});
    }
    const queued=(await pool.query('SELECT id FROM shop_sync')).rows.map(r=>r.id);
    const mail=await outbox(pool);
    return json({...result.state,mail,stripe:!!api,webhook:!!api&&!!stripe.webhook,checkoutUrl:result.checkoutUrl,version:result.version,linked:result.linked,error:result.error,busy:result.busy,
      queued,changed:result.changed,description:result.description});
  }catch(err){
    if(callback)return redirect(origin+'/admin?signin=retry',cookie(flow,'',0));
    if(err instanceof Problem)return json({error:err.message},err.status);
    return json({error:'Shop unavailable. Refresh to verify the latest saved state.'},503);
  }
}
