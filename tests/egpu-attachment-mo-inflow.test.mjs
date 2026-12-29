import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { buildAttachmentMoInflow } from "../lib/egpu-attachment-mo-inflow.js";
import { selectOperationalComparison } from "../lib/operational-comparison.js";
import { filterActiveDatasetMap } from "../lib/mo-reorganization.js";

const read = (name) => JSON.parse(readFileSync(new URL("../" + name, import.meta.url), "utf8"));
const mo = read("app/mo-data.json");
const volume = read("app/egpu-attachment-volume-snapshots.json");
const details = read("app/mo-detail-oids.json");

test("changed EPGU scope retains only comparable OIDs", () => {
  const result = buildAttachmentMoInflow(mo.egpu, volume);
  assert.ok(result?.partial);
  assert.equal(result.previousDate, "27.12.2026");
  assert.equal(result.currentDate, "28.12.2026");
  assert.equal(result.organizations, 81);
  assert.equal(result.excludedOids.length, 3);
  const oid = suffix => "1.2.643.5.1.13.13.12.2.16." + suffix;
  for (const suffix of ["1108", "1107", "1146"]) {
    assert.equal(result.byOid[oid(suffix)], undefined);
    assert.ok(result.excludedOids.includes(oid(suffix)));
  }
  assert.deepEqual(result, buildAttachmentMoInflow(mo.egpu2days, volume));
  for (const [key, row] of Object.entries(result.byOid)) {
    assert.equal(row.previous, volume.previous.byOid[key]);
    assert.equal(row.current, volume.current.byOid[key]);
    assert.equal(row.delta, row.current - row.previous);
    assert.equal(row.current, details.egpu[key]?.volume);
  }
  assert.equal(result.count, Object.values(result.byOid).reduce((s, row) => s + row.delta, 0));
});

test("source totals and dates must reconcile even for partial comparisons", () => {
  for (const change of [
    v => { v.current.total++; },
    v => { v.previous.byOid[Object.keys(v.previous.byOid)[0]]++; },
    v => { v.current.byOid[Object.keys(v.current.byOid)[0]] = null; },
    v => { v.previous.date = "26.12.2026"; },
    v => { v.current.period = "01.02–28.12.2026"; },
  ]) {
    const altered = structuredClone(volume);
    change(altered);
    assert.equal(buildAttachmentMoInflow(mo.egpu, altered), null);
  }
});

test("a shared request stream is counted once", () => {
  assert.deepEqual(buildAttachmentMoInflow(mo.egpu, volume), buildAttachmentMoInflow(mo.egpu2days, volume));
});

test("stale cut, lost organization, null volume or sum mismatch disables estimates", () => {
  assert.equal(buildAttachmentMoInflow({...mo.egpu,date:"26.11.2026"}, volume), null);
  assert.equal(buildAttachmentMoInflow({...mo.egpu,previousDate:"08.11.2026"}, volume), null);
  assert.equal(buildAttachmentMoInflow({...mo.egpu,denominator:48558}, volume), null);
  assert.equal(buildAttachmentMoInflow({...mo.egpu,previousDenominator:null}, volume), null);
  const absent = structuredClone(volume);
  delete absent.previous.byOid["1.2.643.5.1.13.13.12.2.16.1163"];
  assert.equal(buildAttachmentMoInflow(mo.egpu, absent), null);
  const altered = structuredClone(volume);
  altered.current.byOid["1.2.643.5.1.13.13.12.2.16.1163"] = null;
  assert.equal(buildAttachmentMoInflow(mo.egpu, altered), null);
});

test("both EPGU organization tables include the sortable arrivals column", () => {
  const page = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");
  assert.match(page, /const isAttachmentMetric = matrixMetric === "egpu" \|\| matrixMetric === "egpu2days";/u);
  assert.match(page, /buildAttachmentMoInflow\(attachmentSourceDataset, attachmentVolumeSnapshotsRaw\)/u);
  assert.match(page, /moSortKey === "inflow"/u);
  assert.match(page, /Новые заявления/u);
  assert.match(page, /className="attachmentInflowCell"/u);
  assert.match(page, /moInflow\.previous/u);
  assert.match(page, /moInflow\.current/u);
  assert.match(page, /attachment-mo-inflow-note/u);
});


test("latest three-day attachment cuts remain usable despite the five-day general trend rule", () => {
  const historical = read("baseline/archive/before-20261127/attachment-inflow.json");
  const active = filterActiveDatasetMap({egpu:historical.egpu, egpu2days:historical.egpu2days});
  for (const metric of ["egpu", "egpu2days"]) {
    const generalTrend = selectOperationalComparison(active[metric], []);
    assert.equal(generalTrend.previousDate, "19.11.2026");
    assert.deepEqual(buildAttachmentMoInflow(generalTrend, historical.volume), buildAttachmentMoInflow(active[metric], historical.volume));
    const incoming = buildAttachmentMoInflow(active[metric], historical.volume);
    assert.equal(incoming.count, 610);
    assert.equal(incoming.organizations, 82);
    assert.equal(incoming.byOid["1.2.643.5.1.13.13.12.2.16.1084"].delta, 2);
    assert.equal(incoming.byOid["1.2.643.5.1.13.13.12.2.16.1092"].delta, 0);
  }
});

test("runtime reconciles original regional cuts before filtering active rows", () => {
  for (const metric of ["egpu", "egpu2days"]) {
    const result = buildAttachmentMoInflow(mo[metric], volume);
    assert.equal(result?.organizations, 81);
    assert.equal(result.count, 0);
    assert.ok(Object.values(result.byOid).every(row => row.delta === 0));
  }
  const page = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");
  assert.match(page, /const attachmentSourceDataset = moDataRaw\[matrixMetric\];/u);
});
