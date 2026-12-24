import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const load = name => JSON.parse(readFileSync(new URL('../app/' + name, import.meta.url), 'utf8'));
const criteria = load('indicator-execution-criteria.json');
const fed = load('federal-control.json');

test('every regional and federal indicator has execution conditions', () => {
  const regional = new Set([
    ...Object.keys(load('mo-data.json')),
    ...Object.keys(load('operational-mo.json')),
    ...Object.keys(load('organization-status.json')),
    ...Object.keys(load('physician-metrics.json').datasets),
    'visitMax',
  ]);
  const all = [...regional, ...['agreement', 'collegium'].flatMap(source =>
    fed[source].filter(row => row.type !== 'Компонент' && !regional.has(row.regionalId))
      .map(row => 'federal:' + source + ':' + row.id))];
  for (const id of all) assert.ok(criteria.pageMap[id] || criteria.regionalOnly[id], 'Missing requirements: ' + id);
  for (const [id, page] of Object.entries(criteria.pageMap)) {
    assert.ok(criteria.pages[page]?.summary, 'Missing summary: ' + id);
    assert.ok(criteria.pages[page]?.extract, 'Missing source text: ' + id);
  }
  assert.ok(criteria.source.includes('21.12.2026'));
});

test('critical federal criteria explicitly preserve contour, period and document-specific conditions', () => {
  const summary = id => criteria.pages[criteria.pageMap['federal:agreement:' + id]].summary;
  assert.match(summary('7'), /тестовый РЭМД/i);
  assert.match(summary('7'), /100 успешных регистраций каждого вида/);
  assert.match(summary('7'), /600/);
  assert.match(summary('15'), /тестовой ИЛИ промышленной/i);
  assert.match(summary('15'), /II полугодие/);
  assert.match(summary('38'), /Назначение незарегистрированного/);
  assert.match(summary('39'), /OID 141/);
  assert.match(summary('39'), /OID 148/);
  assert.match(summary('11'), /1 сентября — 31 декабря/);
  assert.match(criteria.pages[criteria.pageMap.semd228].summary, /репродуктивному здоровью/);
});

test('indicator help includes the requirements inside its existing methodology panel', () => {
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  assert.match(page, /methodology \|\| hasExecutionRequirements/);
  assert.match(page, /<IndicatorExecutionRequirements metric=\{metric\} methodology=\{methodology\}/);
});
