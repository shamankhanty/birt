import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildVitrinaQuality, findVitrinaQualityIssues, VITRINA_SOURCE_COVERAGE, sortVitrinaQualityRows } from "../lib/vitrina-quality.js";

test("Vitrina quality distinguishes observed absence from unverified naming and index warnings", () => {
  const org = {
    id: "test", name: "Тестовая МО", now: 3,
    rows: [
      { name: "Поликлиника", address: ", Татарстан Респ, г. Казань, ул. Ленина, д. 1" },
      { name: "Поликлиника № 2", address: "" },
      { name: "Стоматологическое отделение", address: "420000, Татарстан Респ, г. Казань, ул. Ленина, д. 1" }
    ]
  };
  const issues = findVitrinaQualityIssues(org);
  assert.equal(issues.length, 3);
  assert.equal(issues.filter(item => item.level === "confirmed").length, 1);
  assert.equal(issues.filter(item => item.level === "review").length, 2);
  assert.ok(issues.some(item => item.category === "Наименования" && item.level === "review"));
  assert.ok(issues.some(item => item.category === "Адреса" && item.level === "confirmed"));
  assert.equal(findVitrinaQualityIssues({ ...org, rows: [org.rows[2]] }).length, 0);
});

test("Vitrina quality does not claim to validate specialties, doctors, cabinets or slots", () => {
  for (const key of ["ФРМО / ФРМР", "Специальности", "Кабинеты", "Слоты"]) assert.match(VITRINA_SOURCE_COVERAGE[key], /Нет/);
  const src = readFileSync("app/vitrina-quality-dashboard.tsx", "utf8");
  assert.match(src, /Нет данных для проверки/);
  assert.match(src, /Не рассчитывается/);
  assert.doesNotMatch(src, /Демо-данные|demoData|Math\.random/);
});

test("Vitrina quality preserves source values and ties while sorting", () => {
  const orgs = [
    { id: "a", name: "Больница А", now: 1, rows: [{ name: "Поликлиника", address: "" }] },
    { id: "b", name: "Больница Б", now: 1, rows: [{ name: "Поликлиника № 2", address: "420000, Татарстан Респ, г. Казань, ул. Ленина, д. 1" }] },
  ];
  const original = structuredClone(orgs);
  const result = buildVitrinaQuality(orgs);
  assert.equal(result.organizations, 2);
  assert.equal(result.organizationsWithIssues, 1);
  assert.deepEqual(orgs, original);
  assert.deepEqual(sortVitrinaQualityRows(result.rows).map(row => row.id), ["a", "b"]);
});

test("Archived I38.13 v4 source totals reconcile at organization and specialty levels",()=>{
  const report=JSON.parse(readFileSync("app/vitrina-archive-20261130-report.json","utf8"));
  assert.equal(report.version,4);
  assert.equal(report.organizations.length,137);
  assert.equal(report.organizations.reduce((n,o)=>n+o.yes,0),2164);
  assert.equal(report.organizations.reduce((n,o)=>n+o.no,0),5879);
  assert.equal(report.organizations.filter(o=>o.government==="Да").length,111);
  assert.equal(report.organizations.filter(o=>o.government==="Да"&&o.yes+o.no>0).length,93);
  assert.equal(report.organizations.filter(o=>o.yes+o.no>0).length,109);
  for(const org of report.organizations){
    assert.equal(org.specialties.reduce((n,s)=>n+s.yes,0),org.yes,org.code);
    assert.equal(org.specialties.reduce((n,s)=>n+s.no,0),org.no,org.code);
    for(const specialty of org.specialties){
      assert.equal(specialty.branches.reduce((n,b)=>n+b.yes,0),specialty.yes);
      assert.equal(specialty.branches.reduce((n,b)=>n+b.no,0),specialty.no);
    }
  }
});
test("Archived version 4 detail rows reconcile exactly with report, unique IDs and source checksum",()=>{
 const report=JSON.parse(readFileSync("app/vitrina-archive-20261130-report.json","utf8"));
 const details=JSON.parse(readFileSync("archive/vitrina/2026-11-30/details.json","utf8"));
 assert.equal(report.sha256,details.sha256);
 assert.equal(details.version,4);
 assert.equal(details.rows.length,8043);
 assert.equal(new Set(details.rows.map(r=>r[5])).size,8043);
 assert.equal(details.dictionaries.specialty.length,19);
 const grouped=new Map();
 let checksum=2166136261;
 for(const r of details.rows){
  assert.equal(r.length,7);
  assert.ok(Number.isInteger(r[6])&&r[6]>=0&&r[6]<=7);
  assert.equal(Boolean(r[6]&4),details.dictionaries.mode[r[4]]==="Принимает по прикреплениям");
  for(const ch of r.join(",")+"\n")checksum=Math.imul(checksum^ch.charCodeAt(0),16777619)>>>0;
  if(!grouped.has(r[0]))grouped.set(r[0],[]);
  grouped.get(r[0]).push(r);
 }
 assert.equal(checksum,details.fnv32);
 assert.equal(checksum,1936502601);
 const stat=rs=>({yes:rs.filter(r=>r[6]===7).length,no:rs.filter(r=>r[6]!==7).length,mode:rs.filter(r=>!(r[6]&4)).length,position:rs.filter(r=>!(r[6]&2)).length,federal:rs.filter(r=>!(r[6]&1)).length});
 for(const o of report.organizations){
  const rs=grouped.get(o.code)||[];
  for(const [key,n] of Object.entries(stat(rs)))assert.equal(o[key],n,o.code+" "+key);
  for(const s of o.specialties){
   const sr=rs.filter(r=>details.dictionaries.specialty[r[3]]===s.name);
   for(const [key,n] of Object.entries(stat(sr)))assert.equal(s[key],n,o.code+" "+s.name+" "+key);
  }
  grouped.delete(o.code);
 }
 assert.equal(grouped.size,0);
 const gov=report.organizations.filter(o=>o.government==="Да");
 for(const [key,n] of Object.entries({yes:2146,no:5451,mode:4817,position:1957,federal:2954}))assert.equal(gov.reduce((a,o)=>a+o[key],0),n,key);
});
