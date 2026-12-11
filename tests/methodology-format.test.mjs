import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { methodologyBlocks, simpleFederalFormula } from '../lib/methodology-format.js';
import { verifiedFormula, verifiedPeriod, verifiedOidList, hideVerifiedFormula } from '../lib/methodology-verified.js';

const criteria = JSON.parse(readFileSync(new URL('../app/indicator-execution-criteria.json', import.meta.url), 'utf8'));
const norm = value => value.replace(/\s+/gu, ' ').trim();

test('readable formatting preserves all source words, numbers, order and punctuation', () => {
  for (const [page, value] of Object.entries(criteria.pages)) {
    const expected = norm(value.extract.replace(new RegExp('^' + page + ' '), ''));
    assert.equal(norm(methodologyBlocks(value.extract, page).join(' ')), expected, 'Page ' + page);
  }
  for (const [metric, page] of Object.entries(criteria.pageMap)) {
    assert.ok(methodologyBlocks(criteria.pages[page].extract, page).length, metric);
  }
});

test('online certificate formula retains numerator deadline and denominator exclusions', () => {
  const f = simpleFederalFormula(criteria.pages['63'].extract);
  assert.ok(f);
  assert.equal(f.result, 'Двып');
  assert.equal(f.numerator, 'Квып');
  assert.equal(f.denominator, 'Кзак');
  assert.match(f.numeratorText, /не менее 3 дней/);
  assert.match(f.denominatorText, /за исключением заказов, поступивших в регламентный срок отчетного периода/);
});

test('ambiguous and compound expressions are not guessed as simple fractions', () => {
  for (const page of ['9', '38', '40', '45', '60', '70']) {
    assert.equal(simpleFederalFormula(criteria.pages[page].extract), null, 'Page ' + page);
  }
  assert.equal(simpleFederalFormula('Дтест =\nКфакт\nКплан\n× 100'), null);
});

test('simple fractions retain exactly the extracted definition text apart from whitespace', () => {
  for (const [page, value] of Object.entries(criteria.pages)) {
    const f = simpleFederalFormula(value.extract);
    if (!f) continue;
    const source = norm(value.extract);
    for (const key of ['numeratorText', 'denominatorText']) {
      assert.ok(source.includes(f[key]), 'Page ' + page + ': ' + key);
    }
  }
});

test('method panel uses a single readable methodology without raw duplicate', () => {
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  assert.match(page, /<FederalMethodologyText extract=\{official\.extract\} page=\{pageNumber\}/);
  assert.match(page, /<FederalMethodologyFormula extract=\{official\.extract\} page=\{pageNumber\} related=\{isRelated\}/);
  assert.doesNotMatch(page, /Исходная текстовая выгрузка \(без изменений\)/);
  assert.doesNotMatch(page, /rendered\.push\(<FederalFraction/);
  assert.match(page, /Подробные условия расчёта/);
  assert.match(page, /<IndicatorExecutionRequirements metric=\{metric\} methodology=\{methodology\}/);
});

test('all pages with a federal method have a formula and explicitly verified period', () => {
  for (const [page, value] of Object.entries(criteria.pages)) {
    if (page === '48') {
      assert.match(value.extract, /в разработке/);
      assert.equal(verifiedPeriod(page), null);
      assert.equal(verifiedFormula(page), null);
      continue;
    }
    assert.ok(verifiedPeriod(page), 'Period: ' + page);
    assert.ok(verifiedFormula(page) || simpleFederalFormula(value.extract), 'Equation: ' + page);
  }
  assert.match(verifiedPeriod(63), /II полугодие/);
  assert.match(verifiedPeriod(70), /IV квартал/);
  assert.match(verifiedPeriod(43), /декабрь/);
  assert.match(verifiedPeriod(53), /01\.09\.2026/);
});
test('verified compound equations retain denominator and scaling', () => {
  assert.equal(verifiedFormula(44).factor, '10000');
  assert.equal(verifiedFormula(45).numerator, '∑ КФХ𝑛');
  assert.equal(verifiedFormula(45).denominator, '∑ КПХ𝑛');
  assert.equal(verifiedFormula(70).denominator, 'Кусп + Корг + Ктех');
  assert.match(verifiedFormula(40).lines[0], /и Крецепт2/);
  assert.match(verifiedFormula(40).lines[1], /или Крецепт2/);
});
test('verified OID tables use original visual pairings', () => {
  assert.deepEqual(verifiedOidList(63).map(row=>row[0]), ['220','253','251','149, 302']);
  assert.equal(verifiedOidList(45).length, 6);
  assert.equal(verifiedOidList(46).length, 35);
  assert.match(verifiedOidList(46).find(row=>row[0]==='77, 332')[1], /Эпикриз/);
  assert.match(verifiedOidList(46).find(row=>row[0]==='237')[1], /мультидисциплинарной/);
});
test('complex formula duplicate is removed only from readable view', () => {
  for (const [page,value] of Object.entries(criteria.pages)) {
    if (!verifiedFormula(page)) continue;
    const readable=hideVerifiedFormula(value.extract,page);
    assert.match(readable,/Формула приведена выше\./,'Page '+page);
    assert.ok(value.extract!==readable);
  }
  assert.match(hideVerifiedFormula(criteria.pages['70'].extract,70),/Кусп = Куспфэр \+ Куспвит/);
  assert.match(hideVerifiedFormula(criteria.pages['45'].extract,45),/не менее 600/);
});
test('six document types share the panel while separating federal and working methodologies', () => {
  const source = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  assert.match(source, /Федеральная методика \(тестовый РЭМД\)/);
  assert.match(source, /Рабочий расчёт BIRT \(промышленный РЭМД\)/);
  assert.match(source, /data-testid="federal-methodology-period"/);
  assert.match(source, /<VerifiedOidTable page=\{pageNumber\}/);
});
