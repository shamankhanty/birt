import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const read = path => fs.readFileSync(new URL("../"+path,import.meta.url),"utf8");
const {snapshots}=JSON.parse(read("app/gis-oms-operational.json"));
const plan=JSON.parse(read("app/gis-oms-plan-2026.json"));
const fpByOid=JSON.parse(read("app/gis-oms-fpump-by-oid.json"));
test("federal plan is reconciled by OID without treating missing FPUMP as zero",()=>{
  const expected={included:104,identify:104,attachment:81,fpump100:104,pmsp:101,stationary:92,smp:42};
  assert.deepEqual(plan.plans,expected);
  assert.equal(new Set(plan.rows.map(r=>r.oid)).size,104);
  assert.deepEqual(new Set(plan.rows.map(r=>r.oid)),new Set(snapshots.at(-1).rows.map(r=>r.oid)));
  for(const [key,n] of Object.entries(expected))assert.equal(plan.rows.filter(r=>r.plan[key]).length,n,key);
  assert.equal(plan.rows.filter(r=>r.plan.attachment).length,snapshots.at(-1).officialFerzl.attachPlan);
  assert.equal(Object.keys(fpByOid).filter(oid=>plan.rows.some(r=>r.oid===oid)).length,70);
  assert.equal(plan.rows.filter(r=>!Object.hasOwn(fpByOid,r.oid)).length,34);
  for(const [key,field,expected] of [
    ["pmsp","ambRegistered",{active:54,zero:15,unknown:32}],
    ["stationary","stcRegistered",{active:22,zero:42,unknown:28}],
    ["smp","smpAccepted",{active:29,zero:6,unknown:7}],
  ]){
    const values=plan.rows.filter(r=>r.plan[key]).map(r=>fpByOid[r.oid]?.[field]??null);
    assert.deepEqual({active:values.filter(n=>n!==null&&n>0).length,zero:values.filter(n=>n===0).length,unknown:values.filter(n=>n===null).length},expected,key);
  }
});
test("TECH-002 snapshot reconciles MO applicability, counts and activity",()=>{
  for(const s of snapshots){
    const rows=s.rows;
    assert.equal(new Set(rows.map(r=>r.oid)).size,rows.length);
    assert.deepEqual(s.officialFerzl,{
      plan:rows.length,
      done:rows.filter(r=>(!r.identPlan||r.ident>0)&&(!r.attachPlan||r.attach>0)).length,
      identPlan:rows.filter(r=>r.identPlan).length,
      identFact:rows.filter(r=>r.identPlan&&r.ident>0).length,
      attachPlan:rows.filter(r=>r.attachPlan).length,
      attachFact:rows.filter(r=>r.attachPlan&&r.attach>0).length,
      active:rows.filter(r=>r.total>0).length,
      inactive:rows.filter(r=>r.total===0).length,
    });
    assert.ok(rows.every(r=>r.success<=r.total&&r.ident+r.attach<=r.success));
  }
  const s=snapshots.find(s=>s.period==="25.11–01.12.2026");
  assert.ok(s);
  assert.deepEqual(s.officialFerzl,{plan:104,done:4,identPlan:104,identFact:28,attachPlan:83,attachFact:0,active:28,inactive:76});
  assert.equal(s.rows.reduce((a,r)=>a+r.total,0),4442);
  assert.equal(s.rows.reduce((a,r)=>a+r.success,0),4360);
  assert.equal(s.errorRows.reduce((a,r)=>a+r.success,0),4328);
  assert.equal(s.errorRows.reduce((a,r)=>a+r.flk+r.e409+r.e500,0),67);
  assert.equal(s.fpump,null);
});
test("operational dashboard replaces independent menu entry and preserves deep links",()=>{
  const page=read("app/page.tsx"), card=read("app/gis-oms-operational.tsx");
  assert.doesNotMatch(page,/\["gisOms", "ГИС ОМС", "13"\]/);
  assert.doesNotMatch(page,/<span>13<\/span> ГИС ОМС/);
  assert.doesNotMatch(page,/src="\.\/gis-oms-2026-q3\.html"/);
  assert.match(page,/requestedTab === "gisOms" \? "matrix"/);
  assert.match(page,/requestedTab === "gisOms" \? "agreement:1"/);
  assert.match(page,/federalDetailKey === "federal:agreement:1" \? <GisOmsOperational/);
  assert.match(card,/Расхождение листов источника/);
  assert.match(card,/Комплексный факт: нет данных/);
  assert.match(card,/«—» не применимо, «н\/д» нет данных/);
  assert.match(card,/Комплексный факт: нет данных/);
  assert.match(card,/planByOid\.get\(x\.oid\)/);
  assert.match(card,/ФПУМП · что видно в оперативных данных/u);
  assert.match(card,/Смена периода ФЕРЗЛ выше не изменяет эти данные ФПУМП/u);
});
