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

test('all 78 indicator cards are assigned exactly once to the agreed six groups', () => {
  assert.deepEqual(groups.map(group => [group.id, group.items.length]), [
    ['agreement-regular', 10],
    ['collegium', 28],
    ['max', 3],
    ['agreement-periodic', 12],
    ['contract', 19],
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
    ['1', '5', '6', '7', '8', '9', '11', '12', '13', '14', '15', '21', '23', '34', '35', '37', '38', '39', '40'],
  );
});

test('FAP and FP electronic record access belongs to the main agreement indicators', () => {
  assert.ok(groups.find(group => group.id === 'agreement-regular').items.some(item => item.sourceKey === 'agreement:36'));
});

test('collegium remains one group in source numbering order', () => {
  const collegium = groups.find(group => group.id === 'collegium');
  assert.equal(collegium.label, 'Коллегия');
  assert.deepEqual(collegium.items.map(item => item.row.id), control.collegium.filter(row => row.type !== 'Компонент').map(row => row.id));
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

test('compact menu contains indicator names and factual values, with dual values only for physician 500+, without duplicate group counts', () => {
  const block = page.slice(page.indexOf('className="sideMetricList"'), page.indexOf('<p className="sideLabel">РАЗДЕЛЫ</p>'));
  assert.doesNotMatch(block, /<b>\{group\.items\.length\}<\/b>/u);
  assert.doesNotMatch(block, /<SemdVisibleFacts/u);
  assert.match(block, /<span>\{item\.shortName\}<\/span>\s*<b(?:\s[^]*?)?>\{indicatorMenuValue\(item\)\}<\/b>/u);
  assert.match(styles, /\.sidebar\.matrixWorkspace \.sideMetricGroupToggle\{/u);
  assert.match(styles, /\.sidebar\.matrixWorkspace \.sideMetricGroup\{[^}]*flex:0 0 auto/u);
});


test('physician 500+ menu keeps the monthly value and adds the current operational percentage for real Collegium menu items', () => {
  const block = page.slice(page.indexOf('const indicatorMenuValue ='), page.indexOf('const toggleMetricGroup ='));
  const body = block.slice(block.indexOf('=> {') + 4, block.lastIndexOf('};'));
  const operational = read('app/physician-weekly-snapshot.json').summary;
  const format = (n, digits) => new Intl.NumberFormat('ru-RU', { maximumFractionDigits: digits }).format(n);
  const indicatorMenuValue = new Function(
    'item', 'assessFederalPlan', 'sidebarMetricValue', 'calculatedIndicatorById', 'physicianWeeklySnapshot', 'format', body
  );
  const items = groups.flatMap(group => group.items);
  const physicianItems = items.filter(item => item.target.startsWith('doctor500_'));
  assert.equal(physicianItems.length, 9);
  const getValue = (item, summary = operational) => indicatorMenuValue(
    item, () => ({ fact: '69,08%' }), () => '17%', { errors: { fact: 42 } }, { summary }, format
  );
  for (const item of physicianItems) {
    assert.equal(item.source, 'collegium');
    assert.ok(item.row);
    const current = operational[item.target];
    assert.ok(current && current.denominator > 0);
    assert.equal(getValue(item), '69,08% / ' + format(current.numerator / current.denominator * 100, 2) + '%', item.target);
    assert.equal(getValue(item, {}), '69,08% / —', item.target);
    assert.equal(getValue(item, { [item.target]: { numerator: 0, denominator: 0 } }), '69,08% / —');
    assert.equal(getValue(item, { [item.target]: { numerator: 0, denominator: 10 } }), '69,08% / 0%');
  }
  const pediatrician = physicianItems.find(item => item.target === 'doctor500_pediatrician');
  assert.equal(getValue(pediatrician), '69,08% / ' + format(operational.doctor500_pediatrician.numerator / operational.doctor500_pediatrician.denominator * 100, 2) + '%');
  for (const item of items.filter(item => !item.target.startsWith('doctor500_'))) {
    assert.equal(getValue(item), item.source !== 'regional' && item.row ? '69,08%' : item.target === 'errors' ? '42' : '17%', item.target);
  }
});
