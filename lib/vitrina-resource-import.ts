function splitRows(text: string, separator: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"' && quoted && text[i + 1] === '"') {
      value += '"';
      i++;
    } else if (char === '"' && (quoted || !value)) {
      quoted = !quoted;
    } else if (!quoted && char === separator) {
      row.push(value.trim());
      value = "";
    } else if (!quoted && char === "\n") {
      row.push(value.trim());
      rows.push(row);
      row = [];
      value = "";
    } else {
      value += char;
    }
  }
  if (quoted) throw new Error("В файле есть незакрытое текстовое поле.");
  rows.push([...row, value.trim()]);
  return rows;
}

export function reportDay(date: string) {
  const [day, month, year] = date.split(".");
  return Date.parse(`${year}-${month}-${day}T00:00:00Z`) / 86400000;
}

export async function importResourceReport(file: File) {
  const date = file.name.match(/\b\d{2}\.\d{2}\.\d{4}\b/)?.[0];
  if (!date || !Number.isFinite(reportDay(date)) ||
      new Date(reportDay(date) * 86400000).toLocaleDateString("ru-RU", { timeZone: "UTC" }) !== date) {
    throw new Error("Укажите дату отчёта в имени файла в формате ДД.ММ.ГГГГ.");
  }
  const text = (await file.text()).replace(/^\uFEFF/, "");
  const headerLine = text.split("\n").find(line => line.includes("МО.Код")) ?? "";
  const separator = headerLine.includes("\t") ? "\t" : headerLine.includes(";") ? ";" : ",";
  const rows = splitRows(text, separator);
  const headerIndex = rows.findIndex(row => row.includes("МО.Код"));
  const header = rows[headerIndex] ?? [];
  const columns = ["МО.Код", "Филиал", "Отделение", "Специальность", "Установка для витрины данных",
    "Должность", "Кабинет", "Доступ к записи", "Разрешение. Запись через федеральный сервис", "Дата увольнения"];
  const indexes = columns.map(name => header.findIndex(cell => cell.replace(/\s+/g, " ") === name));
  const idIndex = header.findIndex(cell => /^ID ресур/i.test(cell));
  const resultIndex = header.findIndex(cell => cell === "Соответствие");
  const statusIndex = resultIndex === -1 ? idIndex + 1 : resultIndex;
  if (indexes.includes(-1) || idIndex === -1 || statusIndex >= header.length) {
    throw new Error("Ожидаются столбцы И_38.13 и итоговый признак «Соответствие» или столбец после ID ресурса.");
  }
  const resources = rows.slice(headerIndex + 1).filter(row => row.some(Boolean)).map(row => {
    const [code, branch, department, specialty, mode, position, cabinet, access, federal, dismissal] =
      indexes.map(index => row[index] ?? "");
    const id = row[idIndex] ?? "";
    const result = row[statusIndex]?.toLocaleLowerCase("ru-RU");
    if (!/^\d+$/.test(code) || !id || !["0", "1", "да", "нет"].includes(result)) {
      throw new Error("Проверьте коды МО, ID ресурсов и итоговые признаки (1/0 или Да/Нет).");
    }
    return { code: code.padStart(4, "0"), id, branch, department, specialty, mode, position, cabinet,
      access, federal, dismissal, matches: result === "1" || result === "да" };
  });
  if (!resources.length) throw new Error("В файле нет строк ресурсов.");
  return { date, resources };
}
