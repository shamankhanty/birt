import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
const source = page.slice(page.indexOf('function federalInContract('), page.indexOf('type FederalPlanZone ='));
const js = ts.transpileModule(source, {compilerOptions: {target:ts.ScriptTarget.ES2022}}).outputText;
const {federalWorkStatus, federalWorkMatches} = new Function(js + '\nreturn {federalWorkStatus, federalWorkMatches};')();
const data = JSON.parse(readFileSync(new URL('../app/federal-control.json', import.meta.url), 'utf8'));
const row = id => data.agreement.find(x => x.id === id);

test('explicit contract scope, partial FRLOZ, and missing evidence are different', () => {
  assert.equal(federalWorkStatus(row('5'),'other',true),'contract');
  assert.equal(federalWorkStatus(row('6'),'lag',true),'partial');
  assert.equal(federalWorkStatus(row('9'),'other',true),'execute');
  assert.equal(federalWorkStatus(row('40'),'achieved',true),'done');
  assert.ok(federalWorkMatches(row('6'),'lag',true,'В контракте'));
  assert.ok(federalWorkMatches(row('6'),'lag',true,'К исполнению'));
  assert.ok(!federalWorkMatches(row('5'),'other',true,'К исполнению'));
  assert.ok(!federalWorkMatches(row('6'),'lag',true,'except-contract'));
});
test('collegium never exposes contract statuses or contract filters', () => {
  for (const r of [...data.collegium,row('6')]) {
    assert.equal(federalWorkStatus(r,'lag',false),'execute');
    assert.equal(federalWorkStatus(r,'achieved',false),'done');
    assert.ok(!federalWorkMatches(r,'lag',false,'В контракте'));
    assert.ok(!federalWorkMatches(r,'lag',false,'except-contract'));
  }
  assert.equal(federalWorkStatus(data.collegium[0],'reference',false),'reference');
});
