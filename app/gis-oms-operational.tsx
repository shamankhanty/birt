"use client";

import { useMemo, useState } from "react";
import { knowledgeItems, FaqBody } from "./faq-dashboard";
import source from "./gis-oms-operational.json";
import fpumpOperational from "./gis-oms-fpump-operational.json";
import fpumpByOid from "./gis-oms-fpump-by-oid.json";
import fpumpApplicability from "./gis-oms-fpump-applicability.json";

type Row = {code:string; oid:string; name:string; total:number; success:number; identPlan:boolean; ident:number; attachPlan:boolean; attach:number};
type ErrorRow = {code:string; success:number; flk:number; e409:number; e500:number};
type Snapshot = {period:string; source:string; rows:Row[]; errorRows:ErrorRow[]; officialFerzl:{plan:number;done:number;identPlan:number;identFact:number;attachPlan:number;attachFact:number;active:number;inactive:number}; fpump:null | {period:string; source:string; rows:{oid:string;pmsp:number|null;stationary:number|null;smp:number|null}[]}; historyNote:string};
const snapshots = source.snapshots as Snapshot[];
const fmt = (n:number) => n.toLocaleString("ru-RU");
const pct = (n:number,d:number) => d ? (n/d*100).toLocaleString("ru-RU",{maximumFractionDigits:2})+"%" : "н/д";
const done = (r:Row) => (!r.identPlan || r.ident>0) && (!r.attachPlan || r.attach>0);
const instructions = [
  ["Настройка подключения к ФПУМП", "В паспорте МО внесите выданную ПТУЗ продуктивного контура и заполните TRMO. Проверьте вход на портал ФПУМП; после смены пароля актуализируйте настройки интеграции. Не передавайте логины и пароли в открытых каналах."],
  ["Идентификация сотрудников в ФРМР", "В карточках должностей актуализируйте сведения ФРМР, проверьте должность, аккредитацию, образование и OID СП. Повторите при изменении сведений. Признак готовности по исходной инструкции — заполненный индивидуальный код."],
  ["Идентификация пациентов в ФЕРЗЛ", "В исходной инструкции: амбулаторная карта → Страховка и место работы → ФЕРЗЛ. Выполните поиск по ЕНП или ДУЛ; признак успешной идентификации — полученный ОИП. Используйте актуальную инструкцию своей МИС."],
  ["Формирование СЭФД", "Проверьте необходимые сведения о пациенте и случае. Сформируйте СЭФД по соответствующему виду помощи: АПП или СТЦ. Не подставляйте вымышленные значения в незаполненные медицинские поля."],
  ["Регистрация и разбор ошибок", "В исходной инструкции: Документооборот → ФПУМП. Проверьте результат обработки, устраните ошибки и замечания. По нерешённым техническим ошибкам обращайтесь в поддержку МИС или СТП ФФОМС."]
];
const styles = `
.omsDash { color:#17324e; display:grid; gap:14px; min-width:0; }
.omsDash h1,.omsDash h2,.omsDash h3,.omsDash p {margin:0}
.omsDash h1 {font-size:clamp(22px,2.4vw,32px);line-height:1.2;color:#123458}
.omsDash h2 {font-size:18px;margin-bottom:12px;color:#123458}
.omsDash .omsMuted {color:#5f7893;font-size:13px;line-height:1.5}
.omsDash .omsHead {display:grid;gap:6px}
.omsDash .omsTabs {display:flex;flex-wrap:wrap;gap:8px}
.omsDash .omsTabs button,.omsDash .omsButton {background:#fff;border:1px solid #d5e0ec;color:#174873;border-radius:8px;padding:10px 15px;cursor:pointer;font:inherit}
.omsDash .omsTabs button[aria-pressed=true] {background:#174873;color:white;border-color:#174873}
.omsDash .omsGrid4 {display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.omsDash .omsGrid2 {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.omsDash .omsCard {background:#fff;border:1px solid #dce5ef;border-radius:13px;padding:16px;min-width:0}
.omsDash .omsKpi {display:grid;gap:8px}
.omsDash .omsKpi strong {font-size:34px;line-height:1.1;font-variant-numeric:tabular-nums}
.omsDash .omsGreen {color:#087d68}
.omsDash .omsRed {color:#c23d46}
.omsDash .omsLine {display:flex;justify-content:space-between;align-items:center;gap:10px;margin:9px 0}
.omsDash .omsTrack {height:9px;background:#e6edf2;border-radius:99px;overflow:hidden;margin:6px 0}
.omsDash .omsTrack span {display:block;height:100%;background:#079981;border-radius:99px}
.omsDash .omsDivider {border-top:1px solid #e8edf2;margin:13px 0}
.omsDash .omsRequests {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.omsDash .omsRequests strong {font-size:25px;display:block;font-variant-numeric:tabular-nums;margin:4px 0}
.omsDash .omsRequests div+div {border-left:1px solid #e4ecf1;padding-left:16px}
.omsDash .omsToolbar {display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:space-between;margin-bottom:12px}
.omsDash .omsFilters {display:flex;gap:8px;flex-wrap:wrap}
.omsDash input,.omsDash select {max-width:100%;padding:8px 10px;border:1px solid #d6e0e9;border-radius:7px;background:white;color:#17324e;font:inherit}
.omsDash .omsTableWrap {overflow-x:auto}
.omsDash table {width:100%;border-collapse:collapse;font-size:13px;text-align:left}
.omsDash th {background:#eff4f8;color:#315675;padding:10px 8px;white-space:nowrap}
.omsDash th button {color:inherit;background:transparent;border:0;padding:0;cursor:pointer;font:inherit;font-weight:600}
.omsDash td {padding:9px 8px;border-bottom:1px solid #e9eef3;vertical-align:middle}
.omsDash td:not(:first-child) {text-align:center;white-space:nowrap;font-variant-numeric:tabular-nums}
.omsDash .omsAlert {padding:10px 14px;border:1px solid #e5dfc7;background:#fff9e9;border-radius:8px;font-size:13px;line-height:1.55}
.omsDash .omsStep {border-bottom:1px solid #e7edf3;padding:12px 0;line-height:1.65}
.omsDash summary {cursor:pointer;font-weight:600}
.omsDash details p {margin-top:8px;line-height:1.65;white-space:pre-wrap}
@media(max-width:900px){.omsDash .omsGrid4{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:580px){.omsDash .omsGrid2,.omsDash .omsRequests{grid-template-columns:1fr}.omsDash .omsRequests div+div{border:0;padding-left:0}.omsDash .omsKpi strong{font-size:26px}.omsDash .omsTabs button{padding:8px 10px}}
`;
export default function GisOmsOperational() {
  const tabs = ["Обзор","МО","ФПУМП","Динамика","Ошибки","Методика","Инструкции","Вопросы и ответы"] as const;
  const [tab,setTab] = useState<typeof tabs[number]>("Обзор");
  const [period,setPeriod] = useState(snapshots[snapshots.length-1].period);
  const [query,setQuery] = useState("");
  const [filter,setFilter] = useState("all");
  const [sort,setSort] = useState<"name"|"ident"|"attach"|"total">("name");
  const snap = snapshots.find(s=>s.period===period) ?? snapshots[snapshots.length-1];
  const r = snap.officialFerzl;
  const totals = snap.errorRows.reduce((a,x)=>({success:a.success+x.success,flk:a.flk+x.flk,e409:a.e409+x.e409,e500:a.e500+x.e500}),{success:0,flk:0,e409:0,e500:0});
  const errors = totals.flk+totals.e409+totals.e500, all = totals.success+errors;
  const detailedTotal = snap.rows.reduce((a,x)=>a+x.total,0), detailedSuccess = snap.rows.reduce((a,x)=>a+x.success,0);
  const rows = useMemo(()=>snap.rows.filter(x=>{
    const term=query.trim().toLocaleLowerCase("ru");
    return (!term||[x.name,x.oid,x.code].join(" ").toLocaleLowerCase("ru").includes(term)) && (filter==="all"||(filter==="done"&&done(x))||(filter==="fail"&&!done(x))||(filter==="inactive"&&x.total===0));
  }).sort((a,b)=>sort==="name"?a.name.localeCompare(b.name,"ru"):b[sort]-a[sort]||a.name.localeCompare(b.name,"ru")),[snap,query,filter,sort]);
  const errorRows = [...snap.errorRows].sort((a,b)=>(b.flk+b.e409+b.e500)-(a.flk+a.e409+a.e500));
  const names = new Map(snap.rows.map(x=>[x.code,x.name]));
  const questions = knowledgeItems.filter(x=>x.metrics.includes("federal:agreement:1")||x.metrics.includes("gisOms"));
  const value = (n:number,applicable:boolean) => applicable ? <b className={n>0?"omsGreen":"omsRed"}>{fmt(n)}</b> : <span className="omsMuted">—</span>;
  const fp = new Map((snap.fpump?.rows??[]).map(x=>[x.oid,x]));
  const operationalFp = snap.period==="21–22.12.2026" ? fpumpByOid as Record<string,{ambRegistered:number|null;stcRegistered:number|null;smpAccepted:number|null}> : {};
  const fpRequired = (oid:string):string[] => (fpumpApplicability.overrides as Record<string,string[]>)[oid] ?? fpumpApplicability.defaultRequired;
  const fpValues = (oid:string):Record<string,number|null> => {
    const v=operationalFp[oid];
    return {amb:v?.ambRegistered??null,stc:v?.stcRegistered??null,smp:v?.smpAccepted??null};
  };
  const fpReal = (oid:string):number|null => {
    const required=fpRequired(oid), values=fpValues(oid);
    if(!required.length || required.some(k=>values[k]==null)) return null;
    const total=required.reduce((sum,k)=>sum+(values[k]??0),0);
    return total>=100 && required.filter(k=>k==="stc"||k==="smp").every(k=>(values[k]??0)>0) ? 1 : 0;
  };  const fpValue = (n:number|null|undefined) => n==null?<span className="omsMuted">н/д</span>:fmt(n);
  const progress = (name:string,n:number,d:number) => <div><div className="omsLine"><span>{name}</span><b>{fmt(n)} / {fmt(d)} · {pct(n,d)}</b></div><div className="omsTrack"><span style={{width:d?Math.min(100,n/d*100)+"%":"0%"}}/></div><small className="omsMuted">Без подтверждённого запроса: {fmt(d-n)} МО</small></div>;
  const matrix = (preview:boolean) => <section className="omsCard"><div className="omsToolbar"><h2 style={{margin:0}}>Выполнение по МО</h2><div className="omsFilters"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Поиск МО, OID, код" aria-label="Поиск МО"/><select value={filter} onChange={e=>setFilter(e.target.value)} aria-label="Фильтр МО"><option value="all">Все МО</option><option value="done">Выполнили ФЕРЗЛ</option><option value="fail">Не выполнили ФЕРЗЛ</option><option value="inactive">Без запросов</option></select></div></div><p className="omsMuted" style={{marginBottom:8}}>МО: {rows.length} из {snap.rows.length}. Идентификация и прикрепление — успешные запросы. «—» не применимо, «н/д» нет данных или нет однозначной привязки к OID. ФПУМП: АМБ/СТЦ — период не указан, СМП — 01.11–21.12.2026.</p><div className="omsTableWrap"><table><thead><tr><th><button onClick={()=>setSort("name")}>МО ↕</button></th><th><button onClick={()=>setSort("ident")}>Идентификация ↕</button></th><th><button onClick={()=>setSort("attach")}>Прикрепление ↕</button></th><th>ФПУМП · АМБ</th><th>ФПУМП · СТЦ</th><th>ФПУМП · СМП</th><th>Реализация ФПУМП</th><th>ФЕРЗЛ</th>{!preview&&<th><button onClick={()=>setSort("total")}>Запросы ↕</button></th>}</tr></thead><tbody>{(preview?rows.slice(0,5):rows).map(x=><tr key={x.oid}><td><b>{x.name}</b>{!preview&&<div className="omsMuted">{x.code} · {x.oid}</div>}</td><td>{value(x.ident,x.identPlan)}</td><td>{value(x.attach,x.attachPlan)}</td><td>{fpValue(operationalFp[x.oid]?.ambRegistered ?? fp.get(x.oid)?.pmsp)}</td><td>{fpValue(operationalFp[x.oid]?.stcRegistered ?? fp.get(x.oid)?.stationary)}</td><td>{fpValue(operationalFp[x.oid]?.smpAccepted ?? fp.get(x.oid)?.smp)}</td><td title={"Обязательные виды: "+fpRequired(x.oid).map(k=>(({amb:"АМБ",stc:"СТЦ",smp:"СМП"} as Record<string,string>)[k]??k)).join(", ")}>{fpReal(x.oid)===null?"н/д":fpReal(x.oid)} · {fpRequired(x.oid).length} вида</td><td className={done(x)?"omsGreen":"omsRed"}>{done(x)?"Выполнено":"Не выполнено"}</td>{!preview&&<td>{fmt(x.success)} / {fmt(x.total)}</td>}</tr>)}</tbody></table>{!rows.length&&<p className="omsMuted">По заданным условиям МО не найдены.</p>}</div>{preview&&<button className="omsButton" style={{marginTop:10}} onClick={()=>setTab("МО")}>Все МО →</button>}</section>;
  const requestCard = <section className="omsCard"><h2>Статистика запросов ФЕРЗЛ</h2><div className="omsRequests"><div><span className="omsMuted">Всего запросов</span><strong>{fmt(all)}</strong></div><div><span className="omsMuted">Успешных</span><strong className="omsGreen">{fmt(totals.success)} <small style={{fontSize:13}}>{pct(totals.success,all)}</small></strong></div><div><span className="omsMuted">Ошибок</span><strong className="omsRed">{fmt(errors)} <small style={{fontSize:13}}>{pct(errors,all)}</small></strong></div></div><div className="omsTrack" style={{background:"#e66a72"}}><span style={{width:all?totals.success/all*100+"%":"0%"}}/></div><p className="omsMuted">Источник: лист «Статистика» отчёта ТЕХ-002. Объём запросов в матрице МО — из другого листа.</p></section>;
  return <section className="omsDash" data-testid="federal-indicator-detail" aria-label="Оперативный мониторинг ГИС ОМС и ЕГИСЗ"><style>{styles}</style><header className="omsHead"><p className="omsMuted">02 · ПОКАЗАТЕЛИ · СОГЛАШЕНИЕ · № 1</p><h1>Взаимодействие с ГИС ОМС и ЕГИСЗ</h1><p className="omsMuted">Оперативный мониторинг · {snap.period} · ручное обновление из файлов</p><p className="omsMuted">Доля МО, обеспечивших взаимодействие с ГИС ОМС и ЕГИСЗ посредством ГИСЗ субъекта РФ. Комплексный факт: нет данных.</p>{snapshots.length>1&&<select value={period} onChange={e=>setPeriod(e.target.value)} aria-label="Период">{snapshots.map(s=><option key={s.period}>{s.period}</option>)}</select>}</header><nav className="omsTabs" aria-label="Вкладки показателя">{tabs.map(t=><button type="button" aria-pressed={tab===t} key={t} onClick={()=>setTab(t)}>{t}</button>)}</nav>
  {tab==="Обзор"&&<><div className="omsGrid4">{[{label:"МО в плане",n:r.plan,sub:"Перечень ТЕХ-002",cls:""},{label:"Работали в ФЕРЗЛ",n:r.active,sub:pct(r.active,r.plan)+" от плана",cls:"omsGreen"},{label:"Не работали в ФЕРЗЛ",n:r.inactive,sub:pct(r.inactive,r.plan)+" от плана",cls:"omsRed"},{label:"Выполнили план по ФЕРЗЛ",n:r.done,sub:pct(r.done,r.plan)+" от плана",cls:"omsGreen"}].map(k=><article key={k.label} className="omsCard omsKpi"><span>{k.label}</span><strong className={k.cls}>{fmt(k.n)}</strong><small className="omsMuted">{k.sub}</small></article>)}</div><div className="omsGrid2"><section className="omsCard"><h2>ФЕРЗЛ</h2>{progress("Идентификация",r.identFact,r.identPlan)}<div className="omsDivider"/>{progress("Передача прикрепления",r.attachFact,r.attachPlan)}</section><section className="omsCard"><h2>ФПУМП</h2>{(["ПМСП","Стационар","СМП"] as const).map((label,i)=><div className="omsLine" key={label}><span>{label}</span><b className="omsMuted">{snap.fpump?fmt(snap.fpump.rows.filter(x=>([x.pmsp,x.stationary,x.smp][i]??0)>0).length)+" МО с передачей":"Нет данных"}</b></div>)}<div className="omsDivider"/><button className="omsButton" onClick={()=>setTab("ФПУМП")}>Оперативные данные ФПУМП →</button><p className="omsMuted">РЭМД ЕГИСЗ — сопоставимые оперативные данные в этом источнике отсутствуют.</p></section></div>{requestCard}{matrix(true)}</>}
  {tab==="МО"&&matrix(false)}
  {tab==="ФПУМП"&&<section className="omsCard"><h2>ФПУМП · оперативные данные</h2><p className="omsMuted">АМБ и СТЦ — период в файле не указан. СМП — 01.11–21.12.2026. Сопоставление по наименованию, без подтверждения OID. Сумма справочная, периоды могут различаться.</p><div className="omsGrid2"><article className="omsCard omsKpi"><span>СМП · принято</span><strong>{fmt(fpumpOperational.rows.reduce((n,x)=>n+(x.smpAccepted??0),0))}</strong></article><article className="omsCard omsKpi"><span>Строки с данными АМБ/СТЦ и СМП</span><strong>{fmt(fpumpOperational.rows.filter(x=>x.ambRegistered!=null&&x.smpAccepted!=null).length)}</strong></article></div><div className="omsTableWrap"><table><thead><tr><th>МО по источнику</th><th>АМБ зарегистрировано*</th><th>СТЦ зарегистрировано*</th><th>СМП принято</th><th>Status: 500</th><th>Сумма без 500**</th></tr></thead><tbody>{fpumpOperational.rows.map(x=><tr key={x.name}><td>{x.name}</td><td>{x.ambRegistered??"н/д"}</td><td>{x.stcRegistered??"н/д"}</td><td>{x.smpAccepted??"н/д"}</td><td>{x.amb500==null?"н/д":x.amb500+(x.stc500??0)}</td><td>{x.ambRegistered==null||x.stcRegistered==null||x.smpAccepted==null?"н/д":x.ambRegistered+x.stcRegistered+x.smpAccepted}</td></tr>)}</tbody></table></div><p className="omsMuted">* Зарегистрировано и зарегистрировано с замечаниями. ** Сумма доступна только при наличии обоих источников. Status: 500 показан отдельно до подтверждения трактовки. Оперативная реализация равна 1 при сумме обязательных видов ≥100 и наличии передачи по обязательным СТЦ и СМП. Число обязательных видов определяется по МО. Исключения по OID вносятся после подтверждения. Для официального зачёта требуется единый период.</p><p className="omsMuted">Источники: {fpumpOperational.sources.map(s=>s.name+" · "+s.period).join("; ")}</p></section>}
  {tab==="Динамика"&&<section className="omsCard"><h2>Динамика оперативных срезов</h2><p className="omsMuted">{snap.historyNote}</p><div className="omsTableWrap"><table><thead><tr><th>Период</th><th>МО в плане</th><th>Идентификация</th><th>Прикрепление</th><th>Выполнили ФЕРЗЛ</th></tr></thead><tbody>{snapshots.map(s=><tr key={s.period}><td>{s.period}</td><td>{s.officialFerzl.plan}</td><td>{s.officialFerzl.identFact}</td><td>{s.officialFerzl.attachFact}</td><td>{s.officialFerzl.done}</td></tr>)}</tbody></table></div></section>}
  {tab==="Ошибки"&&<>{requestCard}<section className="omsCard"><h2>Структура ошибок</h2>{[["ФЛК",totals.flk],["409",totals.e409],["500",totals.e500]].map(([label,n])=><div className="omsLine" key={label}><span>Ошибка {label}</span><b>{n}</b></div>)}<div className="omsDivider"/><h2>Ошибки по МО</h2><div className="omsTableWrap"><table><thead><tr><th>МО</th><th>ФЛК</th><th>409</th><th>500</th><th>Всего ошибок</th></tr></thead><tbody>{errorRows.map(x=><tr key={x.code}><td>{names.get(x.code)??x.code}</td><td>{x.flk}</td><td>{x.e409}</td><td>{x.e500}</td><td className={x.flk+x.e409+x.e500?"omsRed":""}>{x.flk+x.e409+x.e500}</td></tr>)}</tbody></table></div><p className="omsMuted">Только МО, представленные на листе «Статистика»; отсутствие строки не означает отсутствие ошибок.</p></section></>}
  {tab==="Методика"&&<section className="omsCard"><h2>Методика оперативного мониторинга</h2><div className="omsStep"><b>Перечень МО</b><p>Уникальные OID на листе «Статистика по МО». План определяется флагами «План — идентификация» и «План — прикрепления».</p></div><div className="omsStep"><b>ФЕРЗЛ</b><p>МО с положительным числом успешных запросов по каждому применимому методу / число МО, для которых метод включён в план × 100%. Выполнение плана ФЕРЗЛ — наличие успешного запроса по всем применимым методам. Сверено со сводным листом отчёта. Это не выполнение всего комплексного показателя.</p></div><div className="omsStep"><b>ФПУМП и РЭМД ЕГИСЗ</b><p>До поступления сопоставимых данных факт не рассчитывается. Отсутствие сведений не равно нулю. Наличие запроса или отправка СЭФД не доказывают выполнение федерального критерия.</p></div><div className="omsStep"><b>Статистика запросов</b><p>Доля успешных — успешные запросы / все запросы на листе «Статистика» × 100%. Ошибки — сумма ФЛК, 409 и 500.</p></div><div className="omsStep"><b>Источник</b><p>{snap.source} · {snap.period}. Сводные показатели: «Отчет по интеграции МО для МЗ», детализация: «Статистика по МО», ошибки: «Статистика».</p></div></section>}
  {tab==="Инструкции"&&<section className="omsCard"><h2>Как выполнить в МИС</h2><p className="omsMuted">По презентации «Взаимодействие с ФПУМП ГИС ОМС», слайды 2–14. Примеры относятся к МИС Костромской области; перед применением необходимо сверить интерфейс и действия с актуальной МИС Татарстана.</p>{instructions.map(([title,body],i)=><details className="omsStep" key={title}><summary>{i+1}. {title}</summary><p>{body}</p></details>)}<p className="omsMuted" style={{marginTop:12}}>Исходные скриншоты содержат данные, не предназначенные для публикации; используются текстовые инструкции до обезличивания и проверки.</p></section>}
  {tab==="Вопросы и ответы"&&<section className="omsCard"><h2>Вопросы и ответы</h2>{questions.length?questions.map(q=><details className="omsStep" key={q.id}><summary>Вопрос № {q.sourceNumber}</summary><FaqBody item={q} field="question" /><p><b>Ответ</b></p><FaqBody item={q} field="answer" fallback="Ответ в исходном документе отсутствует." />{q.needsReview&&<p className="omsMuted">Ответ требует уточнения.</p>}</details>):<p className="omsMuted">Связанные вопросы отсутствуют.</p>}</section>}
  {(all!==detailedTotal||totals.success!==detailedSuccess)&&<div className="omsAlert"><b>Расхождение листов источника.</b> «Статистика»: {fmt(all)} запросов, {fmt(totals.success)} успешных; «Статистика по МО»: {fmt(detailedTotal)} и {fmt(detailedSuccess)} соответственно. Для выполнения используется детализация МО, для ошибок — лист «Статистика». Значения не смешиваются.</div>}
  <p className="omsMuted">Источник: {snap.source} · {snap.period}.</p></section>;
}
