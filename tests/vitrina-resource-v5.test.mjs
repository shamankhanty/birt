import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {sourcePass,resourceStatus,countVitrinaResources,sumVitrinaCounts,vitrinaRate} from "../lib/vitrina-resource-v5.js";
const report=JSON.parse(readFileSync("app/vitrina-resource-report.json","utf8"));
const details=JSON.parse(readFileSync("app/vitrina-resource-details.json","utf8"));
const keys=["branch","department","specialty","mode","role","spType","federalPermission"];
const rows=details.rows.map(r=>({code:r[0],...Object.fromEntries(keys.map((k,i)=>[k,details.dictionaries[k][r[i+1]]])),id:r[8],mask:r[9]}));
const cmp=(expected,actual,label)=>{for(const [k,v] of Object.entries(actual))assert.equal(expected[k],v,label+" "+k);};
test("exact v5 Excel predicate for every Q/R/S/T/U combination",()=>{
 for(let m=0;m<32;m++){
  const q=Number(Boolean(m&4)),r=Number(Boolean(m&2)),s=Number(Boolean(m&1)),u=Number(Boolean(m&16));
  assert.equal(sourcePass(m),q*r*s>=u);
  assert.equal(resourceStatus(m),!u?"outside":q*r*s===1?"pass":"fail");
 }
 assert.equal(vitrinaRate(0,0),null);assert.equal(vitrinaRate(0,2),0);
});
test("03 December source, 7479 unique resources, 137 MO, exact cached flags",()=>{
 assert.equal(report.date,"03.12.2026");assert.equal(report.version,5);assert.equal(details.version,5);
 assert.equal(report.sha256,details.sha256);assert.equal(report.recoveredRows,1);
 assert.equal(rows.length,7479);assert.equal(new Set(rows.map(r=>r.id)).size,7479);
 assert.equal(report.organizations.length,137);assert.equal(report.organizations.filter(o=>o.government==="Да").length,111);
 for(const r of rows){assert.ok(Number.isInteger(r.mask)&&r.mask>=0&&r.mask<32);assert.ok(keys.every(k=>typeof r[k]==="string"));if(!(r.mask&8))assert.equal(r.mask&2,0);}
 assert.ok(rows.some(r=>r.id===204714&&r.code==="6751"&&resourceStatus(r.mask)==="fail"));
 cmp({yes:3282,no:4197,controlledYes:2421,controlled:6618,outside:861,mode:3849,position:1816,federal:2581,specialty:1816,specialtyAll:2050},countVitrinaResources(rows),"region");
 const state=report.organizations.filter(o=>o.government==="Да");
 cmp({yes:3189,no:3845,controlledYes:2372,controlled:6217,outside:817,mode:3518,position:1743,federal:2481,specialty:1743,specialtyAll:1975},sumVitrinaCounts(state),"state");
 assert.equal(rows.filter(r=>sourcePass(r.mask)!==((r.mask&7)===7)).length,653);
});
test("Every organization, specialty, branch reconciles independently; no missing treated as 100%",()=>{
 const codes=new Set(report.organizations.map(o=>o.code));
 assert.equal(codes.size,report.organizations.length);
 assert.ok(rows.every(r=>codes.has(r.code)));
 for(const o of report.organizations){
  const rs=rows.filter(r=>r.code===o.code);cmp(o,countVitrinaResources(rs),o.code);
  cmp(o,sumVitrinaCounts(o.specialties),o.code+" specialties");
  assert.equal(o.controlled,o.controlledYes+o.no);
  assert.equal(o.yes,o.controlledYes+o.outside);
  for(const s of o.specialties){
   const sr=rs.filter(r=>r.specialty===s.name);cmp(s,countVitrinaResources(sr),o.code+" "+s.name);
   cmp(s,sumVitrinaCounts(s.branches),o.code+" branches");
   for(const b of s.branches)cmp(b,countVitrinaResources(sr.filter(r=>r.branch===b.name)),o.code+" "+b.name);
  }
  if(!rs.length)assert.equal(vitrinaRate(o.controlledYes,o.controlled),null);
 }
 cmp(sumVitrinaCounts(report.organizations),countVitrinaResources(rows),"all");
});
test("Previous v4 snapshot is unchanged and excluded from v5 calculations",()=>{
 const old=JSON.parse(readFileSync("app/vitrina-archive-20261130-report.json","utf8"));
 assert.equal(old.date,"30.11.2026");assert.equal(old.version,4);
 assert.equal(old.organizations.reduce((n,o)=>n+o.yes+o.no,0),8043);
 const oldDetails=JSON.parse(readFileSync("archive/vitrina/2026-11-30/details.json","utf8"));
 assert.equal(oldDetails.sha256,old.sha256);assert.equal(oldDetails.rows.length,8043);
});
