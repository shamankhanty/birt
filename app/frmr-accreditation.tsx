"use client";
import { useMemo, useState } from "react";
import snapshot from "./frmr-accreditation.json";
import styles from "./frmr-accreditation.module.css";

type IssueKey = "missing" | "expired" | "cabinet" | "smpMissing" | "smpExpired";
type Issue = { count: number; roles: (string | number)[][] };
type Organization = {
  oid: string; name: string; type: string;
  main: number[] | null; smp: number[] | null;
  issues: Record<IssueKey, Issue>;
};
const rows = snapshot.rows as unknown as Organization[];
const issues: { key: IssueKey; title: string; action: string }[] = [
  { key: "missing", title: "Нет аккредитации / сертификата", action: "Проверить документы сотрудника и внести актуальные сведения в ФРМР." },
  { key: "expired", title: "Просроченная аккредитация", action: "Проверить срок действия документа и необходимость прохождения аккредитации." },
  { key: "cabinet", title: "Нет кабинета / отделения", action: "Сверить место работы и привязку к подразделению в ФРМО и ФРМР." },
  { key: "smpMissing", title: "СМП · нет аккредитации / сертификата", action: "Сверить документы и сведения по занятостям СМП." },
  { key: "smpExpired", title: "СМП · просроченная аккредитация", action: "Проверить срок действия документа по занятости СМП." },
];
const fmt = (n: number) => new Intl.NumberFormat("ru-RU").format(n);
const pct = (n: number, d: number) => d > 0 ? (100 * n / d).toLocaleString("ru-RU", { maximumFractionDigits: 1 }) + "%" : "—";
type SortKey = "name" | "accredited" | "unmarked" | "expired";
const columns: { key: SortKey; label: string }[] = [
  { key: "name", label: "МО" },
  { key: "accredited", label: "С аккредитацией / сертификатом" },
  { key: "unmarked", label: "Без отметки, занятостей" },
  { key: "expired", label: "Просрочено*" },
];
const sortValue = (r: Organization, key: Exclude<SortKey, "name">): number | null => {
  if (key === "expired") return r.issues.expired.count;
  if (!r.main) return null;
  if (key === "unmarked") return r.main[0] - r.main[1];
  return r.main[0] > 0 ? r.main[1] / r.main[0] : null;
};
const sumPair = (key: "main" | "smp") => rows.reduce((a, r) => r[key] ? [a[0] + r[key]![0], a[1] + r[key]![1]] : a, [0, 0]);

export default function FrmrAccreditation({ targetOid, onOpen }: { targetOid: string | null; onOpen: (oid: string | null) => void }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | IssueKey>("all");
  const [sort, setSort] = useState<SortKey>("accredited");
  const [direction, setDirection] = useState<"asc" | "desc">("asc");
  const sortBy = (key: SortKey) => {
    if (key === sort) setDirection(d => d === "asc" ? "desc" : "asc");
    else { setSort(key); setDirection(key === "name" || key === "accredited" ? "asc" : "desc"); }
  };
  const [detailIssue, setDetailIssue] = useState<IssueKey>("missing");
  const [expanded, setExpanded] = useState(false);
  const selected = rows.find(r => r.oid === targetOid);
  const absent = snapshot.absent.find(r => r.oid === targetOid);
  const main = sumPair("main"), smp = sumPair("smp");
  const totals = issues.map(i => ({ ...i, count: rows.reduce((n, r) => n + r.issues[i.key].count, 0) }));
  const shown = useMemo(() => rows.filter(r =>
    r.name.toLocaleLowerCase("ru").includes(query.trim().toLocaleLowerCase("ru")) &&
    (filter === "all" || r.issues[filter].count > 0)
  ).sort((a, b) => {
    const tie = a.name.localeCompare(b.name, "ru");
    if (sort === "name") return (direction === "asc" ? 1 : -1) * tie;
    const av = sortValue(a, sort), bv = sortValue(b, sort);
    if (av === null) return bv === null ? tie : 1;
    if (bv === null) return -1;
    return (direction === "asc" ? av - bv : bv - av) || tie;
  }), [query, filter, sort, direction]);
  const open = (oid: string | null) => { setExpanded(false); setDetailIssue("missing"); onOpen(oid); };
  if (absent) return <section className={styles.root}><button className={styles.back} onClick={() => open(null)}>← Все государственные МО</button><h1>{absent.name}</h1><p>{absent.type} · OID {absent.oid}</p><p>Нет строки в выгрузке ФРМР на {snapshot.date}. Проверьте OID и наличие данных в источнике.</p></section>;
  if (selected) {
    const current = issues.find(i => i.key === detailIssue)!;
    const data = selected.issues[detailIssue];
    return <section className={styles.root}>
      <button className={styles.back} onClick={() => open(null)}>← Все государственные МО</button>
      <header><div className={styles.eyebrow}>ФРМР · Карточка МО</div><h1>{selected.name}</h1>
        <p>{selected.type} · Срез на {snapshot.date}</p><small>OID {selected.oid}</small></header>
      <div className={styles.cards}>{(["main", "smp"] as const).map(key => {
        const pair = selected[key]; return <article className={styles.card} key={key}>
          <div>{key === "main" ? "Занятости МР" : "Занятости СМП"}</div>
          <strong>{pair ? pct(pair[1], pair[0]) : "Нет данных"}</strong>
          <small>{pair ? fmt(pair[1]) + " из " + fmt(pair[0]) + " с аккредитацией / сертификатом" : "Нет строки в выгрузке"}</small>
        </article>;
      })}</div>
      <h2>Проблемы и действия</h2>
      <div className={styles.tabs}>{totals.map(i => <button key={i.key} className={detailIssue === i.key ? styles.active : ""} onClick={() => {setDetailIssue(i.key); setExpanded(false);}}>{i.title} · {fmt(selected.issues[i.key].count)}</button>)}</div>
      <article className={styles.panel}><h3>{current.title}</h3><p>{current.action}</p>
        <table><thead><tr><th>Должность в ФРМР</th><th>Карточек</th></tr></thead><tbody>
          {(expanded ? data.roles : data.roles.slice(0, 15)).map(([role, count]) => <tr key={String(role)}><td>{role}</td><td>{count}</td></tr>)}
        </tbody></table>
        {data.count === 0 && <p>В списке выгрузки записей нет.</p>}
        {data.roles.length > 15 && <button className={styles.back} onClick={() => setExpanded(!expanded)}>{expanded ? "Свернуть" : "Показать все должности"}</button>}
      </article>
      <p className={styles.note}>Числа в списках относятся к уникальным ID карточек внутри категории. Категории могут пересекаться. Для исправления конкретной записи используйте исходную выгрузку и защищённый доступ к ФРМР.</p>
    </section>;
  }
  return <section className={styles.root}>
    <header><div className={styles.eyebrow}>Кадровые данные · Государственные МО</div><h1>ФРМР · Аккредитация</h1>
      <p>Контроль заполнения сведений об аккредитации и сертификатах</p><small>Срез на {snapshot.date} · {snapshot.source}</small></header>
    <div className={styles.cards}>
      <article className={styles.card}><div>Государственные МО в срезе</div><strong>{fmt(rows.length)}</strong><small>По реестру БИРТ</small></article>
      {([["Занятости МР", main], ["Занятости СМП", smp]] as const).map(([label, pair]) =>
        <article className={styles.card} key={label}><div>{label} с аккредитацией / сертификатом</div><strong>{pct(pair[1], pair[0])}</strong><small>{fmt(pair[1])} из {fmt(pair[0])}</small></article>)}
    </div>
    <h2>Проблемы в выгрузке</h2>
    <div className={styles.issueGrid}>{totals.map(i => <button className={styles.issue} key={i.key} onClick={() => setFilter(filter === i.key ? "all" : i.key)} aria-pressed={filter === i.key}>
      <span>{i.title}</span><b>{fmt(i.count)}</b></button>)}</div>
    <h2>Медицинские организации</h2>
    <div className={styles.controls}>
      <input aria-label="Поиск МО" placeholder="Поиск по названию МО" value={query} onChange={e => setQuery(e.target.value)} />
      <select aria-label="Категория проблемы" value={filter} onChange={e => setFilter(e.target.value as "all" | IssueKey)}>
        <option value="all">Все проблемы</option>{issues.map(i => <option key={i.key} value={i.key}>{i.title}</option>)}
      </select>
      <small>Нажмите на заголовок столбца для сортировки.</small>
    </div>
    <div className={styles.tableWrap}><table><thead><tr>{columns.map(col => <th key={col.key} scope="col" aria-sort={sort === col.key ? direction === "asc" ? "ascending" : "descending" : "none"}>
      <button type="button" className={styles.link} onClick={() => sortBy(col.key)}>{col.label} <span aria-hidden="true">{sort === col.key ? direction === "asc" ? "↑" : "↓" : "↕"}</span></button>
    </th>)}</tr></thead>
      <tbody>{shown.map(r => <tr key={r.oid}><td><button className={styles.link} onClick={() => open(r.oid)}>{r.name} →</button></td>
        <td>{r.main ? pct(r.main[1], r.main[0]) + " · " + fmt(r.main[1]) + " / " + fmt(r.main[0]) : "Нет данных"}</td>
        <td>{r.main ? fmt(r.main[0] - r.main[1]) : "—"}</td><td>{fmt(r.issues.expired.count)}</td></tr>)}</tbody>
    </table></div>
    {!shown.length && <p>МО по выбранным условиям не найдены.</p>}
    <details className={styles.panel}><summary>МО без строки в выгрузке · {snapshot.absent.length}</summary>{snapshot.absent.map(r => <button key={r.oid} className={styles.link} onClick={() => open(r.oid)}>{r.name} →</button>)}</details>
    <p className={styles.note}>Доля рассчитана по занятостям из листов «ФРМР» и «ФРМР СМП». Разность отражает отсутствие отметки в выгрузке. *Просрочено — уникальные карточки из отдельного списка. Категории и СМП нельзя суммировать с общим итогом. Фактический статус подтверждается по документам.</p>
  </section>;
}
