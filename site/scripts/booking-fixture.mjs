import assert from 'node:assert/strict';
import {handler} from '../server/handler.mjs';
import {origin,callback,seal,digest} from '../server/google.mjs';
import {policyVersion} from '../src/shop-policy.mjs';
import {services} from '../src/shop-hours.mjs';

export const ctx={deploy:{context:'deploy-preview'},site:{id:'8082eb07-4619-4937-891f-2183a436cab9'}};
const web={client_id:'fixture.apps.googleusercontent.com',client_secret:'fictional-test-config'};
export const customer={name:'Alex Taylor',email:'alex@example.com',phone:'484-555-0148',year:'2017',make:'Chevrolet',model:'Corvette',modifications:'Intake','power-estimate':'560'};
export const service=services[0];
export function fixtures(t,{calendarWrites=false}={}){
  const owner={version:2,calendar_id:'test-only',encrypted_refresh:seal('demo','refresh:'+web.client_secret),
    hours:{blocked:[],billing:[]},codes:[{code:'PRIVATE'}]};
  const data={owner,events:[],calendar:[],sync:[],rows:[{id:'another',name:'Unrelated visit',notes:'private shop notes',status:'completed'}],mail:[]};
  const unexpected=[];
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    if(url.endsWith('/token'))return Response.json({access_token:'fictional'});
    if(url.endsWith('/freeBusy'))return Response.json({calendars:{primary:{busy:data.events}}});
    if(url.includes('/events?')&&options.method==='GET')return Response.json({items:data.calendar});
    if(calendarWrites&&url.endsWith('/calendars/test-only/events?sendUpdates=none')&&options.method==='POST'){
      const event=JSON.parse(options.body);
      data.calendar.push(event);return Response.json(event);
    }
    unexpected.push(url);throw Error('No external deliveries or writes');
  });
  t.after(()=>assert.deepEqual(unexpected,[]));
  const reply=(...rows)=>({rows,rowCount:rows.length});
  let backup;
  const db={connect:async()=>db,release(){},async query(sql,args=[]){
    if(sql==='BEGIN')backup=structuredClone(data);
    if(sql==='ROLLBACK')Object.assign(data,backup);
    if(sql.startsWith('SELECT 1 FROM shop_access'))return args[0]===digest('fixture-admin')?reply({}):reply();
    if(sql.startsWith('SELECT * FROM shop_owner'))return reply(data.owner);
    if(sql.startsWith('UPDATE shop_owner SET booking_trial'))data.owner.booking_trial=args[0];
    if(sql.startsWith('SELECT record FROM shop_appointments'))return reply(...data.rows.map(record=>({record:structuredClone(record)})));
    if(sql.startsWith('INSERT INTO shop_appointments')){
      const index=data.rows.findIndex(row=>row.id===args[0]);
      data.rows[index<0?data.rows.length:index]=structuredClone(args[1]);
    }
    if(sql.startsWith('UPDATE shop_owner SET hours'))data.owner.version=args[2];
    if(sql.startsWith('SELECT gmail_refresh IS NOT NULL'))return reply({connected:false});
    if(sql.startsWith('SELECT mail_key AS key'))return reply(...data.mail.map(([key,id,audience,kind,due,subject,body,status])=>
      ({key,id,audience,kind,due,subject,body,status})));
    if(sql.startsWith('DELETE FROM shop_mail'))data.mail=data.mail.filter(m=>m[1]!==args[0]||m[3]!=='reminder'||m[4]<=args[1]);
    if(sql.startsWith('INSERT INTO shop_mail')){data.mail.push(args);return reply({})}
    if(sql.startsWith('INSERT INTO shop_sync')&&calendarWrites){data.sync.push({id:args[0],operation:args[1]});return reply()}
    if(sql.startsWith('SELECT id,operation,record FROM shop_sync'))return reply(...data.sync.map(job=>({...job,record:data.rows.find(r=>r.id===job.id)})));
    if(sql.startsWith('DELETE FROM shop_sync'))data.sync=data.sync.filter(job=>job.id!==args[0]);
    if(sql.startsWith('SELECT id FROM shop_sync'))return reply(...data.sync);
    if(sql.includes("SET status='sending'")||sql.startsWith('INSERT INTO shop_sync'))unexpected.push(sql);
    return reply();
  }};
  async function send(action,input={},key='',asOwner=false,context=ctx,portal=''){
    const headers={origin,'content-type':'application/json'};
    if(asOwner)headers.cookie='__Host-efi-session=fixture-admin';
    if(key)headers['x-booking-key']=key;
    if(portal)headers['x-visit-key']=portal;
    const response=await handler(new Request(callback+(key?'?action=trial':''),{method:'POST',headers,
      body:JSON.stringify({...input,action})}),context,()=>db,JSON.stringify({web}));
    return {status:response.status,body:await response.json()};
  }
  const issue=async()=>{
    const result=await send('issue-trial',{},'',true);
    assert.equal(result.status,200);
    const url=new URL(result.body.url);
    assert.equal(url.search,'?trial=1');
    const key=new URLSearchParams(url.hash.slice(1)).get('booking');
    assert.ok(key&&data.owner.booking_trial.hash!==key);
    return key;
  };
  async function prepare(key,type=service){
    const slots=await send('slots',{service:type},key);
    assert.equal(slots.status,200);
    assert.deepEqual(Object.keys(slots.body).sort(),['duration','times','version']);
    const {times,version}=slots.body,day=Object.keys(times)[2]; // Exercise the standard booking flow beyond the immediate-sheet window.
    return {service:type,policyVersion,customer,version,day,hour:times[day][0]};
  }
  return {data,issue,send,prepare,visit:(portal,action,input)=>send(action,input,'',false,ctx,portal)};
}
