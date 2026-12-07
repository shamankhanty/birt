import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (path) => JSON.parse(fs.readFileSync(path, "utf8"));

test("December MAX source through Dec 7 reconciles both metrics against Dec 4", () => {
  const source = read("app/max-semd40-current.json");
  const operational = read("app/operational-mo.json");

  assert.equal(source.month, "2026-12");
  assert.equal(source.operational.date, "07.12.2026");
  assert.equal(source.operational.period, "01.12–07.12.2026");
  assert.equal(source.operational.previousDate, "04.12.2026");
  assert.equal(source.operational.previousPeriod, "01.12–04.12.2026");

  for (const [id, key, total, plan, planned] of [
    ["tmk", "tmkMaxCount", 2480, 16000, 2422],
    ["eln", "elnMaxCount", 731, 9000, 716],
  ]) {
    const metric = source.operational.metrics[id];
    const current = operational[key];

    assert.equal(metric.sourceTotal, total);
    assert.equal(metric.republicPlan, plan);
    assert.equal(metric.plannedMoFact, planned);
    assert.equal(metric.rows.reduce((sum, row) => sum + (row.fact ?? 0), 0), planned);
    assert.equal(metric.rows.filter((row) => row.fact === null).length, 6);
    assert.equal(new Set(metric.rows.map((row) => row.oid)).size, metric.rows.length);

    assert.equal(current.date, "07.12.2026");
    assert.equal(current.period, "01.12–07.12.2026");
    assert.equal(current.previousDate, "04.12.2026");
    assert.equal(current.rows.reduce((sum, row) => sum + (row.count ?? 0), 0), total);
    assert.equal(operational[key].periodKind, "operational");
  }
});
