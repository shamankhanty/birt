"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import snapshot from "./rating/december-2026.json";
import participation from "./rating/december-participation.json";
import exclusions from "../config/december-rating-exclusions.json";
import { cleanMoName } from "../lib/mo-registry.js";
import { decemberDisplayStatus } from "../lib/december-rating-ui.js";

type Group = "agreement-regular" | "max" | "collegium";
type Metric = {id:string;name:string;block:Group;plan:number|null;period:string; numerator:number|null;denominator:number|null;fact:number|null;status:string;reason:string|null};
type Block = {low:number;high:number;complete:boolean;effectiveWeight:number};
type Organization = {blocks:Record<Group,Block|null>;key:string;name:string;type:string;score:number|null;baseScore:number|null;excellence:boolean;bonusPoints:number;low:number|null;high:number|null;coverage:number;complete:boolean;available:number;total:number;passed:number;critical:string[];status:string;place:number|null;metrics:Metric[]};
const organizations = snapshot.rows as Organization[];
const policy=snapshot.policy;
const excellencePolicy=snapshot.excellencePolicy;
const maxScore=100+excellencePolicy.bonusPoints;
const catalog=participation.indicators as {key:string;group:string;name:string;source:string|null;period:string|null;complete:boolean;members:string[]}[];
const groups:Group[]=["agreement-regular","max","collegium"];
const labels:Record<Group,string>={"agreement-regular":"Соглашение",max:"МАХ",collegium:"Коллегия"};
const fullLabels:Record<Group,string>={"agreement-regular":"Соглашение · регулярный контроль",max:"МАХ",collegium:"Коллегия"};
const shortType:Record<string,string>={"Центральные районные больницы":"ЦРБ","Детские городские поликлиники":"Детские поликлиники","Городские больницы":"Городские больницы","Городские поликлиники":"Городские поликлиники","Стоматологические поликлиники":"Стоматологии","Республиканские и специализированные МО":"Республиканские и специализированные"};
const statuses:Record<string,string>={available:"Рассчитано",missing:"Нет данных",not_applicable:"Не применяется",reference_only:"Справочно"};
const statusClass:Record<string,string>={"Лидер":"leader","Высокий результат":"high","Близко к плану":"near","Требует внимания":"attention","Предварительно":"pending"};
const format=(v:number|null,digits=1)=>v===null?"—":v.toLocaleString("ru-RU",{maximumFractionDigits:digits});
const nameFor=(o:Organization)=>cleanMoName(o.name);
const metricScore=(m:Metric)=>m.status==="available"&&m.fact!==null&&m.plan!==null&&m.plan>0?Math.max(0,Math.min(100,m.fact/m.plan*100)):null;
const blockValue=(r:Organization,g:Group)=>r.blocks[g]?.complete?r.blocks[g]!.low:null;
const displayScore=(r:Organization)=>r.score===null?(r.low===null?"—":format(r.low)+"–"+format(r.high)):format(r.score);
type SortKey="place"|"name"|"score"|"passed"|Group;

function ScoreCell({value}:{value:number|null}){
 if(value===null)return <span className="dr-na" title="Блок не применяется или данные неполные">—</span>;
 return <div className="dr-blockScore"><strong>{format(value)}</strong><span className="dr-miniTrack" aria-hidden="true"><i style={{width:value+"%"}}/></span></div>;
}
function ExcellenceMedal(){
 return <span className="dr-medal" tabIndex={0} role="img" aria-label={excellencePolicy.label+". "+excellencePolicy.description} onClick={e=>{e.stopPropagation();e.currentTarget.focus();}}><span aria-hidden="true" className="dr-medalIcon">🏅</span><span className="dr-medalTooltip" role="tooltip"><b>{excellencePolicy.label} · +{excellencePolicy.bonusPoints} баллов</b>{excellencePolicy.description}</span></span>;
}
function WeightStrip({org}:{org?:Organization}){
 return <div className="dr-weightStrip" aria-label="Распределение весов">
 {groups.filter(g=>!org||org.blocks[g]).map(g=><div key={g} className={"dr-weight dr-weight-"+g} style={{flex:org?org.blocks[g]!.effectiveWeight:policy.weights[g]}} title={fullLabels[g]+" · "+format(org?org.blocks[g]!.effectiveWeight:policy.weights[g])+"%"}><b>{format(org?org.blocks[g]!.effectiveWeight:policy.weights[g])}%</b></div>)}
 </div>;
}

function OrganizationDrawer({org,onClose}:{org:Organization;onClose:()=>void}){
 const ref=useRef<HTMLDialogElement>(null);
 const [group,setGroup]=useState<Group>(groups.find(g=>!!org.blocks[g])??groups[0]);
 const [showExcluded,setShowExcluded]=useState(false);
 const [onlyProblems,setOnlyProblems]=useState(false);
 useEffect(()=>{const dialog=ref.current;if(dialog&&!dialog.open)dialog.showModal();return()=>{if(dialog?.open)dialog.close();};},[]);
 const active=org.metrics.filter(m=>m.block===group&&m.status!=="not_applicable"&&m.status!=="reference_only");
 const excluded=org.metrics.filter(m=>m.block===group&&["not_applicable","reference_only"].includes(m.status));
 const rows=(showExcluded?[...active,...excluded]:active).filter(m=>!onlyProblems||m.status==="missing"||((metricScore(m)??100)<100-1e-9))
 .sort((a,b)=>(metricScore(a)??101)-(metricScore(b)??101)||a.name.localeCompare(b.name,"ru"));
 const block=org.blocks[group];
 return <dialog className="dr-drawer" ref={ref} onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===ref.current)onClose();}} aria-labelledby="dr-org-title">
 <div className="dr-drawerBody">
 <header className="dr-drawerHeader"><div><p>{shortType[org.type]??org.type} · место {org.place??"—"}</p><h2 id="dr-org-title">{nameFor(org)}{org.excellence&&<ExcellenceMedal/>}</h2></div><button className="dr-iconBtn" aria-label="Закрыть карточку МО" onClick={onClose} autoFocus>×</button></header>
 <div className="dr-drawerSummary"><div><span>Итоговый балл</span><strong>{displayScore(org)} <small>/ {maxScore}</small></strong>{org.excellence&&<span>Основная оценка {format(org.baseScore)} + {org.bonusPoints} баллов</span>}<span className={"dr-status dr-"+statusClass[decemberDisplayStatus(org)]}><i/>{decemberDisplayStatus(org)}</span></div><div><span>Выполнено показателей</span><strong>{org.passed}<small> / {org.total}</small></strong><span>Данные: {org.available} из {org.total}</span></div></div>
 <div className="dr-drawerWeight"><span>Фактические веса для этой МО</span><WeightStrip org={org}/><div className="dr-weightLegend">{groups.map(g=><span key={g}><i className={"dr-weight-"+g}/>{labels[g]} <b>{org.blocks[g]?format(org.blocks[g]!.effectiveWeight)+"%":"не применяется"}</b></span>)}</div></div>
 <div className="dr-detailTabs" role="group" aria-label="Категории показателей">{groups.map(g=><button key={g} className={group===g?"active":""} aria-pressed={group===g} onClick={()=>{setGroup(g);setShowExcluded(false);setOnlyProblems(false);}}><span>{labels[g]}</span><b>{org.blocks[g]?org.blocks[g]!.complete?format(org.blocks[g]!.low):"Нет данных":"—"}</b></button>)}</div>
 <div className="dr-detailTitle"><div><h3>{fullLabels[group]}</h3><span>{block?("Вклад в итог: "+format(block.low*block.effectiveWeight/100,2)+" балла"):"Блок не участвует в расчёте"}</span></div><label><input type="checkbox" checked={onlyProblems} onChange={e=>setOnlyProblems(e.target.checked)}/> Только невыполненные</label></div>
 <div className="dr-metricList">
 {rows.map(m=>{const value=metricScore(m);return <article className="dr-metric" key={m.id}><div><h4>{m.name}</h4><p>{m.period}</p>{m.reason&&<p>{m.reason}</p>}</div><div className="dr-metricFacts">{m.status==="available"?<><b className={value!==null&&value>=100-1e-9?"dr-done":"dr-gap"}>{format(m.fact,2)}%</b><span>План {format(m.plan,2)}%</span><span>{format(m.numerator,0)} из {format(m.denominator,0)}</span><span>Балл {format(value,2)}</span></>:<span>{statuses[m.status]}</span>}</div></article>})}
 {!rows.length&&<p className="dr-empty">{onlyProblems?"Невыполненных показателей нет":"Нет расчётных показателей в этой категории"}</p>}
 </div>
 {excluded.length>0&&<button className="dr-secondary dr-excludedBtn" onClick={()=>{setOnlyProblems(false);setShowExcluded(v=>!v);}}>{showExcluded?"Скрыть":"Показать"} неприменимые и справочные ({excluded.length})</button>}
 <details className="dr-disclosure"><summary>Участие в исходных таблицах</summary><div>{catalog.filter(i=>i.members.includes(org.key)).map(i=><p key={i.key}><b>{i.name}</b> · {i.period??"Период не указан"}{exclusions.excludedMenuKeys.includes(i.key)?" · исключён из расчёта":""}</p>)}</div></details>
 </div></dialog>;
}

export default function DecemberRating(){
 const types=Array.from(new Set(organizations.map(o=>o.type)));
 const [type,setType]=useState(types[0]);
 const [query,setQuery]=useState("");
 const [filter,setFilter]=useState("all");
 const [selected,setSelected]=useState<string|null>(null);
 const [sort,setSort]=useState<{key:SortKey;asc:boolean}>({key:"place",asc:true});
 const groupRows=useMemo(()=>organizations.filter(o=>o.type===type),[type]);
 const counts=useMemo(()=>Object.fromEntries(Object.keys(statusClass).map(status=>[status,groupRows.filter(o=>decemberDisplayStatus(o)===status).length])),[groupRows]);
 const rows=useMemo(()=>groupRows.filter(o=>(filter==="all"||(filter==="excellence"?o.excellence:decemberDisplayStatus(o)===filter))&&(nameFor(o)+" "+o.name).toLocaleLowerCase("ru").includes(query.trim().toLocaleLowerCase("ru"))).sort((a,b)=>{
 const key=sort.key;const v=(r:Organization)=>key==="place"?r.place:key==="score"?r.score:key==="passed"?r.passed:key==="name"?nameFor(r):blockValue(r,key);
 const l=v(a),r=v(b);
 if(l===null||r===null)return l===r?nameFor(a).localeCompare(nameFor(b),"ru"):l===null?1:-1;
 const order=typeof l==="string"&&typeof r==="string"?l.localeCompare(r,"ru"):Number(l)-Number(r);
 return (sort.asc?order:-order)||(a.place??999)-(b.place??999)||nameFor(a).localeCompare(nameFor(b),"ru");
 }),[groupRows,filter,query,sort]);
 const org=organizations.find(o=>o.key===selected);
 function changeType(t:string){setType(t);setSelected(null);setFilter("all");setQuery("");setSort({key:"place",asc:true});}
 function changeSort(key:SortKey){setSort(s=>({key,asc:s.key===key?!s.asc:key==="place"||key==="name"}));}
 function SortHeader({s,label,sub}:{s:SortKey;label:string;sub?:string}){return <th scope="col" aria-sort={sort.key===s?(sort.asc?"ascending":"descending"):"none"}><button onClick={()=>changeSort(s)}>{label}<span className={sort.key===s?"dr-sortActive":"dr-sort"}>{sort.key===s?(sort.asc?"↑":"↓"):"↕"}</span>{sub&&<small>{sub}</small>}</button></th>}
 const maxSourceDate="29.12.2026";
 return <section className="dr-rating">
 <header className="dr-header"><div><h1>Месячный рейтинг МО</h1><p>Декабрь 2026 · оперативный срез до {maxSourceDate} · сравнение внутри типа МО</p></div><div className="dr-period"><span className="dr-periodDot"/> Месяц не закрыт</div></header>
 <nav className="dr-types" aria-label="Тип медицинской организации">{types.map(t=><button key={t} aria-pressed={t===type} className={t===type?"active":""} onClick={()=>changeType(t)}><span>{shortType[t]??t}</span><b>{organizations.filter(o=>o.type===t).length}</b></button>)}</nav>
 <div className="dr-overview">
 <div className="dr-summary">
 <button className={"dr-kpi "+(filter==="all"?"selected":"")} onClick={()=>setFilter("all")} aria-pressed={filter==="all"}><span>Всего МО</span><strong>{groupRows.length}</strong><small>{groupRows.filter(o=>o.baseScore===100).length} с базой 100 баллов</small></button>
 {(["Лидер","Высокий результат","Близко к плану","Требует внимания",...(counts["Предварительно"]>0?["Предварительно"]:[])]).map(s=><button className={"dr-kpi dr-kpi-"+statusClass[s]+(filter===s?" selected":"")} key={s} onClick={()=>setFilter(filter===s?"all":s)} aria-pressed={filter===s}><span><i/>{s==="Лидер"?"Лидеры":s}</span><strong>{counts[s]}</strong><small>{format(counts[s]/groupRows.length*100,0)}% выбранной группы</small></button>)}
 </div>
 <div className="dr-weightCard"><span>Вес категорий</span><WeightStrip/><div className="dr-weightLegend">{groups.map(g=><span key={g}><i className={"dr-weight-"+g}/>{labels[g]}<b>{policy.weights[g]}%</b></span>)}</div><div className="dr-excellenceRule"><ExcellenceMedal/><span><b>Отличник · +{excellencePolicy.bonusPoints} баллов</b><small>{groupRows.filter(o=>o.excellence).length} МО в выбранной группе</small></span></div></div>
 </div>
 <section className="dr-tableCard">
 <div className="dr-tableToolbar"><div><h2>{type}</h2><p>{rows.length} из {groupRows.length} МО · {groupRows.filter(o=>o.complete).length} с полным набором расчётных данных</p></div><div className="dr-controls"><label className="dr-search"><span aria-hidden="true">⌕</span><input aria-label="Поиск МО" placeholder="Поиск МО" value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button aria-label="Очистить поиск" onClick={()=>setQuery("")}>×</button>}</label><select aria-label="Статус" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Все статусы</option>{Object.keys(statusClass).map(s=><option key={s}>{s}</option>)}<option value="excellence">Отличник</option></select><select className="dr-mobileSort" aria-label="Сортировка" value={sort.key+":"+sort.asc} onChange={e=>{const [key,asc]=e.target.value.split(":");setSort({key:key as SortKey,asc:asc==="true"});}}><option value="place:true">Место ↑</option><option value="score:true">Худшие по итогу</option><option value="score:false">Лучшие по итогу</option>{groups.flatMap(g=>[<option key={g+":true"} value={g+":true"}>{labels[g]} ↑</option>,<option key={g+":false"} value={g+":false"}>{labels[g]} ↓</option>])}<option value="name:true">Названия А–Я</option><option value="passed:false">Выполнено ↓</option></select></div></div>
 <table className="dr-table"><colgroup><col className="dr-colPlace"/><col className="dr-colName"/><col className="dr-colScore"/>{groups.map(g=><col key={g} className="dr-colBlock"/>)}<col className="dr-colPassed"/><col className="dr-colStatus"/></colgroup>
 <thead><tr><SortHeader s="place" label="Место"/><SortHeader s="name" label="Медицинская организация"/><SortHeader s="score" label="Итог" sub={"до "+maxScore}/>{groups.map(g=><SortHeader key={g} s={g} label={labels[g]} sub={policy.weights[g]+"% · вес"}/>)}<SortHeader s="passed" label="Выполнено" sub="из применимых"/><th scope="col">Статус</th></tr></thead>
 <tbody>{rows.map(r=><tr key={r.key} onClick={()=>setSelected(r.key)} className={decemberDisplayStatus(r)==="Требует внимания"?"dr-rowAttention":decemberDisplayStatus(r)==="Лидер"?"dr-rowLeader":""}>
 <td className="dr-place" data-label="Место">{decemberDisplayStatus(r)==="Лидер"?<span className={"dr-podium dr-podium-"+r.place}>{r.place}</span>:r.place??"—"}</td><td className="dr-name"><div className="dr-nameLine"><button onClick={e=>{e.stopPropagation();setSelected(r.key);}} title={r.name}>{nameFor(r)}</button>{r.excellence&&<ExcellenceMedal/>}<span aria-hidden="true" className="dr-nameChevron">›</span></div></td><td className="dr-scoreCell" data-label="Итог"><strong>{displayScore(r)}</strong>{r.excellence&&<small className="dr-scoreBonus">{format(r.baseScore)} + {r.bonusPoints}</small>}</td>{groups.map(g=><td key={g} data-label={labels[g]}><ScoreCell value={blockValue(r,g)}/></td>)}<td className="dr-passed" data-label="Выполнено"><b>{r.passed}<span> / {r.total}</span></b>{r.available!==r.total&&<small>Данные {r.available}/{r.total}</small>}</td><td className="dr-statusCell" data-label="Статус"><span className={"dr-status dr-"+statusClass[decemberDisplayStatus(r)]}><i/>{decemberDisplayStatus(r)}</span></td></tr>)}</tbody>
 </table>
 {!rows.length&&<p className="dr-empty">Нет МО по выбранному фильтру. <button onClick={()=>{setQuery("");setFilter("all");}}>Сбросить фильтры</button></p>}
 <footer className="dr-tableFoot"><span>Нажмите на МО, чтобы открыть показатели и вклад каждого блока.</span><span>«—» — блок не применяется или неполные данные.</span></footer></section>
 <details className="dr-disclosure"><summary>Методика расчёта и источники</summary><div><p>Основная оценка в пределах 100 баллов. Статус «Отличник» присваивается по отдельному утверждённому перечню МО и добавляет {excellencePolicy.bonusPoints} баллов к итоговой оценке сверх основных весов (максимум {maxScore}). Бонус не заменяет выполнение показателей и не снимает статус критического отставания. В соглашении и МАХ применимые показатели имеют равные веса. В коллегии: ТВСП — 50% блока, активность — 25%, все применимые специальности 500+ — 25%. Неприменимые блоки исключаются, их веса пропорционально перераспределяются. Отсутствие обязательных данных не заменяется нулём.</p><p>Места сравниваются внутри типа МО. Лидеры — МО, занимающие места с 1-го по 3-е в своей группе без критической оценки. При равных баллах сохраняется общее место, поэтому лидеров может быть больше трёх. Высокий результат — остальные МО с основной оценкой от {policy.leaderScore} баллов без критического отставания. Близко к плану — остальные МО с оценкой от 80 баллов. Критическое отставание по ключевым показателям помощи (ниже {policy.criticalCareExecution}% исполнения плана) сохраняет статус «Требует внимания», независимо от места. Статус лидера означает место в группе, а не выполнение всех показателей. Динамика к ноябрю не рассчитывается: нет сопоставимой методики.</p><p>Источники: таблицы показателей БИРТ; ЕПГУ — накопительный срез до 28.12; запись МАХ — 01–29.12, ТМК и ЛВН (СЭМД 40) — 01–28.12. Даты остальных источников указаны в карточке показателя.</p></div></details>
 <details className="dr-disclosure"><summary>Участие по таблицам показателей · {catalog.length} показателей меню</summary><div><p>Исключено по решению руководителя: {exclusions.excludedMenuKeys.length}. МО без плана МАХ не участвуют в блоке. Согласованные строки без подтверждённых компонентов исключены.</p>{catalog.map(i=><article className="dr-sourceRow" key={i.key}><span>{i.name}<small>{fullLabels[i.group as Group]} · {i.source??"Таблица не подключена"}</small></span><b>{exclusions.excludedMenuKeys.includes(i.key)||!i.complete?"Исключён":i.members.length+" МО"}</b></article>)}</div></details>
 {org&&<OrganizationDrawer key={org.key} org={org} onClose={()=>setSelected(null)}/>}
 </section>;
}
