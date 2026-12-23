"use client";

import { useMemo, useState } from "react";
import { knowledgeItems, FaqBody } from "./faq-dashboard";
import source from "./gis-oms-operational.json";
import fpumpOperational from "./gis-oms-fpump-operational.json";
import fpumpByOid from "./gis-oms-fpump-by-oid.json";
import federalPlan from "./gis-oms-plan-2026.json";

type PlanKey = "included"|"identify"|"attachment"|"fpump100"|"pmsp"|"stationary"|"smp";
type PlanRow = {oid:string;name:string;fullName:string;plan:Record<PlanKey,boolean>};
const planRows = federalPlan.rows as PlanRow[];
const planByOid = new Map(planRows.map(r=>[r.oid,r]));
const planTotals = federalPlan.plans as Record<PlanKey,number>;
const componentNames: {key:PlanKey;label:string}[] = [
  {key:"identify",label:"ФЕРЗЛ · идентификация"},
  {key:"attachment",label:"ФЕРЗЛ · прикрепление"},
  {key:"fpump100",label:"ФПУМП · не менее 100 случаев"},
  {key:"pmsp",label:"ФПУМП · ПМСП"},
  {key:"stationary",label:"ФПУМП · стационар"},
  {key:"smp",label:"ФПУМП · СМП"},
];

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
.omsDash .omsPlanGrid {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.omsDash .omsPlanItem {border:1px solid #e2eaf2;border-radius:10px;padding:12px;display:grid;gap:5px}
.omsDash .omsPlanItem strong {font-size:23px;font-variant-numeric:tabular-nums}
.omsDash .omsMoList {display:grid;gap:9px}
.omsDash .omsMoItem {border:1px solid #e1e9f1;border-radius:10px;padding:12px;display:grid;gap:9px}
.omsDash .omsMoItem summary {color:#174873}
.omsDash .omsMoGrid {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.omsDash .omsMoMetric {display:grid;gap:3px;font-size:12px;color:#516d85}
.omsDash .omsMoMetric b {font-size:14px;color:#17324e}
.omsDash .omsPlanHint {border:1px solid #d5e5f3;background:#f0f7fd;border-radius:9px;padding:12px;line-height:1.5}
.omsDash .omsStep {border-bottom:1px solid #e7edf3;padding:12px 0;line-height:1.65}
.omsDash summary {cursor:pointer;font-weight:600}
.omsDash details p {margin-top:8px;line-height:1.65;white-space:pre-wrap}
@media(max-width:900px){.omsDash .omsGrid4,.omsDash .omsPlanGrid,.omsDash .omsMoGrid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:580px){.omsDash .omsGrid2,.omsDash .omsRequests,.omsDash .omsPlanGrid,.omsDash .omsMoGrid{grid-template-columns:1fr}.omsDash .omsRequests div+div{border:0;padding-left:0}.omsDash .omsKpi strong{font-size:26px}.omsDash .omsTabs button{padding:8px 10px}}
`;
export default function GisOmsOperational() {
  const tabs = ["Обзор","МО","ФПУМП","Динамика","Ошибки","Методика","Инструкции","Вопросы и ответы"] as const;
  const [tab,setTab] = useState<typeof tabs[number]>("Обзор");
  const [period,setPeriod] = useState(snapshots[snapshots.length-1].period);
  const [query,setQuery] = useState("");
  const [filter,setFilter] = useState("all");
  const [component,setComponent] = useState<PlanKey|"all">("all");
  const [sort,setSort] = useState<"name"|"ident"|"attach"|"total">("name");
  const snap = snapshots.find(s=>s.period===period) ?? snapshots[snapshots.length-1];
  const r = snap.officialFerzl;
  const totals = snap.errorRows.reduce((a,x)=>({success:a.success+x.success,flk:a.flk+x.flk,e409:a.e409+x.e409,e500:a.e500+x.e500}),{success:0,flk:0,e409:0,e500:0});
  const errors = totals.flk+totals.e409+totals.e500, all = totals.success+errors;
  const detailedTotal = snap.rows.reduce((a,x)=>a+x.total,0), detailedSuccess = snap.rows.reduce((a,x)=>a+x.success,0);
  const rows = useMemo(()=>snap.rows.filter(x=>{
    const term=query.trim().toLocaleLowerCase("ru");
    const assigned=planByOid.get(x.oid);
    return (!term||[x.name,x.oid,x.code].join(" ").toLocaleLowerCase("ru").includes(term)) && (component==="all"||Boolean(assigned?.plan[component])) && (filter==="all"||(filter==="done"&&done(x))||(filter==="fail"&&!done(x))||(filter==="inactive"&&x.total===0)||(filter==="missingFpump"&&!Object.hasOwn(fpumpByOid,x.oid)));
  }).sort((a,b)=>sort==="name"?a.name.localeCompare(b.name,"ru"):b[sort]-a[sort]||a.name.localeCompare(b.name,"ru")),[snap,query,filter,sort,component]);
  const errorRows = [...snap.errorRows].sort((a,b)=>(b.flk+b.e409+b.e500)-(a.flk+a.e409+a.e500));
  const names = new Map(snap.rows.map(x=>[x.code,x.name]));
  const questions = knowledgeItems.filter(x=>x.metrics.includes("federal:agreement:1")||x.metrics.includes("gisOms"));
  // The FPUMP sources have their own periods and do not change with the FERZL selector.
  const operationalFp = fpumpByOid as Record<string,{ambRegistered:number|null;stcRegistered:number|null;smpAccepted:number|null}>;
  const fpRequired = (oid:string):string[] => {
    const p=planByOid.get(oid)?.plan;
    return p ? (["pmsp","stationary","smp"] as const).filter(k=>p[k]).map(k=>({pmsp:"amb",stationary:"stc",smp:"smp"})[k]) : [];
  };
  const progress = (name:string,n:number,d:number) => <div><div className="omsLine"><span>{name}</span><b>{fmt(n)} / {fmt(d)} · {pct(n,d)}</b></div><div className="omsTrack"><span style={{width:d?Math.min(100,n/d*100)+"%":"0%"}}/></div><small className="omsMuted">Без подтверждённого запроса: {fmt(d-n)} МО</small></div>;
  const isCurrent = snap===snapshots[snapshots.length-1];
  const planCard = <section className="omsCard"><h2>План по компонентам ГИС ОМС</h2><p className="omsMuted">Федеральные приложения 1 и 2: {fmt(planTotals.included)} МО с уникальными OID. Для каждой МО обязанности определены отдельно.</p><div className="omsPlanGrid">{componentNames.map(c=><article key={c.key} className="omsPlanItem"><span>{c.label}</span><strong>{fmt(planTotals[c.key])}</strong><small className="omsMuted">МО в плане · {c.key==="identify"||c.key==="attachment"?"оперативный факт ФЕРЗЛ ниже":"сопоставимый факт выполнения не представлен"}</small></article>)}</div><p className="omsPlanHint">Комплексный факт: нет данных. Планы не считаются результатом, отсутствующие факты не заменяются нулём. Дата утверждения плана в приложениях не указана.</p></section>;
  const fpEvidence = ([
    {key:"pmsp",field:"ambRegistered",name:"ПМСП · АМБ зарегистрировано",period:"Период в файле не указан"},
    {key:"stationary",field:"stcRegistered",name:"Стационар · СТЦ зарегистрировано",period:"Период в файле не указан"},
    {key:"smp",field:"smpAccepted",name:"СМП · принято",period:"01.11–21.12.2026"},
  ] as const).map(item=>{
    const assigned=planRows.filter(row=>row.plan[item.key]);
    const values=assigned.map(row=>operationalFp[row.oid]?.[item.field]??null);
    return {...item,plan:assigned.length,active:values.filter(n=>n!==null&&n>0).length,zero:values.filter(n=>n===0).length,unknown:values.filter(n=>n===null).length,atLeast100:values.filter(n=>n!==null&&n>=100).length};
  });
  const fpEvidenceCard = <section className="omsCard"><h2>ФПУМП · что видно в оперативных данных</h2><p className="omsMuted">План и наблюдаемая передача по применимым МО. Это не федеральный зачёт компонента.</p><div className="omsPlanGrid">{fpEvidence.map(item=><article className="omsPlanItem" key={item.key}><span>{item.name}</span><strong>{fmt(item.active)} / {fmt(item.plan)}</strong><small className="omsMuted">МО с передачей · {item.period}</small><small className="omsMuted">0 в источнике: {fmt(item.zero)} · нет данных: {fmt(item.unknown)}</small><small className="omsMuted">≥100 по этому виду: {fmt(item.atLeast100)} МО; разные периоды не объединяются</small></article>)}</div><p className="omsPlanHint">По {fmt(Object.keys(operationalFp).filter(oid=>planByOid.has(oid)).length)} из {fmt(planTotals.included)} МО есть строка ФПУМП. Для федерального критерия «не менее 100 случаев совокупно» нет сопоставимого полного факта по всем обязательным видам помощи; итоговое исполнение не рассчитано.</p></section>;
  const matrix = (preview:boolean) => <section className="omsCard"><div className="omsToolbar"><h2 style={{margin:0}}>МО · применимость и фактические данные</h2><div className="omsFilters"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Название, OID, код" aria-label="Поиск МО"/><select value={component} onChange={e=>setComponent(e.target.value as PlanKey|"all")} aria-label="Компонент плана"><option value="all">Все компоненты</option>{componentNames.map(c=><option key={c.key} value={c.key}>{c.label}</option>)}</select><select value={filter} onChange={e=>setFilter(e.target.value)} aria-label="Фильтр МО"><option value="all">Все МО</option><option value="done">ФЕРЗЛ: запросы есть</option><option value="fail">ФЕРЗЛ: нет запросов</option><option value="inactive">Без запросов ФЕРЗЛ</option><option value="missingFpump">Нет строки ФПУМП</option></select></div></div><p className="omsMuted">МО: {rows.length} из {planTotals.included}. «—» не применимо, «н/д» нет данных или нет однозначной привязки к OID. Виды ФПУМП назначены по приложению 2. Срезы ФПУМП неодновременны; объёмы не являются официальным фактом выполнения.</p><div className="omsMoList">{(preview?rows.slice(0,5):rows).map(x=>{const p=planByOid.get(x.oid);const required=fpRequired(x.oid);const valueFor=(key:PlanKey,n:number|null|undefined,word:string)=> <div className="omsMoMetric" key={key}><span>{componentNames.find(c=>c.key===key)?.label} · {p?.plan[key]?"в плане":"вне плана"}</span><b>{p?.plan[key]?(n==null?"н/д":`${fmt(n)} ${word}`):"—"}</b></div>;return <details className="omsMoItem" key={x.oid}><summary>{p?.name??x.name} · ФЕРЗЛ: {done(x)?"запросы есть":"проверить"}</summary><div className="omsMoGrid">{valueFor("identify",x.ident,"запросов")}{valueFor("attachment",x.attach,"запросов")}{valueFor("fpump100",null,"")}{valueFor("pmsp",isCurrent?operationalFp[x.oid]?.ambRegistered??null:null,"зарегистрировано")}{valueFor("stationary",isCurrent?operationalFp[x.oid]?.stcRegistered??null:null,"зарегистрировано")}{valueFor("smp",isCurrent?operationalFp[x.oid]?.smpAccepted??null:null,"принято")}</div><p className="omsMuted">{p?.fullName??x.name} · OID {x.oid} · код {x.code}. ФПУМП: {required.length} применимых видов; данные для {Object.hasOwn(operationalFp,x.oid)?"МО представлены":"МО отсутствуют"}. Успешные запросы ФЕРЗЛ: {fmt(x.success)} из {fmt(x.total)} за {snap.period}.</p></details>})}{!rows.length&&<p className="omsMuted">По заданным условиям МО не найдены.</p>}</div>{preview&&<button className="omsButton" style={{marginTop:10}} onClick={()=>setTab("МО")}>Все МО →</button>}</section>;
  const requestCard = <section className="omsCard"><h2>Статистика запросов ФЕРЗЛ</h2><div className="omsRequests"><div><span className="omsMuted">Всего запросов</span><strong>{fmt(all)}</strong></div><div><span className="omsMuted">Успешных</span><strong className="omsGreen">{fmt(totals.success)} <small style={{fontSize:13}}>{pct(totals.success,all)}</small></strong></div><div><span className="omsMuted">Ошибок</span><strong className="omsRed">{fmt(errors)} <small style={{fontSize:13}}>{pct(errors,all)}</small></strong></div></div><div className="omsTrack" style={{background:"#e66a72"}}><span style={{width:all?totals.success/all*100+"%":"0%"}}/></div><p className="omsMuted">Источник: лист «Статистика» отчёта ТЕХ-002. Объём запросов в матрице МО — из другого листа.</p></section>;
  return <section className="omsDash" data-testid="federal-indicator-detail" aria-label="Оперативный мониторинг ГИС ОМС и ЕГИСЗ"><style>{styles}</style><header className="omsHead"><p className="omsMuted">02 · ПОКАЗАТЕЛИ · СОГЛАШЕНИЕ · № 1</p><h1>Взаимодействие с ГИС ОМС и ЕГИСЗ</h1><p className="omsMuted">План по федеральным приложениям 1 и 2 · оперативный ФЕРЗЛ: {snap.period}</p><p className="omsMuted">Доля МО, обеспечивших взаимодействие с ГИС ОМС и ЕГИСЗ посредством ГИСЗ субъекта РФ. Комплексный факт: нет данных. План охватывает 104 МО; дата утверждения плана в приложениях не указана.</p>{snapshots.length>1&&<select value={period} onChange={e=>setPeriod(e.target.value)} aria-label="Период">{snapshots.map(s=><option key={s.period}>{s.period}</option>)}</select>}</header><nav className="omsTabs" aria-label="Вкладки показателя">{tabs.map(t=><button type="button" aria-pressed={tab===t} key={t} onClick={()=>setTab(t)}>{t}</button>)}</nav>
  {tab==="Обзор"&&<>{planCard}<div className="omsGrid4">{[{label:"МО в плане",n:planTotals.included,sub:"Федеральные приложения 1 и 2",cls:""},{label:"Работали в ФЕРЗЛ",n:r.active,sub:pct(r.active,r.plan)+" от плана",cls:"omsGreen"},{label:"Не работали в ФЕРЗЛ",n:r.inactive,sub:pct(r.inactive,r.plan)+" от плана",cls:"omsRed"},{label:"Выполнили план по ФЕРЗЛ",n:r.done,sub:pct(r.done,r.plan)+" от плана",cls:"omsGreen"}].map(k=><article key={k.label} className="omsCard omsKpi"><span>{k.label}</span><strong className={k.cls}>{fmt(k.n)}</strong><small className="omsMuted">{k.sub}</small></article>)}</div><div className="omsGrid2"><section className="omsCard"><h2>ФЕРЗЛ</h2>{progress("Идентификация",r.identFact,r.identPlan)}<div className="omsDivider"/>{progress("Передача прикрепления",r.attachFact,r.attachPlan)}</section><section className="omsCard"><h2>ФПУМП · оперативная передача</h2>{fpEvidence.map(item=><div className="omsLine" key={item.key}><span>{item.name}</span><b>{fmt(item.active)} из {fmt(item.plan)} МО</b></div>)}<p className="omsMuted">Это число МО с передачей, а не федеральное выполнение; по каждой группе отдельно показаны нули и отсутствие данных.</p><div className="omsDivider"/><button className="omsButton" onClick={()=>setTab("ФПУМП")}>Оперативные данные ФПУМП →</button><p className="omsMuted">РЭМД ЕГИСЗ — сопоставимые оперативные данные в этом источнике отсутствуют.</p></section></div>{requestCard}{matrix(true)}</>}
  {tab==="МО"&&matrix(false)}
  {tab==="ФПУМП"&&<>{fpEvidenceCard}{planCard}<section className="omsCard"><h2>Оперативные сведения ФПУМП</h2><p className="omsMuted">Для {fmt(Object.keys(fpumpByOid).filter(oid=>planByOid.has(oid)).length)} из {fmt(planTotals.included)} МО есть привязанная к OID оперативная строка. У остальных отсутствие строки означает «нет данных». АМБ/СТЦ: период в файле не указан; СМП: 01.11–21.12.2026. Смена периода ФЕРЗЛ выше не изменяет эти данные ФПУМП. Суммировать их для зачёта порога 100 нельзя.</p><p className="omsMuted">Источники: {fpumpOperational.sources.map(s=>s.name+" · "+s.period).join("; ")}</p></section>{matrix(false)}</>}
  {tab==="Динамика"&&<section className="omsCard"><h2>Динамика оперативных срезов</h2><p className="omsMuted">{snap.historyNote}</p><div className="omsTableWrap"><table><thead><tr><th>Период</th><th>МО в плане</th><th>Идентификация</th><th>Прикрепление</th><th>Выполнили ФЕРЗЛ</th></tr></thead><tbody>{snapshots.map(s=><tr key={s.period}><td>{s.period}</td><td>{s.officialFerzl.plan}</td><td>{s.officialFerzl.identFact}</td><td>{s.officialFerzl.attachFact}</td><td>{s.officialFerzl.done}</td></tr>)}</tbody></table></div></section>}
  {tab==="Ошибки"&&<>{requestCard}<section className="omsCard"><h2>Структура ошибок</h2>{[["ФЛК",totals.flk],["409",totals.e409],["500",totals.e500]].map(([label,n])=><div className="omsLine" key={label}><span>Ошибка {label}</span><b>{n}</b></div>)}<div className="omsDivider"/><h2>Ошибки по МО</h2><div className="omsTableWrap"><table><thead><tr><th>МО</th><th>ФЛК</th><th>409</th><th>500</th><th>Всего ошибок</th></tr></thead><tbody>{errorRows.map(x=><tr key={x.code}><td>{names.get(x.code)??x.code}</td><td>{x.flk}</td><td>{x.e409}</td><td>{x.e500}</td><td className={x.flk+x.e409+x.e500?"omsRed":""}>{x.flk+x.e409+x.e500}</td></tr>)}</tbody></table></div><p className="omsMuted">Только МО, представленные на листе «Статистика»; отсутствие строки не означает отсутствие ошибок.</p></section></>}
  {tab==="Методика"&&<section className="omsCard"><h2>Методика и границы расчёта</h2><div className="omsStep"><b>Федеральный план</b><p>Приложение 1 задаёт знаменатели по семи компонентам. Приложение 2 содержит 104 уникальных OID и отдельный флаг применимости для каждой МО. Суммы отметок совпадают с приложением 1. Ноль в плане означает «не применимо», а не провал исполнения.</p></div><div className="omsStep"><b>ФЕРЗЛ</b><p>МО с положительным числом успешных запросов / число МО, которым назначен метод. Источник факта — ТЕХ-002, срез {snap.period}. Предыдущие срезы сохраняют свои знаменатели; текущий план прикрепления — 81 МО, старые периоды могли охватывать 83.</p></div><div className="omsStep"><b>ФПУМП</b><p>104 МО должны передать не менее 100 медицинских услуг либо законченных случаев совокупно. Виды ПМСП, стационара и СМП применимы соответственно к 101, 92 и 42 МО. Имеющиеся оперативные источники имеют разные периоды и не доказывают выполнение порога.</p></div><div className="omsStep"><b>Комплексный показатель</b><p>Сопоставимого факта по всем обязательным компонентам нет. Наличие запроса ФЕРЗЛ или регистрация отдельного СЭФД не равны выполнению всего показателя. Отсутствие данных не заменяется нулём.</p></div><div className="omsStep"><b>Источники</b><p>{federalPlan.source.join("; ")}; ТЕХ-002: {snap.source} · {snap.period}.</p></div></section>}
  {tab==="Инструкции"&&<section className="omsCard"><h2>Как выполнить в МИС</h2><p className="omsMuted">По презентации «Взаимодействие с ФПУМП ГИС ОМС», слайды 2–14. Примеры относятся к МИС Костромской области; перед применением необходимо сверить интерфейс и действия с актуальной МИС Татарстана.</p>{instructions.map(([title,body],i)=><details className="omsStep" key={title}><summary>{i+1}. {title}</summary><p>{body}</p></details>)}<p className="omsMuted" style={{marginTop:12}}>Исходные скриншоты содержат данные, не предназначенные для публикации; используются текстовые инструкции до обезличивания и проверки.</p></section>}
  {tab==="Вопросы и ответы"&&<section className="omsCard"><h2>Вопросы и ответы</h2>{questions.length?questions.map(q=><details className="omsStep" key={q.id}><summary>Вопрос № {q.sourceNumber}</summary><FaqBody item={q} field="question" /><p><b>Ответ</b></p><FaqBody item={q} field="answer" fallback="Ответ в исходном документе отсутствует." />{q.needsReview&&<p className="omsMuted">Ответ требует уточнения.</p>}</details>):<p className="omsMuted">Связанные вопросы отсутствуют.</p>}</section>}
  {(all!==detailedTotal||totals.success!==detailedSuccess)&&<div className="omsAlert"><b>Расхождение листов источника.</b> «Статистика»: {fmt(all)} запросов, {fmt(totals.success)} успешных; «Статистика по МО»: {fmt(detailedTotal)} и {fmt(detailedSuccess)} соответственно. Для выполнения используется детализация МО, для ошибок — лист «Статистика». Значения не смешиваются.</div>}
  <p className="omsMuted">Источник: {snap.source} · {snap.period}.</p></section>;
}
