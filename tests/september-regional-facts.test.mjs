import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

const federal = JSON.parse(await readFile(new URL("../app/federal-control.json", import.meta.url), "utf8"));
const rows = new Map(federal.agreement.map((row) => [row.id, row]));

const expected = new Map([
  ["1.1", "99%"],
  ["25", "55,76%"],
  ["36", "99%"],
]);

test("previously confirmed September regional facts remain unchanged", () => {
  for (const [id, value] of expected) {
    const row = rows.get(id);
    assert.equal(row?.regionalFact, value, `indicator ${id}`);
    assert.equal(row?.regionalPeriod, "январь–сентябрь 2026", `indicator ${id}`);
    assert.match(row?.sourceNote ?? "", /числитель и знаменатель не представлены/iu, `indicator ${id}`);
  }
});

test("EPGU document access uses the October primary report and its numerator and denominator", () => {
  const row = rows.get("26");
  assert.equal(row.regionalFact, "3 169 187 из 3 407 058 · 93,02%");
  assert.equal(row.regionalPeriod, "январь–октябрь 2026");
  assert.equal(row.status, "Достигнут");
  assert.equal(row.plan, "90%");
  assert.equal((3169187 / 3407058 * 100).toFixed(2), "93.02");
  assert.match(row.sourceNote, /сформирован 10\.11\.2026/u);
});

test("October EPGU error cut and December REMD cut stay separate", () => {
  const egpuErrors = rows.get("18");
  assert.equal(egpuErrors?.regionalFact, "21,34%");
  assert.equal(egpuErrors?.regionalPeriod, "01.01.2026–21.10.2026");
  assert.equal(egpuErrors?.status, "Отклонение");
  const remdErrors = rows.get("29");
  assert.equal(remdErrors?.regionalFact, "7,56%");
  assert.equal(remdErrors?.regionalPeriod, "01.07–30.11.2026");
  assert.equal(remdErrors?.status, "Достигнут");
  assert.equal(remdErrors?.regionalManualStatus, "achieved");
  assert.match(remdErrors?.sourceNote ?? "", /скриншот мониторинга/u);
});

test("blank September cells do not overwrite previously confirmed values", () => {
  assert.equal(rows.get("22")?.regionalFact, "959 973 из 6 653 066 · 14,43%");
  assert.equal(rows.get("24")?.regionalFact, "35 из 35 · 100%");
});

test("status uses each indicator direction and the latest accepted fact", () => {
  assert.equal(rows.get("18")?.status, "Отклонение");
  assert.equal(rows.get("20")?.status, "Отклонение");
  assert.equal(rows.get("26")?.status, "Достигнут");
  assert.equal(rows.get("29")?.status, "Достигнут");
  assert.equal(rows.get("19")?.regionalFact, "Да");
  assert.equal(rows.get("19")?.regionalPeriod, "декабрь 2026 · оперативный срез на 14.12.2026");
  assert.equal(rows.get("19")?.regionalManualStatus, "achieved");
  assert.equal(rows.get("19")?.status, "Достигнут");
});

test("distance booking uses the latest December fact", () => {
  const row = rows.get("20");
  assert.equal(row.regionalFact, "47,75%");
  assert.equal(row.regionalPeriod, "на 01.12.2026");
  assert.equal(row.plan, "65%");
  assert.equal(row.status, "Отклонение");
  assert.match(row.sourceNote, /73,46%/u);
});
