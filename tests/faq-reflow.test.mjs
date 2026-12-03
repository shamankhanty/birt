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
test("question 3 flows as one full-width paragraph while its answer keeps list items", () => {
  const item = items.find(item => item.id === 3);
  const question = formatFaqText(item.question, 3, "question");
  const answer = formatFaqText(item.answer, 3, "answer");
  assert.equal(question.length, 1);
  assert.ok(question[0].text.length > 700);
  assert.match(answer[0].text, /амбулаторной сети\.$/);
  assert.ok(answer.some(b => b.text === "врач общей практики (код 49);"));
  assert.ok(answer.some(b => b.text.startsWith("2. с типом структурного подразделения")));
});
test("explicit tables remain separate; list continuations are reflowed", () => {
  const item = items.find(item => item.id === 1);
  const table = formatFaqText(item.question, 1, "question").find(b => b.kind === "table");
  assert.ok(table);
  assert.match(table.text, /Отчет из ГИС ЭЗ РТ/);
  const list = formatFaqText(items.find(item => item.id === 26).answer, 26, "answer");
  assert.equal(list.length, 3);
  assert.match(list[0].text, /для проведения ТМК/);
});
