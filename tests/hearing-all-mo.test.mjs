import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const page = await read("../app/page.tsx");
const registry = JSON.parse(await read("../app/mo-registry.json"));
const datasets = JSON.parse(await read("../app/mo-data.json"));
const physicians = JSON.parse(await read("../app/physician-metrics.json"));
test("DСП №1 Naberezhnye Chelny remains available even when targets are met", () => {
  const oid = "1.2.643.5.1.13.13.12.2.16.1167";
  const mo = registry.organizations.find(row => row.oid === oid);
  assert.equal(mo.shortName, "ДСП №1 г.Наб.Челны");
  assert.notEqual(mo.type, "Вне рейтинга");
  for (const dataset of [datasets.ambulatoryCase, datasets.tvspAmbulatory, physicians.datasets.doctor500_dentist]) {
    const row = dataset.rows.find(row => row.oid === oid);
    assert.ok(row.fact >= dataset.plan);
  }
  assert.match(page, /const hearingProfiles = useMemo/);
  assert.match(page, /hearingQueue === "all" \? hearingProfiles : hearingRows/);
  assert.match(page, /hearingProfiles\.filter\(\(row\) => row\.failedCount > 0 \|\| row\.monthlyFailedCount > 0 \|\| row\.heard\)/);
  assert.match(page, /setHearingQueue\("all"\)/);
  assert.match(page, /directoryOnly \? directoryStatus/);
});
