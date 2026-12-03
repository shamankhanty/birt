import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { methodologyBlocks, simpleFederalFormula } from '../lib/methodology-format.js';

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

test('method panel uses common readable renderer and keeps original extract available', () => {
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  assert.match(page, /<FederalMethodologyText extract=\{official\.extract\} page=\{pageNumber\}/);
  assert.match(page, /<FederalMethodologyFormula extract=\{official\.extract\} related=\{isRelated\}/);
  assert.match(page, /Исходная текстовая выгрузка \(без изменений\)/);
  assert.match(page, /<IndicatorExecutionRequirements metric=\{metric\} methodology=\{methodology\}/);
});
