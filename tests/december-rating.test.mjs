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
  if(r.complete)assert.ok(Number.isFinite(r.score)&&r.score>=0&&r.score<=100);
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
   assert.equal(m.period,'01.12–28.12.2026');
   if(m.status!=='available')continue;
   const target=plans[org.key][key];
   assert.equal(m.numerator,values.get(org.key));
   assert.equal(m.denominator,target['2026-12']-target['2026-11']);
  }
 }
});
