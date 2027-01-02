import test from 'node:test';
import assert from 'node:assert/strict';
import {projectVisits,payment,canEditPO,actionLabel} from '../src/account-view.mjs';
import {sampleVisit} from '../src/customer-portal.mjs';

test('private visit lists preserve every appointment and prioritize upcoming deadlines',()=>{
  const first=sampleVisit('deposit');
  const pay={...first,id:'pay',holdUntil:first.holdUntil+5000};
  const alternate={...sampleVisit('offer'),id:'offer',start:first.start+5000,holdUntil:first.holdUntil};
  const complete={...sampleVisit('ready'),id:'done',status:'completed'};
  const closed={...sampleVisit('startup'),id:'cancelled',status:'cancelled',start:first.start-5000};
  const rows=[closed,alternate,pay,complete];
  const {current,tasks,past,all}=projectVisits(rows);
  assert.deepEqual(current,[pay,alternate]);
  assert.deepEqual(tasks,[alternate,pay]);
  assert.deepEqual(past,[complete,closed]);
  assert.equal(all.length,rows.length);
  assert.deepEqual(rows,[closed,alternate,pay,complete]);
  assert.equal(actionLabel(closed),'');
  assert.equal(actionLabel(sampleVisit('startup')),'Send base file');
  assert.equal(actionLabel(sampleVisit('pending')),'');
});

test('shop searches cover saved POs and actual file names, only active shop POs are editable',()=>{
  const personal=sampleVisit('build');
  const shop={...sampleVisit('billing'),files:[{name:'OE-log.csv'}]};
  for(const query of ['0042/A',' oe-LOG '])assert.deepEqual(projectVisits([personal,shop],query).all,[shop]);
  assert.equal(projectVisits([personal,shop],'Dodge Viper').all.length,2);
  assert.equal(canEditPO(personal),false);
  for(const status of ['pending','confirmed','approved','offered'])assert.equal(canEditPO({...shop,status}),true);
  for(const status of ['completed','declined','cancelled','expired'])assert.equal(canEditPO({...shop,status}),false);
});

test('billing summaries reflect saved totals, startup pricing and exceptions',()=>{
  const visit=sampleVisit('deposit');
  assert.equal(payment(visit),'$100 due');
  assert.equal(payment({...visit,baseFile:true}),'$250 due');
  assert.equal(payment({...visit,baseFile:true,status:'pending'}),'$250 after approval');
  assert.match(payment({...visit,baseFile:true,status:'confirmed',payment:'Paid'}),/\$250 paid/);
  assert.match(payment({...visit,baseFile:true,status:'cancelled',payment:'Refunded'}),/\$250 refunded/);
  assert.equal(payment({...visit,status:'cancelled'}),'No deposit paid');
  assert.equal(payment({...visit,status:'pending',consultation:true}),'No deposit');
  assert.match(payment({...sampleVisit('billing'),baseFile:true}),/No deposit/);
  assert.equal(payment({...sampleVisit('billing'),status:'pending',payment:null,baseFile:true}),'No tuning deposit');
});
