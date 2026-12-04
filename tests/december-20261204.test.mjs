import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const read=p=>JSON.parse(fs.readFileSync(p,"utf8"));
test("December MAX source reconciles both metrics without November comparison",()=>{
 const s=read("app/max-semd40-current.json"), op=read("app/operational-mo.json");
 assert.equal(s.month,"2026-12");assert.equal(s.operational.previousDate,null);
 for(const [id,key,total,plan,planned] of [["tmk","tmkMaxCount",445,16000,435],["eln","elnMaxCount",148,9000,146]]){
  const m=s.operational.metrics[id];assert.equal(m.sourceTotal,total);assert.equal(m.republicPlan,plan);assert.equal(m.plannedMoFact,planned);
  assert.equal(m.rows.reduce((a,r)=>a+(r.fact??0),0),planned);assert.equal(m.rows.filter(r=>r.fact===null).length,5);
  assert.equal(new Set(m.rows.map(r=>r.oid)).size,m.rows.length);assert.equal(op[key].previousDate,null);assert.equal(op[key].period,"01.12–03.12.2026");
 }
});
