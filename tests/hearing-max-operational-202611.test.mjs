import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const json = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));

test("November MAX source updates operational data and hearing priority without changing October rating", async () => {
  const hearing = await json("../app/max-hearing-november-202611.json");
  const monthly = await json("../app/max-semd40-20261130.json");
  const page = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const gdb1 = hearing.organizations["1.2.643.5.1.13.13.12.2.16.1148"];

  assert.equal(hearing.date, "30.11.2026");
  assert.equal(hearing.coverage.plannedOrganizations, 85);
  assert.equal(hearing.coverage.audit.tmk.cumulativeSourceTotal, 55218);
  assert.equal(hearing.coverage.audit.eln.cumulativeSourceTotal, 18017);
  assert.equal(hearing.coverage.audit.tmk.monthlySourceTotal, 8999);
  assert.equal(hearing.coverage.audit.eln.monthlySourceTotal, 2612);
  assert.deepEqual([gdb1.tmk, gdb1.eln, gdb1.tmkNovember, gdb1.elnNovember], [821, 271, 1, 13]);

  assert.equal(monthly.operational.date, "30.11.2026");
  assert.equal(monthly.operational.metrics.tmk.sourceTotal, 8999);
  assert.equal(monthly.operational.metrics.eln.sourceTotal, 2612);
  assert.equal(monthly.operational.metrics.tmk.rows.length, 85);
  assert.equal(monthly.operational.metrics.eln.rows.length, 85);
  assert.equal(monthly.operational.metrics.tmk.plannedCoverage.missing, 4);
  assert.equal(monthly.operational.metrics.eln.plannedCoverage.missing, 4);
  assert.match(page, /max-semd40-20261130\.json/);
  assert.match(page, /affectsPriority: hasFact && applicable && isOperationalHearingMetric\(id\) && plan !== null/);
  assert.match(page, /previous: null/);
  assert.match(page, /maxHearingPlan\(maxTargets, id, oid, maxHearingNovember\.date, maxHearingNovember\.period\)/);
  assert.doesNotMatch(JSON.stringify(monthly.sourceAudit), /М\.Ш\.Уразаевой|Курашов/);

  assert.match(page, /octoberMonthlyRaw from "\.\/monthly-2026-10\.json"/);
});
