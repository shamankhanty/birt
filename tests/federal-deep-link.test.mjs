import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');

test('federal parameter is parsed and restored on browser history navigation', () => {
  assert.match(page, /federal:\s*requestedTab === "gisOms" \? "agreement:1" : params\.get\("federal"\)/);
  assert.match(page, /setFederalDetailKey\(federalDetailKeyFromUrl\(link\.federal, federalDetailCatalog\)\)/);
  assert.match(page, /window\.addEventListener\("popstate", onPopState\)/);
});

test('federal detail link writes its compact address instead of a matrix metric', () => {
  assert.match(page, /const federal = federalDetailUrlValue\(federalDetailKey\)/);
  assert.match(page, /if \(federal\) params\.set\("federal", federal\);\s*else if \(metricIds\.includes\(matrixMetric\)\) params\.set\("metric", matrixMetric\)/s);
});
