import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const snapshot=JSON.parse(fs.readFileSync('app/rating/december-2026.json','utf8'));
test('December snapshot contains unique organizations and no comparative scores',()=>{
 assert.equal(snapshot.month,'2026-12');
 assert.equal(new Set(snapshot.rows.map(r=>r.key)).size,snapshot.rows.length);
 for(const r of snapshot.rows){
  assert.equal(Object.hasOwn(r,'previousScore'),false);
  assert.equal(r.place===null,!r.complete);
  if(r.complete)assert.ok(Number.isFinite(r.score)&&r.score>=0&&r.score<=100+snapshot.excellencePolicy.bonusPoints);
  else assert.equal(r.score,null);
 }
});
test('December metric components and missing data are explicit',()=>{
 for(const r of snapshot.rows)for(const m of r.metrics){
  if(m.status==='available'){
   assert.ok(Number.isFinite(m.numerator)&&m.denominator>0,r.key+' '+m.id);
   assert.ok(Math.abs(m.fact-100*m.numerator/m.denominator)<1e-6);
  }
  if(m.status==='missing')assert.ok(m.reason);
 }
});
test('December places are ordered within organization types',()=>{
 for(const type of new Set(snapshot.rows.map(r=>r.type))){
  const ranked=snapshot.rows.filter(r=>r.type===type&&r.place!==null).sort((a,b)=>a.place-b.place);
  for(let i=1;i<ranked.length;i++)assert.ok(ranked[i-1].score>=ranked[i].score-1e-9);
 }
});
test('MAX uses December activity and the December increment of the approved target',()=>{
 const plans=JSON.parse(fs.readFileSync('config/max-targets-2026.json','utf8')).organizationPlans;
 const source=JSON.parse(fs.readFileSync('app/max-semd40-current.json','utf8')).operational.metrics;
 for(const [id,key] of [['tmkMaxCount','tmk'],['elnMaxCount','eln']]){
  const values=new Map(source[key].sourceRows.map(r=>[r.oid,r.fact]));
  for(const org of snapshot.rows){
   const m=org.metrics.find(x=>x.id===id);
   assert.match(m.period,/^01\.12–\d{2}\.12\.2026$/);
   if(m.status!=='available')continue;
   const target=plans[org.key][key];
   if(m.period===JSON.parse(fs.readFileSync('app/max-semd40-current.json','utf8')).operational.period) assert.equal(m.numerator,values.get(org.key)); else assert.ok(m.numerator>=0);
   assert.equal(m.denominator,target['2026-12']-target['2026-11']);
  }
 }
});

import {calculateDecemberOrganization,decemberMetricFamily,resolveDecemberSmpOid,decemberSmpComponents} from '../lib/december-rating.js';
import {createMoRegistryRuntime} from '../lib/mo-registry.js';
const policy=JSON.parse(fs.readFileSync('config/december-rating-v2.json','utf8'));
const makeMetric=(id,block,fact,status='available')=>({id,block,family:decemberMetricFamily(id,block),plan:100,denominator:100,fact,status});
const calc=(...metrics)=>calculateDecemberOrganization({key:'test',metrics},policy);
test('December weights are 60/30/10, independent of September',()=>{
 assert.deepEqual(snapshot.policy.weights,{'agreement-regular':60,max:30,collegium:10});
 assert.equal(calc(makeMetric('semd228','agreement-regular',100),makeMetric('visitMax','max',50),makeMetric('tvspStationary','collegium',0)).score,75);
 const r=calc(makeMetric('semd228','agreement-regular',80),makeMetric('visitMax','max',null,'not_applicable'),makeMetric('tvspStationary','collegium',100));
 assert.ok(Math.abs(r.score-82.85714285714286)<1e-8);
 assert.ok(Math.abs(r.blocks['agreement-regular'].effectiveWeight-85.71428571428571)<1e-8);
 assert.equal(r.blocks.max,null);
});
test('MAX caps each indicator before averaging, and missing values prevent ranking',()=>{
 const r=calc(makeMetric('visitMax','max',200),makeMetric('tmkMaxCount','max',70),makeMetric('elnMaxCount','max',0));
 assert.ok(Math.abs(r.score-170/3)<1e-8);
 const partial=calc(makeMetric('semd228','agreement-regular',100),makeMetric('visitMax','max',null,'missing'));
 assert.equal(partial.score,null);assert.equal(partial.complete,false);assert.equal(partial.high,100);
});
test('Collegium preserves three family weights, regardless of number of specialties',()=>{
 const r=calc(makeMetric('tvspStationary','collegium',100),makeMetric('doctorsLevel3','collegium',60),makeMetric('doctor500_pediatrician','collegium',20),makeMetric('doctor500_therapist','collegium',20));
 assert.equal(r.score,70);
});
test('All December metrics belong to their actual selected menu groups',()=>{
 const catalog=JSON.parse(fs.readFileSync('app/rating/december-participation.json','utf8')).indicators;
 const byMetric=new Map(catalog.filter(i=>i.metric).map(i=>[i.metric,i.group]));
 for(const org of snapshot.rows){
  for(const metric of org.metrics)assert.equal(metric.block,byMetric.get(metric.id));
  const recalc=calculateDecemberOrganization(org,policy);
  assert.equal(recalc.score,org.baseScore);
  assert.equal(org.score,recalc.score===null?null:recalc.score+org.bonusPoints);
  assert.deepEqual(recalc.blocks,org.blocks);
 }
});
test('SMP restores precisely the eligible source rows with verified components; a branch never scores for RKB',()=>{
 const registry=JSON.parse(fs.readFileSync('app/mo-registry.json','utf8'));
 const source=JSON.parse(fs.readFileSync('app/mo-data.json','utf8')).smp;
 const runtime=createMoRegistryRuntime(registry);
 const eligible=new Map(source.rows.map(r=>[resolveDecemberSmpOid(runtime,r),decemberSmpComponents(r)]));
 const scored=snapshot.rows.flatMap(o=>o.metrics.filter(m=>m.id==='smp'&&m.status==='available').map(m=>[o.key,m]));
 assert.equal(scored.length,40);
 for(const [oid,m] of scored){
  const r=eligible.get(oid);
  assert.ok(r,oid);if(m.period===source.period){assert.equal(m.numerator,r.registered);assert.equal(m.denominator,r.volume);} else {assert.ok(m.numerator>=0);assert.ok(m.denominator>0);}
  assert.equal(m.plan,95);assert.ok(m.period);assert.equal(m.block,'agreement-regular');
 }
 const scoredKeys=new Set(scored.map(([oid])=>oid));
 assert.equal(scoredKeys.has('1.2.643.5.1.13.13.12.2.16.1094'),false);
 assert.equal(scoredKeys.has('1.2.643.5.1.13.13.12.2.16.1097'),true);
 for(const row of snapshot.rows)if(eligible.get(row.key) && snapshot.periods?.smp?.period===source.period)assert.ok(scoredKeys.has(row.key),row.key);
});
