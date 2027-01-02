import { randomUUID,createHmac,timingSafeEqual } from 'node:crypto';
import { origin } from './google.mjs';
import { Problem,check } from './appointments.mjs';
import { depositFor,when } from '../src/booking-preview.mjs';

export const testKey=key=>/^(sk|rk)_test_[A-Za-z0-9]{12,}$/.test(key||'')?key:'';
const cents=r=>depositFor(r,r.consultation)*100;
export function stripeClient(secret,send=fetch){
  check(testKey(secret),'Stripe test checkout is not connected.',503);
  return async(path,params,idempotency)=>{
    const headers={Authorization:'Bearer '+secret};
    if(idempotency)headers['Idempotency-Key']=idempotency;
    let response;
    try{
      response=await send('https://api.stripe.com/v1/'+path,{method:params?'POST':'GET',headers,redirect:'error',
        body:params?new URLSearchParams(params):undefined,signal:AbortSignal.timeout(6000)});
      if(response.ok){
        const data=await response.json();
        if(data.livemode!==true)return data;
      }
    }catch{}
    throw new Problem('Could not verify Stripe test mode. Refresh before continuing.',503);
  };
}
export function verifyEvent(text,header,secret,now=Date.now()){
  if(!secret?.startsWith('whsec_')||!header)return false;
  const parts=header.split(','),t=parts.find(v=>v.startsWith('t='))?.slice(2);
  if(!/^\d+$/.test(t)||Math.abs(now/1000-Number(t))>300)return false;
  const digest=createHmac('sha256',secret).update(t+'.'+text).digest();
  return parts.some(v=>/^v1=[a-f0-9]{64}$/.test(v)&&timingSafeEqual(digest,Buffer.from(v.slice(3),'hex')));
}
export async function checkout(r,api,portal,now){
  check(r.status==='approved'&&!r.payment&&r.holdUntil>now&&!r.consultation,'This deposit hold is no longer open.');
  const back=origin+(portal==='account'?'/customer-portal?visit=':'/request-tune?'+(portal?'portal':'visit')+'=')+r.id;
  const end=Math.min(r.holdUntil,r.start);
  check(r.checkout||end-now>1810000,'Less than 31 minutes remain. Contact EFItrix to arrange the deposit.');
  const session=r.checkout?await api('checkout/sessions/'+r.checkout):await api('checkout/sessions',{
    mode:'payment',client_reference_id:r.id,success_url:back+'&checkout=return',cancel_url:back+'&checkout=cancel',
    'allowed_payment_method_types[0]':'card','metadata[hold]':String(r.holdUntil),
    expires_at:Math.floor(end/1000),'line_items[0][quantity]':'1','line_items[0][price_data][currency]':'usd',
    'line_items[0][price_data][unit_amount]':cents(r),
    'line_items[0][price_data][product_data][name]':'EFItrix test deposit · '+r.service+(r.baseFile?' with startup file':'')
  },'efi-v2-'+r.id+'-'+r.holdUntil+'-'+(r.checkoutNumber||0)+'-'+(portal==='account'?'account':portal?'portal':'shop'));
  check(session.livemode===false&&session.status==='open'&&session.id?.startsWith('cs_test_')&&
    session.client_reference_id===r.id&&session.amount_total===cents(r)&&session.currency==='usd'&&
    new URL(session.url).origin==='https://checkout.stripe.com','Refresh to check the current deposit status.',409);
  r.checkout=session.id;
  return session.url;
}
export async function closeCheckout(r,api){
  if(!r.checkout)return;
  const session=await api('checkout/sessions/'+r.checkout+'/expire',{},'close-'+r.checkout);
  check(session.status==='expired'&&session.id===r.checkout,'Refresh to check your payment.');
  delete r.checkout;r.checkoutNumber=(r.checkoutNumber||0)+1;
}
export async function readPayment(r,api){
  const s=await api('checkout/sessions/'+r.checkout);
  check(s.id===r.checkout&&s.livemode===false&&s.client_reference_id===r.id&&
    s.metadata?.hold===String(r.holdUntil)&&s.amount_total===cents(r)&&s.currency==='usd','Payment details could not be matched.',409);
  if(s.status==='complete'&&s.payment_status==='paid'&&/^pi_[A-Za-z0-9]+$/.test(s.payment_intent)){
    r.intent=s.payment_intent;
    delete r.checkout;
    return 'paid';
  }
  if(s.status==='expired'){delete r.checkout;r.checkoutNumber=(r.checkoutNumber||0)+1;return 'expired'}
  return 'open';
}
export async function refund(r,api,now,poll=false){
  check(r.payment==='Paid'&&!r.refundedAt,'A paid deposit is required.');
  check(poll||!r.refundStatus||r.refundStatus==='failed','A refund is already processing.');
  const amount=cents(r);
  let status='succeeded';
  if(r.intent){
    check(api,'Reconnect Stripe test mode first.',503);
    const response=poll?await api('refunds/'+r.refundId):await api('refunds',{
      payment_intent:r.intent,amount},'refund-'+r.intent+'-'+(r.refundId||'original'));
    check(response.payment_intent===r.intent&&response.amount===amount&&response.currency==='usd'&&
      /^re_[a-zA-Z0-9]+$/.test(response.id),'Stripe refund could not be verified.');
    r.refundId=response.id;
    status=response.status==='succeeded'?'succeeded':['failed','canceled'].includes(response.status)?'failed':'pending';
  }
  if(poll&&r.refundStatus===status)return;
  r.refundStatus=status;
  if(status==='succeeded'){r.payment='Refunded';r.refundedAt=now}
  const description=(r.intent?'Stripe test':'Simulated')+' refund · $'+amount/100+' · '+status;
  r.log.unshift(when(now)+' · '+description);
  return {r,description,event:status==='succeeded'?'refund':'payment-update'};
}
export function markPaid(r,now){
  r.payment='Paid';r.paidAt=now;r.receipt=r.intent||'TEST-'+randomUUID().slice(0,8).toUpperCase();
}
