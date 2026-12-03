// Word extraction keeps visual line breaks. Restore paragraphs at render time;
// retain the original data for auditing, search and future imports.
const paragraphStarts = {
  "1:question": [4, 7, 9, 27, 32],
  "1:answer": [14, 19, 23, 24, 28, 41, 42, 44, 45, 46, 50, 51, 56, 57],
  "3:answer": [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 23, 26, 30, 35],
  "5:question": [7],
  "5:answer": [1, 4],
  "9:question": [5],
  "9:answer": [2, 4, 7, 9, 12],
  "10:answer": [1],
  "14:answer": [5, 11],
  "21:answer": [2, 7, 31],
  "42:answer": [1, 2, 9, 13, 19],
};
// Paragraph boundaries recovered from the current source snapshot; blank lines and list markers are recognized for every item.
/** @param {string} text @param {number} id @param {"question"|"answer"} field */
export function formatFaqText(text, id, field) {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const starts = new Set(paragraphStarts[id + ":" + field] || []);
  /** @type {{kind:"text"|"table",text:string}[]} */
  const blocks = [];
  let buffer = "";
  const flush = () => {
    if (buffer) blocks.push({kind:"text", text:buffer});
    buffer = "";
  };
  for (let i=0; i<lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();
    // Preserve the two fixed-width source tables in question 1, but isolate
    // them from ordinary prose so only the tables can scroll horizontally.
    if (id === 1 && field === "question" && /^\s*Отчет по закрытым госпитализациям ОМС за период/.test(raw)) {
      flush();
      blocks.push({kind:"table",text:lines.slice(i).join("\n")});
      break;
    }
    if (!line) { flush(); continue; }
    const listStart = /^(?:\d{1,2}[.)](?!\d)|[•●▪]\s*|[-–—]\s+)/u.test(line) && !/^\d{1,2}[.)]$/.test(line);
    if (starts.has(i) || listStart) flush();
    // A hard line break after a compound-word hyphen is not a space.
    const join = /[\p{L}0-9]-$/u.test(buffer) && /^\p{Ll}/u.test(line) ? "" : " ";
    buffer += (buffer ? join : "") + line.replace(/[\t ]+/g," ");
  }
  flush();
  return blocks;
}
