import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {findVitrinaQualityIssues} from "../lib/vitrina-quality.js";

test("resource dashboard presents source status without personnel data",()=>{
  const view=readFileSync("app/vitrina-dashboard.tsx","utf8");
  const data=readFileSync("app/vitrina-resource-report.json","utf8");
  assert.match(view,/Соответствуют/);
  assert.match(view,/Не соответствуют/);
  assert.match(view,/Нет данных/);
  assert.match(view,/Фамилии сотрудников, персонализированные кабинеты и даты увольнения не публикуются/);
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
