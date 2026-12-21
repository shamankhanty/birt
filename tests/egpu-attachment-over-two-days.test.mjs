import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const source = JSON.parse(read("app/egpu-attachment-over-two-days.json"));

test("PR_2 late field preserves exact source values and reconciles every organization", () => {
  const values = Object.values(source.byOid);
  assert.equal(values.length, source.organizationCount);
  assert.equal(values.length, 82);
  assert.equal(source.date, "20.12.2026");
  for (const row of values) {
    assert.ok(Number.isSafeInteger(row.sourceValue) && row.sourceValue <= 0);
    assert.equal(row.sourceValue, row.timely - row.submitted);
  }
  assert.equal(values.reduce((s, r) => s + r.sourceValue, 0), -7087);
  assert.equal(values.reduce((s, r) => s + r.submitted, 0), 55276);
  assert.equal(values.reduce((s, r) => s + r.timely, 0), 48189);
  const oid = suffix => "1.2.643.5.1.13.13.12.2.16." + suffix;
  assert.equal(source.byOid[oid("1185")].sourceValue, -267);
  assert.equal(source.byOid[oid("1131")].sourceValue, -10);
  assert.equal(source.byOid[oid("1088")].sourceValue, -44);
  assert.equal(source.byOid[oid("1123")].sourceValue, -177);
  assert.equal(source.byOid[oid("1146")], undefined);
});

test("only operational two-day attachment table shows a separately dated sortable column", () => {
  const page = read("app/page.tsx");
  assert.ok(page.includes('matrixMetric === "egpu2days" && dynamicsMode === "operational"'));
  assert.ok(page.includes('onClick={() => setMoSort("overTwoDays")}'));
  assert.ok(page.includes("Более 2-х дней"));
  assert.ok(page.includes("срез на {attachmentOverTwoDaysSource.date}"));
  assert.ok(page.includes('attachmentOverTwoDaysValue === null ? "—"'));
  assert.ok(page.includes("av === -Infinity ? 1 : -1"));
  assert.ok(page.includes('data-testid="attachment-over-two-days-note"'));
});
