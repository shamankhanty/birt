import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { activeMaxPlanMetric } from '../lib/max-active-control.js';
const read = (p) => JSON.parse(fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const targets = read('config/max-targets-2026.json');
const views = read('app/max-appointment-plan.json');
const evidence = read('docs/max-appointment-plan-20261103.json');
const page = fs.readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
test('approved appointment plans stay intact and December uses the verified RMIAC source and active MO perimeter', () => {
  assert.deepEqual(targets.republic.visit, {'2026-09':514000,'2026-10':561000,'2026-11':608000,'2026-12':654000});
  assert.equal(Object.keys(targets.organizationPlans).length,85);
  for (const [month, total] of Object.entries(evidence.organizationPlanSums)) {
    assert.equal(Object.values(targets.organizationPlans).reduce((sum, mo) => sum + mo.visit[month], 0), total);
  }
  assert.deepEqual(targets.organizationPlans['1.2.643.5.1.13.13.12.2.16.1153'].visit, {'2026-09':4814,'2026-10':5254,'2026-11':5694,'2026-12':6125});
  for (const month of targets.months) assert.ok(Object.values(targets.organizationPlans).every(row => Number.isInteger(row.visit[month]) && row.visit[month]>0));
  for (const [slice,month,previous,plan] of [
    [views.cumulative,'2026-10',null,561000],
    [views.october,'2026-10','2026-09',54500],
    [views.november,'2026-11','2026-10',54500],
  ]) {
    const metric=slice;
    assert.equal(metric.republicPlan,plan);
    assert.equal(metric.plannedMoFact,null);
    assert.equal(metric.sourceTotal,null);
    assert.equal(metric.rows.length,85);
    for(const row of metric.rows) {
      const target=targets.organizationPlans[row.oid];
      assert.ok(target);
      assert.equal(row.plan,target.visit[month]-(previous ? target.visit[previous] : 0));
      assert.equal(row.fact,null);
      assert.equal(row.previous,null);
    }
  }
  const d=views.december;
  assert.equal(d.date,"23.12.2026");
  assert.equal(d.period,"01.12–23.12.2026");
  assert.equal(d.sourceTotal,21938);
  assert.equal(d.plannedMoFact,21094);
  assert.equal(d.republicPlan,54500);
  assert.equal(d.factStatus,"organization_detail");
  assert.equal(d.rows.length,85);
  assert.equal(d.sourceRows.length,137);
  assert.equal(new Set(d.sourceRows.map(row=>row.oid)).size,137);
  assert.equal(d.sourceRows.reduce((s,row)=>s+row.fact,0),d.sourceTotal);
  const byOid=new Map(d.sourceRows.map(row=>[row.oid,row.fact]));
  for(const row of d.rows) {
    assert.equal(row.fact,byOid.get(row.oid)??null);
    assert.ok(row.previous === null || Number.isInteger(row.previous));
  }
  assert.equal(d.previousNonComparable.sourceTotal,35419);
  assert.equal(d.previousSourceTotal,17494);
  assert.equal(d.previousPlannedMoFact,16740);
  assert.equal(d.rows.reduce((sum,row) => sum + (row.previous ?? 0), 0),16740);
  assert.equal(d.previousDate,"22.12.2026");
  const current=activeMaxPlanMetric(d,d.date);
  assert.equal(current.rows.length,83);
  assert.equal(current.archivedCount,2);
  assert.equal(current.archivedPlan,1109);
  assert.deepEqual(current.plannedCoverage,{matched:82,missing:1});
  assert.equal(current.plannedMoFact,21094);
  assert.equal(current.sourceTotal,21938);
  assert.equal(current.sourceTotal-current.plannedMoFact,844);
  assert.equal(current.rows.filter(row=>row.fact===0).length,0);
  assert.ok(!current.rows.some(row=>/\.(1107|1146)$/.test(row.oid)));
  assert.equal(current.rows.find(row=>row.oid.endsWith(".1108")).fact,723);
  assert.equal(current.rows.find(row=>row.oid.endsWith(".18650")).fact,null);
  assert.equal(d.sourceTotal-d.previousSourceTotal,4444);
  assert.equal(current.plannedMoFact-current.previousPlannedMoFact,4354);
  const totals=read('app/max-appointment-totals.json');
  assert.equal(totals.period,d.period);
  assert.equal(totals.sourceTotal,1502692);
  assert.equal(totals.sourceRowCount,139);
  assert.equal(Object.values(totals.totals).reduce((a,b)=>a+b,0),1502413);
  assert.equal(totals.totals['1.2.643.5.1.13.13.12.2.16.15115'],undefined);
  assert.match(page,/matrixMetric === "visitMax" \? maxIndicatorMetricData\.sourceTotal/u);
  assert.ok(page.includes("maxAppointmentPlanRaw.december.period"));
});
