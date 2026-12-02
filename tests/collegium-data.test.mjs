import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const data=JSON.parse(fs.readFileSync(new URL("../app/federal-control.json",import.meta.url),"utf8"));

test("collegium slice contains every source indicator",()=>{
  assert.equal(data.collegium.length,28);
  assert.equal(new Set(data.collegium.map(row=>row.id)).size,28);
  assert.equal(data.collegium[0].id,"1.1");
  assert.equal(data.collegium.at(-1).id,"1.25");
});

test("updated collegium facts and periods are preserved",()=>{
  const byId=new Map(data.collegium.map(row=>[row.id,row]));
  assert.equal(byId.get("1.4").federal,"4 118 · 86%");
  assert.equal(byId.get("1.4").regionalFact,"3 496 из 4 732 · 73,88%");
  assert.equal(byId.get("1.14").federal,"451 · 98%");
  assert.equal(byId.get("1.14").regionalFact,"100%");
  assert.equal(byId.get("1.14").regionalPeriod,"январь–ноябрь 2026");
  assert.equal(byId.get("1.17").regionalFact,"100%");
  assert.equal(byId.get("1.23").regionalFact,"100%");
  assert.equal(byId.get("1.20").federal,"120 · 93%");
  assert.equal(byId.get("1.20").regionalFact,"97%");
  assert.equal(byId.get("1.24").federal,"97% · федеральный срез январь–октябрь 2026");
  assert.equal(byId.get("1.24").regionalFact,"97%");
  assert.equal(byId.get("1.24").regionalPeriod,"январь–октябрь 2026");
});

test("invalid regional 200 percent plan does not replace the federal plan",()=>{
  const row=data.collegium.find(item=>item.id==="1.25");
  assert.equal(row.plan,"20%");
  assert.match(row.sourceNote,/200%/u);
});

test("30 November regional update keeps private MO denominator and confirmed plan distinct",()=>{
  const row=data.collegium.find(item=>item.id==="1.25");
  assert.equal(row.regionalFact,"218 из 1 660 · 13,13%");
  assert.equal(row.regionalPeriod,"на 19.11.2026");
  assert.equal(row.plan,"20%");
  assert.equal(row.federal,"11%");
  assert.match(row.sourceNote,/340 ЧМО/u);
  assert.match(row.sourceNote,/122/u);
  assert.match(row.sourceNote,/20,48%/u);
  assert.equal((218/1660*100).toFixed(2),"13.13");
});

test("AI regional imaging percentages are reported through September without synthetic components",()=>{
  const expected={"41":"3,91%","42":"4,96%","43":"8,70%"};
  for(const [id,fact] of Object.entries(expected)){
    const row=data.agreement.find(item=>item.id===id);
    assert.equal(row.regionalFact,fact);
    assert.equal(row.regionalPeriod,"январь–сентябрь 2026");
    assert.match(row.plan,id==="41"?/^50%$/u:/^25%/u);
    assert.match(row.sourceNote,/числитель и знаменатель за новый период не представлены/u);
  }
});
