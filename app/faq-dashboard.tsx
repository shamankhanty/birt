"use client";

import { useEffect, useMemo, useState } from "react";
import rawItems from "./faq-data.json";

export const topics = ["СЭМД 500+", "Эпикризы и ТВСП", "ТМК и ЛВН через МАХ", "Запись на приём, И38 и Витрина", "Профосмотры", "СЭМД и РЭМД", "Электронный путевой лист и оснащение", "Организационные вопросы"] as const;
type Topic = typeof topics[number];
type MetricId = "egpu" | "doctor500_dentist";
type KnowledgeItem = typeof rawItems[number] & { sourceNumber: number; status: "ready" | "pending"; source: string; updatedAt: string; metrics: string[]; attachments: string[] };

const specialty500 = ["doctor500_pediatrician", "doctor500_therapist", "doctor500_gp", "doctor500_cardiologist", "doctor500_oncologist", "doctor500_obgyn", "doctor500_surgeon", "doctor500_ophthalmologist", "doctor500_dentist"];
// Одна связь может вести к нескольким показателям; текст ответа хранится только здесь.
const questionMetrics: Record<number, string[]> = {
  1: ["hospital", "federal:agreement:32"], 2: ["tvspStationary", "federal:agreement:32"],
  3: ["doctor500_therapist", "doctor500_pediatrician"], 4: ["remdErrors", "federal:agreement:29"],
  5: ["tmkMaxCount"], 6: ["visitMax"], 7: ["doctor500_ophthalmologist"],
  8: ["gisOms", "federal:agreement:1"], 9: ["tmkMaxCount"], 10: ["tmkMaxCount", "elnMaxCount"],
  11: specialty500, 12: ["doctor500_surgeon"], 13: ["doctor500_cardiologist"],
  14: ["semd228", "federal:agreement:31"], 15: ["incident38"], 16: specialty500,
  17: ["tmkMaxCount", "waybill"], 18: ["waybill"],
  19: ["remdErrors", "federal:agreement:29"], 20: ["remdErrors", "federal:agreement:29"],
  21: ["remdErrors", "federal:agreement:29"], 22: ["remdErrors", "federal:agreement:29"],
  23: specialty500, 24: ["hospital", "federal:agreement:32"], 25: ["incident38"],
  26: ["tmkMaxCount"], 27: ["doctor500_dentist"], 28: ["incident38"],
  29: ["semd"], 30: ["tmkMaxCount", "elnMaxCount"], 31: ["tmkMaxCount", "elnMaxCount"],
  32: ["vitrina"], 33: ["tmkMaxCount", "elnMaxCount"], 34: ["remdErrors", "federal:agreement:29"],
  35: [], 36: [], 37: ["tmkMaxCount", "elnMaxCount"], 38: ["tmkMaxCount"],
  39: ["visitMax"], 40: specialty500, 41: ["tmkMaxCount"],
  42: ["remdErrors", "federal:agreement:22"],
  43: ["tmkMaxCount", "elnMaxCount"], 44: ["tmkMaxCount", "elnMaxCount"],
};
const titles = ["Расхождения в отчётах по выписным эпикризам", "Учёт ТВСП и диагностических кабинетов", "СЭМД 500+ в специализированных МО и у совместителей", "Паспортные данные для СЭМД 49", "Запись на ТМК к врачу другого профиля", "Условия учёта записи через МАХ", "СЭМД 500+ у офтальмологов на профосмотрах", "Сроки исправления ошибок после подписания СЭМД", "Допустимые случаи ТМК и оформление для ОМС", "Дефектная ведомость по ТМК и ЭЛН", "Учёт врачей с длительным отсутствием в ФРМР", "СЭМД 500+ у детских хирургов на неполной ставке", "СЭМД 500+ у детских кардиологов", "СЭМД 122/228 при профосмотрах детей", "Слоты И38 у стоматологов на профосмотрах", "СЭМД 500+ при закрытии диспансеризации", "Оснащение врачей и водителей смартфонами", "Методика и контроль показателей ЭПЛ", "Системные ошибки регистрации СЭМД", "Понятные сообщения об ошибках валидации", "Обязательные поля при автоматическом формировании СЭМД", "СНИЛС пациента для регистрации СЭМД", "Учёт доли ставки в показателе 500+", "Автоматическое создание СЭМД 233", "Учёт отпусков врачей в доступности слотов", "Ошибки создания комнаты ТМК", "СЭМД 500+ у стоматологов-совместителей", "Слоты кабинетов без предварительной записи", "Автоматическое формирование контролируемых видов СЭМД", "Контроль места проведения ТМК при закрытии случая", "Условия учёта ТМК: ссылка, соединение и СЭМД 40", "Отображение СП и ТВСП на Витрине", "Учёт ЭЛН при ТМК в разных случаях", "Разделение ошибок МО и технических ошибок шлюза", "Предварительная сверка показателей перед ВКС", "Распределение ответственности между ИТ и МО", "Низкая востребованность ТМК и МАХ пациентами", "Запись на ТМК через ГИС и формирование СЭМД 40", "Упрощение записи через МАХ", "Исключение врачей на неполной ставке из 500+", "Личные аккаунты МАХ для проведения ТМК", "Подписание СЭМД и исправление реестров ОМС", "Количество посещений для закрытия ЛВН через МАХ", "Разные специальности врачей при закрытии ЛВН"];

export const knowledgeItems: KnowledgeItem[] = rawItems.map((item) => ({
  ...item, sourceNumber: item.id, status: item.answer && !item.needsReview ? "ready" : "pending",
  source: "«Все вопросы (1).docx»", updatedAt: "03.12.2026",
  metrics: questionMetrics[item.id] ?? [], attachments: [],
}));
const inProgress = (item: KnowledgeItem) => item.status === "pending";
const title = (item: KnowledgeItem) => titles[item.id - 1] || item.question.replace(/\s+/g, " ");
const questionLink = (id: number) => `?tab=faq&faq=question-${id}`;
const categoryLink = (topic: string) => `?tab=faq&faqCategory=${encodeURIComponent(topic)}`;

function Item({ item, open, onToggle, compact = false }: { item: KnowledgeItem; open: boolean; onToggle: () => void; compact?: boolean }) {
  return <details className="faqItem" id={`question-${item.id}`} open={open}>
    <summary onClick={(event) => { event.preventDefault(); onToggle(); }}>
      <span className="faqNumber">№ {item.sourceNumber}</span><span className="faqQuestionTitle">{title(item)}</span>
      {!compact && <span className={`faqStatus ${inProgress(item) ? "pending" : ""}`}>{inProgress(item) ? "В проработке" : "Есть ответ"}</span>}
    </summary>
    <div className="faqText"><p>{item.question}</p><div className="faqAnswer"><h4>Ответ</h4><p>{item.answer || "Ответ в исходном документе отсутствует."}</p>{item.needsReview && <p>Ответ требует уточнения по исходным материалам.</p>}</div>
      {!compact && <p className="faqMeta">Источник: {item.source} · актуализация: {item.updatedAt} · <a href={questionLink(item.id)}>прямая ссылка</a></p>}
    </div>
  </details>;
}

export function KnowledgeInline({ metric }: { metric: MetricId }) {
  const [expanded, setExpanded] = useState(false);
  const [open, setOpen] = useState<number[]>([]);
  const items = knowledgeItems.filter((item) => item.metrics.includes(metric));
  if (!items.length) return null;
  return <section className="knowledgeInline" aria-label="Вопросы и ответы по показателю" style={{ width: "100%", margin: "8px 0 12px" }}>
    <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)} style={{ border: "1px solid #d5dfe9", borderRadius: 6, background: expanded ? "#e8f0f8" : "transparent", padding: "5px 10px", color: "inherit", font: "inherit", fontSize: 13, cursor: "pointer" }}>ⓘ Вопросы и ответы ({items.length})</button>
    {expanded && <div style={{ marginTop: 10, padding: "0 16px", border: "1px solid #dfe8e3", borderRadius: 10, background: "#fff" }}>{items.map((item) => <details key={item.id} open={open.includes(item.id)} style={{ borderBottom: "1px solid #dfe8e3", fontSize: 15, lineHeight: 1.6 }}><summary onClick={(event) => { event.preventDefault(); setOpen((value) => value.includes(item.id) ? value.filter((id) => id !== item.id) : [...value, item.id]); }} style={{ cursor: "pointer", padding: "12px 0", fontWeight: 600 }}>№ {item.sourceNumber}. {title(item)}</summary><div style={{ paddingBottom: 16, overflowWrap: "anywhere" }}><p style={{ whiteSpace: "pre-wrap" }}>{item.question}</p><div style={{ padding: 14, borderRadius: 8, background: "#f3f7f4", borderLeft: "3px solid #268c64" }}><strong>Ответ</strong><p style={{ whiteSpace: "pre-wrap", marginBottom: 0 }}>{item.answer}</p></div></div></details>)}</div>}
  </section>;
}

export default function FaqDashboard() {
  const params = typeof window === "undefined" ? new URLSearchParams() : new URLSearchParams(window.location.search);
  const requestedQuestion = Number((params.get("faq") || "").replace("question-", ""));
  const requestedTopic = params.get("faqCategory") || "";
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<Topic | "">(topics.includes(requestedTopic as Topic) ? requestedTopic as Topic : "");
  const [status, setStatus] = useState<"" | "ready" | "pending">("");
  const [openIds, setOpenIds] = useState<number[]>(Number.isInteger(requestedQuestion) && requestedQuestion > 0 ? [requestedQuestion] : []);
  useEffect(() => { if (requestedQuestion) document.getElementById(`question-${requestedQuestion}`)?.scrollIntoView({ block: "center" }); }, [requestedQuestion]);
  const matches = useMemo(() => { const words = query.toLocaleLowerCase("ru").trim().split(/\s+/).filter(Boolean); return knowledgeItems.filter((item) => (!status || item.status === status) && words.every((word) => `${item.id} ${title(item)} ${item.question} ${item.answer} ${item.topic}`.toLocaleLowerCase("ru").includes(word))); }, [query, status]);
  const filtered = matches.filter((item) => !topic || item.topic === topic);
  const pending = knowledgeItems.filter(inProgress).length;
  const setSelection = (nextTopic: Topic | "", nextStatus = status) => { setTopic(nextTopic); setStatus(nextStatus); setOpenIds([]); };
  return <section className="faqWorkspace" aria-label="Вопросы и ответы">
    <style>{`
      .faqWorkspace{color:var(--ink,#18362d);min-width:0}.faqHead,.faqToolbar,.faqMainHead,.faqActions{display:flex;gap:12px;align-items:center;flex-wrap:wrap}.faqHead{justify-content:space-between;margin:0 0 16px}.faqHead h1{font-size:25px;margin:0 0 4px}.faqSub,.faqMeta{color:var(--muted,#6e7f79);font-size:12px;margin:0}.faqStats{display:flex;gap:14px;font-size:12px;color:var(--muted,#6e7f79)}.faqStats b{font-size:16px;margin-right:4px;color:inherit}.faqToolbar{margin-bottom:14px}.faqSearch{flex:1 1 280px;min-width:0;border:1px solid var(--line,#dfe8e3);border-radius:9px;padding:10px 12px;font:inherit}.faqFilters{display:flex;padding:3px;border:1px solid var(--line,#dfe8e3);border-radius:9px}.faqWorkspace button{font:inherit;cursor:pointer}.faqFilters button,.faqActions button,.knowledgeInline>button{border:0;background:transparent;padding:7px 10px;border-radius:6px;font-size:12px}.faqFilters button[aria-pressed=true],.knowledgeInline>button{background:#176653;color:#fff;font-weight:700}.faqLayout{display:grid;grid-template-columns:232px minmax(0,1fr);gap:14px}.faqNav,.faqMain{background:var(--faq-surface,#fff);border:1px solid var(--line,#dfe8e3);border-radius:12px;min-width:0}.faqNav{padding:8px}.faqNav h2{font-size:11px;color:var(--muted,#6e7f79);margin:8px 9px;text-transform:uppercase}.faqNav button{width:100%;display:grid;grid-template-columns:minmax(0,1fr) auto;text-align:left;gap:8px;border:0;background:transparent;padding:10px 9px;border-radius:7px;font-size:13px}.faqNav button[aria-pressed=true]{background:#176653;color:#fff;font-weight:700}.faqCount{font-size:12px;color:var(--muted,#6e7f79)}.faqNav button[aria-pressed=true] .faqCount{color:#fff}.faqMain{padding:18px}.faqMainHead{justify-content:space-between;margin-bottom:12px}.faqMainHead h2{font-size:19px;margin:0}.faqGroup{margin:0 0 20px}.faqGroup h3{font-size:12px;color:var(--muted,#6e7f79);margin:0 0 6px}.faqItem{border-bottom:1px solid var(--line,#dfe8e3)}.faqItem summary{list-style:none;display:grid;grid-template-columns:38px minmax(0,1fr) auto 18px;gap:9px;align-items:center;cursor:pointer;padding:13px 2px;font-size:15px;line-height:1.45}.faqItem summary::-webkit-details-marker{display:none}.faqItem summary:after{content:"+";font-size:19px;color:var(--muted,#6e7f79);grid-column:4;text-align:center}.faqItem[open] summary:after{content:"−"}.faqNumber,.faqStatus{font-size:11px;color:var(--muted,#6e7f79)}.faqStatus{color:#247a59;white-space:nowrap}.faqStatus.pending{color:#9b690b}.faqQuestionTitle{font-weight:650;overflow-wrap:anywhere}.faqText{padding:4px 4px 16px 47px;font-size:15px;line-height:1.58;overflow-wrap:anywhere}.faqText p{white-space:pre-wrap;margin:0 0 12px}.faqAnswer{background:var(--soft,#f3f7f4);padding:12px 14px;border-radius:8px;border-left:3px solid var(--green,#268c64)}.faqAnswer h4{font-size:11px;color:var(--muted,#6e7f79);margin:0 0 7px}.faqMeta{margin-top:10px!important}.knowledgeInline{width:100%;margin:8px 0 12px}.knowledgeInlineList{margin-top:10px;border:1px solid #dfe8e3;border-radius:10px;padding:0 12px}.knowledgeInline .faqText{padding-left:42px}.knowledgeInline .faqItem summary{font-size:14px;grid-template-columns:38px minmax(0,1fr) 18px}.knowledgeInline .faqItem summary:after{grid-column:3}.faqSource{margin:13px 0 0}@media(max-width:900px){.faqLayout{grid-template-columns:1fr}.faqNav{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:3px}.faqNav h2{grid-column:1/-1}}@media(max-width:600px){.faqMain{padding:12px}.faqItem summary{grid-template-columns:34px minmax(0,1fr) 15px}.faqStatus{grid-column:2;grid-row:2}.faqItem summary:after{grid-column:3;grid-row:1}.faqText{padding-left:3px}}
    `}</style>
    <header className="faqHead"><div><h1>Вопросы и ответы</h1><p className="faqSub">Единая база знаний для медицинских организаций</p></div><div className="faqStats"><span><b>{knowledgeItems.length}</b>вопроса</span><span><b>{knowledgeItems.length - pending}</b>с ответами</span><span><b>{pending}</b>в проработке</span></div></header>
    <div className="faqToolbar"><input className="faqSearch" aria-label="Поиск вопросов и ответов" placeholder="Поиск по номеру, вопросу или ответу" value={query} onChange={(event) => { setQuery(event.target.value); setOpenIds([]); }} /><div className="faqFilters" role="group" aria-label="Статус ответа">{[["", "Все"], ["ready", "С ответами"], ["pending", "В проработке"]].map(([value, label]) => <button key={value} type="button" aria-pressed={status === value} onClick={() => setSelection(topic, value as typeof status)}>{label}</button>)}</div></div>
    <div className="faqLayout"><nav className="faqNav" aria-label="Тематические категории"><h2>Категории</h2>{["", ...topics].map((current) => <button key={current} type="button" aria-pressed={topic === current} onClick={() => setSelection(current as Topic | "")}><span>{current || "Все категории"}</span><span className="faqCount">{matches.filter((item) => !current || item.topic === current).length}</span></button>)}</nav>
      <main className="faqMain"><div className="faqMainHead"><h2>{topic || "Все вопросы"}</h2><div className="faqActions"><span className="faqCount">Найдено: {filtered.length}</span><button type="button" disabled={!filtered.length || filtered.every((item) => openIds.includes(item.id))} onClick={() => setOpenIds(filtered.map((item) => item.id))}>Развернуть все</button><button type="button" disabled={!filtered.some((item) => openIds.includes(item.id))} onClick={() => setOpenIds([])}>Свернуть все</button></div></div>
        {topics.filter((current) => filtered.some((item) => item.topic === current)).map((current) => <section className="faqGroup" key={current}>{!topic && <h3><a href={categoryLink(current)}>{current}</a></h3>}{filtered.filter((item) => item.topic === current).map((item) => <Item key={item.id} item={item} open={openIds.includes(item.id)} onToggle={() => setOpenIds((value) => value.includes(item.id) ? value.filter((id) => id !== item.id) : [...value, item.id])} />)}</section>)}
        {!filtered.length && <p className="faqSub">Нет вопросов по выбранным условиям.</p>}</main></div>
    <p className="faqSource">Источник: «Все вопросы (1).docx». Формулировки и ответы переданы без сокращения; если ответа нет в исходнике, он не подменяется предположением.</p>
  </section>;
}
