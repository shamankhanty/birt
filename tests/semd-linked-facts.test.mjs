import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createSemdLinkedFacts } from '../lib/semd-linked-facts.js';
const load = name => JSON.parse(readFileSync(new URL('../app/'+name+'.json',import.meta.url),'utf8'));
const report=load('semd-summary'), frloz=load('frloz-types'), remd=load('test-remd-six-types'), frllo=load('frllo-october-2026'), contract=load('contract-semd-monitoring'), control=load('federal-control');
const build=(r=report,t=remd)=>createSemdLinkedFacts(r,frloz,t,frllo,contract,control);
test('2 December historical SEMD snapshot: exact counts and separate status',()=>{
 const a=build(load('semd-summary-2026-12-02'));
 assert.equal(a.frlozRegistered,24);
 assert.equal(a.frlozMissing,0);
 assert.match(a.patches['6'].regionalFact,/24 из 35/);
 assert.equal(a.patches['6'].regionalManualStatus,'reference');
 assert.match(a.patches['7'].regionalFact,/50% подтверждено · 3 из 6 · без данных: 1/);
 assert.equal(a.patches['7'].regionalManualStatus,'notAchieved');
 assert.deepEqual(a.references['federal:agreement:7'].map(x=>x.count),[17619,null,1,1840,0,891996]);
 assert.match(a.patches['8'].regionalFact,/0 из 5/);
 assert.equal(a.patches['8'].regionalPeriod,'январь–октябрь 2026');
 for(const [id,n] of [['11',4652],['12',6],['13',0],['14',1],['15',3829],['37',2660],['38',17619],['39.1',1519623],['39.2',29185]]) {
   assert.equal(a.references['federal:agreement:'+id][0].count,n,id);
   assert.equal(a.patches[id].regionalManualStatus,['11','12','14','15','37'].includes(id)?'achieved':id==='13'?'notAchieved':'reference',id);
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
test('six production types: unique OIDs, per-kind threshold and unknown versus zero',()=>{
 const r=structuredClone(report);
 r.items=r.items.filter(x=>!remd.types.some(t=>t.name===x.name));
 r.items.push(...remd.types.map(x=>({name:x.name,count:100})));
 assert.equal(build(r).patches['7'].regionalManualStatus,'achieved');
 r.items.find(x=>x.name===remd.types[0].name).count=99;
 r.items.find(x=>x.name===remd.types[1].name).count=101;
 assert.equal(build(r).patches['7'].regionalManualStatus,'notAchieved');
 r.items=r.items.filter(x=>x.name!==remd.types[0].name);
 assert.equal(build(r).patches['7'].regionalManualStatus,'reference');
 assert.match(build(r).patches['7'].regionalFact,/без данных: 1/);
 const invalid=structuredClone(remd);invalid.types[0].oid=invalid.types[1].oid;
 assert.equal(build(r,invalid).patches['7'],undefined);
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

test('operational registration criterion preserves federal and period limitations',()=>{
 const a=build();
 for(const id of ['11','12','14','37','39']){
   assert.equal(a.patches[id].regionalManualStatus,'achieved',id);
   assert.equal(a.patches[id].regionalRegistrationOperational,true,id);
   assert.match(a.patches[id].sourceNote,/не федеральный зачёт/);
 }
 assert.equal(a.patches['38'].regionalManualStatus,'achieved');
 assert.equal(a.patches['38'].regionalRegistrationOperational,true);
 for(const id of ['39.1','39.2']) assert.equal(a.patches[id].regionalManualStatus,'reference',id);
 assert.match(a.patches['15'].sourceNote,/тестовом РЭМД за II полугодие/);
 assert.equal(a.patches['15'].regionalManualStatus,'achieved');
 assert.match(a.patches['15'].sourceNote,/регистрация в промышленном РЭМД принимается/);
 assert.match(a.patches['38'].sourceNote,/Общий объём выписок не подтверждает цель/);
 const r=structuredClone(report);
 const prescription=a.references['federal:agreement:39'][1].name;
 r.items.find(x=>x.name===prescription).count=0;
 assert.equal(build(r).patches['39'].regionalManualStatus,'notAchieved');
 r.items=r.items.filter(x=>x.name!==prescription);
 assert.equal(build(r).patches['39'].regionalManualStatus,'reference');
 const zero=structuredClone(report), name=contract.items.find(x=>x.agreementId==='14').semdName;
 zero.items.find(x=>x.name===name).count=0;
 assert.equal(build(zero).patches['14'].regionalManualStatus,'notAchieved');
});

test('FRLOZ operational snapshot includes both formats and preserves other report periods',()=>{
 const a=build();
 assert.equal(a.frlozRegistered,35);
 assert.equal(a.frlozMissing,0);
 assert.deepEqual(a.frlozRows.filter(x=>x.count===0).map(x=>x.oid).sort(),[]);
 assert.equal(a.frlozRows.find(x=>x.oid==='163').count,544749);
 assert.equal(a.frlozRows.find(x=>x.oid==='189').count,100797);
 assert.equal(a.patches['6'].regionalPeriod,'01.01.2026–27.12.2026');
 assert.equal(a.period,report.period);
});

test('approved FRLOZ decision survives runtime patches for the matching snapshot',()=>{
 const a=build();
 assert.equal(a.patches['6'].regionalManualStatus,'achieved');
 assert.equal(a.patches['6'].status,'Достигнут');
 assert.equal(a.patches['6'].regionalFact,'35 из 35 · 100%');
 assert.equal(build(load('semd-summary-2026-12-02')).patches['6'].regionalManualStatus,'reference');
});
