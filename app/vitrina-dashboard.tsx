"use client";
import {useMemo,useState} from "react";
import controlSummary from "./vitrina-control-summary-20261221.json";
import reportData from "./vitrina-resource-report.json";
import resourceData from "./vitrina-resource-details.json";
import archiveData from "./vitrina-archive-20261130-report.json";
import {VITRINA_FLAGS,sourcePass,resourceStatus,countVitrinaResources,sumVitrinaCounts,vitrinaRate,compareVitrinaOrganizations,vitrinaCoverageTone,vitrinaIssueTone} from "../lib/vitrina-resource-v5.js";
import type {VitrinaCounts,VitrinaSort,VitrinaSortDirection} from "../lib/vitrina-resource-v5.js";
import "./vitrina-dashboard.css";

type Specialty=VitrinaCounts&{name:string;branches:(VitrinaCounts&{name:string})[]};
type Organization=VitrinaCounts&{code:string;name:string;government:string;specialties:Specialty[]};
type Resource={code:string;branch:string;department:string;specialty:string;mode:string;role:string;spType:string;federalPermission:string;id:string;mask:number};
type Compact={date:string;version:number;sha256:string;dictionaries:Record<"branch"|"department"|"specialty"|"mode"|"role"|"spType"|"federalPermission",string[]>;rows:[string,number,number,number,number,number,number,number,number,number][]};
type Status="pass"|"fail"|"outside";
type Sort=VitrinaSort;
const ratingColumns:{key:Sort;label:string;title?:string}[]=[
 {key:"name",label:"МО"},
 {key:"total",label:"Всего ресурсов"},
 {key:"controlled",label:"Подлежат контролю"},
 {key:"yes",label:"Соответствуют"},
 {key:"no",label:"Требуют исправления"},
 {key:"outside",label:"Вне контроля"},
 {key:"rate",label:"Доля соответствующих, %",title:"Соответствующие требованиям / все подлежащие контролю"},
 {key:"reportRate",label:"Соответствие по отчёту, %"},
 {key:"mode",label:"Режим приёма",title:"Ресурсы с недопустимым режимом приёма"},
 {key:"position",label:"Привязка должности",title:"Не выполнена проверка привязки должности"},
 {key:"federal",label:"Фед. запись",title:"Несоответствие разрешения федеральной записи"},
 {key:"specialty",label:"Должность вне перечня",title:"Должность не входит в перечень"}
];
const defaultDirection=(key:Sort):VitrinaSortDirection=>key==="name"||key==="rate"?"asc":"desc";
const report=reportData as unknown as {date:string;version:number;source:string;organizations:Organization[]};
const compact=resourceData as unknown as Compact;
const d=compact.dictionaries;
const resources:Resource[]=compact.rows.map(([code,b,dep,s,m,role,sp,perm,id,mask])=>({code,branch:d.branch[b],department:d.department[dep],specialty:d.specialty[s],mode:d.mode[m],role:d.role[role],spType:d.spType[sp],federalPermission:d.federalPermission[perm],id:String(id),mask}));
const fmt=(n:number)=>n.toLocaleString("ru-RU");
const pct=(n:number,total:number)=>{const v=vitrinaRate(n,total);return v===null?"Нет данных":v.toLocaleString("ru-RU",{minimumFractionDigits:2,maximumFractionDigits:2})+"%";};
const statuses:Record<Status,string>={pass:"Соответствует",fail:"Требует исправления",outside:"Вне контроля"};
const statusClass=(s:Status)=>s==="pass"?"v213-good":s==="fail"?"v213-bad":"v5-neutral";
const checkLabel=(m:number,b:number)=>b===16?(m&b?"Участвует":"Не участвует"):b===8?(m&b?"В перечне":"Вне перечня"):(m&b?"Соответствует":"Не соответствует");
const options=(a:string[])=>[...new Set(a)].sort((a,b)=>a.localeCompare(b,"ru"));
const short=(s:string)=>s.replace(/^(?:ГОСУДАРСТВЕННОЕ\s+(?:АВТОНОМНОЕ|БЮДЖЕТНОЕ)\s+УЧРЕЖДЕНИЕ\s+ЗДРАВООХРАНЕНИЯ)\s+/i,"");
const shown=(v:string)=>v||"Не указано";
const instruction="https://github.com/shamankhanty/birt/raw/refs/heads/main/instructions/vitrina-recording-2026.pdf";
const total=(o:VitrinaCounts)=>o.yes+o.no;
const controlPct=(o:VitrinaCounts)=>!o.controlled&&o.outside>0?"Вне контроля":pct(o.controlledYes,o.controlled);
const fieldCount=(c:VitrinaCounts,k:string)=>c[k as keyof VitrinaCounts];
const coverageClass=(n:number,d:number)=>"v5-tone-"+vitrinaCoverageTone(n,d);
const issueClass=(n:number,d:number)=>"v5-tone-"+vitrinaIssueTone(n,d);

function Cards({c}:{c:VitrinaCounts}){
 const n=total(c);
 return <><div className="v213-cards v5-cards">
  <article><span>Все ресурсы</span><strong>{n?fmt(n):"—"}</strong><small>Из исходной выгрузки</small></article>
  <article><span>Подлежат контролю</span><strong>{n?fmt(c.controlled):"—"}</strong><small>Вид СП участвует в И38</small></article>
  <article><span>Соответствуют требованиям</span><strong className="v213-good">{n?fmt(c.controlledYes):"—"}</strong><small>{controlPct(c)} среди контролируемых</small></article>
  <article><span>Требуют исправления</span><strong className="v213-bad">{n?fmt(c.no):"—"}</strong><small>{pct(c.no,c.controlled)} среди контролируемых</small></article>
  <article><span>Вне контроля</span><strong className="v5-neutral">{n?fmt(c.outside):"—"}</strong><small>СП не участвует в И38</small></article>
 </div>
 <div className="v5-rates"><div><span>Управленческий показатель</span><strong>{controlPct(c)}</strong><small>{fmt(c.controlledYes)} из {fmt(c.controlled)} контролируемых</small></div><div><span>Соответствие по исходному отчёту</span><strong>{pct(c.yes,n)}</strong><small>{fmt(c.yes)} из {fmt(n)} · включает СП вне контроля</small></div></div></>;
}
function Help({kind}:{kind:string}){
 if(kind==="purpose")return <div className="v5-help"><b>Для чего нужен контроль</b><p>Проверить настройки ресурсов записи на приём, передаваемых на витрину. Руководителю МО — найти проблемные СП и ресурсы, ответственному за МИС — исправить конкретную настройку. Показатель не измеряет свободные слоты, фактическую запись или доступность приёма.</p></div>;
 if(kind==="method")return <div className="v5-help"><b>Как считается по исходному Excel</b><p>Итог P = 1, если Q × R × S ≥ U. При U=0 итог отчёта всегда 1, но в интерфейсе это отдельный статус «Вне контроля». Управленческая доля = число ресурсов U=1 и P=1 / число ресурсов U=1 × 100%. Доля отчёта = P=1 / все уникальные ресурсы × 100%. При нулевом знаменателе — «Нет данных».</p><div className="v213-tablewrap"><table><thead><tr><th>Поле</th><th>Назначение</th><th>Правило исходника</th></tr></thead><tbody>
 <tr><td>Q · Установка для витрины</td><td>Допустимость режима для должности</td><td>Поиск сочетания F + G в справочнике должностей и режимов</td></tr>
 <tr><td>R · Расписание на должность</td><td>Наличие должности в поле H для T=1</td><td>AND(T, H заполнено); наличие слотов не проверяет</td></tr>
 <tr><td>S · Запись через федеральный сервис</td><td>Согласованность разрешения с T</td><td>SEARCH слова «федеральный» в K, при ошибке 0; (позиция &gt; 1) = T</td></tr>
 <tr><td>T · 14 специальностей</td><td>Должность ФРМР входит в перечень</td><td>Поиск F в листе «14 специальностей»; 19 названий специальностей сохранены как в источнике</td></tr>
 <tr><td>U · Вид СП участвует в И38</td><td>Определяет периметр контроля</td><td>Поиск вида СП N в листе «Вид СП»</td></tr>
 <tr><td>P · Соответствие</td><td>Итог исходного отчёта</td><td>Q × R × S ≥ U</td></tr></tbody></table></div><p>Источник: «Выгрузка из ГИС», сверено с «Итоги». Восстановлена одна строка, пропущенная на листе «Подробно».</p></div>;
 if(kind==="actions")return <div className="v5-help"><b>Как выполнить в МИС</b>{VITRINA_FLAGS.map(k=><p key={k.bit}><strong>{k.label}.</strong> {k.action}</p>)}<a href={instruction} target="_blank" rel="noopener noreferrer">Инструкция МЗ РТ по настройке записи ↗</a></div>;
 return <div className="v5-help"><b>Вопросы и ответы</b><p><strong>Почему два процента?</strong> По отчёту неучаствующие СП автоматически соответствуют; управленческая доля учитывает только ресурсы СП, участвующих в И38.</p><p><strong>Почему причины не складываются?</strong> У одного ресурса может быть несколько несоответствий. Должность вне перечня не проходит проверку привязки должности.</p><p><strong>Что делать с ресурсами вне контроля?</strong> Проверить корректность вида СП только при подозрении на ошибку классификации; не менять настройки только ради роста процента.</p><p><strong>Почему нет ФИО?</strong> Публичная детализация содержит ID ресурса и неперсональные поля. Идентификаторы сотрудников и даты увольнения не публикуются.</p></div>;
}
function Reasons({c,onSelect}:{c:VitrinaCounts;onSelect?:(bit:number)=>void}){
 return <section className="v213-panel"><h2>Что требует проверки</h2><p className="v213-muted">Только ресурсы СП, участвующих в И38. Один ресурс может иметь несколько причин.</p>{VITRINA_FLAGS.slice(0,4).map(k=><div className="v213-criterion" key={k.bit}><div><b>{k.label}</b><strong className="v213-bad">{c.controlled?fmt(fieldCount(c,k.key)):"—"}</strong></div><div className="v213-track"><i style={{width:(c.controlled?100*fieldCount(c,k.key)/c.controlled:0)+"%"}}/></div><small>{k.meaning}. {k.action}</small>{onSelect&&fieldCount(c,k.key)>0&&<button className="v213-back" onClick={()=>onSelect(k.bit)}>Показать ресурсы</button>}</div>)}<p className="v213-muted">Должность вне перечня учитывается также при проверке привязки должности. Количество причин не равно числу проблемных ресурсов.</p></section>;
}
function Profiles({rows,onSelect}:{rows:Resource[];onSelect?:(s:string)=>void}){
 const items=options(rows.map(r=>r.specialty)).map(name=>({name,...countVitrinaResources(rows.filter(r=>r.specialty===name))})).sort((a,b)=>b.no-a.no||a.name.localeCompare(b.name,"ru"));
 return <section className="v213-panel"><h2>Специальности</h2><p className="v213-muted v5-table-explanation">Доля соответствующих рассчитывается только среди ресурсов, подлежащих контролю. Ресурсы вне контроля в неё не входят.</p><div className="v213-tablewrap v5-profiles"><table><thead><tr><th>Специальность</th><th>Подлежат контролю</th><th>Соответствуют</th><th>Требуют исправления</th><th>Вне контроля</th><th title="Соответствующие требованиям / все подлежащие контролю">Доля соответствующих, %</th></tr></thead><tbody>{items.map(s=><tr key={s.name}><td>{onSelect?<button onClick={()=>onSelect(s.name)}>{shown(s.name)}</button>:shown(s.name)}</td><td>{fmt(s.controlled)}</td><td className="v213-good">{fmt(s.controlledYes)}</td><td className="v213-bad">{fmt(s.no)}</td><td>{fmt(s.outside)}</td><td>{controlPct(s)}</td></tr>)}</tbody></table>{!items.length&&<p>Нет данных</p>}</div></section>;
}
function Archive({government}:{government:string}){
 const [q,setQ]=useState("");
 const a=archiveData.organizations.filter(o=>(government==="all"||o.government===government)&&[o.name,o.code].some(s=>s.toLocaleLowerCase("ru").includes(q.toLocaleLowerCase("ru"))));
 const yes=a.reduce((s,o)=>s+o.yes,0),no=a.reduce((s,o)=>s+o.no,0);
 return <section className="v213-panel"><h2>Архив · {archiveData.date} · прежняя методика v4</h2><p className="v213-note">Архив не участвует в актуальном расчёте. Прежняя методика не учитывала участие СП в И38; динамика с 03.12 несопоставима.</p><div className="v213-cards"><article><span>Ресурсов</span><strong>{fmt(yes+no)}</strong></article><article><span>Соответствуют</span><strong>{fmt(yes)}</strong></article><article><span>Не соответствуют</span><strong>{fmt(no)}</strong></article><article><span>Доля по старой методике</span><strong>{pct(yes,yes+no)}</strong></article></div><div className="v213-filters"><label>Поиск МО в архиве<input value={q} onChange={e=>setQ(e.target.value)}/></label><a href="https://github.com/shamankhanty/birt/blob/main/archive/vitrina/2026-11-30/details.json" target="_blank" rel="noopener noreferrer">Архивная детализация ресурсов ↗</a></div><div className="v213-tablewrap"><table><thead><tr><th>МО</th><th>Соответствуют</th><th>Не соответствуют</th><th>Доля соответствующих, %</th></tr></thead><tbody>{[...a].sort((a,b)=>b.no-a.no).map(o=><tr key={o.code}><td>{short(o.name)}<small>{o.code}</small></td><td>{o.yes+o.no?fmt(o.yes):"—"}</td><td>{o.yes+o.no?fmt(o.no):"—"}</td><td>{pct(o.yes,o.yes+o.no)}</td></tr>)}</tbody></table></div></section>;
}
function ResourceDetailSnapshot(){
 const [government,setGovernment]=useState("Да"),[query,setQuery]=useState(""),[sort,setSort]=useState<Sort>("rate"),[direction,setDirection]=useState<VitrinaSortDirection>("asc"),[selected,setSelected]=useState(""),[level,setLevel]=useState<"ministry"|"organization"|"archive">("ministry"),[help,setHelp]=useState("");
 const [status,setStatus]=useState<Status|"all">("fail"),[specialty,setSpecialty]=useState(""),[branch,setBranch]=useState(""),[department,setDepartment]=useState(""),[spType,setSpType]=useState(""),[failure,setFailure]=useState(0),[resourceQuery,setResourceQuery]=useState(""),[activeId,setActiveId]=useState(""),[limit,setLimit]=useState(100);
 const reset=()=>{setStatus("fail");setSpecialty("");setBranch("");setDepartment("");setSpType("");setFailure(0);setResourceQuery("");setActiveId("");setLimit(100);};
 const clearDetail=()=>{setActiveId("");setLimit(100);};
 const chooseSort=(key:Sort)=>{if(key===sort)setDirection(d=>d==="asc"?"desc":"asc");else{setSort(key);setDirection(defaultDirection(key));}};
 const orgs=useMemo(()=>report.organizations.filter(o=>(government==="all"||o.government===government)&&[o.code,o.name].some(s=>s.toLocaleLowerCase("ru").includes(query.trim().toLocaleLowerCase("ru")))).sort((a,b)=>compareVitrinaOrganizations(a,b,sort,direction)),[government,query,sort,direction]);
 const scoped=useMemo(()=>{const ids=new Set(orgs.map(o=>o.code));return resources.filter(r=>ids.has(r.code));},[orgs]);
 const c=sumVitrinaCounts(orgs);const org=orgs.find(o=>o.code===selected);
 const orgRows=useMemo(()=>resources.filter(r=>r.code===selected),[selected]);
 const filtered=orgRows.filter(r=>(status==="all"||resourceStatus(r.mask)===status)&&(!specialty||r.specialty===specialty)&&(!branch||r.branch===branch)&&(!department||r.department===department)&&(!spType||r.spType===spType)&&(!failure||((r.mask&16)&&!(r.mask&failure)))&&(!resourceQuery.trim()||[r.id,r.role,r.specialty,r.branch,r.department].some(s=>s.toLocaleLowerCase("ru").includes(resourceQuery.trim().toLocaleLowerCase("ru")))));
 const active=filtered.find(r=>r.id===activeId);
 const open=(code:string)=>{setSelected(code);reset();setLevel("organization");};
 const selectReason=(bit:number)=>{setStatus("fail");setFailure(bit);setSpecialty("");setBranch("");setDepartment("");setSpType("");setResourceQuery("");clearDetail();};
 const selectProfile=(name:string)=>{setSpecialty(name);setBranch("");setDepartment("");setSpType("");setStatus("all");setFailure(0);setResourceQuery("");clearDetail();};
 return <section className="v213 v5">
 <header className="v213-head"><div><h1>И38.13 · Контроль ресурсов для витрины</h1><p>Срез {report.date} · новая методика v{report.version} · уникальные ID ресурсов</p></div><span className="v213-date">Предыдущий срез — в архиве</span></header>
 <nav className="v213-filters v5-nav" aria-label="Раздел витрины"><button aria-pressed={level==="ministry"} onClick={()=>setLevel("ministry")}>Обзор МЗ РТ</button><button aria-pressed={level==="organization"} onClick={()=>setLevel("organization")}>Карточка МО</button><button aria-pressed={level==="archive"} onClick={()=>setLevel("archive")}>Архив</button><a className="v213-instruction" href={instruction} target="_blank" rel="noopener noreferrer">Инструкция по настройке записи ↗</a></nav>
 <div className="v213-filters v5-helpnav" aria-label="Справка">{[["purpose","Что это и зачем"],["method","Методика"],["actions","Как выполнить в МИС"],["questions","Вопросы"]].map(([key,label])=><button key={key} aria-pressed={help===key} onClick={()=>setHelp(help===key?"":key)}>{label}</button>)}</div>
 {help&&<Help kind={help}/>}
 <div className="v213-filters"><label>МО<select value={government} onChange={e=>{setGovernment(e.target.value);setSelected("");reset();}}><option value="Да">Государственные</option><option value="Нет">Негосударственные</option><option value="all">Все</option></select></label>{level!=="archive"&&<label>Поиск МО<input placeholder="Название или код" value={query} onChange={e=>setQuery(e.target.value)}/></label>}{level==="ministry"&&<><label>Рейтинг<select value={sort} onChange={e=>{const key=e.target.value as Sort;setSort(key);setDirection(defaultDirection(key));}}>{ratingColumns.map(k=><option key={k.key} value={k.key}>{k.label}</option>)}</select></label><label>Порядок<select value={direction} onChange={e=>setDirection(e.target.value as VitrinaSortDirection)}><option value="asc">По возрастанию</option><option value="desc">По убыванию</option></select></label></>}</div>
 {level==="archive"?<Archive government={government}/>:level==="ministry"?<>
 <Cards c={c}/><p className="v213-note">В выборке {fmt(orgs.length)} МО; {fmt(orgs.filter(o=>!total(o)).length)} без строк ресурсов. «Вне контроля» — не ошибка и не исправленный ресурс. Рост относительно 30.11 не рассчитывается из-за смены методики.</p>
 <div className="v213-layout"><Reasons c={c}/><Profiles rows={scoped}/></div>
 <section className="v213-panel"><h2>Рейтинг МО · {fmt(orgs.length)}</h2><div className="v5-rating-legend" aria-label="Цветовая шкала рейтинга"><span className="v5-tone-critical">0% — нет соответствий</span><span className="v5-tone-low">Более 0%, менее 50%</span><span className="v5-tone-partial">От 50%, менее 100%</span><span className="v5-tone-good">100%</span><span className="v5-tone-neutral">Нет данных / вне контроля</span><small>Цвет — визуальная шкала, не норматив. В столбцах ошибок красный означает наличие несоответствий, зелёный — их отсутствие.</small></div><div className="v213-tablewrap v5-rating"><table><thead><tr>{ratingColumns.map(k=><th key={k.key} scope="col" aria-sort={sort===k.key?(direction==="asc"?"ascending":"descending"):undefined}><button type="button" className="v5-sort-header" onClick={()=>chooseSort(k.key)} title={k.title?k.title+" · Сортировать":"Сортировать: "+k.label}><span>{k.label}</span><span className="v5-sort-arrow" aria-hidden="true">{sort===k.key?(direction==="asc"?"↑":"↓"):"↕"}</span></button></th>)}</tr></thead><tbody>{orgs.map(o=><tr key={o.code}><td><button onClick={()=>open(o.code)}>{short(o.name)}<small>Код {o.code}</small></button></td>{[total(o),o.controlled,o.controlledYes,o.no,o.outside].map((n,i)=><td key={i} className={i===2?coverageClass(o.controlledYes,o.controlled):i===3?issueClass(o.no,o.controlled):!total(o)||i===4?"v5-tone-neutral":""}>{total(o)?fmt(n):"—"}</td>)}<td className={coverageClass(o.controlledYes,o.controlled)}>{controlPct(o)}</td><td className={coverageClass(o.yes,total(o))}>{pct(o.yes,total(o))}</td>{VITRINA_FLAGS.slice(0,4).map(k=><td key={k.bit} className={issueClass(fieldCount(o,k.key),o.controlled)}>{o.controlled?fmt(fieldCount(o,k.key)):"—"}</td>)}</tr>)}</tbody></table>{!orgs.length&&<p>Нет МО по фильтрам</p>}</div><p className="v213-muted">Четыре последних столбца — количество ресурсов с несоответствием конкретной настройки или должности. Нажмите на заголовок столбца для сортировки; повторное нажатие меняет направление. Нажмите на МО для детализации.</p></section>
 </>:<section className="v213-panel v213-detail"><div className="v213-filters"><button onClick={()=>setLevel("ministry")}>← К рейтингу</button><label>Медицинская организация<select value={org?.code??""} onChange={e=>open(e.target.value)}><option value="">Выберите МО</option>{orgs.map(o=><option key={o.code} value={o.code}>{short(o.name)} · {o.code}</option>)}</select></label></div>
 {org?<><h2>{short(org.name)}</h2><Cards c={org}/>{!total(org)?<p className="v213-note">МО есть в «Итоги», но строк ресурсов нет. Это не нулевое выполнение.</p>:<>
 <div className="v213-layout"><Reasons c={org} onSelect={selectReason}/><Profiles rows={orgRows} onSelect={selectProfile}/></div>
 <h3>Подразделения и филиалы</h3><div className="v213-tablewrap v5-subdivisions"><table><thead><tr><th>Филиал / СП</th><th>Подлежат контролю</th><th>Соответствуют</th><th>Требуют исправления</th><th>Вне контроля</th></tr></thead><tbody>{options(orgRows.map(r=>r.branch+"\u001f"+r.department)).map(k=>{const [b,dep]=k.split("\u001f");return {b,dep,...countVitrinaResources(orgRows.filter(r=>r.branch===b&&r.department===dep))};}).sort((a,b)=>b.no-a.no).map(s=><tr key={s.b+"|"+s.dep}><td><button onClick={()=>{reset();setBranch(s.b);setDepartment(s.dep);setStatus("all");}}>{shown(s.dep)}<small>{shown(s.b)}</small></button></td><td>{fmt(s.controlled)}</td><td className="v213-good">{fmt(s.controlledYes)}</td><td className="v213-bad">{fmt(s.no)}</td><td>{fmt(s.outside)}</td></tr>)}</tbody></table></div>
 <h3>Ресурсы для проверки</h3><div className="v213-filters"><label>Статус<select value={status} onChange={e=>{setStatus(e.target.value as Status|"all");setFailure(0);clearDetail();}}><option value="fail">Требуют исправления</option><option value="pass">Соответствуют</option><option value="outside">Вне контроля</option><option value="all">Все</option></select></label><label>Причина<select value={failure} onChange={e=>{setFailure(Number(e.target.value));if(Number(e.target.value))setStatus("fail");clearDetail();}}><option value={0}>Все</option>{VITRINA_FLAGS.slice(0,4).map(k=><option value={k.bit} key={k.bit}>{k.label}</option>)}</select></label><label>Специальность<select value={specialty} onChange={e=>{setSpecialty(e.target.value);clearDetail();}}><option value="">Все</option>{options(orgRows.map(r=>r.specialty)).map(s=><option key={s} value={s}>{shown(s)}</option>)}</select></label><label>Филиал<select value={branch} onChange={e=>{setBranch(e.target.value);setDepartment("");clearDetail();}}><option value="">Все</option>{options(orgRows.map(r=>r.branch)).map(s=><option value={s} key={s}>{shown(s)}</option>)}</select></label><label>СП<select value={department} onChange={e=>{setDepartment(e.target.value);clearDetail();}}><option value="">Все</option>{options(orgRows.filter(r=>!branch||r.branch===branch).map(r=>r.department)).map(s=><option key={s} value={s}>{shown(s)}</option>)}</select></label><label>Вид СП<select value={spType} onChange={e=>{setSpType(e.target.value);clearDetail();}}><option value="">Все</option>{options(orgRows.map(r=>r.spType)).map(s=><option key={s} value={s}>{shown(s)}</option>)}</select></label><label>Поиск ресурса<input placeholder="ID, СП, должность…" value={resourceQuery} onChange={e=>{setResourceQuery(e.target.value);clearDetail();}}/></label><button onClick={reset}>Сбросить</button></div>
 <p className="v213-muted">Найдено {fmt(filtered.length)} из {fmt(orgRows.length)} ресурсов. Нажмите ID для пояснения.</p><div className="v213-tablewrap v213-resource-table"><table><thead><tr><th>ID / СП</th><th>Специальность / должность ФРМР</th><th>Режим приёма</th><th>Настройка витрины</th><th>Привязка должности</th><th>Разрешение фед. записи</th><th>Должность в перечне</th><th>СП участвует в И38</th><th>Соответствие по отчёту</th><th>Статус контроля</th></tr></thead><tbody>{filtered.slice(0,limit).map(r=><tr key={r.id} className={activeId===r.id?"v213-active":""}><td><button onClick={()=>setActiveId(r.id)}>ID {r.id}<small>{shown(r.department)} · {shown(r.branch)}</small></button></td><td>{shown(r.specialty)}<small>{shown(r.role)}</small></td><td>{shown(r.mode)}</td>{VITRINA_FLAGS.map(k=><td key={k.bit} className={resourceStatus(r.mask)==="outside"?"v5-neutral":r.mask&k.bit?"v213-good":"v213-bad"}>{checkLabel(r.mask,k.bit)}</td>)}<td>{sourcePass(r.mask)?"Соответствует":"Не соответствует"}</td><td className={statusClass(resourceStatus(r.mask))}>{statuses[resourceStatus(r.mask)]}</td></tr>)}</tbody></table>{!filtered.length&&<p>Нет ресурсов по условиям фильтра</p>}</div>{filtered.length>limit&&<button className="v213-back" onClick={()=>setLimit(n=>n+100)}>Показать ещё 100</button>}
 {active&&<section className="v213-resource-card"><h3>ID {active.id} · <span className={statusClass(resourceStatus(active.mask))}>{statuses[resourceStatus(active.mask)]}</span></h3><div className="v213-resource-fields">{[["Филиал",active.branch],["СП",active.department],["Вид СП по ФРМР",active.spType],["Специальность",active.specialty],["Должность по ФРМР",active.role],["Установка для витрины",active.mode],["Разрешения записи",active.federalPermission]].map(([l,v])=><div key={l}><span>{l}</span><strong>{shown(v)}</strong></div>)}</div>{VITRINA_FLAGS.map(k=><div className="v213-criterion" key={k.bit}><b>{k.label}: {checkLabel(active.mask,k.bit)}</b><p>{k.meaning}. {!(active.mask&k.bit)&&resourceStatus(active.mask)!=="outside"?k.action:""}</p></div>)}{resourceStatus(active.mask)==="outside"&&<p className="v213-note">СП не участвует в И38. По формуле исходного отчёта ресурс считается соответствующим. Исправление для данного показателя не требуется.</p>}</section>}
 </>}</>:<p>Выберите МО в списке либо нажмите название в рейтинге.</p>}</section>}
 <p className="v213-muted">Источник: {report.source}. Срез v5. ФИО и иные персональные поля не публикуются.</p>
 </section>;
}

export default function VitrinaDashboard(){
 const [view,setView]=useState<"summary"|"detail">("summary");
 const [scope,setScope]=useState("all"),[query,setQuery]=useState(""),[ascending,setAscending]=useState(false);
 const rows=controlSummary.organizations.filter(o=>(scope==="all"||(scope==="state")===o.government)&&[o.name,o.code].some(v=>v.toLocaleLowerCase("ru").includes(query.toLocaleLowerCase("ru")))).sort((a,b)=>(ascending?1:-1)*(a.left-b.left)||a.name.localeCompare(b.name,"ru"));
 const totals=rows.reduce((a,o)=>({target:a.target+o.target,done:a.done+o.done,left:a.left+o.left}),{target:0,done:0,left:0});
 return <section className="v213 v5">
 <nav className="v213-filters"><button aria-pressed={view==="summary"} onClick={()=>setView("summary")}>Свод на 21.12</button><button aria-pressed={view==="detail"} onClick={()=>setView("detail")}>Детализация на 03.12</button></nav>
 {view==="detail"?<ResourceDetailSnapshot/>:<>
 <header className="v213-head"><div><h1>И38.13 · Контроль ресурсов для витрины</h1><p>Срез 21.12.2026 · свод по 14 специальностям</p></div></header>
 <div className="v213-filters"><label>МО<select value={scope} onChange={e=>setScope(e.target.value)}><option value="all">Все</option><option value="state">Государственные</option><option value="private">Негосударственные</option></select></label><label>Поиск<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Название или код"/></label></div>
 <div className="v213-cards">{[["Целевой показатель",fmt(totals.target)],["Работа проведена",fmt(totals.done)],["Осталось минимум",fmt(totals.left)],["Осталось, %",pct(totals.left,totals.target)]].map(([label,value])=><article key={label}><span>{label}</span><strong>{value}</strong></article>)}</div>
 <p className="v213-note">Сводный контроль ресурсов. Данные по отдельным должностям и причинам доступны на 03.12; актуальная детализация не предоставлена.</p>
 <section className="v213-panel"><h2>МО · {fmt(rows.length)}</h2><div className="v213-tablewrap"><table><thead><tr><th>МО</th><th>Цель</th><th>Работа проведена</th><th><button onClick={()=>setAscending(v=>!v)}>Осталось {ascending?"↑":"↓"}</button></th><th>Осталось, %</th></tr></thead><tbody>{rows.map(o=><tr key={o.code}><td>{o.name}<small> · {o.code}</small></td><td>{fmt(o.target)}</td><td>{fmt(o.done)}</td><td>{fmt(o.left)}</td><td>{pct(o.left,o.target)}</td></tr>)}</tbody></table></div></section>
 <p className="v213-muted">Источник: {controlSummary.source.name}</p>
 </>}
 </section>;
}
