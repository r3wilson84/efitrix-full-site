import test from 'node:test';
import assert from 'node:assert/strict';
import {handler} from '../server/handler.mjs';
import {contactFor,accountData,validateMemberAction,accountMail,issueAccount,redeem,memberSession,editPo} from '../server/accounts.mjs';
import {origin,callback,seal,digest} from '../server/google.mjs';
import {envelope} from '../server/mail.mjs';
import {edition,templateHash,uses,setups} from '../src/waiver.mjs';
import {policyVersion} from '../src/shop-policy.mjs';
import {firstDay,slotStart} from '../src/booking-preview.mjs';

const ctx={deploy:{context:'deploy-preview'},site:{id:'8082eb07-4619-4937-891f-2183a436cab9'}};
const cfg={client_id:'fixture.apps.googleusercontent.com',client_secret:'fictional-test-config'};
const raw=JSON.stringify({web:cfg});
const email='driver@example.com',shop='Copper Ridge',contact={email,name:shop,active:true,key:'example-1'};
const day=firstDay('Hub dyno tuning',Date.now()+864000000);
const car={name:'Fictional Driver',year:'2017',make:'Dodge',model:'Viper',phone:'555-010-4545',email};
const row={...car,id:'car',day,hour:9,start:slotStart(day,9),duration:5,service:'Hub dyno tuning',
  payment:'Paid',status:'confirmed',sheet:{engine:'V10'},ready:true,revision:4,notes:'shop internal',log:[]};
const partner={...row,id:'truck','shop-name':shop,'po-number':'A1',model:'Ram',payment:'Shop billing'};
const fixtures=()=>structuredClone([row,partner,{...partner,id:'b','shop-name':'Second shop'},{...row,id:'c',email:'another@example.com'}]);
function database(){
  const state={rows:fixtures(),sessions:new Map(),owner:{version:7,hours:{blocked:[],billing:[{...contact}]},codes:[]}};
  const reply=(...rows)=>({rows,rowCount:rows.length});
  const db={connect:async()=>db,release(){},async query(sql,args=[]){
    const [key,kind,address,business,billing_key,expires_ms]=args;
    if(sql.startsWith('SELECT 1 FROM shop_access'))return key===digest('fixture-admin')?reply({}):reply();
    if(sql.startsWith('SELECT * FROM shop_owner'))return reply(state.owner);
    if(sql.startsWith('SELECT record FROM shop_appointments'))return reply(...state.rows.filter(r=>!key||r.id===key).map(record=>({record:structuredClone(record)})));
    if(sql.startsWith('INSERT INTO shop_portal_access')){
      state.sessions.set(key,{kind,email:address,shop:business,billing_key,expires_ms});return reply({});
    }
    if(sql.startsWith('DELETE FROM shop_portal_access WHERE email')){
      for(const [id,a] of state.sessions)if(a.email===key&&a.shop===kind)state.sessions.delete(id);
      return reply();
    }
    if(sql.includes('shop_portal_access WHERE digest=')){
      const entry=state.sessions.get(key);
      if(!entry||!sql.includes("kind='"+entry.kind+"'")||entry.expires_ms<=kind)return reply();
      if(sql.startsWith('DELETE'))state.sessions.delete(key);
      return reply(entry);
    }
    if(sql.startsWith('INSERT INTO shop_appointments')){
      state.rows=[kind,...state.rows.filter(r=>r.id!==key)];return reply({});
    }
    if(sql.startsWith('UPDATE shop_owner SET hours'))state.owner.version=address;
    return reply();
  }};
  async function post(action,options={},auth=null){
    const account=auth!==null;
    const headers={origin,'content-type':'application/json',cookie:account?auth.cookie||'':'__Host-efi-session=fixture-admin'};
    if(account)headers['x-account-tab']=auth.binding||'';
    const req=new Request(callback+(account?'?action=account':''),{method:'POST',headers,body:JSON.stringify({...options,action})});
    const response=await handler(req,ctx,()=>db,raw);
    const body=response.status===204?{}:await response.json();
    return {status:response.status,body,cookie:response.headers.get('set-cookie')};
  }
  async function login(shop=''){
    const link=await post('issue-account',{email,shop});
    assert.equal(link.status,200);
    const key=new URL(link.body.url).hash.slice(8);
    const signed=await post('exchange',{key},{});
    assert.equal(signed.status,200);
    assert.match(signed.cookie,/Secure; HttpOnly; SameSite=Lax/);
    assert.equal((await post('exchange',{key},{})).status,403);
    return {cookie:signed.cookie.split(';')[0],binding:signed.body.binding,rows:signed.body.rows};
  }
  return {post,login,state,db};
}

test('partner, individual and other shops stay separate even at the same address',()=>{
  const personal=contactFor({email,shop:''}),business=contactFor({email,shop:' COPPER   Ridge '},[contact]);
  const state={rows:fixtures(),billing:[contact]};
  for(const [a,id] of [[personal,'car'],[business,'truck']]){
    const result=accountData(a,state);
    assert.deepEqual(result.rows.map(r=>r.id),[id]);
    assert.doesNotMatch(JSON.stringify(result),/shop internal|example-1|billing_key/);
    for(const r of state.rows.filter(r=>r.id!==id))
      for(const action of ['read','sign-waiver','edit-po','download','cancel'])
        assert.throws(()=>validateMemberAction(a,r,{id:r.id,action}));
    assert.throws(()=>validateMemberAction(a,undefined,{action:'request',customer:{email:'other@example.com'}}));
  }
  assert.throws(()=>contactFor({email,shop},[{...contact,active:false}]));
  assert.throws(()=>validateMemberAction(personal,row,{action:'request',customer:partner}));
  assert.throws(()=>validateMemberAction(business,undefined,{action:'request',customer:car}));
});

test('links expire after 15 minutes, sessions after one hour, only owner inbox can receive a test',async()=>{
  const {db}=database(),now=Date.now();
  const {url,expires}=await issueAccount(db,[],{email,shop:''},now);
  const key=new URL(url).hash.slice(8);
  assert.equal(expires,now+900000);
  await assert.rejects(redeem(db,[],key,'',expires));
  const {token,binding}=await redeem(db,[],key,'',now);
  await assert.rejects(memberSession(db,[],token,binding,now+3600000));
  const mail=Buffer.from(envelope(accountMail(url)),'base64url').toString();
  assert.match(mail,/To: efitrix@gmail\.com\r/);
  assert.ok(!mail.includes(email)&&!url.includes(email));
});

test('dashboard sessions have no shop privileges, cannot switch tabs, sign out and revoke',async()=>{
  const {post,login}=database();
  const auth=await login(),other=await login(shop);
  assert.deepEqual(auth.rows.map(r=>r.id),['car']);
  assert.equal((await post('account-read',{},{})).status,401);
  assert.equal((await post('read',{id:'car'},{...auth,binding:other.binding})).status,401);
  for(const action of ['inbox','approve','edit-inquiry','issue-account','email-account','revoke-account','test-approval','note','connect','portal-link','waiver-demo']){
    assert.equal((await post(action,{id:'car'},auth)).status,403,action);
  }
  assert.equal((await post('revoke-account',{id:'car'})).status,200);
  assert.equal((await post('account-read',{},auth)).status,401);
  assert.equal((await post('account-read',{},other)).status,200);
  assert.equal((await post('account-logout',{},other)).status,204);
  assert.equal((await post('account-read',{},other)).status,401);
});

test('dashboard list reads never select a specific appointment',async()=>{
  const {post,login}=database(),auth=await login();
  for(const id of ['car','truck','missing',null])
    assert.equal((await post('account-read',{id},auth)).status,400);
  assert.deepEqual((await post('account-read',{},auth)).body.rows.map(r=>r.id),['car']);
});

test('an offer expiring during a PO edit cannot change that PO, even if a prior booking is restored',async()=>{
  const closed={...partner,status:'expired',log:[]};
  assert.throws(()=>editPo(closed,{po:'Too late',version:closed.revision},Date.now()),{status:409});
  assert.equal(closed['po-number'],'A1');
  for(const booked of [null,{day:partner.day,hour:partner.hour,start:partner.start}]){
    const {post,login,state}=database(),auth=await login(shop);
    const visit=state.rows.find(r=>r.id===partner.id);
    Object.assign(visit,{status:'offered',holdUntil:Date.now(),booked});
    const result=await post('edit-po',{id:visit.id,po:'Too late',version:visit.revision},auth);
    assert.equal(result.status,409);
    assert.equal(state.rows.find(r=>r.id===visit.id)['po-number'],'A1');
  }
});

test('shop PO saves once and access ends when billing is paused or reissued',async()=>{
  const {post,login,state}=database();
  const auth=await login(shop);
  const change={id:partner.id,po:' PO-2027 ',version:4};
  const saved=await post('edit-po',change,auth);
  assert.equal(saved.status,200);
  assert.equal(saved.body.rows[0]['po-number'],'PO-2027');
  assert.equal(saved.body.rows[0].revision,5);
  assert.equal((await post('edit-po',change,auth)).status,409);
  assert.equal((await post('edit-po',{...change,id:'car'},auth)).status,403);
  const billing=state.owner.hours.billing[0];
  billing.active=false;
  assert.equal((await post('account-read',{},auth)).status,403);
  billing.active=true;billing.key='replacement';
  assert.equal((await post('account-read',{},auth)).status,403);
});

test('signed test waiver persists across sessions and only the matching visit is returned',async()=>{
  const {post,login}=database(),auth=await login();
  const signed=await post('sign-waiver',{id:'car',version:4,start:row.start,edition,templateHash,reviewed:true,consent:true,
    previewOnly:true,setup:setups[0],use:uses[0],method:'type',signer:row.name,concerns:'None',county:'Sample',region:'PA'},auth);
  assert.equal(signed.status,200);
  assert.equal(signed.body.rows.length,1);
  assert.equal(signed.body.rows[0].signedWaiver.signer,car.name);
  assert.deepEqual((await login()).rows[0].signedWaiver,signed.body.rows[0].signedWaiver);
  assert.equal((await login(shop)).rows[0].signedWaiver,undefined);
});

test('member submits a new pending request against calendar availability without owner privileges',async t=>{
  const {post,login,state}=database();
  state.owner.calendar_id='test';
  state.owner.encrypted_refresh=seal('example','refresh:'+cfg.client_secret);
  t.mock.method(globalThis,'fetch',async url=>{
    if(url.endsWith('/token'))return Response.json({access_token:'test'});
    if(url.endsWith('/freeBusy'))return Response.json({calendars:{primary:{busy:[]}}});
    if(url.includes('/events?'))return Response.json({items:[]});
    throw Error('Unexpected delivery or network request');
  });
  const auth=await login(shop);
  const service='Remote tuning';
  const {body:{times,version}}=await post('slots',{service},auth);
  const day=Object.keys(times)[2]; // Regular booking beyond the immediate-sheet window.
  const customer={...car,'shop-name':shop,modifications:'Example setup','power-estimate':'510'};
  const request={service,version,customer,day,hour:times[day][0],policyVersion};
  const saved=await post('request',request,auth);
  assert.equal(saved.status,200);
  assert.equal(saved.body.rows.length,1);
  assert.equal(saved.body.rows[0].status,'pending');
  assert.equal(saved.body.rows[0]['shop-name'],shop);
  assert.equal(saved.body.rows[0].payment,undefined);
  assert.equal((await post('request',request,auth)).status,409);
  assert.equal((await post('account-read',{},auth)).body.rows.length,2);
  assert.equal((await login()).rows.length,1);
});
