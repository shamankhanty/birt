import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {findVitrinaQualityIssues} from "../lib/vitrina-quality.js";

test("resource dashboard presents source status and authorized source fields",()=>{
  const view=readFileSync("app/vitrina-dashboard.tsx","utf8");
  const data=readFileSync("app/vitrina-resource-report.json","utf8");
  assert.match(view,/Соответствуют/);
  assert.match(view,/Не соответствуют/);
  assert.match(view,/Нет данных/);
  assert.match(view,/ФИО \/ должность/);
  assert.match(view,/Дата увольнения \(из источника\)/);
  assert.match(view,/r.position,r.cabinet,r.dismissal/);
  assert.doesNotMatch(data,/"(?:person|doctor|employee|resourceId|cabinet)"\s*:/);
  assert.doesNotMatch(data,/"position"\s*:\s*"/);
  const detail=JSON.parse(readFileSync("app/vitrina-resource-details.json","utf8"));
  assert.deepEqual(Object.keys(detail.dictionaries).sort(),["branch","department","mode","specialty"]);
});
test("unverified data are flagged for review, missing fields confirmed",()=>{
  const issues=findVitrinaQualityIssues({id:"oid",name:"ГАУЗ ГП № 1",now:2,rows:[
    {name:"Поликлиника",address:""},
    {name:"Поликлиника № 2",address:", Республика Татарстан, Казань, ул. Ленина, 1"},
  ]});
  assert.ok(issues.some(issue=>issue.level==="confirmed"));
  assert.ok(issues.some(issue=>issue.level==="review"));
  assert.equal(issues.filter(issue=>issue.level==="confirmed" && issue.field==="Адрес подразделения").length,1);
});

test("Restored fields reconcile one-to-one with v4 resource IDs and preserve source blanks",()=>{
 const details=JSON.parse(readFileSync("app/vitrina-resource-details.json","utf8"));
 const fields=JSON.parse(readFileSync("app/vitrina-resource-fields.json","utf8"));
 assert.equal(fields.sha256,details.sha256);
 assert.equal(fields.rows.length,8043);
 const ids=new Set(fields.rows.map(r=>String(r[0])));
 assert.equal(ids.size,8043);
 for(const r of details.rows)assert.ok(ids.has(String(r[5])));
 let checksum=2166136261;
 for(const r of fields.rows){
  assert.equal(r.length,4);
  assert.ok(r.slice(1).every(v=>typeof v==="string"));
  const line=JSON.stringify(r)+"\n";
  for(let i=0;i<line.length;i++)checksum=Math.imul(checksum^line.charCodeAt(i),16777619)>>>0;
 }
 assert.equal(checksum,fields.fnv32);
 assert.equal(checksum,2304902813);
 assert.deepEqual([1,2,3].map(i=>fields.rows.filter(r=>r[i]).length),[6038,2005,71]);
});
