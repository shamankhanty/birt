import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { formatFaqText } from "../app/faq-format.mjs";

const items = JSON.parse(readFileSync(new URL("../app/faq-data.json", import.meta.url), "utf8"));
const nonWhitespace = (text) => text.replace(/\s/gu, "");
test("FAQ reflow preserves every non-whitespace character in every question and answer", () => {
  for (const item of items) {
    for (const field of ["question", "answer"]) {
      const raw = item[field] || "";
      const blocks = formatFaqText(raw, item.id, field);
      assert.equal(nonWhitespace(blocks.map(b => b.text).join("")), nonWhitespace(raw), `FAQ ${item.id} ${field}`);
      for (const block of blocks.filter(b => b.kind === "text")) {
        assert.doesNotMatch(block.text, /[\r\n]/, `FAQ ${item.id} ${field} contains a hard wrap`);
      }
    }
  }
});
test("edited FAQ keeps the decision and date for question 14", () => {
  const item = items.find(item => item.id === 14);
  assert.match(item.answer, /федеральном уровне/);
  assert.match(item.answer, /01\.01\.2027/);
  assert.match(item.answer, /СЭМД 228/);
  assert.ok(item.answer.length < 300);
});
test("missing and incomplete answers are marked for review", () => {
  for (const id of [6, 17, 18, 33, 35, 36, 37, 43, 44]) {
    const item = items.find(item => item.id === id);
    assert.equal(item.answer, "", `FAQ ${id}`);
  }
  for (const id of [2, 9, 25, 32, 38, 42]) {
    assert.equal(items.find(item => item.id === id).needsReview, true, `FAQ ${id}`);
  }
});
