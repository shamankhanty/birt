import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {findVitrinaQualityIssues} from "../lib/vitrina-quality.js";

test("v5 resource dashboard distinguishes source and control status and provides field guidance",()=>{
 const view=readFileSync("app/vitrina-dashboard.tsx","utf8");
 for(const label of ["Соответствуют","Требуют исправления","Вне контроля","Нет данных","Методика","Как выполнить в МИС","Архив","Итог отчёта P","Доля U=1","Вид СП по ФРМР","Разрешения записи"])assert.ok(view.includes(label),label);
 assert.match(view,/resourceStatus\(r.mask\)/);
 assert.match(view,/sourcePass\(r.mask\)/);
 assert.match(view,/government,setGovernment\]=useState\("Да"\)/);
 assert.match(view,/archiveData\.organizations/);
 assert.doesNotMatch(view,/import resourceFields/);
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

test("v5 public data omit personal fields and preserve the original resource IDs",()=>{
 const d=JSON.parse(readFileSync("app/vitrina-resource-details.json","utf8"));
 const f=JSON.parse(readFileSync("app/vitrina-resource-fields.json","utf8"));
 assert.equal(d.sha256,f.sha256);assert.equal(d.version,5);assert.equal(f.version,5);assert.deepEqual(f.rows,[]);
 assert.deepEqual(Object.keys(d.dictionaries).sort(),["branch","department","federalPermission","mode","role","spType","specialty"]);
 assert.ok(d.rows.every(r=>r.length===10));assert.equal(new Set(d.rows.map(r=>r[8])).size,7479);
});
