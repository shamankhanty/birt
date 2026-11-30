"use client";
import { useMemo, useState } from "react";
import reportData from "./vitrina-resource-report.json";
import "./vitrina-dashboard.css";
import { importResourceReport, reportDay } from "../lib/vitrina-resource-import";

type Branch = { name: string; yes: number; no: number };
type Specialty = { name: string; yes: number; no: number; branches: Branch[] };
type Organization = { code: string; name: string; government: string | null; incident: string | null; yes: number; no: number; specialties: Specialty[] };
type Report = { date: string; source: string; organizations: Organization[] };
const report = reportData as Report;
const fmt = (n: number) => new Intl.NumberFormat("ru-RU").format(n);
const pct = (yes: number, no: number) => yes + no ? (100 * yes / (yes + no)).toLocaleString("ru-RU", { maximumFractionDigits: 1 }) + "%" : "Нет данных";
const short = (s: string) => s.replace(/^(?:ГОСУДАРСТВЕННОЕ\s+(?:АВТОНОМНОЕ|БЮДЖЕТНОЕ)\s+УЧРЕЖДЕНИЕ\s+ЗДРАВООХРАНЕНИЯ)\s+/i, "").replace(/["«»]/g, "").trim();
type Sort = "no" | "share" | "yes" | "name";
export default function VitrinaDashboard() {
  const [government, setGovernment] = useState("Да");
  const [incident, setIncident] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("no");
  const [selected, setSelected] = useState<string | null>(null);
  const [level, setLevel] = useState<"ministry" | "organization">("ministry");
  const [imports, setImports] = useState<Awaited<ReturnType<typeof importResourceReport>>[]>([]);
  const [error, setError] = useState("");
  const [resourceQuery, setResourceQuery] = useState("");
  const [issuesOnly, setIssuesOnly] = useState(true);
  const current = imports.find(item => item.date === report.date);
  const organizations = useMemo(() => report.organizations.filter(o =>
    (government === "all" || (o.government ?? "unknown") === government) &&
    (incident === "all" || (o.incident ?? "unknown") === incident) &&
    (o.code.includes(query.trim()) || o.name.toLocaleLowerCase("ru-RU").includes(query.trim().toLocaleLowerCase("ru-RU")))
  ).sort((a, b) => sort === "name" ? a.name.localeCompare(b.name, "ru-RU")
    : sort === "share" ? (a.yes / (a.yes + a.no) - b.yes / (b.yes + b.no)) || b.no - a.no
    : sort === "yes" ? b.yes - a.yes : b.no - a.no), [government, incident, query, sort]);
  const previous = [...imports].filter(item => reportDay(report.date) - reportDay(item.date) >= 5 &&
    item.resources.some(row => organizations.some(o => o.code === row.code)))
    .sort((a, b) => reportDay(b.date) - reportDay(a.date))[0];
  const previousCounts = useMemo(() => {
    const counts = new Map<string, { yes: number; no: number }>();
    for (const row of previous?.resources ?? []) {
      const count = counts.get(row.code) ?? { yes: 0, no: 0 };
      count[row.matches ? "yes" : "no"]++;
      counts.set(row.code, count);
    }
    return counts;
  }, [previous]);
  const totals = useMemo(() => organizations.reduce((a, o) => ({ yes: a.yes + o.yes, no: a.no + o.no }), { yes: 0, no: 0 }), [organizations]);
  const org = organizations.find(o => o.code === selected);
  const resources = current?.resources.filter(row => row.code === org?.code);
  const verified = !!org && !!resources && resources.filter(row => row.matches).length === org.yes &&
    resources.filter(row => !row.matches).length === org.no;
  const comparable = organizations.filter(o => previousCounts.has(o.code));
  const comparison = comparable.reduce((sum, o) => {
    const earlier = previousCounts.get(o.code)!;
    return { currentYes: sum.currentYes + o.yes, currentNo: sum.currentNo + o.no,
      previousYes: sum.previousYes + earlier.yes, previousNo: sum.previousNo + earlier.no };
  }, { currentYes: 0, currentNo: 0, previousYes: 0, previousNo: 0 });
  const delta = (a: number, b: number, c: number, d: number) => {
    if (!(a + b) || !(c + d)) return "—";
    const change = Math.round(1000 * (a / (a + b) - c / (c + d))) / 10;
    return `${change > 0 ? "+" : ""}${change.toLocaleString("ru-RU")} п. п.`;
  };
  async function loadReports(files: File[]) {
    setError("");
    try {
      const reports = await Promise.all(files.map(importResourceReport));
      setImports(existing => [...new Map([...existing, ...reports].map(item => [item.date, item])).values()]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Не удалось прочитать отчёт.");
    }
  }
  return <section className="v213">
    <header className="v213-head"><div><h1>Витрина 2.0 — настройка ресурсов записи</h1><p>Контроль соответствия методическим рекомендациям · срез {report.date}</p></div><span className="v213-date">И_38.13 · 14 специальностей в названии отчёта</span></header>
    <div className="v213-filters">
      <button type="button" aria-pressed={level === "ministry"} onClick={() => setLevel("ministry")}>МЗ РТ</button>
      <button type="button" aria-pressed={level === "organization"} onClick={() => setLevel("organization")}>МО</button>
      <label>Загрузить И_38.13 (CSV UTF-8 или TSV)
        <input type="file" accept=".csv,.tsv" multiple onChange={e => {
          void loadReports(Array.from(e.currentTarget.files ?? []));
          e.currentTarget.value = "";
        }} />
      </label>
    </div>
    <p className="v213-muted">Укажите дату выгрузки в имени файла (ДД.ММ.ГГГГ). Загруженные строки обрабатываются в браузере и доступны до закрытия или обновления страницы.</p>
    {error && <p role="alert" className="v213-bad">{error}</p>}
    <div className="v213-filters">
      <label>МО <select value={government} onChange={e => { setGovernment(e.target.value); setSelected(null); }}><option value="Да">Государственные</option><option value="Нет">Негосударственные</option><option value="unknown">Тип не указан</option><option value="all">Все</option></select></label>
      <label>Инцидент 38 <select value={incident} onChange={e => { setIncident(e.target.value); setSelected(null); }}><option value="all">Все</option><option value="Да">Участвуют</option><option value="Нет">Не участвуют</option><option value="unknown">Не указано</option></select></label>
      <label>Поиск МО <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Название или код" /></label>
      <label>Сортировка <select value={sort} onChange={e => setSort(e.target.value as Sort)}><option value="no">Больше несоответствий</option><option value="share">Ниже доля соответствия</option><option value="yes">Больше соответствий</option><option value="name">По названию</option></select></label>
    </div>
    {level === "ministry" && <>
    <div className="v213-cards">
      <article><span>МО в выборке</span><strong>{fmt(organizations.length)}</strong></article>
      <article><span>Ресурсов</span><strong>{fmt(totals.yes + totals.no)}</strong></article>
      <article><span>Соответствуют</span><strong className="v213-good">{fmt(totals.yes)}</strong><small>{pct(totals.yes, totals.no)} ресурсов выборки</small></article>
      <article><span>Не соответствуют</span><strong className="v213-bad">{fmt(totals.no)}</strong></article>
    </div>
    <p className="v213-note">Доля = «Да» / («Да» + «Нет») по исходному отчёту. Это оценка настройки ресурсов, и не наличие свободных слотов или фактическая запись. Фильтры меняют состав сводки.</p>
    <section className="v213-panel">
      <h2>Динамика между отчётами</h2>
      {previous && comparable.length ? <>
        <p>{previous.date} → {report.date} · {reportDay(report.date) - reportDay(previous.date)} дн. · {comparable.length} из {organizations.length} МО присутствуют в обоих отчётах</p>
        <div className="v213-tablewrap"><table>
          <thead><tr><th>Срез</th><th>Соответствуют</th><th>Не соответствуют</th><th>Доля</th></tr></thead>
          <tbody>
            <tr><td>{previous.date}</td><td>{fmt(comparison.previousYes)}</td><td>{fmt(comparison.previousNo)}</td><td>{pct(comparison.previousYes, comparison.previousNo)}</td></tr>
            <tr><td>{report.date}</td><td>{fmt(comparison.currentYes)}</td><td>{fmt(comparison.currentNo)}</td><td>{pct(comparison.currentYes, comparison.currentNo)}</td></tr>
            <tr><td>Изменение</td><td>{fmt(comparison.currentYes - comparison.previousYes)}</td><td>{fmt(comparison.currentNo - comparison.previousNo)}</td><td>{delta(comparison.currentYes, comparison.currentNo, comparison.previousYes, comparison.previousNo)}</td></tr>
          </tbody>
        </table></div>
      </> : <p>Для сравнения нужен отчёт И_38.13 минимум за 5 дней до {report.date} с МО из текущей выборки.</p>}
    </section>
    <div>
      <section className="v213-panel"><h2>Медицинские организации</h2><div className="v213-tablewrap"><table><thead><tr><th>МО</th><th>Соответствуют</th><th>Не соответствуют</th><th>Доля</th><th>Динамика доли</th></tr></thead><tbody>{organizations.map(o => <tr key={o.code} className={selected === o.code ? "v213-active" : ""}><td><button onClick={() => { setSelected(o.code); setResourceQuery(""); setLevel("organization"); }}>{short(o.name)}<small>Код {o.code}</small></button></td><td>{fmt(o.yes)}</td><td className={o.no ? "v213-bad" : ""}>{fmt(o.no)}</td><td>{pct(o.yes, o.no)}</td><td>{previousCounts.has(o.code)
        ? delta(o.yes, o.no, previousCounts.get(o.code)!.yes, previousCounts.get(o.code)!.no) : "—"}</td></tr>)}</tbody></table>{!organizations.length && <p className="v213-empty">МО по фильтрам не найдены.</p>}</div></section>
    </div></>}
    {level === "organization" && <section className="v213-panel v213-detail">
      <div className="v213-filters"><label>Медицинская организация
        <select value={org?.code ?? ""} onChange={e => { setSelected(e.target.value); setResourceQuery(""); }}>
          <option value="">Выберите МО</option>
          {organizations.map(o => <option key={o.code} value={o.code}>{short(o.name)} · {o.code}</option>)}
        </select>
      </label></div>{org ? <><button className="v213-back" onClick={() => setLevel("ministry")}>К сводке МЗ РТ</button><h2>{short(org.name)}</h2><p className="v213-muted">Код {org.code} · государственная МО: {org.government ?? "не указано"} · И38: {org.incident ?? "не указано"}</p><div className="v213-summary"><b>{fmt(org.yes)} соответствуют</b><b>{fmt(org.no)} не соответствуют</b><b>{pct(org.yes, org.no)}</b></div><h3>Ресурсы для проверки</h3>
      {!verified ? <p>{resources
        ? "Итоги загруженных строк по этой МО расходятся со сводкой. Проверьте полноту и дату выгрузки."
        : `Загрузите исходный отчёт И_38.13 за ${report.date}, чтобы увидеть строки ресурсов.`}</p>
      : <>
        <div className="v213-filters">
          <label>Поиск по ID, филиалу, отделению или специальности<input value={resourceQuery} onChange={e => setResourceQuery(e.target.value)} /></label>
          <label><span><input type="checkbox" checked={issuesOnly} onChange={e => setIssuesOnly(e.target.checked)} /> Только «Не соответствуют»</span></label>
        </div>
        <div className="v213-tablewrap"><table>
          <thead><tr>{["ID ресурса", "Филиал", "Отделение", "Специальность", "Должность", "Кабинет", "Режим витрины", "Доступ к записи", "Федеральная запись", "Дата увольнения", "Итог"].map(label => <th key={label}>{label}</th>)}</tr></thead>
          <tbody>{resources!.filter(row => (!issuesOnly || !row.matches) &&
            [row.id, row.branch, row.department, row.specialty].some(value => value.toLocaleLowerCase("ru-RU").includes(resourceQuery.trim().toLocaleLowerCase("ru-RU"))))
            .map((row, index) => <tr key={`${row.id}-${index}`}>
              {[row.id, row.branch, row.department, row.specialty, row.position, row.cabinet, row.mode, row.access, row.federal, row.dismissal].map((value, column) => <td key={column}>{value || "—"}</td>)}
              <td className={row.matches ? "v213-good" : "v213-bad"}>{row.matches ? "Да" : "Нет"}</td>
            </tr>)}</tbody>
        </table></div>
        <p className="v213-muted">Сверьте режим витрины, федеральную запись, кабинет и статус сотрудника с настройками в МИС. Итог взят из отчёта И_38.13.</p>
      </>}
      <h3>Специальности и филиалы</h3><div className="v213-groups">{[...org.specialties].sort((a,b) => b.no - a.no).map(s => <details key={s.name}><summary><span>{s.name}</span><b className="v213-bad">{fmt(s.no)} нет</b><b className="v213-good">{fmt(s.yes)} да</b></summary><div className="v213-branches">{[...s.branches].sort((a,b) => b.no - a.no).map(b => <div key={b.name}><span>{b.name}</span><span>{fmt(b.no)} нет · {fmt(b.yes)} да</span></div>)}</div></details>)}</div></> : <><h2>Карточка МО</h2><p className="v213-muted">Выберите организацию в таблице, чтобы увидеть специальности и филиалы с наибольшим числом ресурсов, требующих исправления.</p></>}</section>}
    <details className="v213-method"><summary>Как читать отчёт и что проверить</summary><p>«Да» и «Нет» взяты из итогового признака соответствия исходника. Разрешение записи через федеральный сервис и режим «Принимает» показаны в первичном файле, но по отдельности не определяют итоговый признак. Для исправления конкретного ресурса сверяйте строку первичного отчёта по коду МО, специальности, филиалу и ID ресурса.</p><p>В исходнике есть 19 различных названий специальностей при формулировке «14 специальностей» в заголовке. Названия сохранены без искусственного объединения. У 42 МО не указан тип собственности — они доступны через фильтр «Тип не указан».</p><small>Источник: {report.source}. Данные сотрудников и ID ресурсов в публичный раздел не выгружаются.</small></details>
  </section>;
}
