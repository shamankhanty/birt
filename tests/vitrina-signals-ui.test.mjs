import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {findVitrinaQualityIssues} from "../lib/vitrina-quality.js";

test("v5 resource dashboard distinguishes source and control status and provides field guidance",()=>{
 const view=readFileSync("app/vitrina-dashboard.tsx","utf8");
 for(const label of ["Соответствуют","Требуют исправления","Вне контроля","Нет данных","Методика","Как выполнить в МИС","Архив","Соответствие по отчёту","Доля соответствующих, %","Вид СП по ФРМР","Разрешения записи"])assert.ok(view.includes(label),label);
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

test("All visible table headers explain the counts and avoid spreadsheet symbols",()=>{
 const view=readFileSync("app/vitrina-dashboard.tsx","utf8");
 const tableHeadings=[...view.matchAll(/<th(?: [^>]*)?>([^<]+)<\/th>/g)].map(m=>m[1]);
 for(const name of ["Подлежат контролю","Соответствуют","Требуют исправления","Вне контроля","Доля соответствующих, %","Настройка витрины","Привязка должности","Разрешение фед. записи","Должность в перечне","СП участвует в И38"])assert.ok(tableHeadings.includes(name),name);
 for(const name of ["Да","Нет","Вне","Контроль","Q","R","S","T","U","Доля U=1","Итог отчёта P"])assert.ok(!tableHeadings.includes(name),name);
 assert.match(view,/Доля соответствующих рассчитывается только среди ресурсов, подлежащих контролю/);
 assert.match(view,/checkLabel\(r.mask,k.bit\)/);
 const css=readFileSync("app/vitrina-dashboard.css","utf8");assert.match(css,/\.v5 \.v213-tablewrap th\{white-space:normal!important/);
});


test("Organization rating sorts all 12 columns in both directions with missing numeric values last",async()=>{
 const {compareVitrinaOrganizations:compare,emptyVitrinaCounts}=await import("../lib/vitrina-resource-v5.js");
 const row=(name,code,c)=>({name,code,...emptyVitrinaCounts(),...c});
 const a=row("А","1",{yes:4,no:6,controlled:8,controlledYes:2,outside:2,mode:3,position:4,federal:5,specialty:6});
 const b=row("Б","2",{yes:20,no:10,controlled:25,controlledYes:15,outside:5,mode:7,position:8,federal:9,specialty:10});
 const missing=row("В","3",{});
 const outside=row("Г","4",{yes:8,outside:8});
 const keys=["name","total","controlled","yes","no","outside","rate","reportRate","mode","position","federal","specialty"];
 for(const key of keys){
  assert.ok(compare(a,b,key,"asc")<0,key);
  assert.ok(compare(a,b,key,"desc")>0,key);
  if(key!=="name")for(const direction of ["asc","desc"])assert.ok(compare(missing,a,key,direction)>0,key);
 }
 for(const key of ["rate","mode","position","federal","specialty"])for(const direction of ["asc","desc"])assert.ok(compare(outside,a,key,direction)>0,key);
 assert.ok(compare(outside,a,"reportRate","desc")<0);
 const view=readFileSync("app/vitrina-dashboard.tsx","utf8");
 for(const key of keys)assert.ok(view.includes('key:"'+key+'"'),key);
 assert.match(view,/aria-sort=\{sort===k.key/);
 assert.match(view,/onClick=\{\(\)=>chooseSort\(k.key\)\}/);
 assert.match(view,/compareVitrinaOrganizations\(a,b,sort,direction\)/);
});


test("Rating colors distinguish genuine zero, partial and complete coverage, and no data",async()=>{
 const {vitrinaCoverageTone:coverage,vitrinaIssueTone:issue}=await import("../lib/vitrina-resource-v5.js");
 assert.equal(coverage(0,54),"critical");assert.equal(coverage(0,0),"neutral");
 assert.equal(coverage(1,108),"low");assert.equal(coverage(49,100),"low");
 assert.equal(coverage(50,100),"partial");assert.equal(coverage(99,100),"partial");
 assert.equal(coverage(100,100),"good");
 assert.equal(issue(0,54),"good");assert.equal(issue(0,0),"neutral");assert.equal(issue(1,54),"low");
 const view=readFileSync("app/vitrina-dashboard.tsx","utf8");
 assert.ok(view.includes("coverageClass(o.controlledYes,o.controlled)"));
 assert.ok(view.includes("issueClass(o.no,o.controlled)"));
 assert.ok(view.includes("issueClass(fieldCount(o,k.key),o.controlled)"));
 assert.ok(view.includes("coverageClass(o.yes,total(o))"));
 assert.ok(view.includes("v5-rating-legend"));
});
