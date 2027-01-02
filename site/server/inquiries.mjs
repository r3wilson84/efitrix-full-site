import {check} from './appointments.mjs';
import {digest} from './google.mjs';
import {singleAddress,fuelSummary} from '../src/fuel-request.mjs';

// A contact form never holds, changes or cancels a visit. Only save known fields.
const services=['Request a quote','Change an appointment / Reschedule','Change an appointment / Cancel'];
const line=(v,max)=>typeof v==='string' && v.length<=max && !/[\x00-\x1f\x7f\u2028\u2029]/.test(v);
export function formInquiry(input){
  const {service,name,email,phone='',goals,timeframe=''}=input||{};
  check(services.includes(service) && !input['bot-field'] && singleAddress(email));
  check(line(name,120) && name.trim() && line(phone,40) && line(timeframe,100));
  check(typeof goals==='string' && goals.length<=5000 && !goals.includes('\0'));
  const [vehicle,...details]=goals.split('\n');
  const context=vehicle.slice(9).trim();
  check(vehicle.startsWith('Vehicle: ') && line(context,180) && context && details.join('').trim());
  const change=service!==services[0];
  const original=change && /^Original appointment: (\d{4}-\d\d-\d\dT\d\d:\d\d) ET$/.exec(details[0]);
  if(change)check(original);
  return {type:change?'Change':'Quote',subject:change?service.split(' / ')[1]+' appointment':'Quote request',
    name:name.trim(),email:email.toLowerCase(),context,
    body:[...details,timeframe,phone&&'Phone: '+phone].filter(Boolean).join('\n'),
    ...(original?{original:original[1]}:{})};
}

export function fuelInquiry(input){
  return {type:'Race fuel',subject:input.brand+' '+input.blend,name:input.name,email:input.email.toLowerCase(),
    context:input.qty+' '+input.unit,body:fuelSummary(input)};
}

export async function fileInquiry(pool,message,now=Date.now()){
  // Identical retries during the same five-minute window keep the original draft and status.
  const id=digest(JSON.stringify([Math.floor(now/300000),message]));
  await pool.query('INSERT INTO shop_inquiries(id,message) VALUES($1,$2) ON CONFLICT(id) DO NOTHING',[id,message]);
}

// Called only by the owner-authenticated branch of the shop function.
const fields='id, message, status, draft, revision, received_at';
const present=({message,received_at,...row})=>({...message,...row,at:new Date(received_at).getTime()});
export async function manageInbox(pool,input){
  if(input.action==='inbox'){
    const {rows}=await pool.query('SELECT '+fields+" FROM shop_inquiries ORDER BY (status='Closed'),received_at DESC LIMIT 201");
    return {items:rows.slice(0,200).map(present),more:rows.length>200};
  }
  const {action,id,status,draft,revision}=input;
  check(action==='edit-inquiry' && typeof id==='string' && /^[\w-]{43}$/.test(id));
  check(['New','In progress','Closed'].includes(status) && Number.isSafeInteger(revision) && revision>=0);
  check(typeof draft==='string' && draft.length<=3000 && !draft.includes('\0'));
  const {rows}=await pool.query('UPDATE shop_inquiries SET draft=$1,status=$2,revision=revision+1 WHERE id=$3 AND revision=$4 RETURNING '+fields,
    [draft,status,id,revision]);
  check(rows.length,'This inquiry changed. Copy your draft before refreshing the inbox.',409);
  return {item:present(rows[0])};
}
