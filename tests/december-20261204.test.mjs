import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (path) => JSON.parse(fs.readFileSync(path, "utf8"));

test("December MAX source Dec 14 reconciles both metrics against Dec 12", () => {
  const source = read("app/max-semd40-current.json");
  const operational = read("app/operational-mo.json");

  assert.equal(source.month, "2026-12");
  assert.equal(source.operational.date, "14.12.2026");
  assert.equal(source.operational.period, "01.12–14.12.2026");
  assert.equal(source.operational.previousDate, "12.12.2026");
  assert.equal(source.operational.previousPeriod, "01.12–12.12.2026");
  assert.match(source.operational.source, /14\.12\. \u0432 13-35/u);
  assert.deepEqual(source.operational.totals, {
    slotsCreated: 121628,
    slotsBooked: 17618,
    tmk: 10973,
    eln: 4406,
    elnAll: 53984,
    elnAllSummary: 54375,
  });
  assert.equal(source.operational.sourceWarnings[0].difference, 4);
  assert.equal(source.operational.sourceWarnings[0].organization, 'ООО "Красноключинский центр семейной медицины"');
  assert.equal(source.operational.sourceWarnings[1].difference, 391);
  assert.equal(source.operational.sourceWarnings[1].additionalOrganizationCount, 12);
  assert.equal(source.operational.sourceWarnings[1].additionalOrganizations.reduce((sum, row) => sum + row.count, 0), 391);

  for (const [id, key, total, plan, planned] of [
    ["tmk", "tmkMaxCount", 10973, 16000, 10966],
    ["eln", "elnMaxCount", 4406, 9000, 4400],
  ]) {
    const metric = source.operational.metrics[id];
    const current = operational[key];

    assert.equal(metric.sourceTotal, total);
    const bins = metric.rows.filter(r => r.fact !== null).reduce((s, r) => {const p = r.fact / r.plan * 100; s[p === 0 ? 0 : p < 10 ? 1 : p < 30 ? 2 : p < 50 ? 3 : p <= 100 ? 4 : 5]++; return s;}, [0,0,0,0,0,0]);
    assert.deepEqual(bins, id === "tmk" ? [0,2,10,11,39,21] : [0,3,28,21,24,7]);
    assert.equal(metric.previousSourceTotal, id === "tmk" ? 10024 : 3819);
    assert.equal(current.rows.reduce((sum, row) => sum + (row.previous ?? 0), 0), metric.previousSourceTotal);
    assert.equal(metric.republicPlan, plan);
    assert.equal(metric.plannedMoFact, planned);
    assert.equal(metric.rows.reduce((sum, row) => sum + (row.fact ?? 0), 0), planned);
    assert.equal(metric.rows.filter((row) => row.fact === null).length, 2);
    assert.equal(new Set(metric.rows.map((row) => row.oid)).size, metric.rows.length);

    const dgp6 = metric.rows.find((row) => row.oid.endsWith(".1066"));
    assert.equal(dgp6.fact, id === "tmk" ? 103 : 45);
    assert.equal(dgp6.previous, id === "tmk" ? 102 : 35);

    const spassk = metric.rows.find((row) => row.oid.endsWith(".18650"));
    assert.equal(spassk.name, "Спасская ЦРБ");
    assert.equal(spassk.fact, id === "tmk" ? 18 : 5);

    const gdb1 = metric.rows.find((row) => row.oid.endsWith(".1148"));
    assert.equal(gdb1.fact, id === "tmk" ? 40 : 5);
    assert.equal(gdb1.previous, id === "tmk" ? 38 : 5);

    assert.equal(current.date, "14.12.2026");
    assert.equal(current.period, "01.12–14.12.2026");
    assert.equal(current.previousDate, "12.12.2026");
    assert.equal(current.rows.reduce((sum, row) => sum + (row.count ?? 0), 0), total);
    assert.equal(operational[key].periodKind, "operational");
  }
});
