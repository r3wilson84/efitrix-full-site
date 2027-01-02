import test from 'node:test';
import assert from 'node:assert/strict';
import { fuelRequest } from '../server/fuel-request.mjs';
import { envelope, sendApproval } from '../server/mail.mjs';
import { origin } from '../server/google.mjs';

const ctx = { site:{id:'8082eb07-4619-4937-891f-2183a436cab9'}, deploy:{context:'deploy-preview'} };
const fixture = JSON.stringify({web:{client_id:'sample.apps.googleusercontent.com',client_secret:'sample-configuration-only'}});
const sample = {brand:'VP',blend:'C85',qty:2,unit:'pails',name:'Test Driver',email:'test+driver@example.com',date:'2099-01-01'};
const pool = () => ({query:async () => ({rows:[{gmail_refresh:'mock'}]})});
const request = (fields={},from=origin) => new Request(origin+'/.netlify/functions/fuel-availability', {
  method:'POST',headers:{origin:from,'content-type':'application/json'},body:JSON.stringify({...sample,...fields})
});
const fail = () => { throw Error('Unexpected call'); };

test('fuel availability emails only the owner with a single customer reply address',async () => {
  let sent = 0;
  const mock = async (message, encrypted, cfg) => {
    assert.equal(message.subject,'[Fuel availability] VP C85');
    return sendApproval(message, encrypted, cfg, async (_,opts) => {
      const raw = Buffer.from(JSON.parse(opts.body).raw,'base64url').toString();
      const [header, body] = raw.split('\r\n\r\n');
      assert.deepEqual(header.split('\r\n').filter(line => /^(to|cc|bcc|reply-to):/i.test(line)),
        ['To: efitrix@gmail.com','Reply-To: test+driver@example.com']);
      const text = Buffer.from(body,'base64').toString();
      for(const field of ['2 pails',sample.date,sample.name,sample.email,'VP C85'])assert.ok(text.includes(field));
      sent++;
      return Response.json({id:'mock-id'});
    },async () => 'mock-token');
  };
  const res = await fuelRequest(request({to:'other@example.com',replyTo:'other@example.com',subject:'replace'}),ctx,pool,fixture,mock);
  assert.equal(sent,1);
  assert.deepEqual(await res.json(),{sent:true});
});
test('custom Fuel Factory products and optional date', async () => {
  const res = await fuelRequest(request({brand:'Fuel Factory',blend:'F 109 UO',date:'',qty:1,unit:'drums'}),ctx,pool,fixture,async m => {
    assert.match(m.subject,/Fuel Factory F 109 UO/);
    assert.match(m.body,/1 drum\nNeeded by: Next available/);
    return 'accepted';
  });
  assert.equal(res.status,200);
});
test('reject invalid fuel requests before opening the database',async () => {
  for(const invalid of [{brand:'unknown'},{email:'a@example.org\r\nBcc: test@example.org'},{email:'a@example.org,b@example.org'},
    {blend:'a\nb'},{unit:'unknown'},{qty:0},{qty:1.5},{name:' '},{date:'2000-03-11'},{date:'2099-02-30'},{website:'bot'}]){
    assert.equal((await fuelRequest(request(invalid),ctx,fail,fixture,fail)).status,400);
  }
  assert.throws(()=>envelope({audience:'owner',kind:'fuel-availability',replyTo:'test@example.com\nCc: a@example.com',subject:'Fuel',body:'Test'}));
  assert.equal((await fuelRequest(request({},'https://example.com'),ctx,fail,fixture,fail)).status,403);
  assert.equal((await fuelRequest(request(),{...ctx,deploy:{context:'production'}},fail,fixture,fail)).status,404);
});
test('no confirmation if Gmail is unavailable or delivery is uncertain',async () => {
  assert.equal((await fuelRequest(request(),ctx,pool,'',fail)).status,503);
  assert.equal((await fuelRequest(request(),ctx,() => ({query:async()=>({rows:[]})}),fixture,fail)).status,503);
  for (const status of ['failed','unknown']) {
    let calls=0;
    const res = await fuelRequest(request(),ctx,pool,fixture,async()=>{calls++;return status});
    assert.equal(calls,1);
    assert.equal(res.status,status==='failed'?503:502);
    assert.ok((await res.json()).error);
  }
});
