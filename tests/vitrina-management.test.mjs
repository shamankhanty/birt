import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {matchVitrinaOrganizations,summarizeVitrinaIssues,scheduleIdentity} from "../lib/vitrina-management.js";
import {findVitrinaQualityIssues} from "../lib/vitrina-quality.js";
const view=readFileSync("app/vitrina-dashboard.tsx","utf8");
test("Vitrina uses the resource report and opens an MO drill-down",()=>{
  assert.match(view,/vitrina-resource-report\.json/);
  assert.match(view,/open\(o\.code\)/);
  assert.match(view,/Подразделения и филиалы/);
  assert.match(view,/Государственные/);
});
test("Vitrina labels the indicator as resource configuration rather than slot availability",()=>{
  assert.match(view,/настройки ресурсов записи/);
  assert.match(view,/не измеряет свободные слоты/);
  assert.doesNotMatch(view,/vitrina-snapshots\.json/);
});
test("Organization association requires exact normalized name and locality, refuses ambiguity",()=>{
  const row={id:"v",name:'ГАУЗ "Городская поликлиника № 10" г.Казани',now:1,rows:[{address:"г. Казань, ул. Ленина"}]};
  const kazan={oid:"k",name:'ГАУЗ "ГП №10"',city:"Казань"};
  const chelny={oid:"c",name:'ГАУЗ "ГП №10"',city:"Набережные Челны"};
  assert.deepEqual(matchVitrinaOrganizations([row],[kazan,chelny]),[{id:"v",oid:"k"}]);
  assert.equal(matchVitrinaOrganizations([row],[chelny])[0].oid,null);
  assert.equal(matchVitrinaOrganizations([row,{...row,id:"v2"}],[kazan])[0].oid,null);
  assert.equal(matchVitrinaOrganizations([{...row,now:0}],[kazan])[0].oid,null);
});
test("Grouping of observed causes preserves absence and distinguishes punctuation",()=>{
  const rows=[{name:"Поликлиника",address:", Казань"},{name:"Кабинет 2",address:""}];
  const issues=findVitrinaQualityIssues({id:"v",name:"ГАУЗ",now:2,rows});
  assert.deepEqual(summarizeVitrinaIssues(rows,issues),{leadingComma:1,names:1,empty:1,other:0});
  assert.equal(scheduleIdentity('ГАУЗ "РСП"'),scheduleIdentity("ГАУЗ РСП"));
});

test("Vitrina has specialty drill-down and expandable methodology panel",()=>{
  assert.match(view,/onSelect\(s\.name\)/);
  assert.match(view,/help&&<Help kind=\{help\}/);
});
test("Vitrina only reads the new resources, without legacy comparisons or incident imports",()=>{
assert.doesNotMatch(view,/vitrina-snapshots\.json|incident38-dashboard|Инцидент 38|org\.incident/);
assert.match(view,/Архив не участвует в актуальном расчёте/);
assert.match(view,/динамика с 03\.12 несопоставима/);
assert.match(view,/Q × R × S ≥ U/);
});
