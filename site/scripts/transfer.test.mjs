import test from 'node:test';
import assert from 'node:assert/strict';
import {fileDetails,storeFile,getFile,publicVisit} from '../server/portal.mjs';
import {maxBytes,perSide,acceptFiles,checksum,fileIssue,normalizeSavedFiles,verifiedBytes} from '../src/transfer.mjs';
import {seal} from '../server/google.mjs';

const cfg={client_secret:'fictional-test-only'};
const now=Date.parse('2027-01-01T14:00:00Z');
const sample=(name='Z06-01.hpt',raw='sample calibration',kind='source')=>({name,kind,data:Buffer.from(raw).toString('base64')});
function fixture(){
  const row={id:'test-id',baseFile:true,status:'confirmed',log:[],files:[]};
  const data=new Map();
  const db={query:async(sql,[id,visit,payload])=>{
    if(sql.startsWith('INSERT')){data.set(id,{visit,payload});return {}}
    const entry=data.get(id);
    return {rows:entry?.visit===visit?[entry]:[]};
  }};
  const add=(input,customer=true)=>storeFile(db,row,input,cfg,customer,now);
  const download=file=>getFile(db,row,{file},cfg);
  return {row,db,data,add,download};
}
test('3 MiB fits the shop envelope including filename, digest and action',()=>{
  const input=sample('x'.repeat(91)+'.m1arch',Buffer.alloc(maxBytes,1));
  const result=fileDetails(input);
  assert.equal(result.size,maxBytes);
  const payload=JSON.stringify({...input,sha256:result.sha256,action:'upload',id:'x'.repeat(36),version:123});
  assert.ok(payload.length<4300000);
  assert.throws(()=>fileDetails(sample('test.hpt',Buffer.alloc(maxBytes+1))),e=>e.status===413);
  for(const bad of ['','A','YWJj\n','AB=='])assert.throws(()=>fileDetails({...input,data:bad}));
});
test('reject dangerous names and active content while keeping binary tuner packages and numeric logs',()=>{
  for(const name of ['COM1.hpt','prn.cal','aux .test.bin','a.exe.bin','x.url .map','run.vbs.csv',
    'abc\u202e.bin','x/abc.log','a..bin','a.hpt:zone','a.exe','a\n.csv','a.HTA.copy.hpt']){
    assert.ok(fileIssue({name,size:123},'log'));
    assert.throws(()=>fileDetails(sample(name,'sample','log')));
  }
  for(const content of ['MZ','\x7fELF','\uFEFF <script>','  <!DOCTYPE html>','#!/bin/sh','[InternetShortcut]',Buffer.from([0xcf,0xfa,0xed,0xfe])])
    assert.throws(()=>fileDetails(sample('Sample-Cal.bin',content)),/program/);
  for(const text of [' \t','log\0','RPM,MAP\n700,=1+1','A,"@SUM(1,2)"','one; +SUM(1;2)'])
    assert.throws(()=>fileDetails(sample('log.csv',text,'log')));
  for(const input of [
    sample('Test 1.3 (1).HPT',[0,128,255,12,54,0]),sample('MoTeC.m1pkg','PK\x03\x04\x00'),
    sample('sample.map','<?xml version="1.0"?><calibration/>'),sample('log.hpl',[0,255,128],'log'),
    sample('sample.csv','time,MAP,spark\r\n2,+20,-15.5','log'),
    sample('UTF16.csv',Buffer.from('\uFEFFRPM,MAP\n900,34','utf16le'),'log')
  ])assert.ok(fileDetails(input).size);
  assert.ok(!acceptFiles('source').includes('.csv'));
  assert.ok(acceptFiles('log').includes('.csv'));
});
test('duplicate retry is rejected before saving, and identical bytes on a different visit are independent',async()=>{
  const {row,data,add}=fixture();
  const source=sample();
  await assert.rejects(add({...source,sha256:'bad'}),/changed/);
  assert.equal((await add(source)).event,'receive');
  await assert.rejects(add({...source,name:'renamed.hpt'}),e=>e.status===409&&/already saved/.test(e.message));
  assert.equal(row.files.length,1);
  assert.equal(data.size,1);
  assert.equal(row.log.length,1);
  const other=fixture();
  other.row.id='second-visit';
  assert.equal((await other.add(source)).event,'receive');
  assert.equal((await add({...source,kind:'shop'},false)).event,'deliver');
});
test('the server tracks upload roles, calibration-only milestones and per-side quotas',async()=>{
  const {row,add}=fixture();
  for(const kind of ['shop','shop-source','shop-log'])await assert.rejects(add(sample('a.hpt','example',kind)),e=>e.status===403);
  await assert.rejects(add(sample('a.hpt','example','unknown')));
  await assert.rejects(add(sample('log.csv','a,b','source')),/calibration file/);
  await assert.rejects(add(sample('test.bin','example','shop'),false),/source/);
  for(let i=0;i<perSide-1;i++)await add(sample('log-'+i+'.csv','rpm,pressure\n900,'+i,'log'));
  assert.ok(!row.received);
  await assert.rejects(add(sample('last.csv','extra','log')),/reserved/);
  assert.equal((await add(sample())).event,'receive');
  await assert.rejects(add(sample()),/limit/);
  for(let i=0;i<perSide-1;i++)await add(sample('trace.csv','RPM\n1000'+i,'shop-log'),false);
  assert.ok(!row.delivered);
  await assert.rejects(add(sample('last.csv','last','shop-log'),false),/reserved/);
  await assert.rejects(add(sample('x.log','not a tune','shop'),false),/calibration file/);
  assert.equal((await add(sample('startup.hpt','demo startup','shop'),false)).event,'deliver');
  assert.ok(row.delivered);
  assert.equal(row.files.filter(f=>f.shop).length,perSide);
  row.status='completed';
  await assert.rejects(add(sample('last.hpt','closed','shop'),false),/closed/);
});
test('leave room for an emailed sample and its delivery even when there are many supporting files',async()=>{
  const {row,add}=fixture();
  for(let i=0;i<perSide-2;i++)await add(sample('trace.csv','RPM\n'+i,'shop-log'),false);
  await assert.rejects(add(sample('extra.csv','extra','shop-log'),false),/last two/);
  assert.equal((await add(sample('OE.hpt','owner received','shop-source'),false)).event,'receive');
  assert.equal((await add(sample('startup.hpt','startup','shop'),false)).event,'deliver');
  assert.equal(row.source,'OE.hpt');assert.equal(row.delivered,true);
});
test('unbacked simulation flags and support files never count as startup calibration transfers',async()=>{
  const {row,add}=fixture();
  const normal={ready:true,baseFile:false};
  assert.equal(normalizeSavedFiles(normal),normal);
  Object.assign(row,{source:'Attach a sample file',received:true,delivered:true,ready:true});
  const view=publicVisit(row);
  assert.ok(!view.received&&!view.delivered&&!view.ready);
  await assert.rejects(add(sample('startup.hpt','sample','shop'),false),/source/);
  await add(sample('log.hpt','support','log'));
  await add(sample('extra.bin','more','shop-log'),false);
  assert.ok(!row.received&&!row.delivered&&!row.ready);
  await add(sample());assert.ok(row.received&&!row.delivered&&!row.ready);
  const legacy={...row,ready:true,delivered:true,files:[
    {id:'old',name:'startup.hpt',size:15,shop:true},
    {id:'oe',name:row.source,size:20,shop:false}
  ]};
  assert.ok(publicVisit(legacy).ready);
  assert.ok(!publicVisit({...legacy,source:'different.hpt'}).delivered);
  assert.ok(!publicVisit({...legacy,files:[{...legacy.files[0],name:'log.csv'},legacy.files[1]]}).delivered);
});
test('a download must match its appointment, file identity, stored name, size and digest',async()=>{
  const {row,add,data,download}=fixture();
  const bytes=Buffer.from('synthetic data');
  await add({...sample('Test 2.bin',bytes),sha256:await checksum(bytes)});
  const meta=publicVisit(row).files[0];
  const payload=await download(meta.id);
  assert.deepEqual(Buffer.from(await verifiedBytes(meta,payload)),bytes);
  for(const change of [{id:'other'},{data:sample('b.bin','synthetic dAta').data},{sha256:'bad'},{name:'unsafe.cmd'}])
    await assert.rejects(verifiedBytes(meta,{...payload,...change}));
  await assert.rejects(download('other'),e=>e.status===404);
  const original={...meta};
  for(const change of [{name:'new.hpt'},{size:2},{sha256:'wrong'},{kind:'shop'},{at:1}]){
    Object.assign(row.files[0],change);
    await assert.rejects(download(meta.id),/verified/);
    Object.assign(row.files[0],original);
  }
  data.get(meta.id).payload='invalid';
  await assert.rejects(download(meta.id),/verified/);
});
test('existing encrypted samples still download after verification',async()=>{
  const {row,data,download}=fixture();
  const input=sample();
  const old={id:'old',name:input.name,shop:false,at:now,size:Buffer.from(input.data,'base64').length};
  row.files.push(old);
  data.set(old.id,{visit:row.id,payload:seal(input.data,'files:'+row.id+':'+old.id+':'+cfg.client_secret)});
  assert.equal(Buffer.from(await verifiedBytes(old,await download(old.id))).toString('base64'),input.data);
  old.name='unsafe.exe.bin';
  await assert.rejects(download(old.id),/verified/);
});
