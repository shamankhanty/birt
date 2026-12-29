import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const policy=read('config/december-rating-exclusions.json');
const rows=read('app/rating/december-2026.json').rows;
test('unconfirmed rows do not affect december score',()=>assert.ok(rows.every(o=>o.metrics.every(m=>m.status!=='missing'))));
test('specified organizations do not score MAX',()=>{
 for(const oid of policy.maxExcludedOids){
  const row=rows.find(o=>o.key===oid);assert.ok(row,oid);
  for(const m of row.metrics.filter(m=>['visitMax','tmkMaxCount','elnMaxCount'].includes(m.id))) assert.equal(m.status,'not_applicable');
 }
});
