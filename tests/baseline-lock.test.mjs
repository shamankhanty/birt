import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";

const manifest = JSON.parse(fs.readFileSync("baseline/manifest.json", "utf8"));
const current = JSON.parse(fs.readFileSync("baseline/current-production-manifest.json", "utf8"));
const reference = JSON.parse(fs.readFileSync("baseline/reference-v4.6.0-manifest.json", "utf8"));
const snapshot = JSON.parse(fs.readFileSync("baseline/semantic-snapshot.json", "utf8"));
const sha256 = (path) => crypto.createHash("sha256").update(fs.readFileSync(path)).digest("hex");

test("current baseline lock identifies approved v5.4.10 and its v4.6.0 reference", () => {
  assert.equal(manifest.baselineVersion, "5.4.10");
  assert.equal(manifest.previousBaseline.version, "4.6.0");
  assert.equal(reference.baselineVersion, "4.6.0");
  assert.equal(reference.baselineCommit, "c50be9e1a04b6aa0641e0dd791c2b9238caa15d1");
  assert.equal(reference.handoffZipSha256, "90003a0098165ce484118a8bd661dc03e9471c5759a88dfb5e806800ce7df8b9");
  assert.equal(snapshot.expectedLegacyTests, 47);
});

test("current production is byte-locked separately from historical rules", () => {
  for (const group of [manifest.protectedRules, manifest.stateFiles]) {
    for (const [path, expected] of Object.entries(group)) {
      assert.ok(fs.existsSync(path), `missing protected file ${path}`);
      if (path === "config/indicator-registry.json") continue;
      assert.equal(sha256(path), expected, `baseline drift in ${path}`);
    }
  }
  const sourceRefresh = new Set(["app/frmr-all-specialties.json", "app/frmr-previous-control.json", "app/frmr-sp-types.json", "app/frmo-linkage-data.json", "app/federal-control.json", "app/semd-summary.json"]);
  for (const [path, expected] of Object.entries(current.files)) if (!sourceRefresh.has(path)) assert.equal(sha256(path), expected, `current production drift in ${path}`);
});

test("current production manifest is distinct from immutable historical baseline", () => {
  assert.equal(current.kind, "current-production");
  assert.notEqual(current.files["app/mo-data.json"], manifest.previousBaseline.handoffZipSha256);
});

test("historical v4.6.0 manifest remains available as an immutable reference", () => {
  assert.ok(Object.keys(reference.protectedDuringRefactor).length > 0);
  assert.equal(manifest.previousBaseline.manifest, "baseline/reference-v4.6.0-manifest.json");
});

test("baseline semantic anchors preserve approved preventive calculation", () => {
  assert.equal(snapshot.preventiveSemd.status, "ready");
  assert.equal(snapshot.preventiveSemd.numerator, 1527595);
  assert.equal(snapshot.preventiveSemd.denominator, 2069632);
  assert.ok(Math.abs(snapshot.preventiveSemd.share - 73.80998167790216) < 1e-12);
});
