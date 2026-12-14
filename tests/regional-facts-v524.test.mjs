import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const control = JSON.parse(fs.readFileSync(new URL("../app/federal-control.json", import.meta.url), "utf8"));
const agreement = new Map(control.agreement.map((row) => [row.id, row]));

test("November REMD source refresh preserves the earlier confirmed cut and current fact status", () => {
  const historicalControl = JSON.parse(fs.readFileSync(new URL("../baseline/archive/before-20261130/federal-control.json", import.meta.url), "utf8"));
  const historicalAgreement = new Map(historicalControl.agreement.map((row) => [row.id, row]));
  const firstDay = agreement.get("22");
  assert.equal(firstDay.regionalFact, "959 973 из 6 653 066 · 14,43%");
  assert.equal(firstDay.regionalPeriod, "01.08–31.08.2026");
  assert.match(firstDay.sourceNote, /числитель и знаменатель сверены/u);

  const prescription = agreement.get("39.1");
  assert.equal(historicalAgreement.get("39.1").regionalFact, "1 438 921 СЭМД");
  assert.equal(historicalAgreement.get("39.1").regionalPeriod, "01.01–13.11.2026");
  assert.equal(prescription.regionalFact, "1 548 432 СЭМД");
  assert.equal(prescription.regionalPeriod, "01.01–09.12.2026");
  assert.equal(prescription.status, "Справочно");
});

test("updated REMD error share reflects the December monitoring cut", () => {
  const errors = agreement.get("29");
  assert.equal(errors.regionalFact, "7,56%");
  assert.equal(errors.regionalPeriod, "01.07–30.11.2026");
  assert.equal(errors.status, "Достигнут");
  assert.equal(errors.regionalManualStatus, "achieved");
  assert.match(errors.sourceNote, /скриншот мониторинга/u);
  assert.match(errors.sourceNote, /числитель и знаменатель на скриншоте не раскрыты/iu);
  assert.equal(errors.federal, "17,44%");
});
