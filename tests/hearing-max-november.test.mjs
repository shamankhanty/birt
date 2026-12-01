import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const data = JSON.parse(fs.readFileSync(new URL('../app/max-hearing-november-202611.json', import.meta.url), 'utf8'));
const page = fs.readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');

test('November MAX cumulative and monthly facts are source-backed and limited to resolved MO OIDs', () => {
  assert.equal(data.date, '30.11.2026');
  assert.equal(data.period, '01.01–30.11.2026');
  assert.equal(data.monthlyPeriod, '01.11–30.11.2026');
  assert.equal(data.coverage.plannedOrganizations, 85);
  assert.equal(data.coverage.audit.tmk.cumulativeSourceTotal, 55218);
  assert.equal(data.coverage.audit.eln.cumulativeSourceTotal, 18017);
  assert.equal(data.coverage.audit.tmk.monthlySourceTotal, 8999);
  assert.equal(data.coverage.audit.eln.monthlySourceTotal, 2612);
  const gdb1 = data.organizations['1.2.643.5.1.13.13.12.2.16.1148'];
  assert.deepEqual([gdb1.tmk, gdb1.eln, gdb1.tmkNovember, gdb1.elnNovember], [821, 271, 1, 13]);
  assert.equal(data.coverage.audit.tmk.monthlyOidRows, 85);
  assert.equal(Object.values(data.organizations).some((row) => Object.values(row).includes('ГАУЗ "Городская поликлиника №7"')), false);
});

test('hearing MAX facts use approved cumulative targets and affect operational queue priority', () => {
  assert.match(page, /id: "tmkMaxCount", name: maxHearingNovember\.metrics\.tmk/);
  assert.match(page, /id: "elnMaxCount", name: maxHearingNovember\.metrics\.eln/);
  assert.match(page, /affectsPriority: hasFact && applicable && isOperationalHearingMetric\(id\) && plan !== null/);
  assert.match(page, /maxHearingPlan\(maxTargets, id, oid, maxHearingNovember\.date, maxHearingNovember\.period\)/);
  assert.match(page, /previous: null/);
  assert.match(page, /octoberMonthlyRaw from "\.\/monthly-2026-10\.json"/);
});
