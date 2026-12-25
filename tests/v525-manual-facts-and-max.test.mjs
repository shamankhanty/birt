import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createCurrentOperationalRuntime } from "../lib/current-operational-runtime.js";

const control = JSON.parse(fs.readFileSync("app/federal-control.json", "utf8"));
const mo = JSON.parse(fs.readFileSync("app/mo-data.json", "utf8"));
const page = fs.readFileSync("app/page.tsx", "utf8");
const styles = fs.readFileSync("app/globals.css", "utf8");

test("v5.2.5 marks agreed RT facts as manual until primary reports arrive", () => {
  const byId = new Map(control.agreement.map((row) => [row.id, row]));
  assert.equal(byId.get("24").regionalFact, "35 из 35 · 100%");
  for (const id of ["1.1", "18", "25", "36"]) {
    assert.match(byId.get(id).sourceNote, /Ручной ввод/u, id);
    assert.match(byId.get(id).regionalPeriod, /2026/u, id);
  }
  assert.equal(byId.get("20").regionalFact, "47,75%");
  assert.equal(byId.get("20").regionalPeriod, "на 01.12.2026");
  assert.match(byId.get("20").sourceNote, /предоставлен владельцем/u);
  assert.equal(byId.get("19").regionalFact, "Да");
  assert.equal(byId.get("19").regionalPeriod, "декабрь 2026 · оперативный срез на 14.12.2026");
  assert.equal(byId.get("19").regionalManualStatus, "achieved");
  assert.equal(byId.get("19").status, "Достигнут");
  assert.equal(byId.get("18").regionalFact, "21,34%");
  assert.equal(byId.get("18").regionalPeriod, "01.01.2026–21.10.2026");
  assert.equal(byId.get("29").regionalFact, "7,56%");
  assert.equal(byId.get("29").regionalPeriod, "01.07–30.11.2026");
  assert.equal(byId.get("29").status, "Достигнут");
  assert.equal(byId.get("29").regionalManualStatus, "achieved");
  assert.match(byId.get("29").sourceNote, /скриншот мониторинга/u);
  assert.match(byId.get("29").sourceNote, /числитель и знаменатель на скриншоте не раскрыты/iu);
  assert.match(byId.get("39.2").sourceNote, /зарегистрированные СЭМД/u);
  assert.match(byId.get("39.2").regionalFact, /СЭМД$/u);
  assert.equal(byId.get("39.2").regionalPeriod, JSON.parse(fs.readFileSync("app/semd-summary.json", "utf8")).period.replace("01.01.2026", "01.01"));
  assert.equal(byId.get("39.2").status, "Справочно");
  assert.equal(byId.get("39.2").regionalManualStatus, "reference");
  const historicalControl = JSON.parse(fs.readFileSync("baseline/archive/before-20261130/federal-control.json", "utf8"));
  const historical39_2 = historicalControl.agreement.find((row) => row.id === "39.2");
  assert.equal(historical39_2.regionalFact, "25 108 СЭМД");
  assert.equal(historical39_2.regionalPeriod, "01.01–13.11.2026");
});

test("Historical August AI imaging shares use source numerators/denominators and one-decimal rounding", () => {
  const historical = JSON.parse(fs.readFileSync("baseline/archive/before-20261130/federal-control.json", "utf8"));
  const byId = new Map(historical.agreement.map((row) => [row.id, row]));
  const cases = [
    ["41", 10_110, 255_802, "4,0%"],
    ["42", 69_556, 1_421_014, "4,9%"],
    ["43", 10_188, 125_561, "8,1%"],
  ];
  for (const [id, numerator, denominator, displayed] of cases) {
    const row = byId.get(id);
    assert.equal(row.regionalFact, displayed, `indicator ${id}`);
    assert.equal(row.regionalPeriod, "01.01.2026–31.08.2026", `indicator ${id}`);
    assert.equal((numerator / denominator * 100).toFixed(1).replace(".", ",") + "%", displayed);
    assert.match(row.sourceNote, /скриншот/u);
    assert.equal(row.status, "Отклонение");
    assert.equal(row.plan.slice(0, 3), "25%");
  }
});

test("MAX cumulative/operational sources remain separate in section 02 after removing stand-alone view", () => {
  assert.match(page, /maxIndicatorSlice = maxPeriodView === "operational"/u);
  assert.match(page, /maxPeriodViews.operational/u);
  assert.match(page, /maxPeriodViews.cumulative/u);
  assert.match(page, /data-testid="max-indicator-period-switch"/u);
  assert.match(page, /data-testid="max-indicator-organization-table"/u);
  assert.doesNotMatch(page, /tab === "max"|<section className="maxSection">/u);
  assert.match(styles, /\.maxOfficialBlock/u);
  assert.match(styles, /\.maxOperationalBlock/u);
});

test("physician applicability requires the relevant level and source role", () => {
  assert.match(page, /id === "doctorsLevel3"\) return registry\.level === "III уровень"/u);
  assert.match(page, /Boolean\(physicianRow && \(physicianRow\.volume \?\? 0\) > 0\)/u);
});

test("EPGU operational comparison uses runtime source cuts", () => {
  assert.match(page, /currentOperationalRuntime/u);
  assert.doesNotMatch(page, /egpu: \{ previous:/u);
  const runtime = createCurrentOperationalRuntime({ moData: mo });
  assert.match(runtime.egpu.previousDate, /^\d{2}\.\d{2}\.2026$/u);
  assert.equal(typeof runtime.egpu.numerator, "number");
  assert.equal(typeof runtime.egpu.denominator, "number");
  const previousFact = (runtime.egpu.numerator / runtime.egpu.denominator) * 100;
  assert.equal(runtime.egpu.derivedFact, previousFact);
  const delta = (runtime.egpu.fact ?? previousFact) - previousFact;
  assert.equal(typeof delta, "number");
  assert.match(page, /operationalRegionalCurrent - effectiveRegionalPrevious/u);
  assert.doesNotMatch(page, /98\.01741119654318/u);
});
