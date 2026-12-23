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

test("private organization plan remains 20 percent",()=>{
  const row=data.collegium.find(item=>item.id==="1.25");
  assert.equal(row.plan,"20%");
  assert.match(row.sourceNote,/340 ЧМО/u);
});

test("private MO operational fact keeps source verification caveat",()=>{
  const row=data.collegium.find(item=>item.id==="1.25");
  assert.equal(row.regionalFact,"432 из 1 660 · 26,02%");
  assert.equal(row.regionalPeriod,"оперативные данные на 23.12.2026");
  assert.equal(row.plan,"20%");
  assert.equal(row.federal,"11%");
  assert.match(row.sourceNote,/340 ЧМО/u);
  assert.match(row.sourceNote,/92/u);
  assert.match(row.sourceNote,/20,48%/u);
  assert.match(row.sourceNote,/не подтверждает это значение/u);
  assert.equal((432/1660*100).toFixed(2),"26.02");
});

test("AI regional imaging percentages reconcile to 1–15 December source components",()=>{
  const expected={"41":[2349,10124,"23,20%"],"42":[9197,108554,"8,47%"],"43":[1791,10237,"17,50%"]};
  for(const [id,[numerator,denominator,fact]] of Object.entries(expected)){
    const row=data.agreement.find(item=>item.id===id);
    assert.equal(row.regionalFact,fact);
    assert.equal(row.regionalPeriod,"01.12–15.12.2026");
    assert.match(row.plan,id==="41"?/^50%$/u:/^25%/u);
    assert.match(row.sourceNote,new RegExp(numerator.toLocaleString("ru-RU").replace(/\s/gu,"[\\s\\u00a0\\u202f]*"),"u"));
    assert.match(row.sourceNote,/Декабрь не закрыт/u);
    assert.equal((numerator/denominator*100).toFixed(2).replace(".",",")+"%",fact);
  }
});
