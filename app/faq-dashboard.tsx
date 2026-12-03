"use client";
import { useState } from "react";
import items from "./faq-data.json";

const titles = ["Расхождения в отчётах по выписным эпикризам","Учёт ТВСП и диагностических кабинетов","СЭМД 500+ в специализированных МО и у совместителей","Паспортные данные для СЭМД 49","Запись на ТМК к врачу другого профиля","Условия учёта записи через МАХ","СЭМД 500+ у офтальмологов на профосмотрах","Сроки исправления ошибок после подписания СЭМД","Допустимые случаи ТМК и оформление для ОМС","Дефектная ведомость по ТМК и ЭЛН","Учёт врачей с длительным отсутствием в ФРМР","СЭМД 500+ у детских хирургов на неполной ставке","СЭМД 500+ у детских кардиологов","СЭМД 122/228 при профосмотрах детей","Слоты И38 у стоматологов на профосмотрах","СЭМД 500+ при закрытии диспансеризации","Оснащение врачей и водителей смартфонами","Методика и контроль показателей ЭПЛ","Системные ошибки регистрации СЭМД","Понятные сообщения об ошибках валидации","Обязательные поля при автоматическом формировании СЭМД","СНИЛС пациента для регистрации СЭМД","Учёт доли ставки в показателе 500+","Автоматическое создание СЭМД 233","Учёт отпусков врачей в доступности слотов","Ошибки создания комнаты ТМК","СЭМД 500+ у стоматологов-совместителей","Слоты кабинетов без предварительной записи","Автоматическое формирование контролируемых видов СЭМД","Контроль места проведения ТМК при закрытии случая","Условия учёта ТМК: ссылка, соединение и СЭМД 40","Отображение СП и ТВСП на Витрине","Учёт ЭЛН при ТМК в разных случаях","Разделение ошибок МО и технических ошибок шлюза","Предварительная сверка показателей перед ВКС","Распределение ответственности между ИТ и МО","Низкая востребованность ТМК и МАХ пациентами","Запись на ТМК через ГИС и формирование СЭМД 40","Упрощение записи через МАХ","Исключение врачей на неполной ставке из 500+","Личные аккаунты МАХ для проведения ТМК","Подписание СЭМД и исправление реестров ОМС","Количество посещений для закрытия ЛВН через МАХ","Разные специальности врачей при закрытии ЛВН"];
const topics = ["СЭМД 500+", "Эпикризы и ТВСП", "ТМК и ЛВН через МАХ", "Запись на приём, И38 и Витрина", "Профосмотры", "СЭМД и РЭМД", "Электронный путевой лист и оснащение", "Организационные вопросы"];
const inProgress = (item: typeof items[number]) => !item.answer || item.needsReview;
// Normalize line wrapping from the source DOCX for display only; retain paragraph and list boundaries.
function readable(value: string) {
 return value.replace(/\r\n?/g,"\n").split(/\n\s*\n/).map(part=>part.split("\n").reduce((out,line)=>{
  const next=line.trim(); if(!next)return out;
  if(!out)return next;
  return out+(/^(?:[-–—•]|\d+[.)]|[а-яa-z][.)])\s*/i.test(next)||/[:;.!?]$/.test(out)?"\n":" ")+next;
 },"")).join("\n\n");
}
export default function FaqDashboard() {
 const [query,setQuery]=useState("");
 const [topic,setTopic]=useState("");
 const [status,setStatus]=useState("");
 const [selectedId,setSelectedId]=useState<number|null>(null);
 const pending=items.filter(inProgress).length;
 const words=query.toLocaleLowerCase("ru").trim().split(/\s+/);
 const matches=items.filter(item=>(!status||(status==="pending"?inProgress(item):!inProgress(item)))&&words.every(word=>(item.id+" "+titles[item.id-1]+" "+item.question+" "+item.answer+" "+item.topic).toLocaleLowerCase("ru").includes(word)));
 const filtered=matches.filter(item=>!topic||item.topic===topic);
 const ordered=topics.flatMap(t=>filtered.filter(item=>item.topic===t));
 const selected=ordered.find(item=>item.id===selectedId)||ordered[0];
 return <section className="faqWorkspace" aria-label="Вопросы и ответы">
 <style>{`
 .faqWorkspace{color:var(--ink,#18362d);min-width:0;font-family:inherit}
 .faqWorkspace .faqHead{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;margin:0 0 18px}
 .faqWorkspace .faqHead h1{font-size:26px;line-height:1.2;letter-spacing:-.025em;margin:0 0 6px;font-weight:750}
 .faqWorkspace .faqSub{font-size:13px;color:var(--muted,#6e7f79);margin:0}
 .faqWorkspace .faqStats{display:flex;gap:16px;flex-wrap:wrap;font-size:12px;color:var(--muted,#6e7f79)}
 .faqWorkspace .faqStats b{font-size:16px;color:var(--ink,#18362d);margin-right:4px}
 .faqWorkspace .faqToolbar{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:16px}
 .faqWorkspace .faqSearch{flex:1 1 250px;min-width:0;border:1px solid var(--line,#dfe8e3);background:var(--faq-surface,#fff);color:inherit;border-radius:10px;padding:11px 14px;font-size:13px}
 .faqWorkspace .faqFilters{display:flex;gap:3px;flex-wrap:wrap;padding:4px;border:1px solid var(--line,#dfe8e3);border-radius:10px;background:var(--faq-surface,#fff)}
 .faqWorkspace button{font-family:inherit;cursor:pointer}
 .faqWorkspace .faqFilters button{border:0;background:transparent;color:inherit;padding:8px 12px;border-radius:7px;font-size:12px}
 .faqWorkspace .faqFilters button[aria-pressed=true]{background:#e7f2ec;color:#23674f;font-weight:700}
 .faqWorkspace .faqLayout{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.35fr) minmax(0,3fr);gap:12px;align-items:start;container-type:inline-size}
 .faqWorkspace .faqNav,.faqWorkspace .faqMain,.faqWorkspace .faqReader{background:var(--faq-surface,#fff);border:1px solid var(--line,#dfe8e3);border-radius:14px;min-width:0}
 .faqWorkspace .faqNav{padding:10px}
 .faqWorkspace .faqNav h2{font-size:11px;letter-spacing:.06em;color:var(--muted,#6e7f79);margin:9px 10px 12px;text-transform:uppercase}
 .faqWorkspace .faqNav button{width:100%;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;text-align:left;background:transparent;border:0;padding:12px 10px;color:inherit;border-radius:8px;font-size:13px;line-height:1.4;margin-bottom:3px}
 .faqWorkspace .faqNav button[aria-pressed=true]{background:#e7f2ec;color:#23674f;font-weight:700}
 .faqWorkspace .faqNav button:hover,.faqWorkspace .faqFilters button:hover{background:#edf4f0;color:#23674f}
 .faqWorkspace .faqCount{font-size:12px;font-variant-numeric:tabular-nums;color:var(--muted,#6e7f79)}
 .faqWorkspace .faqMain,.faqWorkspace .faqReader{padding:18px;min-width:0}
 .faqWorkspace .faqMainHead{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px}
 .faqWorkspace .faqMainHead h2{font-size:16px;line-height:1.3;margin:0;font-weight:700}
 .faqWorkspace .faqList{max-height:calc(100vh - 240px);min-height:280px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
 .faqWorkspace .faqGroup{margin:0 0 16px}
 .faqWorkspace .faqGroup h3{font-size:11px;color:var(--muted,#6e7f79);margin:12px 6px 6px;font-weight:700}
 .faqWorkspace .faqItem{width:100%;display:block;text-align:left;background:transparent;color:inherit;border:0;border-bottom:1px solid var(--line,#dfe8e3);border-radius:7px;padding:12px 9px;line-height:1.4}
 .faqWorkspace .faqItem[aria-pressed=true]{background:#e7f2ec;color:#23674f;box-shadow:inset 3px 0 #268c64}
 .faqWorkspace .faqItem:hover{background:#edf4f0;color:#23674f}
 .faqWorkspace .faqNumber,.faqWorkspace .faqStatus{font-size:11px;color:var(--muted,#6e7f79);font-variant-numeric:tabular-nums}
 .faqWorkspace .faqQuestionTitle{display:block;font-size:13px;font-weight:650;overflow-wrap:anywhere;margin:4px 0 5px}
 .faqWorkspace .faqStatus{color:#247a59}
 .faqWorkspace .faqStatus.pending{color:#9b690b}
 .faqWorkspace .faqReader{max-height:calc(100vh - 200px);min-height:320px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;padding:24px}
 .faqWorkspace .faqReader h2{font-size:21px;font-weight:700;line-height:1.3;margin:10px 0 20px;overflow-wrap:anywhere}
 .faqWorkspace .faqMeta{display:flex;gap:12px;flex-wrap:wrap;align-items:center}
 .faqWorkspace .faqText{font-size:15px;line-height:1.6;overflow-wrap:anywhere;min-width:0}
 .faqWorkspace .faqText h3{font-size:13px;color:var(--muted,#6e7f79);margin:0 0 10px;font-weight:700}
 .faqWorkspace .faqText p{white-space:pre-wrap;margin:0 0 20px;width:100%;max-width:none!important;line-height:1.65;font-size:15px}
 .faqWorkspace .faqAnswer{background:var(--soft,#f3f7f4);padding:18px;border-radius:10px;border-left:3px solid var(--green,#268c64)}
 .faqWorkspace .faqAnswer h3{color:#23674f;font-size:14px}
 .faqWorkspace .faqAnswer p:last-child{margin-bottom:0}
 .faqWorkspace .faqSource{font-size:11px;line-height:1.5;color:var(--muted,#6e7f79);margin:14px 0}
 @container (max-width:900px){.faqWorkspace .faqNav{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:4px}.faqWorkspace .faqNav h2{width:100%}.faqWorkspace .faqNav button{width:auto;flex:1 1 150px}.faqWorkspace .faqMain{grid-column:1/2}.faqWorkspace .faqReader{grid-column:2/-1}}
 @container (max-width:620px){.faqWorkspace .faqMain,.faqWorkspace .faqReader{grid-column:1/-1}.faqWorkspace .faqList{max-height:230px;min-height:0}.faqWorkspace .faqReader{max-height:none;min-height:0;padding:16px}}
 @media(max-width:720px){.faqWorkspace .faqLayout{grid-template-columns:minmax(0,1fr)}.faqWorkspace .faqNav,.faqWorkspace .faqMain,.faqWorkspace .faqReader{grid-column:1/-1}}
 `}</style>
 <header className="faqHead"><div><h1>Вопросы и ответы</h1><p className="faqSub">База знаний для МО · материалы совещания по цифровизации</p></div><div className="faqStats"><span><b>{items.length}</b>вопроса</span><span><b>{items.length-pending}</b>с ответами</span><span><b>{pending}</b>в проработке</span></div></header>
 <div className="faqToolbar"><input className="faqSearch" aria-label="Поиск вопросов и ответов" placeholder="Поиск по номеру, вопросу или ответу" value={query} onChange={e=>setQuery(e.target.value)}/><div className="faqFilters" role="group" aria-label="Статус ответа">{[["","Все"],["ready","С ответами"],["pending","В проработке"]].map(([v,l])=><button key={v} type="button" aria-pressed={status===v} onClick={()=>setStatus(v)}>{l}</button>)}</div></div>
 <div className="faqLayout"><nav className="faqNav" aria-label="Тематические категории"><h2>Категории</h2>{["",...topics].map(t=><button key={t} type="button" aria-pressed={topic===t} onClick={()=>setTopic(t)}><span>{t||"Все категории"}</span><span className="faqCount">{matches.filter(item=>!t||item.topic===t).length}</span></button>)}</nav>
 <section className="faqMain" aria-label="Список вопросов"><div className="faqMainHead"><h2>Вопросы</h2><span className="faqCount" aria-live="polite">{filtered.length}</span></div>
 <div className="faqList">{topics.filter(t=>filtered.some(item=>item.topic===t)).map(t=><section className="faqGroup" key={t}>{!topic&&<h3>{t}</h3>}{filtered.filter(item=>item.topic===t).map(item=><button type="button" className="faqItem" key={item.id} aria-pressed={selected?.id===item.id} onClick={()=>setSelectedId(item.id)}><span className="faqNumber">№ {item.id}</span><span className="faqQuestionTitle">{titles[item.id-1]||item.question.replace(/\s+/g," ")}</span><span className={"faqStatus"+(inProgress(item)?" pending":"")}>{!item.answer?"Ответ готовится":item.needsReview?"Требует уточнения":"Есть ответ"}</span></button>)}</section>)}
 {!filtered.length&&<p className="faqSub">Нет вопросов по выбранным условиям.</p>}</div></section>
 <article className="faqReader" key={selected?.id||"empty"} aria-label="Полный вопрос и ответ">{selected?<><div className="faqMeta"><span className="faqNumber">№ {selected.id} · {selected.topic}</span><span className={"faqStatus"+(inProgress(selected)?" pending":"")}>{!selected.answer?"Ответ готовится":selected.needsReview?"Требует уточнения":"Есть ответ"}</span></div><h2>{titles[selected.id-1]||"Вопрос № "+selected.id}</h2><div className="faqText"><h3>Вопрос МО</h3><p>{readable(selected.question)}</p><div className="faqAnswer"><h3>Ответ</h3><p>{readable(selected.answer||"Ответ готовится.")}</p>{selected.needsReview&&<p>Ответ требует уточнения по исходным материалам.</p>}</div></div></>:<p className="faqSub">Выберите другой фильтр или измените запрос.</p>}</article></div>
 <p className="faqSource">Источник: «Все вопросы (1).docx». Формулировки перенесены из документа; ответы не являются отдельно проверенными нормативными разъяснениями. Иллюстрации исходника пока не перенесены.</p>
 </section>;
}
