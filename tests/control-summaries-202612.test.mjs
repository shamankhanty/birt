import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = name => JSON.parse(readFileSync(new URL("../app/" + name, import.meta.url), "utf8"));
test("И38.13 summary reconciles without inventing resource details", () => {
  const d=read("vitrina-control-summary-20261221.json");
  assert.equal(d.date,"21.12.2026");
  assert.equal(d.organizations.length,105);
  assert.equal(new Set(d.organizations.map(o=>o.code)).size,105);
  for(const key of ["target","done","left"]) assert.equal(d.organizations.reduce((n,o)=>n+o[key],0),d.totals[key]);
  assert.deepEqual([d.totals.target,d.totals.done,d.totals.left],[5330,2801,2529]);
  for(const o of d.organizations) assert.equal(o.target,o.done+o.left);
});
test("ФРМО source summary and detailed flags remain separate", () => {
  const d=read("frmr-sp-audit-20261215.json");
  assert.equal(d.sourceCut,"15.12.2026");
  assert.equal(d.summary.reduce((n,o)=>n+(o.current??0),0),1919);
  assert.equal(d.summary.reduce((n,o)=>n+(o.previous??0),0),1922);
  assert.equal(new Set(d.records.map(r=>r.mo)).size,d.detailOrganizationCount);
  const codes=new Set(d.summary.map(o=>o.id));
  assert.ok(d.records.every(r=>codes.has(r.mo)));
});
