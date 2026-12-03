import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { applySourcePeriodAudit, hasAuditedCertificateSnapshot, novemberPeriodAudit, stationaryPeriodAudit } from '../lib/source-period-audit.js';

const current=JSON.parse(readFileSync(new URL('../app/mo-data.json',import.meta.url),'utf8'));
test('contaminated November-labelled records keep their components but receive the actual operational period',()=>{
 const original=structuredClone(current);
 const updated=applySourcePeriodAudit(current);
 for(const id of ['birth','death']){
  const a=novemberPeriodAudit[id];
  assert.equal(hasAuditedCertificateSnapshot(id,current[id]),true);
  assert.equal(updated[id].date,'02.12.2026');
  assert.equal(updated[id].period,a.period);
  assert.equal(updated[id].numerator,current[id].numerator);
  assert.equal(updated[id].denominator,current[id].denominator);
  assert.deepEqual(updated[id].rows,current[id].rows);
  assert.equal(a.originalDenominator-a.denominator,a.excludedRecords);
 }
 assert.equal(updated.tvspStationary.period,'январь–декабрь 2026');
 assert.equal(updated.tvspStationary.note,stationaryPeriodAudit.note);
 assert.deepEqual(current,original);
});
test('a later corrected source is not overridden by a one-time audit',()=>{
 const corrected={...current,birth:{...current.birth,numerator:29326,denominator:29353}};
 assert.equal(hasAuditedCertificateSnapshot('birth',corrected.birth),false);
 assert.deepEqual(applySourcePeriodAudit(corrected).birth,corrected.birth);
});
