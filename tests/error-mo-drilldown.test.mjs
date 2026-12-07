import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const page = fs.readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
const pageFlat = page.replace(/\s+/g, ' ');
const adapters = fs.readFileSync(new URL('../scripts/pipeline/adapters.py', import.meta.url), 'utf8');
const current = JSON.parse(fs.readFileSync(new URL('../app/error-categories.json', import.meta.url), 'utf8'));
const organizations = JSON.parse(fs.readFileSync(new URL('../app/error-organizations.json', import.meta.url), 'utf8'));

test('current category source matches approved operational cut', () => {
  assert.ok(current.total >= 0); assert.ok(current.items.length > 0);
  assert.match(current.period, /^(?:\d{2}\.\d{2}\.2026–)?\d{2}\.\d{2}\.2026$/u); assert.equal(current.share, null);
});

test('error UI exposes category and MO drilldowns without quality-rating wording', () => {
  for (const text of [
    'По категориям', 'По медицинским организациям',
    'Отнесено к медицинским организациям',
    'Медицинская организация не определена',
    'Полнота привязки', 'СТРУКТУРА ОШИБОК МЕДИЦИНСКОЙ ОРГАНИЗАЦИИ',
    'абсолютное количество ошибок', 'не является «долей ошибок»', 'рейтингом качества',
  ]) assert.ok(pageFlat.includes(text), `missing UI contract: ${text}`);
  assert.ok(page.includes('selectedCategoryOrganizations'));
  assert.ok(page.includes('activeErrorOrganization'));
});

test('REMD is a primary section and archived methodology errors stay separate', () => {
  for (const text of [
    '["remdErrors", "РЭМД", "07"]',
    '["errors", "Ошибки регистрации"]',
    'МО для заслушивания',
  ]) assert.ok(page.includes(text), `missing navigation contract: ${text}`);
  assert.ok(!page.includes('["errors", "Ошибки методик", "12"]'));
  assert.ok(page.includes("<h1>Ошибки методик</h1>"));
  assert.ok(page.includes('tab === "remdErrors" && remdView === "errors"'));
});

test('adapter preserves source MO and reports completeness separately from registry coverage', () => {
  for (const token of [
    'organizationBreakdown', 'attributedErrors', 'unassignedErrors', 'coveragePercent',
    'registryMatchedErrors', 'registryCoveragePercent', 'sourceName', 'topCategories',
  ]) assert.ok(adapters.includes(token), `missing adapter field ${token}`);
});

test('hearing cards include reference-only REMD errors without changing priority', () => {
  for (const token of [
    'id: "remd-registration-errors"',
    'name: "Отказы регистрации СЭМД"',
    'affectsPriority: false',
    'status: "reference"',
    'ТОП ошибок',
  ]) assert.ok(page.includes(token), `missing hearing error contract: ${token}`);
  assert.match(pageFlat, /weightedImpact !== null/);
});

test('current source is fully attributable to source organizations', () => {
  const breakdown = organizations;
  assert.ok(breakdown, 'organization breakdown is missing');
  assert.equal(breakdown.totalErrors, current.total);
  assert.equal(breakdown.attributedErrors, current.total);
  assert.equal(breakdown.unassignedErrors, 0);
  assert.equal(breakdown.coveragePercent, 100);
  assert.equal(breakdown.organizationCount, breakdown.organizations.length);
});
