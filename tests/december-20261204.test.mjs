import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (path) => JSON.parse(fs.readFileSync(path, "utf8"));

test("December MAX source Dec 16 reconciles both metrics against Dec 15 07:42", () => {
  const source = read("app/max-semd40-current.json");
  const operational = read("app/operational-mo.json");

  assert.equal(source.month, "2026-12");
  assert.equal(source.operational.date, "16.12.2026");
  assert.equal(source.operational.period, "01.12–16.12.2026");
  assert.equal(source.operational.previousDate, "15.12.2026");
  assert.equal(source.operational.previousPeriod, "01.12–15.12.2026");
  assert.match(source.operational.source, /7-45/u);
  assert.deepEqual(source.operational.totals, {
    slotsCreated: 149087,
    slotsBooked: 21550,
    tmk: 14669,
    eln: 6344,
    elnAll: 63031,
    elnAllSummary: 64184,
  });
  assert.equal(source.operational.sourceWarnings.length, 1);
  assert.equal(source.operational.sourceWarnings[0].difference, 1153);
  assert.equal(source.operational.sourceWarnings[0].additionalOrganizationCount, 13);
  assert.equal(source.operational.sourceWarnings[0].additionalOrganizations.reduce((sum, row) => sum + row.count, 0), 1153);

  for (const [id, key, total, plan, planned] of [
    ["tmk", "tmkMaxCount", 14669, 16000, 14662],
    ["eln", "elnMaxCount", 6344, 9000, 6338],
  ]) {
    const metric = source.operational.metrics[id];
    const current = operational[key];

    assert.equal(metric.sourceTotal, total);
    const bins = metric.rows.filter(r => r.fact !== null).reduce((s, r) => {const p = r.fact / r.plan * 100; s[p === 0 ? 0 : p < 10 ? 1 : p < 30 ? 2 : p < 50 ? 3 : p <= 100 ? 4 : 5]++; return s;}, [0,0,0,0,0,0]);
    assert.deepEqual(bins, id === "tmk" ? [0,0,4,11,33,35] : [0,0,11,18,36,18]);
    assert.equal(metric.previousSourceTotal, id === "tmk" ? 12517 : 5289);
    assert.equal(current.rows.reduce((sum, row) => sum + (row.previous ?? 0), 0), metric.previousSourceTotal);
    assert.equal(metric.republicPlan, plan);
    assert.equal(metric.plannedMoFact, planned);
    assert.equal(metric.rows.reduce((sum, row) => sum + (row.fact ?? 0), 0), planned);
    assert.equal(metric.rows.filter((row) => row.fact === null).length, 2);
    assert.equal(new Set(metric.rows.map((row) => row.oid)).size, metric.rows.length);

    const dgp6 = metric.rows.find((row) => row.oid.endsWith(".1066"));
    assert.equal(dgp6.fact, id === "tmk" ? 118 : 53);
    assert.equal(dgp6.previous, id === "tmk" ? 107 : 48);

    const spassk = metric.rows.find((row) => row.oid.endsWith(".18650"));
    assert.equal(spassk.name, "Спасская ЦРБ");
    assert.equal(spassk.fact, id === "tmk" ? 24 : 5);

    const gdb1 = metric.rows.find((row) => row.oid.endsWith(".1148"));
    assert.equal(gdb1.fact, id === "tmk" ? 155 : 49);
    assert.equal(gdb1.previous, id === "tmk" ? 100 : 28);

    assert.equal(current.date, "16.12.2026");
    assert.equal(current.period, "01.12–16.12.2026");
    assert.equal(current.previousDate, "15.12.2026");
    assert.equal(current.rows.reduce((sum, row) => sum + (row.count ?? 0), 0), total);
    assert.equal(operational[key].periodKind, "operational");
  }
});
