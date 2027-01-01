// Run from site/ with node scripts/recovery.mjs. This is a fixture-only
// application rehearsal, not a PostgreSQL dump utility. No database URL,
// backup path, customer records, credentials or workers are accepted.
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {readdirSync,readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {transition} from '../server/appointments.mjs';
import {storeFile,getFile} from '../server/portal.mjs';
import {currentSigned,edition,templateHash,setups,uses} from '../src/waiver.mjs';

const sqlite=await import('node:sqlite').catch(error=>{
  if(error.code!=='ERR_UNKNOWN_BUILTIN_MODULE')throw error;
});
export const supported=!!sqlite?.DatabaseSync;
const migrations=new URL('../../netlify/database/migrations/',import.meta.url);
// Parent visits must precede all three child tables. Never copy owner settings,
// grant credentials, sessions, trial links or sample email receipts.
const tables=['shop_appointments','shop_calibrations','shop_mail','shop_sync','shop_inquiries'];
const now=Date.parse('2027-02-01T15:00:00Z');
const sample=Buffer.from('Fictional EFItrix recovery check only').toString('base64');

function freshStore(){
  const db=new sqlite.DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys=ON');
  for(const name of readdirSync(migrations).filter(f=>f.endsWith('.sql')).sort()){
    // Use the project definitions with SQLite's JSON and default date syntax.
    db.exec(readFileSync(new URL(name,migrations),'utf8')
      .replaceAll('jsonb_typeof(','json_type(').replace(/\bjsonb\b/g,'text')
      .replaceAll('DEFAULT now()','DEFAULT CURRENT_TIMESTAMP'));
  }
  db.exec("UPDATE shop_owner SET codes='[]'"); // no preview waiver codes
  return db;
}

function files(db){
  // The portal issues only one INSERT and one SELECT with numeric placeholders.
  return {async query(sql,args){
    return {rows:db.prepare(sql.replace(/\$\d+/g,'?')).all(...args)};
  }};
}

async function seed(db,cfg){
  const r={id:'fixture-01',name:'Test Driver',email:'driver@example.com',
    year:'2017',make:'Dodge',model:'Viper',service:'Hub dyno tuning',status:'confirmed',
    revision:7,'shop-name':'Fictional Garage','po-number':'TEST-PO-07',payment:'Shop billing',
    day:'2027-02-10',hour:10,start:Date.parse('2027-02-10T15:00:00Z'),duration:5,
    baseFile:true,sheet:{engine:'V10',induction:'Naturally aspirated'},log:[]};
  const second={id:'fixture-02',service:'Tuning consultation',status:'pending',revision:1};
  const save=db.prepare('INSERT INTO shop_appointments(id,record) VALUES(?,?)');
  for(const visit of [r,second])save.run(visit.id,JSON.stringify(visit));
  await storeFile(files(db),r,{kind:'source',name:'source.bin',data:sample},cfg,true,now);
  await storeFile(files(db),r,{kind:'shop',name:'startup.bin',data:sample},cfg,false,now+1);
  r.ready=true;
  const sign=at=>transition({rows:[r]},{
    id:r.id,action:'sign-waiver',start:r.start,signer:r.name,method:'type',edition,templateHash,
    use:uses[0],setup:setups[0],previewOnly:true,consent:true,reviewed:true,
    county:'Test',region:'PA',concerns:'Fixture only'
  },at);
  sign(now+2);
  const state={rows:[r,second],hours:{blocked:[],blocks:[]}};
  transition(state,{id:r.id,action:'reschedule',day:'2027-02-11',hour:10},now+3);
  transition(state,{id:r.id,action:'approve'},now+4);
  sign(now+5);
  db.prepare('UPDATE shop_appointments SET record=? WHERE id=?').run(JSON.stringify(r),r.id);

  db.exec("INSERT INTO shop_sync VALUES('fixture-01','put')");
  const mail=db.prepare('INSERT INTO shop_mail VALUES(?,?,?,?,?,?,?,?,?)');
  mail.run('accepted','fixture-01','owner','request',now,'Test','Test','accepted',new Date(now).toISOString());
  mail.run('queued','fixture-02','owner','request',now,'Test','Test','queued',null);
  mail.run('upcoming','fixture-01','customer','reminder',r.start-86400000,'Test','Test','preview',null);
  db.prepare('INSERT INTO shop_inquiries(id,message,status,draft,revision) VALUES(?,?,?,?,?)')
    .run('fixture-quote','{"type":"Quote"}','In progress','Review this draft',2);
  // Canaries ensure that a passing access check isn't just an empty source.
  db.exec("UPDATE shop_owner SET google_sub='OMIT-OWNER',booking_trial='{}';"+
    "INSERT INTO shop_access VALUES('OMIT-COOKIE','OMIT-OWNER',CURRENT_TIMESTAMP);"+
    "INSERT INTO shop_portal_access(digest,kind,email,expires_ms) VALUES('OMIT-LINK','link','driver@example.com',1);"+
    "INSERT INTO shop_sample_mail(sample,status) VALUES('OMIT-SAMPLE','accepted')");
}

const snapshot=db=>Object.fromEntries(tables.map(t=>[t,db.prepare('SELECT * FROM '+t+' ORDER BY 1').all().map(row=>({...row}))]));
const count=(db,table)=>db.prepare('SELECT count(*) AS n FROM '+table).get().n;
const empty=db=>{
  for(const table of [...tables,'shop_access','shop_portal_access','shop_sample_mail'])assert.equal(count(db,table),0);
  assert.equal(count(db,'shop_owner'),1);
  const owner=db.prepare('SELECT * FROM shop_owner').get();
  for(const field of ['google_sub','calendar_id','encrypted_refresh','gmail_refresh','booking_trial'])assert.equal(owner[field],null);
};

async function restore(db,archive,cfg,expected){
  empty(db);
  db.exec('BEGIN');
  try{
    for(const table of tables){
      const columns=db.prepare('PRAGMA table_info('+table+')').all().map(c=>c.name);
      const insert=db.prepare('INSERT INTO '+table+' VALUES('+columns.map(()=>'?').join(',')+')');
      for(const row of archive[table])insert.run(...columns.map(k=>row[k]));
    }
    assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
    assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);
    const saved=snapshot(db);
    const r=JSON.parse(saved.shop_appointments[0].record);
    assert.equal(r['po-number'],'TEST-PO-07');
    assert.equal(r.revision,7);
    assert.equal(currentSigned(r)?.start,r.start);
    assert.equal(r.waiverHistory[0]?.start,r.original);
    assert.equal(saved.shop_inquiries[0].draft,'Review this draft');
    for(const entry of r.files){
      const result=await getFile(files(db),r,{file:entry.id},cfg);
      assert.equal(result.data,sample);
    }
    assert.deepEqual(saved,expected,'Restore contents differ from original fixture');
    // Queue rows remain available for manual reconciliation, never for replay.
    db.exec("CREATE TEMP TABLE held_sync AS SELECT * FROM shop_sync; DELETE FROM shop_sync;"+
      "CREATE TEMP TABLE held_mail AS SELECT * FROM shop_mail WHERE status NOT IN ('accepted','retired');"+
      "DELETE FROM shop_mail WHERE mail_key IN (SELECT mail_key FROM held_mail)");
    assert.equal(count(db,'shop_sync'),0);
    assert.equal(count(db,'held_sync'),saved.shop_sync.length);
    assert.equal(count(db,'held_mail')+count(db,'shop_mail'),saved.shop_mail.length);
    assert.deepEqual(db.prepare('SELECT status FROM shop_mail').all().map(m=>m.status),['accepted']);
    const result={visits:saved.shop_appointments.length,files:r.files.length,
      signedCopies:1+r.waiverHistory.length,inquiries:saved.shop_inquiries.length,
      accepted:count(db,'shop_mail'),heldMail:count(db,'held_mail'),heldCalendar:count(db,'held_sync')};
    db.exec('COMMIT');
    return result;
  }catch(error){
    db.exec('ROLLBACK');
    empty(db);
    throw error;
  }
}

export async function rehearse(fault=''){
  if(!supported)throw Error('Run this drill with a Node release that includes node:sqlite.');
  const cfg={client_secret:randomBytes(32).toString('hex')};
  const source=freshStore();
  let expected;
  try{
    await seed(source,cfg);
    expected=snapshot(source);
  }finally{source.close()}
  const encoded=JSON.stringify(expected);
  assert.ok(!encoded.includes(cfg.client_secret)&&!encoded.includes('OMIT-'));
  const archive=JSON.parse(encoded),target=freshStore();
  try{
    if(fault==='orphan')archive.shop_mail[0].appointment_id='missing';
    else if(fault==='wrong-visit')archive.shop_calibrations[0].visit='fixture-02';
    else if(fault==='damaged-file')archive.shop_calibrations[0].payload='incomplete';
    else if(fault==='lost-key')cfg.client_secret=randomBytes(32).toString('hex');
    else if(fault==='missing-queue')archive.shop_sync=[];
    else assert.equal(fault,'');
    return await restore(target,archive,cfg,expected);
  }finally{target.close()}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  console.log('Offline SQLite drill with synthetic records only. Hosted PostgreSQL restore remains untested.');
  console.log(await rehearse());
}
