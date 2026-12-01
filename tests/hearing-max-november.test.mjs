import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const data = JSON.parse(fs.readFileSync(new URL('../app/max-hearing-november-202611.json', import.meta.url), 'utf8'));
const page = fs.readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');

test('November MAX monthly counts are source-backed and limited to resolved MO OIDs', () => {
  assert.equal(data.date, '30.11.2026');
  assert.equal(data.period, '01.11–30.11.2026');
  assert.equal(Object.keys(data.organizations).length, 85);
  assert.equal(Object.values(data.organizations).reduce((sum, row) => sum + row.tmk, 0), 8957);
  assert.equal(Object.values(data.organizations).reduce((sum, row) => sum + row.eln, 0), 2612);
  assert.equal(data.organizations['1.2.643.5.1.13.13.12.2.16.1148'].tmk, 1);
  assert.equal(Object.values(data.organizations).some((row) => Object.values(row).includes('ГАУЗ \"Городская поликлиника №7\"')), false);
  assert.equal(data.coverage.unresolvedRows, 9);
});

test('hearing MAX additions are supplementary and do not affect queue priority', () => {
  assert.match(page, /"tmkMaxNov", maxHearingNovember\.metrics\.tmk/);
  assert.match(page, /"elnMaxNov", maxHearingNovember\.metrics\.eln/);
  assert.match(page, /affectsPriority: false/);
  assert.match(page, /МАХ · оперативные данные ноября \(справочно\)/);
});
