import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (path) => JSON.parse(fs.readFileSync(path, "utf8"));

test("December MAX source through Dec 8 reconciles both metrics against Dec 7", () => {
  const source = read("app/max-semd40-current.json");
  const operational = read("app/operational-mo.json");

  assert.equal(source.month, "2026-12");
  assert.equal(source.operational.date, "08.12.2026");
  assert.equal(source.operational.period, "01.12–08.12.2026");
  assert.equal(source.operational.previousDate, "07.12.2026");
  assert.equal(source.operational.previousPeriod, "01.12–08.12.2026");

  for (const [id, key, total, plan, planned] of [
    ["tmk", "tmkMaxCount", 3460, 16000, 3457],
    ["eln", "elnMaxCount", 1085, 9000, 1083],
  ]) {
    const metric = source.operational.metrics[id];
    const current = operational[key];

    assert.equal(metric.sourceTotal, total);
    assert.equal(metric.republicPlan, plan);
    assert.equal(metric.plannedMoFact, planned);
    assert.equal(metric.rows.reduce((sum, row) => sum + (row.fact ?? 0), 0), planned);
    assert.equal(metric.rows.filter((row) => row.fact === null).length, 2);
    assert.equal(new Set(metric.rows.map((row) => row.oid)).size, metric.rows.length);

    const dgp6 = metric.rows.find((row) => row.oid.endsWith(".1066"));
    assert.equal(dgp6.fact, id === "tmk" ? 39 : 10);
    assert.equal(dgp6.previous, id === "tmk" ? 32 : 8);

    const spassk = metric.rows.find((row) => row.oid.endsWith(".18650"));
    assert.equal(spassk.name, "Спасская ЦРБ");
    assert.equal(spassk.fact, id === "tmk" ? 11 : 5);

    const gdb1 = metric.rows.find((row) => row.oid.endsWith(".1148"));
    assert.equal(gdb1.fact, id === "tmk" ? 2 : 1);
    assert.equal(gdb1.previous, 0);

    assert.equal(current.date, "08.12.2026");
    assert.equal(current.period, "01.12–08.12.2026");
    assert.equal(current.previousDate, "07.12.2026");
    assert.equal(current.rows.reduce((sum, row) => sum + (row.count ?? 0), 0), total);
    assert.equal(operational[key].periodKind, "operational");
  }
});
