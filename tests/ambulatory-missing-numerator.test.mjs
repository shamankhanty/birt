import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
test('Zelenodolsk dispensary is in source coverage without an invented numerator',()=>{
 const dataset=read('app/mo-data.json').ambulatoryCase;
 const oid='1.2.643.5.1.13.13.12.2.16.9258';
 const row=dataset.rows.find(r=>r.oid===oid);
 const detail=read('app/mo-detail-oids.json').ambulatoryCase[oid];
 assert.equal(row.fact,null);assert.equal(row.count,null);
 assert.equal(detail.volume,457);assert.equal(detail.registered,null);
 const c=dataset.sourceCoverage;
 assert.equal(c.sourceDenominatorIncludingMissing,c.confirmedDenominator+457);
 assert.equal(c.confirmedDenominator,dataset.denominator);
 assert.equal(c.confirmedNumerator,dataset.numerator);
 assert.ok(c.missingNumeratorOids.includes(oid));
});
