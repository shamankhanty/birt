import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (path) => JSON.parse(fs.readFileSync(path, "utf8"));

test("December MAX source Dec 25 reconciles against Dec 23", () => {
  const { operational: source } = read("app/max-semd40-current.json");
  const operational = read("app/operational-mo.json");
  assert.equal(source.date, "25.12.2026");
  assert.equal(source.previousDate, "23.12.2026");
  assert.equal(source.period, "01.12–25.12.2026");
  assert.match(source.source, /25\.12.*7-45/u);
  assert.deepEqual(source.totals, {
    slotsCreated: 245344, slotsBooked: 36428, tmk: 22490, eln: 10609,
    elnAll: 102569, elnAllSummary: 104424,
  });
  assert.equal(source.sourceWarnings[0].difference, 1855);
  assert.equal(source.sourceWarnings[0].additionalOrganizations.reduce((n,r)=>n+r.count,0),1855);
  for (const [service,id,total,previous,planned,plan] of [
    ["tmk","tmkMaxCount",22490,22499,22463,16000],
    ["eln","elnMaxCount",10609,10611,10584,9000],
  ]) {
    const m=source.metrics[service], current=operational[id];
    assert.equal(m.sourceTotal,total);
    assert.equal(m.previousSourceTotal,previous);
    assert.equal(m.sourceRows.reduce((n,r)=>n+r.count,0),total);
    assert.equal(m.plannedMoFact,planned);
    assert.equal(m.rows.reduce((n,r)=>n+(r.fact??0),0),planned);
    assert.equal(m.republicPlan,plan);
    assert.equal(m.rows.filter(r=>r.fact===null).length,2);
    assert.equal(new Set(m.rows.map(r=>r.oid)).size,m.rows.length);
    assert.equal(current.date,source.date);
    assert.equal(current.previousDate,source.previousDate);
    assert.equal(current.rows.reduce((n,r)=>n+(r.count??0),0),total);
    assert.equal(current.rows.reduce((n,r)=>n+(r.previous??0),0),previous);
    const ncrmb=current.rows.find(r=>r.oid.endsWith(".1192"));
    assert.equal(ncrmb.fact,service==="tmk"?821:766);
    assert.equal(ncrmb.previous,service==="tmk"?830:773);
    assert.equal(m.rows.find(r=>r.oid.endsWith(".18650")).name,"Спасская ЦРБ");
  }
});
