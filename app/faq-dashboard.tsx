"use client";

import { useEffect, useMemo, useState } from "react";
import rawItems from "./faq-data.json";
import { formatFaqText } from "./faq-format.mjs";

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

type FaqIconName = "chat" | "layers" | "check" | "clock" | "search" | "grid" | "file" | "clipboard" | "monitor" | "calendar" | "pulse" | "truck" | "settings";
const faqIconPaths: Record<FaqIconName, string> = {
  chat: "M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4V6a2 2 0 0 1 1-2z M8 9h9 M8 13h6",
  layers: "m12 3 10 5-10 5L2 8l10-5z M2 12l10 5 10-5 M2 16l10 5 10-5",
  check: "m5 12 4 4L19 6",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 7v5l3 2",
  search: "M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M15 15l6 6",
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  file: "M5 3h9l5 5v13H5z M14 3v6h5 M8 13h8 M8 17h8",
  clipboard: "M9 5H5v16h14V5h-4 M9 3h6v4H9z M8 12h8 M8 16h6",
  monitor: "M3 4h18v13H3z M12 17v4 M8 21h8",
  calendar: "M3 5h18v16H3z M7 3v4 M17 3v4 M3 10h18 M7 14h3 M14 14h3",
  pulse: "M2 12h5l3-7 4 14 3-7h5",
  truck: "M2 5h13v13H2z M15 10h4l3 4v4h-7 M5 18a2 2 0 1 0 4 0 M17 18a2 2 0 1 0 4 0",
  settings: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M19 5l-2 2 M7 17l-2 2",
};
const faqTopicIcons: FaqIconName[] = ["grid", "file", "clipboard", "monitor", "calendar", "pulse", "layers", "truck", "settings"];
function FaqIcon({ name }: { name: FaqIconName }) {
  return <svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={faqIconPaths[name]} /></svg>;
}

// Shared by the FAQ workspace and the indicator detail panels.
export function FaqBody({ item, field, fallback = "" }: { item: KnowledgeItem; field: "question" | "answer"; fallback?: string }) {
  const blocks = formatFaqText(item[field] || fallback, item.id, field);
  return <div className="faqReflow" style={{ width: "100%", maxWidth: "none", minWidth: 0, whiteSpace: "normal", overflowWrap: "anywhere", display: "grid", gap: 8 }}>
    {blocks.map((block, index) => block.kind === "table"
      ? <pre key={index} aria-label="Таблица из исходного документа" tabIndex={0} style={{ maxWidth: "100%", minWidth: 0, overflowX: "auto", whiteSpace: "pre", fontSize: 12, margin: 0, padding: 10, background: "#f5f8f7", borderRadius: 8 }}>{block.text}</pre>
      : <p key={index} style={{ width: "100%", maxWidth: "none", whiteSpace: "normal", margin: 0, overflowWrap: "anywhere" }}>{block.text}</p>)}
  </div>;
}

function Item({ item, open, onToggle, compact = false }: { item: KnowledgeItem; open: boolean; onToggle: () => void; compact?: boolean }) {
  return <details className="faqItem" id={`question-${item.id}`} open={open}>
    <summary onClick={(event) => { event.preventDefault(); onToggle(); }}>
      <span className="faqNumber">№ {item.sourceNumber}</span><span className="faqQuestionTitle">{title(item)}</span>
      {!compact && <span className={`faqStatus ${inProgress(item) ? "pending" : ""}`}><FaqIcon name={inProgress(item) ? "clock" : "check"} />{inProgress(item) ? "В проработке" : "Есть ответ"}</span>}
    </summary>
    <div className="faqText"><div className="faqQuestionBody"><FaqBody item={item} field="question" /></div><div className={`faqAnswer ${inProgress(item) ? "pending" : ""}`}><h4><FaqIcon name={inProgress(item) ? "clock" : "check"} />Ответ</h4><FaqBody item={item} field="answer" fallback="Ответ в исходном документе отсутствует." />{item.needsReview && <p>Ответ требует уточнения по исходным материалам.</p>}</div>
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
    {expanded && <div style={{ marginTop: 10, padding: "0 16px", border: "1px solid #dfe8e3", borderRadius: 10, background: "#fff" }}>{items.map((item) => <details key={item.id} open={open.includes(item.id)} style={{ borderBottom: "1px solid #dfe8e3", fontSize: 15, lineHeight: 1.6 }}><summary onClick={(event) => { event.preventDefault(); setOpen((value) => value.includes(item.id) ? value.filter((id) => id !== item.id) : [...value, item.id]); }} style={{ cursor: "pointer", padding: "12px 0", fontWeight: 600 }}>№ {item.sourceNumber}. {title(item)}</summary><div style={{ paddingBottom: 16, overflowWrap: "anywhere" }}><FaqBody item={item} field="question" /><div style={{ padding: 14, borderRadius: 8, background: "#f3f7f4", borderLeft: "3px solid #268c64" }}><strong>Ответ</strong><FaqBody item={item} field="answer" fallback="Ответ в проработке" /></div></div></details>)}</div>}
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
      .faqWorkspace{color:#102a27;min-width:0;container-type:inline-size}
      .faqWorkspace button{font:inherit;cursor:pointer}
      .faqWorkspace button:focus-visible,.faqWorkspace a:focus-visible,.faqWorkspace summary:focus-visible{outline:2px solid #168766;outline-offset:3px}
      .faqWorkspace .faqHead,.faqWorkspace .faqToolbar,.faqWorkspace .faqMainHead,.faqWorkspace .faqActions{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
      .faqWorkspace .faqHead{justify-content:space-between;margin:0 0 18px;padding:8px 0}
      .faqWorkspace .faqHeading{display:flex;align-items:center;gap:16px;min-width:0}
      .faqWorkspace .faqHeadingIcon{display:grid;place-items:center;flex:none;width:62px;height:62px;color:#0b7056;background:#dbf0e9;border-radius:17px}
      .faqWorkspace .faqHeadingIcon svg{width:32px;height:32px}
      .faqWorkspace .faqHead h1{font-size:clamp(23px,3cqi,34px);line-height:1.15;letter-spacing:-.035em;margin:0 0 6px}
      .faqWorkspace .faqSub,.faqWorkspace .faqMeta{font-size:13px;color:#637a74;margin:0}
      .faqWorkspace .faqStats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
      .faqWorkspace .faqStat{display:flex;align-items:center;gap:10px;background:#f8fcfa;border:1px solid #d5e8e0;border-radius:13px;padding:12px 14px;min-width:120px;box-shadow:0 5px 16px #163d3010}
      .faqWorkspace .faqStatIcon{display:grid;place-items:center;width:34px;height:34px;background:#e1f1eb;border-radius:50%;color:#0e7357;flex:none}
      .faqWorkspace .faqStat.ready .faqStatIcon{background:#d9f0e1;color:#288649}
      .faqWorkspace .faqStat.pending{background:#fffcf6;border-color:#eee3cf}
      .faqWorkspace .faqStat.pending .faqStatIcon{background:#faedd5;color:#a36512}
      .faqWorkspace .faqStat b{display:block;color:#123e33;font-size:25px;line-height:1.05;font-variant-numeric:tabular-nums}
      .faqWorkspace .faqStat small{display:block;font-size:11px;color:#526b63;white-space:nowrap;margin-top:3px}
      .faqWorkspace .faqToolbar{margin:0 0 20px;gap:12px}
      .faqWorkspace .faqSearchWrap{display:flex;align-items:center;gap:10px;flex:1 1 280px;min-width:0;padding:0 14px;border:1px solid #d6e5df;border-radius:12px;background:#fff;color:#617971;box-shadow:0 3px 12px #163d3008}
      .faqWorkspace .faqSearchWrap:focus-within{border-color:#168766;box-shadow:0 0 0 3px #1687661c}
      .faqWorkspace .faqSearch{width:100%;min-width:0;max-width:none;outline:none;border:0;background:transparent;padding:14px 0;color:#102a27;font-size:14px}
      .faqWorkspace .faqFilters{display:flex;gap:7px;flex-wrap:wrap}
      .faqWorkspace .faqFilters button{border:1px solid #d6e5df;background:#fff;color:#24463e;border-radius:10px;padding:10px 13px;font-size:13px;white-space:nowrap}
      .faqWorkspace .faqFilters button[aria-pressed=true]{background:#12674f;border-color:#12674f;color:#fff;font-weight:700;box-shadow:0 4px 10px #12674f20}
      .faqWorkspace .faqLayout{display:grid;grid-template-columns:minmax(210px,250px) minmax(0,1fr);gap:16px;align-items:start}
      .faqWorkspace .faqNav,.faqWorkspace .faqMain{min-width:0;background:#fff;border:1px solid #dce8e3;border-radius:16px;box-shadow:0 6px 24px #153d3010}
      .faqWorkspace .faqNav{padding:12px;align-self:start}
      .faqWorkspace .faqNav h2{display:flex;align-items:center;gap:9px;color:#163b31;font-size:18px;margin:6px 8px 14px;letter-spacing:-.02em}
      .faqWorkspace .faqNav h2 svg{color:#12674f}
      .faqWorkspace .faqNav button{width:100%;display:grid;grid-template-columns:20px minmax(0,1fr) auto;align-items:center;text-align:left;gap:9px;border:0;border-bottom:1px solid #edf2ef;background:transparent;padding:12px 9px;border-radius:8px;font-size:13px;line-height:1.4;color:#24453c}
      .faqWorkspace .faqNav button:last-child{border-bottom-color:transparent}
      .faqWorkspace .faqNav button:hover,.faqWorkspace .faqFilters button:not([aria-pressed=true]):hover{background:#eef6f2}
      .faqWorkspace .faqNav button[aria-pressed=true]{background:#12674f;border-color:transparent;color:#fff;font-weight:700;box-shadow:0 4px 12px #12674f1c}
      .faqWorkspace .faqCount{font-size:12px;color:#62776f;font-variant-numeric:tabular-nums;white-space:nowrap}
      .faqWorkspace .faqNav .faqCount{display:grid;place-items:center;min-width:25px;height:25px;background:#eef4f1;border-radius:20px;padding:0 6px;font-weight:700}
      .faqWorkspace .faqNav button[aria-pressed=true] .faqCount{color:#fff;background:#ffffff25}
      .faqWorkspace .faqMain{padding:18px;max-width:none}
      .faqWorkspace .faqMainHead{justify-content:space-between;margin-bottom:16px}
      .faqWorkspace .faqMainHead h2{font-size:21px;letter-spacing:-.025em;margin:0}
      .faqWorkspace .faqActions{gap:7px}
      .faqWorkspace .faqActions button{border:0;background:transparent;color:#245448;padding:7px;border-radius:6px;font-size:12px}
      .faqWorkspace .faqActions button:hover:not(:disabled){background:#eff6f2}
      .faqWorkspace .faqActions button:disabled{opacity:.42;cursor:default}
      .faqWorkspace .faqGroup{margin:0 0 19px}
      .faqWorkspace .faqGroup:last-of-type{margin-bottom:0}
      .faqWorkspace .faqGroup h3{margin:0 0 10px;font-size:12px}
      .faqWorkspace .faqGroup h3 a{display:inline-block;text-decoration:none;background:#e9f4ef;color:#12674f;font-weight:700;padding:5px 10px;border-radius:7px}
      .faqWorkspace .faqGroup h3 a:hover{text-decoration:underline}
      .faqWorkspace .faqItem{border:1px solid #e0e9e5;border-radius:13px;margin:0 0 9px;background:#fff;overflow:hidden;scroll-margin-top:100px}
      .faqWorkspace .faqItem[open]{border-color:#cddfd6;box-shadow:0 5px 18px #183d3010}
      .faqWorkspace .faqItem summary{list-style:none;display:grid;grid-template-columns:auto minmax(0,1fr) auto 16px;gap:11px;align-items:center;cursor:pointer;padding:15px 16px;font-size:15px;line-height:1.4}
      .faqWorkspace .faqItem summary:hover{background:#f7faf8}
      .faqWorkspace .faqItem summary::-webkit-details-marker{display:none}
      .faqWorkspace .faqItem summary:after{content:"";width:8px;height:8px;border-right:2px solid #527269;border-bottom:2px solid #527269;transform:rotate(45deg);grid-column:4;justify-self:center;align-self:center}
      .faqWorkspace .faqItem[open] summary:after{transform:rotate(225deg)}
      .faqWorkspace .faqNumber{font-size:11px;color:#3e5650;font-weight:700;background:#edf2f0;padding:5px 8px;border-radius:6px;white-space:nowrap}
      .faqWorkspace .faqStatus{display:inline-flex;align-items:center;gap:5px;border-radius:20px;padding:5px 8px;color:#216b46;background:#e7f4e9;font-size:11px;font-weight:700;white-space:nowrap}
      .faqWorkspace .faqStatus svg{width:14px;height:14px}
      .faqWorkspace .faqStatus.pending{color:#8e5c10;background:#fbf0dc}
      .faqWorkspace .faqQuestionTitle{font-weight:700;overflow-wrap:anywhere;letter-spacing:-.012em}
      .faqWorkspace .faqText{padding:10px 17px 17px;font-size:15px;line-height:1.6;overflow-wrap:anywhere}
      .faqWorkspace .faqText p{white-space:normal;margin:0 0 12px;max-width:none;width:auto;color:inherit}
      .faqWorkspace .faqText .faqQuestionBody{color:#263d36;margin:0 0 17px}
      .faqWorkspace .faqAnswer{background:#eef7f3;border:1px solid #d4e9de;border-left:4px solid #178863;padding:15px 17px;border-radius:11px}
      .faqWorkspace .faqAnswer.pending{background:#fffaf0;border-color:#f0e1c4;border-left-color:#b17b25}
      .faqWorkspace .faqAnswer h4{display:flex;align-items:center;gap:8px;font-size:15px;color:#12674f;margin:0 0 11px;font-weight:750}
      .faqWorkspace .faqAnswer.pending h4{color:#8e5c10}
      .faqWorkspace .faqAnswer p:last-child{margin-bottom:0}
      .faqWorkspace .faqText .faqMeta{font-size:11px;color:#637a74;margin:12px 0 0}
      .faqWorkspace .faqMeta a{color:#12674f;text-underline-offset:2px}
      .faqWorkspace .faqSource{margin:14px 0 0;color:#637a74;font-size:12px;line-height:1.5}
      @container (max-width:1000px){.faqWorkspace .faqHead{align-items:flex-start}.faqWorkspace .faqLayout{grid-template-columns:minmax(185px,220px) minmax(0,1fr);gap:12px}.faqWorkspace .faqMain{padding:14px}}
      @container (max-width:740px){.faqWorkspace .faqLayout{grid-template-columns:1fr}.faqWorkspace .faqNav{display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:4px}.faqWorkspace .faqNav h2{grid-column:1/-1}.faqWorkspace .faqNav button{border-bottom:0}.faqWorkspace .faqStats{width:100%}}
      @container (max-width:480px){.faqWorkspace .faqStat{min-width:0;padding:9px 5px;gap:5px}.faqWorkspace .faqStatIcon{display:none}.faqWorkspace .faqStat small{font-size:10px;white-space:normal}.faqWorkspace .faqHeadingIcon{width:46px;height:46px}.faqWorkspace .faqHeadingIcon svg{width:26px;height:26px}.faqWorkspace .faqMain{padding:10px}.faqWorkspace .faqItem summary{grid-template-columns:auto minmax(0,1fr) 15px;padding:12px;gap:8px}.faqWorkspace .faqItem summary:after{grid-column:3;grid-row:1}.faqWorkspace .faqStatus{grid-column:2;grid-row:2;justify-self:start}.faqWorkspace .faqText{padding:8px 12px 12px;font-size:14px}.faqWorkspace .faqAnswer{padding:12px}}
        `}</style>
    <header className="faqHead"><div className="faqHeading"><span className="faqHeadingIcon"><FaqIcon name="chat" /></span><div><h1>Вопросы и ответы</h1><p className="faqSub">Единая база знаний для медицинских организаций</p></div></div><div className="faqStats">
      <div className="faqStat"><span className="faqStatIcon"><FaqIcon name="layers" /></span><div><b>{knowledgeItems.length}</b><small>вопроса</small></div></div>
      <div className="faqStat ready"><span className="faqStatIcon"><FaqIcon name="check" /></span><div><b>{knowledgeItems.length - pending}</b><small>с ответами</small></div></div>
      <div className="faqStat pending"><span className="faqStatIcon"><FaqIcon name="clock" /></span><div><b>{pending}</b><small>в проработке</small></div></div>
    </div></header>
    <div className="faqToolbar"><div className="faqSearchWrap"><FaqIcon name="search" /><input className="faqSearch" aria-label="Поиск вопросов и ответов" placeholder="Поиск по номеру, вопросу или ответу" value={query} onChange={(event) => { setQuery(event.target.value); setOpenIds([]); }} /></div><div className="faqFilters" role="group" aria-label="Статус ответа">{[["", "Все"], ["ready", "С ответами"], ["pending", "В проработке"]].map(([value, label]) => <button key={value} type="button" aria-pressed={status === value} onClick={() => setSelection(topic, value as typeof status)}>{label}</button>)}</div></div>
    <div className="faqLayout"><nav className="faqNav" aria-label="Тематические категории"><h2><FaqIcon name="layers" />Категории</h2>{["", ...topics].map((current, index) => <button key={current} type="button" aria-pressed={topic === current} onClick={() => setSelection(current as Topic | "")}><FaqIcon name={faqTopicIcons[index]} /><span>{current || "Все категории"}</span><span className="faqCount">{matches.filter((item) => !current || item.topic === current).length}</span></button>)}</nav>
      <main className="faqMain"><div className="faqMainHead"><h2>{topic || "Все вопросы"}</h2><div className="faqActions"><span className="faqCount">Найдено: {filtered.length}</span><button type="button" disabled={!filtered.length || filtered.every((item) => openIds.includes(item.id))} onClick={() => setOpenIds(filtered.map((item) => item.id))}>Развернуть все</button><button type="button" disabled={!filtered.some((item) => openIds.includes(item.id))} onClick={() => setOpenIds([])}>Свернуть все</button></div></div>
        {topics.filter((current) => filtered.some((item) => item.topic === current)).map((current) => <section className="faqGroup" key={current}>{!topic && <h3><a href={categoryLink(current)}>{current}</a></h3>}{filtered.filter((item) => item.topic === current).map((item) => <Item key={item.id} item={item} open={openIds.includes(item.id)} onToggle={() => setOpenIds((value) => value.includes(item.id) ? value.filter((id) => id !== item.id) : [...value, item.id])} />)}</section>)}
        {!filtered.length && <p className="faqSub">Нет вопросов по выбранным условиям.</p>}</main></div>
    <p className="faqSource">Источник: «Все вопросы (1).docx». Вопросы и ответы сокращены редакционно; неполные ответы отмечены как требующие уточнения, отсутствие ответа не подменяется предположением.</p>
  </section>;
}
