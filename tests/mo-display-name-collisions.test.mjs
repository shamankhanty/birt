import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const registry = JSON.parse(fs.readFileSync("app/mo-registry.json", "utf8"));
const physicians = JSON.parse(fs.readFileSync("app/physician-metrics.json", "utf8"));
const page = fs.readFileSync("app/page.tsx", "utf8");
const ids = {
  kazan: "1.2.643.5.1.13.13.12.2.16.1090",
  nabDgp: "1.2.643.5.1.13.13.12.2.16.1066",
  nabGp: "1.2.643.5.1.13.13.12.2.16.1051",
};

function org(oid) {
  return registry.organizations.find((item) => item.oid === oid);
}

function compact(name) {
  return name
    .replace(/№\s*(\d+)/gu, "№$1")
    .replace(/\s*,\s*(?:Казань|Наб\.\s*Челны)$/iu, "")
    .replace(/\s+г\.?\s*(?:Казань|Наб\.\s*Челны)$/iu, "")
    .trim()
    .toLocaleLowerCase("ru");
}

test("registry keeps the two DGP No. 6 organizations distinct and disambiguates them", () => {
  const kazan = org(ids.kazan);
  const nabDgp = org(ids.nabDgp);
  assert.ok(kazan && nabDgp);
  assert.notEqual(kazan.oid, nabDgp.oid);
  assert.equal(compact(kazan.shortName), compact(nabDgp.shortName));
  assert.match(page, /function displayMoName\(name: string, oid\?: string \| null\)/);
  assert.match(page, /compactMoNameCounts/);
  assert.match(page, /Наб\. Челны/);
});

test("GP No. 6 in Naberezhnye Chelny is not mixed with DGP No. 6", () => {
  assert.notEqual(compact(org(ids.nabGp).shortName), compact(org(ids.nabDgp).shortName));
  const rows = physicians.datasets.doctorsAll.rows.filter((row) =>
    [ids.kazan, ids.nabDgp, ids.nabGp].includes(row.oid),
  );
  assert.equal(new Set(rows.map((row) => row.oid)).size, 3);
});

test("display disambiguation does not alter physician facts or OID identity", () => {
  for (const dataset of Object.values(physicians.datasets)) {
    for (const oid of Object.values(ids)) {
      for (const row of dataset.rows.filter((item) => item.oid === oid)) {
        if (row.count == null || row.volume == null) continue;
        assert.equal(typeof row.count, "number");
        assert.equal(typeof row.volume, "number");
        assert.equal(row.fact, (row.count / row.volume) * 100);
        assert.equal(row.oid, oid);
      }
    }
  }
  assert.match(page, /displayMoName\(row\.name, row\.oid\)/);
});

import { cleanMoName, reportMoName, createMoRegistryRuntime } from "../lib/mo-registry.js";

const weekly = JSON.parse(fs.readFileSync("app/physician-weekly-snapshot.json", "utf8"));
const runtime = createMoRegistryRuntime(registry);
const displaySource = page.slice(
  page.indexOf("function compactMoDisplayName("),
  page.indexOf("const monthlyMoData ="),
).replace("name: string, oid?: string | null", "name, oid")
 .replace("metric: string, row: MoRow", "metric, row")
 .replaceAll("name: string", "name")
 .replace("new Map<string, number>()", "new Map()");
const displayFunctions = new Function(
  "cleanMoName", "reportMoName", "moRegistry", "registryByOid", "registryOrganizationForMetric", "registryOrganizationByMetricAndName",
  displaySource + "\nreturn { displayReportMoName, displayWaybillMoName };",
)(cleanMoName, reportMoName, registry, runtime.byOid, runtime.organizationForMetric, runtime.organizationByMetricAndName);
const { displayReportMoName: displayReport, displayWaybillMoName: displayWaybill } = displayFunctions;

test("operational GP No. 7 rows show the correct city from their OID", () => {
  const rows = [...weekly.datasets.doctor500_dentist, ...weekly.previousDatasets.doctor500_dentist];
  const kazan = rows.find((row) => row.oid === "1.2.643.5.1.13.13.12.2.16.1153");
  const chelny = rows.find((row) => row.oid === "1.2.643.5.1.13.13.12.2.16.1115");
  assert.ok(kazan && chelny);
  const before = JSON.stringify([kazan, chelny]);
  assert.equal(cleanMoName(kazan.name), cleanMoName(chelny.name));
  assert.equal(displayReport("doctor500_dentist", kazan), "ГП №7, Казань");
  assert.equal(displayReport("doctor500_dentist", chelny), "ГП №7, Наб. Челны");
  assert.equal(displayReport("doctor500_dentist", {...kazan, name: "ГП №7"}), "ГП №7, Казань");
  assert.equal(displayReport("doctor500_dentist", {...chelny, name: "ГП №7"}), "ГП №7, Наб. Челны");
  assert.equal(JSON.stringify([kazan, chelny]), before);
});

test("RKB report naming uses the approved Spassk attribution for branch metrics", () => {
  assert.equal(displayReport("egpu", {name: "РКБ", oid: "1.2.643.5.1.13.13.12.2.16.1094"}), "Спасская ЦРБ");
  assert.equal(displayReport("doctor500_dentist", {name: "ГП №7"}), "ГП №7");
  assert.equal(displayReport("doctorsAll", {name: org(ids.kazan).name, oid: ids.kazan}), "ДГП №6, Казань");
  assert.equal(displayReport("doctorsAll", {name: org(ids.nabDgp).name, oid: ids.nabDgp}), "ДГП №6, Наб. Челны");
});

test("indicator table and ranking cards use the same OID-aware report display", () => {
  assert.match(page, /\{displayReportMoName\(matrixMetric, o\)\}/u);
  assert.doesNotMatch(page, /\{reportMoName\(matrixMetric, o\.name\)\}/u);
  assert.match(page, /const displayName = displayReportMoName\(metric, row\)/u);
  assert.match(page, /\? displayReportMoName\(metric, r\)/u);
});

test("source-confirmed Spassk identity is displayed in indicator tables", () => {
  const catalog = JSON.parse(fs.readFileSync('config/rkb-spassk-branch.json', 'utf8'));
  const row = {name:'РКБ',oid:catalog.parent.oid,spOid:catalog.subunits[0].spOid};
  assert.equal(displayReport('semd228',row),'Спасская ЦРБ');
  assert.equal(displayReport('egpu',{name:'РКБ',oid:catalog.parent.oid,sourceReport:'gis-epgu-attachments'}),'Спасская ЦРБ');
  assert.equal(displayReport('death',{name:'РКБ',oid:catalog.parent.oid,sourceReport:'gis-epgu-attachments'}),'РКБ МЗ РТ');
});

test("electronic waybill names are compact and retain city for duplicate organizations", () => {
  assert.equal(displayWaybill('ГАУЗ "Госпиталь для ветеранов войн" г.Казань'), "ГВВ, Казань");
  assert.equal(displayWaybill('ГАУЗ "Госпиталь для ветеранов войн" г.Наб.Челны'), "ГВВ, Наб. Челны");
  assert.equal(displayWaybill('Государственное автономное образовательное учреждение среднего профессионального образования РТ "Буинское медицинское училище"'), "СПО Буинское медицинское училище");
  assert.equal(displayWaybill('Государственное автономное профессиональное образовательное учреждение «Бугульминский медицинский колледж им. А.Б. Вязьмина»'), "СПО Бугульминский медицинский колледж");
  assert.equal(displayWaybill('ГАУЗ Республики Татарстан "Больница скорой медицинской помощи имени Р.С. Акчурина "г.Наб.Челны'), "БСМП, Наб. Челны");
});
