import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildIndicatorMenuGroups } from '../lib/federal-navigation.js';

const read = path => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const control = read('app/federal-control.json');
const registry = read('config/indicator-registry.json').indicators;
const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');
const metricIds = Object.keys({
  ...read('app/mo-data.json'),
  ...read('app/operational-mo.json'),
  ...read('app/organization-status.json'),
  ...read('app/physician-metrics.json').datasets,
  visitMax: {},
});
const groups = buildIndicatorMenuGroups(control, metricIds);

test('all 78 indicator cards are assigned exactly once to the agreed seven groups', () => {
  assert.deepEqual(groups.map(group => [group.id, group.items.length]), [
    ['agreement-regular', 12],
    ['agreement-periodic', 20],
    ['contract', 9],
    ['max', 3],
    ['collegium-regular', 17],
    ['collegium-periodic', 11],
    ['reference', 6],
  ]);
  const items = groups.flatMap(group => group.items);
  assert.equal(items.length, 78);
  assert.equal(new Set(items.map(item => item.sourceKey)).size, 78);
  assert.equal(new Set(items.map(item => item.target)).size, 78);
});

test('regional weekly error count stays separate from federal agreement indicator 29', () => {
  const items = groups.flatMap(group => group.items);
  const regionalErrors = items.find(item => item.sourceKey === 'regional:errors');
  const federalErrorShare = items.find(item => item.sourceKey === 'agreement:29');
  assert.equal(regionalErrors.target, 'errors');
  assert.equal(federalErrorShare.target, 'federal:agreement:29');
  assert.equal(groups.find(group => group.id === 'reference').items.includes(regionalErrors), true);
  assert.equal(groups.find(group => group.id === 'agreement-periodic').items.includes(federalErrorShare), true);
  assert.match(registry.errors.name, /Количество ошибок/u);
  assert.match(federalErrorShare.row.name, /Доля ошибок/u);
});

test('contract group uses the approved agreement numbers', () => {
  assert.deepEqual(
    groups.find(group => group.id === 'contract').items.map(item => item.row.id),
    ['5', '6', '8', '11', '12', '13', '14', '21', '23'],
  );
});

test('sidebar has global search, collapsible groups, status sorting and untruncated labels', () => {
  assert.match(page, /new Set\(\["agreement-regular"\]\)/u);
  assert.match(page, /normalizedMetricQuery/u);
  assert.match(page, /aria-expanded=\{expanded\}/u);
  assert.match(page, /menuToneRank/u);
  assert.match(page, /noData/u);
  assert.doesNotMatch(styles, /\.sideMetricButton span\{[^}]*-webkit-line-clamp/u);
  for (const item of groups.flatMap(group => group.items)) {
    assert.doesNotMatch(item.shortName, /…|\.\.\./u, item.sourceKey);
  }
});

test('compact menu contains only indicator names and single factual values, without duplicate group counts', () => {
  const block = page.slice(page.indexOf('className="sideMetricList"'), page.indexOf('<p className="sideLabel">РАЗДЕЛЫ</p>'));
  assert.doesNotMatch(block, /<b>\{group\.items\.length\}<\/b>/u);
  assert.doesNotMatch(block, /<SemdVisibleFacts/u);
  assert.match(block, /<span>\{item\.shortName\}<\/span>\s*<b>\{indicatorMenuValue\(item\)\}<\/b>/u);
  assert.match(styles, /\.sidebar\.matrixWorkspace \.sideMetricGroupToggle\{/u);
  assert.match(styles, /\.sidebar\.matrixWorkspace \.sideMetricGroup\{[^}]*flex:0 0 auto/u);
});
