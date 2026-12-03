"use client";
import { useState } from "react";
import items from "./faq-data.json";

const titles = ["Расхождения в отчётах по выписным эпикризам","Учёт ТВСП и диагностических кабинетов","СЭМД 500+ в специализированных МО и у совместителей","Паспортные данные для СЭМД 49","Запись на ТМК к врачу другого профиля","Условия учёта записи через МАХ","СЭМД 500+ у офтальмологов на профосмотрах","Сроки исправления ошибок после подписания СЭМД","Допустимые случаи ТМК и оформление для ОМС","Дефектная ведомость по ТМК и ЭЛН","Учёт врачей с длительным отсутствием в ФРМР","СЭМД 500+ у детских хирургов на неполной ставке","СЭМД 500+ у детских кардиологов","СЭМД 122/228 при профосмотрах детей","Слоты И38 у стоматологов на профосмотрах","СЭМД 500+ при закрытии диспансеризации","Оснащение врачей и водителей смартфонами","Методика и контроль показателей ЭПЛ","Системные ошибки регистрации СЭМД","Понятные сообщения об ошибках валидации","Обязательные поля при автоматическом формировании СЭМД","СНИЛС пациента для регистрации СЭМД","Учёт доли ставки в показателе 500+","Автоматическое создание СЭМД 233","Учёт отпусков врачей в доступности слотов","Ошибки создания комнаты ТМК","СЭМД 500+ у стоматологов-совместителей","Слоты кабинетов без предварительной записи","Автоматическое формирование контролируемых видов СЭМД","Контроль места проведения ТМК при закрытии случая","Условия учёта ТМК: ссылка, соединение и СЭМД 40","Отображение СП и ТВСП на Витрине","Учёт ЭЛН при ТМК в разных случаях","Разделение ошибок МО и технических ошибок шлюза","Предварительная сверка показателей перед ВКС","Распределение ответственности между ИТ и МО","Низкая востребованность ТМК и МАХ пациентами","Запись на ТМК через ГИС и формирование СЭМД 40","Упрощение записи через МАХ","Исключение врачей на неполной ставке из 500+","Личные аккаунты МАХ для проведения ТМК","Подписание СЭМД и исправление реестров ОМС","Количество посещений для закрытия ЛВН через МАХ","Разные специальности врачей при закрытии ЛВН"];
const topics = ["СЭМД 500+", "Эпикризы и ТВСП", "ТМК и ЛВН через МАХ", "Запись на приём, И38 и Витрина", "Профосмотры", "СЭМД и РЭМД", "Электронный путевой лист и оснащение", "Организационные вопросы"];
const inProgress = (item: typeof items[number]) => !item.answer || item.needsReview;
export default function FaqDashboard() {
 const [query,setQuery]=useState("");
 const [topic,setTopic]=useState("");
 const [status,setStatus]=useState("");
 const [openIds,setOpenIds]=useState<number[]>([]);
 const pending=items.filter(inProgress).length;
 const words=query.toLocaleLowerCase("ru").trim().split(/\s+/);
 const matches=items.filter(item=>(!status||(status==="pending"?inProgress(item):!inProgress(item)))&&words.every(word=>(item.id+" "+titles[item.id-1]+" "+item.question+" "+item.answer+" "+item.topic).toLocaleLowerCase("ru").includes(word)));
 const filtered=matches.filter(item=>!topic||item.topic===topic);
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
 .faqWorkspace .faqLayout{display:grid;grid-template-columns:minmax(210px,250px) minmax(0,1fr);gap:16px;align-items:start}
 .faqWorkspace .faqNav,.faqWorkspace .faqMain{background:var(--faq-surface,#fff);border:1px solid var(--line,#dfe8e3);border-radius:14px;min-width:0}
 .faqWorkspace .faqNav{padding:10px}
 .faqWorkspace .faqNav h2{font-size:11px;letter-spacing:.06em;color:var(--muted,#6e7f79);margin:9px 10px 12px;text-transform:uppercase}
 .faqWorkspace .faqNav button{width:100%;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;text-align:left;background:transparent;border:0;padding:12px 10px;color:inherit;border-radius:8px;font-size:13px;line-height:1.4;margin-bottom:3px}
 .faqWorkspace .faqNav button[aria-pressed=true]{background:#176653;color:white;font-weight:700}
 .faqWorkspace .faqNav button[aria-pressed=true] .faqCount{color:white}
 .faqWorkspace .faqNav button:hover:not([aria-pressed=true]),.faqWorkspace .faqFilters button:hover{background:#edf4f0;color:#23674f}
 .faqWorkspace .faqCount{font-size:12px;font-variant-numeric:tabular-nums;color:var(--muted,#6e7f79)}
 .faqWorkspace .faqMain{padding:20px}
 .faqWorkspace .faqMainHead{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:16px}
 .faqWorkspace .faqMainHead h2{font-size:19px;line-height:1.3;margin:0;font-weight:700}
 .faqWorkspace .faqGroup{margin:0 0 24px}
 .faqWorkspace .faqGroup:last-child{margin-bottom:0}
 .faqWorkspace .faqGroup h3{font-size:12px;color:var(--muted,#6e7f79);margin:0 0 8px;font-weight:700}
 .faqWorkspace .faqItem{border-bottom:1px solid var(--line,#dfe8e3)}
 .faqWorkspace .faqItem summary{list-style:none;cursor:pointer;display:grid;grid-template-columns:34px minmax(0,1fr) auto 16px;align-items:center;gap:10px;padding:15px 2px;font-size:16px;line-height:1.45}
 .faqWorkspace .faqItem summary::-webkit-details-marker{display:none}
 .faqWorkspace .faqItem summary:after{content:"+";font-size:19px;color:var(--muted,#6e7f79);text-align:center}
 .faqWorkspace .faqItem[open] summary:after{content:"−"}
 .faqWorkspace .faqNumber{font-size:11px;color:var(--muted,#6e7f79);font-variant-numeric:tabular-nums}
 .faqWorkspace .faqQuestionTitle{font-weight:650;overflow-wrap:anywhere}
 .faqWorkspace .faqStatus{font-size:11px;color:#247a59;white-space:nowrap}
 .faqWorkspace .faqStatus.pending{color:#9b690b}
 .faqWorkspace .faqText{padding:5px 10px 18px 46px;font-size:16px;line-height:1.6;overflow-wrap:anywhere}
 .faqWorkspace .faqText h4{font-size:12px;color:var(--muted,#6e7f79);margin:8px 0}
 .faqWorkspace .faqText p{white-space:pre-wrap;margin:0 0 14px;max-width:none;width:100%;box-sizing:border-box}
 .faqWorkspace .faqText,.faqWorkspace .faqAnswer{max-width:none;min-width:0;box-sizing:border-box}
 .faqWorkspace .faqActions{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
 .faqWorkspace .faqActions button{border:1px solid var(--line,#dfe8e3);background:var(--faq-surface,#fff);color:inherit;border-radius:7px;padding:7px 10px;font-size:12px}
 .faqWorkspace .faqActions button:disabled{opacity:.45;cursor:default}
 .faqWorkspace .faqAnswer{background:var(--soft,#f3f7f4);padding:13px 16px;border-radius:9px;border-left:3px solid var(--green,#268c64)}
 .faqWorkspace .faqAnswer p:last-child{margin-bottom:0}
 .faqWorkspace .faqSource{font-size:11px;line-height:1.5;color:var(--muted,#6e7f79);margin:14px 0}
 @media(max-width:900px){.faqWorkspace .faqLayout{grid-template-columns:1fr}.faqWorkspace .faqNav{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:4px}.faqWorkspace .faqNav h2{grid-column:1/-1}}
 @media(max-width:600px){.faqWorkspace .faqMain{padding:12px}.faqWorkspace .faqItem summary{grid-template-columns:28px minmax(0,1fr) 16px;gap:7px}.faqWorkspace .faqStatus{grid-column:2;grid-row:2}.faqWorkspace .faqItem summary:after{grid-column:3;grid-row:1}.faqWorkspace .faqText{padding-left:4px}}
 `}</style>
 <header className="faqHead"><div><h1>Вопросы и ответы</h1><p className="faqSub">База знаний для МО · материалы совещания по цифровизации</p></div><div className="faqStats"><span><b>{items.length}</b>вопроса</span><span><b>{items.length-pending}</b>с ответами</span><span><b>{pending}</b>в проработке</span></div></header>
 <div className="faqToolbar"><input className="faqSearch" aria-label="Поиск вопросов и ответов" placeholder="Поиск по номеру, вопросу или ответу" value={query} onChange={e=>{setQuery(e.target.value);setOpenIds([])}}/><div className="faqFilters" role="group" aria-label="Статус ответа">{[["","Все"],["ready","С ответами"],["pending","В проработке"]].map(([v,l])=><button key={v} type="button" aria-pressed={status===v} onClick={()=>{setStatus(v);setOpenIds([])}}>{l}</button>)}</div></div>
 <div className="faqLayout"><nav className="faqNav" aria-label="Тематические категории"><h2>Категории</h2>{["",...topics].map(t=><button key={t} type="button" aria-pressed={topic===t} onClick={()=>{setTopic(t);setOpenIds([])}}><span>{t||"Все категории"}</span><span className="faqCount">{matches.filter(item=>!t||item.topic===t).length}</span></button>)}</nav>
 <main className="faqMain"><div className="faqMainHead"><h2>{topic||"Все вопросы"}</h2><div className="faqActions"><span className="faqCount" aria-live="polite">Найдено: {filtered.length}</span><button type="button" disabled={!filtered.length||filtered.every(item=>openIds.includes(item.id))} onClick={()=>setOpenIds(filtered.map(item=>item.id))}>Развернуть все</button><button type="button" disabled={!filtered.some(item=>openIds.includes(item.id))} onClick={()=>setOpenIds([])}>Свернуть все</button></div></div>
 {topics.filter(t=>filtered.some(item=>item.topic===t)).map(t=><section className="faqGroup" key={t}>{!topic&&<h3>{t}</h3>}{filtered.filter(item=>item.topic===t).map(item=><details className="faqItem" key={item.id} open={openIds.includes(item.id)}><summary onClick={e=>{e.preventDefault();setOpenIds(prev=>prev.includes(item.id)?prev.filter(id=>id!==item.id):[...prev,item.id])}}><span className="faqNumber">№ {item.id}</span><span className="faqQuestionTitle">{titles[item.id-1]||item.question.replace(/\s+/g," ")}</span><span className={"faqStatus"+(inProgress(item)?" pending":"")}>{!item.answer?"Ответ готовится":item.needsReview?"Требует уточнения":"Есть ответ"}</span></summary><div className="faqText"><p>{item.question}</p><div className="faqAnswer"><h4>Ответ</h4><p>{item.answer||"Ответ готовится."}</p>{item.needsReview&&<p>Ответ требует уточнения по исходным материалам.</p>}</div></div></details>)}</section>)}
 {!filtered.length&&<p className="faqSub">Нет вопросов по выбранным условиям.</p>}</main></div>
 <p className="faqSource">Источник: «Все вопросы (1).docx». Формулировки перенесены из документа; ответы не являются отдельно проверенными нормативными разъяснениями. Иллюстрации исходника пока не перенесены.</p>
 </section>;
}
