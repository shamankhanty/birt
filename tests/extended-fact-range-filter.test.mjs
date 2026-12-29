import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import vm from "node:vm";
import { createSemdLinkedFacts } from "../lib/semd-linked-facts.js";

const page = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");
const start = page.indexOf('{tab === "unified" && (');
const end = page.indexOf('{tab === "ranking" && (', start);
const summary = page.slice(start, end);

test("section 01 shows four plan-attainment bands plus contract and reference categories", () => {
  assert.ok(start >= 0 && end > start, "section 01 must render");
  assert.match(page, /type FederalPlanZone = "critical" \| "lag" \| "near" \| "achieved" \| "other" \| "reference"/u);
  for (const label of ["Критическое", "Отставание", "Близко к плану", "План достигнут", "В контракте", "Справочно"]) {
    assert.ok(summary.includes(label), "summary must include " + label);
  }
  assert.match(summary, /Менее 80% плана/u);
  assert.match(summary, /80–94,9% плана/u);
  assert.match(summary, /95–99,9% плана/u);
  assert.match(summary, /100% и более/u);
});

test("plan bands are non-overlapping, sortable and respect filters", () => {
  assert.match(page, /score >= 100 \? "achieved"/u);
  assert.match(page, /score >= 95 \? "near"/u);
  assert.match(page, /score >= 80 \? "lag" : "critical"/u);
  assert.match(page, /federalPlanBand === "all" \|\| item\.assessment\.zone === federalPlanBand/u);
  assert.match(page, /rank\[a\.assessment\.zone\] - rank\[b\.assessment\.zone\]/u);
  assert.match(page, /selectedIds\.has\(item\.row\.id\)/u);
  assert.match(page, /countFederalPlanBands\(federalPlanEligible\)/u);
  assert.match(page, /return federalPlanEligible\s*\.filter/u);
  assert.doesNotMatch(summary, /Нет подтверждённых данных/u);
  assert.match(page, /federalLowerIsBetter\(row\)/u);
});

test("section 01 retains the five top KPI values but removes their explanatory paragraphs", () => {
  const top = summary.slice(0, summary.indexOf('className="pageHead federalHead"'));
  assert.match(top, /extendedOperational\.map\(\(o\) =>/u);
  assert.match(top, /<strong>\{format\(o\.value, 0\)\}<\/strong>/u);
  assert.doesNotMatch(top, /<p>\{o\.note\}<\/p>/u);
  assert.match(summary, /<h1>Расширенная сводка<\/h1>/u);
  assert.match(page, /\{tab === "matrix" && \(/u);
  assert.doesNotMatch(page, /<span>08<\/span> Показатели на контроле РФ/u);
});

test("missing values are not converted into zero in the plan-attainment group", () => {
  assert.match(page, /useState<FederalPlanZone \| "all">\("all"\)/u);
  assert.match(page, /if \(value === null \|\| plan\.value === null/u);
  assert.match(page, /zone: federalReferenceOnly\(row\) \? "reference" : "other", score: null/u);
  assert.match(summary, /Расчёт не представлен/u);
  assert.doesNotMatch(summary, /В контракте · расчёт не представлен/u);
});

/* Execute the production assessment functions, not a duplicated test implementation. */
const metricStart = page.indexOf("function federalMetric(");
const metricEnd = page.indexOf("function federalCategory(", metricStart);
const assessmentStart = page.indexOf("function federalLowerIsBetter(");
const assessmentEnd = page.indexOf("function snapshotDate(", assessmentStart);
assert.ok(metricStart >= 0 && metricEnd > metricStart && assessmentStart >= 0 && assessmentEnd > assessmentStart);
const runtime = {
  calculatedIndicatorById: {},
  physicianWeeklySnapshot: {summary:{},periods:{}},
  format: (value, digits) => new Intl.NumberFormat("ru-RU", { maximumFractionDigits: digits }).format(value),
};
vm.runInNewContext(ts.transpileModule(
  page.slice(metricStart, metricEnd) + page.slice(assessmentStart, assessmentEnd) +
    "\nglobalThis.assess = assessFederalPlan; globalThis.inContract = federalInContract; globalThis.displayStatus = federalDisplayStatus; globalThis.summaryAssess = assessFederalSummaryPlan; globalThis.countBands = countFederalPlanBands;",
  { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } },
).outputText, runtime);
const assess = runtime.assess;
const base = {id:"11", type:"Дополнительный", name:"Заключение охранника", plan:"Да", federal:"Нет", status:"В контракте"};

test("raw assessment preserves evidence; confirmed achievement has priority over contract band", () => {
  const unknown = {...base, regionalFact:"4 584 СЭМД", regionalManualStatus:"reference"};
  assert.equal(assess(unknown).zone, "other");
  assert.equal(assess(unknown).score, null);
  assert.equal(runtime.inContract(unknown), true);
  assert.equal(runtime.displayStatus(assess(unknown).zone), "В контракте");
  assert.equal(assess({...base, regionalManualStatus:"achieved"}).zone, "achieved");
  assert.equal(runtime.inContract({...base, regionalManualStatus:"achieved"}), true);
  assert.equal(assess({...base, regionalManualStatus:"notAchieved", regionalFact:"0 СЭМД"}).zone, "critical");
  assert.equal(runtime.inContract({...base, status:"Нет расчёта"}), false);
  assert.equal(assess({...base, status:"Нет расчёта"}).score, null);
  for (const row of [unknown, {...base, regionalManualStatus:"achieved"}, {...base, regionalManualStatus:"notAchieved"}, {...base, status:"Нет расчёта"}]) {
    const raw = assess(row);
    const zero = raw.zone === "other" || (row.status === "В контракте" && raw.zone === "reference");
    assert.equal(runtime.summaryAssess(row).zone, zero ? "critical" : raw.zone);
    assert.equal(runtime.summaryAssess(row).fact, zero ? "0" : raw.fact);
    assert.equal(runtime.summaryAssess(row).score, zero ? 0 : raw.score);
  }
});

test("FRLOZ preliminary deviation reports 24 of 35 and cannot claim verified achievement even at 35 of 35", () => {
  const row = {...base, id:"6", name:"Доля видов СЭМД ФРЛОЗ", plan:"100% · 35 видов", regionalManualStatus:"reference", regionalFact:"24 из 35 · 68,57% (предварительно)"};
  const result = assess(row);
  assert.equal(result.zone, "critical");
  assert.equal(result.score, 68.57);
  assert.equal(result.shortage, 11);
  assert.match(result.fact, /предварительно/u);
  assert.match(result.deviation, /Предварительно/u);
  assert.equal(assess({...row, regionalFact:"35 из 35 · 100% (предварительно)"}).zone, "other");
  assert.equal(assess({...row, regionalFact:"24 из 35 · 68,57% (неполный срез)"}).score, null);
});

test("production snapshot: mandatory agreement rows never enter the reference-only group", () => {
  const read = name => JSON.parse(readFileSync(new URL("../app/" + name, import.meta.url), "utf8"));
  const control = read("federal-control.json");
  const args = [read("frloz-types.json"),read("test-remd-six-types.json"),read("frllo-october-2026.json"),read("contract-semd-monitoring.json"),control];
  const monthly = createSemdLinkedFacts(read("semd-summary-2026-11.json"), ...args);
  const operational = createSemdLinkedFacts(read("semd-summary.json"), ...args);
  const rows = control.agreement.filter(row => row.type !== "Компонент").map(row => ({
    ...row, ...operational.patches[row.id], status: row.status,
  }));
  for (const row of rows) {
    // The GIR VU delivery count cannot be compared to unique citizens per 10,000.
    if (row.id === "5" && row.name.includes("РСОСЗ") && row.regionalManualStatus === "reference") {
      assert.equal(assess(row).zone, "reference");
      assert.equal(assess(row).score, null);
      assert.equal(runtime.summaryAssess(row).zone, "reference");
      continue;
    }
    assert.notEqual(assess(row).zone, "reference", "mandatory agreement row " + row.id);
    if (row.regionalManualStatus === "reference" && row.id !== "6") {
      assert.equal(assess(row).zone, "other", row.id);
      assert.equal(assess(row).score, null, row.id);
    }
  }
  for (const id of ["6", "7", "8", "13", "19"]) {
    const row = rows.find(row => row.id === id);
    const raw = assess(row);
    assert.equal(runtime.summaryAssess(row).zone,
      raw.zone === "other" || (row.status === "В контракте" && raw.zone === "reference") ? "critical" : raw.zone, id);
  }
  for (const source of [rows, control.collegium.filter(row => row.type !== "Компонент")]) {
    const items = source.map(row => ({row, assessment: runtime.summaryAssess(row)}));
    for (const eligible of [items, items.filter(item => item.assessment.zone !== "other"), items.filter(item => item.row.id.includes("1"))]) {
      const counts = runtime.countBands(eligible);
      assert.equal(Object.values(counts).reduce((a,b) => a+b,0), eligible.length);
      for (const [zone, count] of Object.entries(counts)) assert.equal(count, eligible.filter(item => item.assessment.zone === zone).length);
    }
  }
  const reference = control.collegium.find(row => row.id === "1.18.1");
  assert.ok(reference);
  assert.equal(assess(reference).zone, "reference");
  assert.equal(assess(reference).score, null);
});


test("manual achievement of agreement 36 is reflected in cards and counts without changing the numeric fact", () => {
  const control = JSON.parse(readFileSync(new URL("../app/federal-control.json", import.meta.url), "utf8"));
  const row = control.agreement.find(row => row.id === "36");
  assert.equal(row.regionalManualStatus, "achieved");
  const result = runtime.summaryAssess(row);
  assert.equal(result.zone, "achieved");
  assert.equal(result.fact, "99%");
  assert.equal(result.score, 99);
  assert.match(result.deviation, /управленческому решению/u);
  assert.equal(runtime.summaryAssess({...row, regionalManualStatus: undefined}).zone, "near");
  assert.equal(runtime.countBands([{row, assessment: result}]).achieved, 1);
});
