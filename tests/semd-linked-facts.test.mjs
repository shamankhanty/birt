import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createSemdLinkedFacts } from '../lib/semd-linked-facts.js';
const load = name => JSON.parse(readFileSync(new URL('../app/'+name+'.json',import.meta.url),'utf8'));
const report=load('semd-summary'), frloz=load('frloz-types'), remd=load('test-remd-six-types'), frllo=load('frllo-october-2026'), contract=load('contract-semd-monitoring'), control=load('federal-control');
const build=(r=report,t=remd)=>createSemdLinkedFacts(r,frloz,t,frllo,contract,control);
test('latest SEMD snapshot: exact counts and separate status',()=>{
 const a=build();
 assert.equal(a.frlozRegistered,24);
 assert.equal(a.frlozMissing,0);
 assert.match(a.patches['6'].regionalFact,/24 из 35/);
 assert.equal(a.patches['6'].regionalManualStatus,'reference');
 assert.equal(a.patches['7'],undefined);
 assert.match(a.patches['8'].regionalFact,/0 из 5/);
 assert.equal(a.patches['8'].regionalPeriod,'январь–октябрь 2026');
 for(const [id,n] of [['11',4652],['12',6],['13',0],['14',1],['15',3829],['37',2660],['38',17619],['39.1',1519623],['39.2',29185]]) {
   assert.equal(a.references['federal:agreement:'+id][0].count,n,id);
   assert.notEqual(a.patches[id].regionalManualStatus,'achieved',id);
 }
 assert.equal(a.patches['13'].regionalManualStatus,'notAchieved');
 assert.equal(a.references['federal:agreement:39'].length,2);
 assert.equal(a.references.semd228.length,3);
 assert.equal(a.references.hospital.length,2);
 assert.equal(a.references.death.length,4);
 assert.equal(a.references['federal:agreement:11'][0].count,4652);
 assert.equal(a.patches['11'].semdEvidence.current,3522);
});
test('new snapshot refreshes linked facts, missing data never becomes zero',()=>{
 const r=structuredClone(report), name=contract.items[0].semdName;
 r.items.find(x=>x.name===name).count=5000;
 assert.equal(build(r).references['federal:agreement:11'][0].count,5000);
 r.items=r.items.filter(x=>x.name!==name);
 assert.equal(build(r).references['federal:agreement:11'][0].count,null);
 assert.equal(build(r).patches['11'].regionalManualStatus,'reference');
});
test('production is not test; six unique OIDs and per-kind threshold required',()=>{
 const t={...remd,source:'test report',period:'2026',environment:'production',types:remd.types.map(x=>({...x,count:100}))};
 assert.equal(build(report,t).patches['7'],undefined);
 t.environment='test';
 assert.equal(build(report,t).patches['7'].regionalManualStatus,'achieved');
 t.types[0].count=99; t.types[1].count=101;
 assert.equal(build(report,t).patches['7'].regionalManualStatus,'notAchieved');
 t.types[0].oid=t.types[1].oid;
 assert.equal(build(report,t).patches['7'],undefined);
});

test('November archive and December operational report are distinct snapshots',()=>{
 const nov=load('semd-summary-2026-11');
 assert.equal(nov.period,'01.01.2026–30.11.2026');
 assert.equal(nov.formed,'30.11.2026 08:45');
 assert.equal(nov.total,94450148);
 const a=build(nov), b=build();
 assert.equal(a.frlozRegistered,24);
 assert.equal(a.references['federal:agreement:11'][0].count,4584);
 assert.equal(a.references['federal:agreement:15'][0].count,3820);
 assert.equal(a.references['federal:agreement:37'][0].count,2653);
 assert.equal(a.references['federal:agreement:38'][0].count,17529);
 assert.equal(a.references['federal:agreement:39.1'][0].count,1513796);
 assert.equal(a.references['federal:agreement:39.2'][0].count,29026);
 assert.notEqual(a.period,b.period);
});
