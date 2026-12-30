import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (path) => JSON.parse(fs.readFileSync(path, "utf8"));

test("December MAX source Dec 28 reconciles against Dec 25", () => {
  const { operational: source } = read("app/max-semd40-current.json");
  const operational = read("app/operational-mo.json");
  assert.match(source.date, /^\d{2}\.12\.2026$/u);
  assert.match(source.previousDate, /^\d{2}\.12\.2026$/u);
  assert.equal(source.period, "01.12–" + source.date);
  for (const [service,id,plan] of [["tmk","tmkMaxCount",16000],["eln","elnMaxCount",9000]]) {
    const m=source.metrics[service], current=operational[id];
    assert.equal(m.sourceRows.reduce((n,r)=>n+r.count,0),m.sourceTotal);
    assert.equal(m.rows.reduce((n,r)=>n+(r.fact??0),0),m.plannedMoFact);
    assert.equal(m.republicPlan,plan);
    assert.equal(current.date,source.date);
    assert.equal(current.previousDate,source.previousDate);
    assert.equal(current.rows.reduce((n,r)=>n+(r.count??0),0),m.sourceTotal);
    assert.equal(current.rows.reduce((n,r)=>n+(r.previous??0),0),m.previousSourceTotal);
  }
});
