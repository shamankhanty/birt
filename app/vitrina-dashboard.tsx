"use client";
import { useMemo, useState } from "react";
import reportData from "./vitrina-resource-report.json";
import resourceData from "./vitrina-resource-details.json";
import "./vitrina-dashboard.css";

type Branch = { name: string; yes: number; no: number };
type Specialty = { name: string; yes: number; no: number; branches: Branch[] };
type Organization = { code: string; name: string; government: string | null; incident: string | null; yes: number; no: number; specialties: Specialty[] };
type Report = { date: string; source: string; organizations: Organization[] };
const report = reportData as Report;
const details = resourceData as { date: string; columns: string[]; rows: (string | number)[][] };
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
  const [resourceQuery, setResourceQuery] = useState("");
  const [issuesOnly, setIssuesOnly] = useState(true);
  const [specialty, setSpecialty] = useState("");
  const [branch, setBranch] = useState("");
  const [department, setDepartment] = useState("");
  const [vitrinaMode, setVitrinaMode] = useState("");
  const [federalBooking, setFederalBooking] = useState("");
  const [activeResource, setActiveResource] = useState<number | null>(null);
  const [level, setLevel] = useState<"ministry" | "organization">("ministry");
  const organizations = useMemo(() => report.organizations.filter(o =>
    (government === "all" || (o.government ?? "unknown") === government) &&
    (incident === "all" || (o.incident ?? "unknown") === incident) &&
    (o.code.includes(query.trim()) || o.name.toLocaleLowerCase("ru-RU").includes(query.trim().toLocaleLowerCase("ru-RU")))
  ).sort((a, b) => sort === "name" ? a.name.localeCompare(b.name, "ru-RU")
    : sort === "share" ? (a.yes / (a.yes + a.no) - b.yes / (b.yes + b.no)) || b.no - a.no
    : sort === "yes" ? b.yes - a.yes : b.no - a.no), [government, incident, query, sort]);
  const resources = useMemo(() => details.rows.filter(row => row[0] === selected), [selected]);
  const specialties = [...new Set(resources.map(row => String(row[3])))].sort((a, b) => a.localeCompare(b, "ru-RU"));
  const branches = [...new Set(resources.filter(row => !specialty || row[3] === specialty).map(row => String(row[1])))].sort((a, b) => a.localeCompare(b, "ru-RU"));
  const departments = [...new Set(resources.filter(row => (!specialty || row[3] === specialty) && (!branch || row[1] === branch)).map(row => String(row[2])))].sort((a, b) => a.localeCompare(b, "ru-RU"));
  const vitrinaModes = [...new Set(resources.map(row => String(row[4])))].sort((a, b) => a.localeCompare(b, "ru-RU"));
  const federalOptions = [...new Set(resources.map(row => String(row[8])))].sort((a, b) => a.localeCompare(b, "ru-RU"));
  const filteredResources = useMemo(() => resources.filter(row =>
    (!vitrinaMode || row[4] === vitrinaMode) && (!federalBooking || row[8] === federalBooking) &&
    (!specialty || row[3] === specialty) && (!branch || row[1] === branch) && (!department || row[2] === department) &&
    (!issuesOnly || row[11] === 0) &&
    (!resourceQuery.trim() || row.some(value => String(value).toLocaleLowerCase("ru-RU").includes(resourceQuery.trim().toLocaleLowerCase("ru-RU"))))
  ), [resources, issuesOnly, resourceQuery, specialty, branch, department, vitrinaMode, federalBooking]);
  const activeIndex = activeResource !== null && activeResource < filteredResources.length ? activeResource : 0;
  const active = filteredResources[activeIndex];
  const totals = useMemo(() => organizations.reduce((a, o) => ({ yes: a.yes + o.yes, no: a.no + o.no }), { yes: 0, no: 0 }), [organizations]);
  const org = organizations.find(o => o.code === selected);
  return <section className="v213">
    <header className="v213-head"><div><h1>Витрина 2.0 — настройка ресурсов записи</h1><p>Контроль соответствия методическим рекомендациям · срез {report.date}</p></div><span className="v213-date">И_38.13 · 14 специальностей в названии отчёта</span></header>
    <div className="v213-filters">
      <button type="button" aria-pressed={level === "ministry"} onClick={() => setLevel("ministry")}>МЗ РТ</button>
      <button type="button" aria-pressed={level === "organization"} onClick={() => setLevel("organization")}>МО</button>
      <a className="v213-instruction" href="https://github.com/shamankhanty/birt/raw/refs/heads/main/instructions/vitrina-recording-2026.pdf" target="_blank" rel="noopener noreferrer">Инструкция по настройке записи ↗ <small>Письмо МЗ РТ с приложением · PDF, 61 стр.</small></a>
    </div>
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
    <div>
      <section className="v213-panel"><h2>Медицинские организации</h2><div className="v213-tablewrap"><table><thead><tr><th>МО</th><th>Соответствуют</th><th>Не соответствуют</th><th>Доля</th></tr></thead><tbody>{organizations.map(o => <tr key={o.code} className={selected === o.code ? "v213-active" : ""}><td><button onClick={() => { setSelected(o.code); setResourceQuery(""); setSpecialty(""); setBranch(""); setDepartment(""); setVitrinaMode(""); setFederalBooking(""); setActiveResource(null); setLevel("organization"); }}>{short(o.name)}<small>Код {o.code}</small></button></td><td>{fmt(o.yes)}</td><td className={o.no ? "v213-bad" : ""}>{fmt(o.no)}</td><td>{pct(o.yes, o.no)}</td></tr>)}</tbody></table>{!organizations.length && <p className="v213-empty">МО по фильтрам не найдены.</p>}</div></section>
    </div></>}
    {level === "organization" && <section className="v213-panel v213-detail">
      <div className="v213-filters"><label>Медицинская организация
        <select value={org?.code ?? ""} onChange={e => { setSelected(e.target.value); setResourceQuery(""); setSpecialty(""); setBranch(""); setDepartment(""); setVitrinaMode(""); setFederalBooking(""); setActiveResource(null); }}>
          <option value="">Выберите МО</option>
          {organizations.map(o => <option key={o.code} value={o.code}>{short(o.name)} · {o.code}</option>)}
        </select>
      </label></div>{org ? <><button className="v213-back" onClick={() => setLevel("ministry")}>К сводке МЗ РТ</button><h2>{short(org.name)}</h2><p className="v213-muted">Код {org.code} · государственная МО: {org.government ?? "не указано"} · И38: {org.incident ?? "не указано"}</p><div className="v213-summary"><b>{fmt(org.yes)} соответствуют</b><b>{fmt(org.no)} не соответствуют</b><b>{pct(org.yes, org.no)}</b></div><h3>Ресурсы для проверки</h3>
      <div className="v213-filters">
        <label>Специальность <select value={specialty} onChange={e => { setSpecialty(e.target.value); setBranch(""); setDepartment(""); setVitrinaMode(""); setFederalBooking(""); setActiveResource(null); }}><option value="">Все</option>{specialties.map(value => <option key={value} value={value}>{value || "Не указана"}</option>)}</select></label>
        <label>Филиал <select value={branch} onChange={e => { setBranch(e.target.value); setDepartment(""); setVitrinaMode(""); setFederalBooking(""); setActiveResource(null); }}><option value="">Все</option>{branches.map(value => <option key={value} value={value}>{value || "Не указан"}</option>)}</select></label>
        <label>Отделение <select value={department} onChange={e => { setDepartment(e.target.value); setActiveResource(null); }}><option value="">Все</option>{departments.map(value => <option key={value} value={value}>{value || "Не указано"}</option>)}</select></label>
        <label>Установка для витрины данных <select value={vitrinaMode} onChange={e => { setVitrinaMode(e.target.value); setActiveResource(null); }}><option value="">Все</option>{vitrinaModes.map(value => <option key={value} value={value}>{value || "Не указано"}</option>)}</select></label>
        <label>Запись через федеральный сервис <select value={federalBooking} onChange={e => { setFederalBooking(e.target.value); setActiveResource(null); }}><option value="">Все</option>{federalOptions.map(value => <option key={value} value={value}>{value || "Не указано"}</option>)}</select></label>
        <label>Результат <select value={issuesOnly ? "issues" : "all"} onChange={e => { setIssuesOnly(e.target.value === "issues"); setActiveResource(null); }}><option value="issues">Требуют исправления</option><option value="all">Все ресурсы</option></select></label>
        <label>Поиск по ID или сотруднику<input value={resourceQuery} onChange={e => { setResourceQuery(e.target.value); setActiveResource(null); }} placeholder="ID, сотрудник, кабинет…" /></label>
      </div>
      <p className="v213-muted">Показано {fmt(filteredResources.length)} из {fmt(resources.length)} ресурсов · срез {details.date}</p>
      {active ? <div className="v213-workspace">
        <div className={`v213-resource-list ${activeResource !== null ? "v213-mobile-hidden" : ""}`} aria-label="Список ресурсов">
          {filteredResources.map((row, index) => <button type="button" key={`${row[10]}-${index}`} className={`v213-resource-item ${active === row ? "v213-current" : ""}`} onClick={() => setActiveResource(index)}>
            <span><b>ID {row[10]}</b><b className={row[11] === 1 ? "v213-good" : "v213-bad"}>{row[11] === 1 ? "Да" : "Нет"}</b></span>
            <strong>{row[3] || "Специальность не указана"}</strong>
            <small>{row[1] || "Филиал не указан"}</small>
            <small>Врач / сотрудник: {row[5] || "не указан"}{row[6] ? ` · Кабинет: ${row[6]}` : ""}</small>
          </button>)}
        </div>
        <div className={`v213-resource-card ${activeResource === null ? "v213-mobile-hidden" : ""}`}>
          <button type="button" className="v213-back v213-mobile-back" onClick={() => setActiveResource(null)}>К списку ресурсов</button>
          <div className="v213-resource-card-head"><div><h4>ID {active[10]}</h4><p>{active[3]} · {active[1]}</p></div><b className={active[11] === 1 ? "v213-good" : "v213-bad"}>{active[11] === 1 ? "Соответствует" : "Требует исправления"}</b></div>
          <div className="v213-resource-fields">{details.columns.slice(1).map((label, index) => <div key={label}><span>{index === 4 ? "Врач / сотрудник (в отчёте — «Должность»)" : label}</span><strong>{index === 10 ? (active[11] === 1 ? "Да" : "Нет") : active[index + 1] || "Не указано"}</strong></div>)}</div>
          <div className="v213-resource-nav"><button type="button" disabled={activeIndex === 0} onClick={() => setActiveResource(activeIndex - 1)}>← Предыдущий</button><span>{activeIndex + 1} из {filteredResources.length}</span><button type="button" disabled={activeIndex === filteredResources.length - 1} onClick={() => setActiveResource(activeIndex + 1)}>Следующий →</button></div>
        </div>
      </div> : <p className="v213-empty">По выбранным условиям ресурсы не найдены.</p>}
      <h3>Специальности и филиалы</h3><div className="v213-groups">{[...org.specialties].sort((a,b) => b.no - a.no).map(s => <details key={s.name}><summary><span>{s.name}</span><b className="v213-bad">{fmt(s.no)} нет</b><b className="v213-good">{fmt(s.yes)} да</b></summary><div className="v213-branches">{[...s.branches].sort((a,b) => b.no - a.no).map(b => <div key={b.name}><span>{b.name}</span><span>{fmt(b.no)} нет · {fmt(b.yes)} да</span></div>)}</div></details>)}</div></> : <><h2>Карточка МО</h2><p className="v213-muted">Выберите организацию в таблице, чтобы увидеть специальности и филиалы с наибольшим числом ресурсов, требующих исправления.</p></>}</section>}
    <details className="v213-method"><summary>Как читать отчёт и что проверить</summary><p>«Да» и «Нет» взяты из итогового признака соответствия исходника. Разрешение записи через федеральный сервис и режим «Принимает» показаны в первичном файле, но по отдельности не определяют итоговый признак. Строки ресурсов доступны в карточке МО с поиском по всем колонкам.</p><p>В исходнике есть 19 различных названий специальностей при формулировке «14 специальностей» в заголовке. Названия сохранены без искусственного объединения. У 42 МО не указан тип собственности — они доступны через фильтр «Тип не указан».</p><small>Источник: {report.source}. </small></details>
  </section>;
}
