"use client";
import {useMemo,useState} from "react";
import reportData from "./vitrina-resource-report.json";
import resourceData from "./vitrina-resource-details.json";
import resourceFields from "./vitrina-resource-fields.json";
import "./vitrina-dashboard.css";

type Counts={yes:number;no:number;mode:number;position:number;federal:number};
type Branch=Counts&{name:string};
type Specialty=Counts&{name:string;branches:Branch[]};
type Organization=Counts&{code:string;name:string;government:"Да"|"Нет";specialties:Specialty[]};
type Report={date:string;version:number;source:string;sha256:string;organizations:Organization[]};
type Compact={date:string;version:number;sha256:string;dictionaries:{branch:string[];department:string[];specialty:string[];mode:string[]};rows:[string,number,number,number,number,number,number][]};
type Resource={code:string;branch:string;department:string;specialty:string;mode:string;id:string;mask:number;position:string;cabinet:string;dismissal:string};
const report=reportData as Report;
const compact=resourceData as unknown as Compact;
const fieldsById=new Map((resourceFields.rows as [number,string,string,string][]).map(([id,position,cabinet,dismissal])=>[String(id),{position,cabinet,dismissal}]));
const resources:Resource[]=compact.rows.map(([code,b,d,s,m,id,mask])=>({code,branch:compact.dictionaries.branch[b],department:compact.dictionaries.department[d],specialty:compact.dictionaries.specialty[s],mode:compact.dictionaries.mode[m],id:String(id),mask,...(fieldsById.get(String(id))??{position:"",cabinet:"",dismissal:""})}));
const fmt=(n:number)=>n.toLocaleString("ru-RU");
const pct=(yes:number,no:number)=>yes+no?(100*yes/(yes+no)).toLocaleString("ru-RU",{maximumFractionDigits:1})+"%":"Нет данных";
const short=(s:string)=>s.replace(/^(?:ГОСУДАРСТВЕННОЕ\s+(?:АВТОНОМНОЕ|БЮДЖЕТНОЕ)\s+УЧРЕЖДЕНИЕ\s+ЗДРАВООХРАНЕНИЯ)\s+/i,"").replace(/["«»]/g,"").trim();
const empty=():Counts=>({yes:0,no:0,mode:0,position:0,federal:0});
const sum=(list:Counts[])=>list.reduce((a,x)=>({yes:a.yes+x.yes,no:a.no+x.no,mode:a.mode+x.mode,position:a.position+x.position,federal:a.federal+x.federal}),empty());
const total=(c:Counts)=>c.yes+c.no;
const count=(rows:Resource[])=>rows.reduce((c,r)=>({yes:c.yes+Number(r.mask===7),no:c.no+Number(r.mask!==7),mode:c.mode+Number(!(r.mask&4)),position:c.position+Number(!(r.mask&2)),federal:c.federal+Number(!(r.mask&1))}),empty());
const criteria=[{key:"mode",bit:4,label:"Режим приёма",failure:"Режим отличается от «Принимает по прикреплениям»",action:"Сверить категорию пациентов и допустимый режим по инструкции. Не менять корректный режим только ради роста показателя."},{key:"position",bit:2,label:"Поле «Должность»",failure:"Поле G не заполнено",action:"Проверить привязку должности к ресурсу. Заполненность поля сама по себе не доказывает наличие расписания."},{key:"federal",bit:1,label:"Федеральная запись",failure:"В поле J не найдено слово «федеральный»",action:"Сверить разрешение записи через федеральный сервис в настройках ресурса."}] as const;
type Sort="no"|"share"|"yes"|"name";
function Cards({orgs,totals}:{orgs:Organization[];totals:Counts}){
 const noData=orgs.filter(o=>!total(o)).length;
 return <div className="v213-cards">
 <article><span>МО в выборке</span><strong>{fmt(orgs.length)}</strong><small>{fmt(orgs.length-noData)} с ресурсами · {fmt(noData)} без данных</small></article>
 <article><span>Ресурсов</span><strong>{fmt(total(totals))}</strong><small>Уникальные ID в отчёте</small></article>
 <article><span>Соответствуют</span><strong className="v213-good">{fmt(totals.yes)}</strong><small>{pct(totals.yes,totals.no)} ресурсов выборки</small></article>
 <article><span>Не соответствуют</span><strong className="v213-bad">{fmt(totals.no)}</strong><small>{pct(totals.no,totals.yes)} ресурсов выборки</small></article>
 </div>;
}
function Criteria({rows,onSelect}:{rows:Resource[];onSelect?:(bit:number)=>void}){
 const c=count(rows);const n=rows.length;
 const modes=compact.dictionaries.mode.map(name=>({name,n:rows.filter(r=>r.mode===name).length})).filter(x=>x.n).sort((a,b)=>b.n-a.n);
 return <section className="v213-panel"><h2>Причины несоответствий</h2>{criteria.map(k=><div key={k.key} className="v213-criterion"><div><b>{k.failure}</b><strong className="v213-bad">{n?fmt(c[k.key]):"—"}</strong></div><div className="v213-track"><i style={{width:n?100*c[k.key]/n+"%":"0%"}}/></div><small>{n?pct(c[k.key],n-c[k.key]):"Нет данных"} · {k.action}</small>{onSelect&&c[k.key]>0&&<button type="button" className="v213-back" onClick={()=>onSelect(k.bit)}>Показать ресурсы</button>}</div>)}<p className="v213-muted">Причины пересекаются; их нельзя складывать для получения общего количества.</p><h3>Режимы приёма</h3>{modes.map(m=><div className="v213-mode" key={m.name}><span>{m.name}</span><b>{fmt(m.n)}</b></div>)}</section>;
}
function Profiles({items,onSelect}:{items:(Counts&{name:string})[];onSelect?:(name:string)=>void}){
 return <section className="v213-panel"><h2>Специальности · по числу несоответствий</h2><div className="v213-tablewrap"><table><thead><tr><th>Специальность</th><th>Всего</th><th>Да</th><th>Нет</th><th>Доля</th></tr></thead><tbody>{[...items].sort((a,b)=>b.no-a.no||a.name.localeCompare(b.name,"ru")).map(s=><tr key={s.name}><td>{onSelect?<button onClick={()=>onSelect(s.name)}>{s.name}</button>:s.name}</td><td>{fmt(total(s))}</td><td className="v213-good">{fmt(s.yes)}</td><td className="v213-bad">{fmt(s.no)}</td><td>{pct(s.yes,s.no)}</td></tr>)}</tbody></table>{!items.length&&<p className="v213-muted">Нет ресурсов в выгрузке.</p>}</div></section>;
}
export default function VitrinaDashboard(){
 const [government,setGovernment]=useState("Да"),[query,setQuery]=useState(""),[sort,setSort]=useState<Sort>("no");
 const [selected,setSelected]=useState<string|null>(null),[level,setLevel]=useState<"ministry"|"organization">("ministry");
 const [resourceQuery,setResourceQuery]=useState(""),[issuesOnly,setIssuesOnly]=useState(true),[specialty,setSpecialty]=useState(""),[branch,setBranch]=useState(""),[department,setDepartment]=useState(""),[vitrinaMode,setVitrinaMode]=useState(""),[failure,setFailure]=useState(0),[activeResource,setActiveResource]=useState<string|null>(null);
 const reset=()=>{setResourceQuery("");setIssuesOnly(true);setSpecialty("");setBranch("");setDepartment("");setVitrinaMode("");setFailure(0);setActiveResource(null);};
 const organizations=useMemo(()=>report.organizations.filter(o=>(government==="all"||o.government===government)&&(o.code.includes(query.trim())||o.name.toLocaleLowerCase("ru").includes(query.trim().toLocaleLowerCase("ru")))).sort((a,b)=>{
 if(sort==="name")return a.name.localeCompare(b.name,"ru");
 if(!total(a)||!total(b))return total(a)?-1:total(b)?1:a.name.localeCompare(b.name,"ru");
 return (sort==="share"?a.yes/total(a)-b.yes/total(b):sort==="yes"?b.yes-a.yes:b.no-a.no)||a.name.localeCompare(b.name,"ru");
 }),[government,query,sort]);
 const totals=sum(organizations);
 const scoped=useMemo(()=>{const ids=new Set(organizations.map(o=>o.code));return resources.filter(r=>ids.has(r.code));},[organizations]);
 const regionProfiles=useMemo(()=>compact.dictionaries.specialty.map(name=>({name,...count(scoped.filter(r=>r.specialty===name))})).filter(x=>total(x)),[scoped]);
 const org=organizations.find(o=>o.code===selected);
 const orgRows=useMemo(()=>resources.filter(r=>r.code===selected),[selected]);
 const options=(values:string[])=>[...new Set(values)].sort((a,b)=>a.localeCompare(b,"ru"));
 const specialties=options(orgRows.map(r=>r.specialty));
 const branches=options(orgRows.filter(r=>!specialty||r.specialty===specialty).map(r=>r.branch));
 const departments=options(orgRows.filter(r=>(!specialty||r.specialty===specialty)&&(!branch||r.branch===branch)).map(r=>r.department));
 const filteredResources=orgRows.filter(r=>(!specialty||r.specialty===specialty)&&(!branch||r.branch===branch)&&(!department||r.department===department)&&(!vitrinaMode||r.mode===vitrinaMode)&&(!failure||!(r.mask&failure))&&(!issuesOnly||r.mask!==7)&&(!resourceQuery.trim()||[r.id,r.specialty,r.branch,r.department,r.position,r.cabinet,r.dismissal].some(s=>s.toLocaleLowerCase("ru").includes(resourceQuery.trim().toLocaleLowerCase("ru")))));
 const active=filteredResources.find(r=>r.id===activeResource);
 const selectProfile=(name:string)=>{setSpecialty(name);setBranch("");setDepartment("");setActiveResource(null);};
 return <section className="v213">
 <header className="v213-head"><div><h1>Витрина 2.0 — настройка ресурсов записи</h1><p>Единственный источник: {report.date} · версия {report.version}. Предыдущие выгрузки исключены из расчётов.</p></div><span className="v213-date">Базовый срез · динамика ещё не рассчитывается</span></header>
 <div className="v213-filters"><button type="button" aria-pressed={level==="ministry"} onClick={()=>setLevel("ministry")}>МЗ РТ</button><button type="button" aria-pressed={level==="organization"} onClick={()=>setLevel("organization")}>МО</button><a className="v213-instruction" href="https://github.com/shamankhanty/birt/raw/refs/heads/main/instructions/vitrina-recording-2026.pdf" target="_blank" rel="noopener noreferrer">Инструкция по настройке записи ↗<small>Письмо МЗ РТ с приложением</small></a></div>
 <div className="v213-filters"><label>МО<select value={government} onChange={e=>{setGovernment(e.target.value);setSelected(null);reset();}}><option value="Да">Государственные</option><option value="Нет">Негосударственные</option><option value="all">Все</option></select></label><label>Поиск МО<input placeholder="Название или код" value={query} onChange={e=>setQuery(e.target.value)}/></label><label>Сортировка<select value={sort} onChange={e=>setSort(e.target.value as Sort)}><option value="no">Больше несоответствий</option><option value="share">Ниже доля соответствия</option><option value="yes">Больше соответствий</option><option value="name">По названию</option></select></label></div>
 {level==="ministry"?<>
 <Cards orgs={organizations} totals={totals}/>
 <p className="v213-note">Это оценка настройки ресурсов, а не наличие свободных слотов или фактическая запись. МО без строк ресурсов имеют статус «Нет данных». Все показатели зависят от выбранного периметра.</p>
 <div className="v213-layout"><Criteria rows={scoped}/><Profiles items={regionProfiles}/></div>
 <section className="v213-panel"><h2>Медицинские организации · {organizations.length}</h2><div className="v213-tablewrap"><table><thead><tr><th>МО</th><th>Ресурсы</th><th>Да</th><th>Нет</th><th>Доля</th><th>Режим</th><th>Должность</th><th>Фед. запись</th></tr></thead><tbody>{organizations.map(o=><tr key={o.code}><td><button onClick={()=>{setSelected(o.code);reset();setLevel("organization");}}>{short(o.name)}<small>Код {o.code}</small></button></td><td>{total(o)?fmt(total(o)):"—"}</td><td className="v213-good">{total(o)?fmt(o.yes):"—"}</td><td className="v213-bad">{total(o)?fmt(o.no):"—"}</td><td>{pct(o.yes,o.no)}</td><td>{total(o)?fmt(o.mode):"—"}</td><td>{total(o)?fmt(o.position):"—"}</td><td>{total(o)?fmt(o.federal):"—"}</td></tr>)}</tbody></table>{!organizations.length&&<p className="v213-empty">МО по фильтрам не найдены.</p>}</div><small className="v213-muted">Три последних столбца — число ресурсов с соответствующим признаком несоответствия. Нажмите на МО для детализации.</small></section>
 </>:<section className="v213-panel v213-detail">
 <div className="v213-filters"><label>Медицинская организация<select value={org?.code??""} onChange={e=>{setSelected(e.target.value);reset();}}><option value="">Выберите МО</option>{organizations.map(o=><option key={o.code} value={o.code}>{short(o.name)} · {o.code}</option>)}</select></label></div>
 {org?<><button className="v213-back" onClick={()=>setLevel("ministry")}>← К сводке МЗ РТ</button><h2>{short(org.name)}</h2><p className="v213-muted">Код {org.code} · государственная МО: {org.government}</p>
 <Cards orgs={[org]} totals={org}/>
 {!total(org)?<p className="v213-note">В листе «Итоги» МО присутствует, но в «Подробно» нет строк ресурсов. Это не означает соответствие или несоответствие.</p>:<>
 <div className="v213-layout"><Criteria rows={orgRows} onSelect={bit=>{setFailure(bit);setIssuesOnly(true);setActiveResource(null);}}/><Profiles items={org.specialties} onSelect={selectProfile}/></div>
 <h3>Ресурсы для проверки</h3>
 <div className="v213-filters">
 <label>Специальность<select value={specialty} onChange={e=>selectProfile(e.target.value)}><option value="">Все</option>{specialties.map(x=><option key={x} value={x}>{x||"Не указана"}</option>)}</select></label>
 <label>Филиал<select value={branch} onChange={e=>{setBranch(e.target.value);setDepartment("");setActiveResource(null);}}><option value="">Все</option>{branches.map(x=><option key={x} value={x}>{x||"Не указан"}</option>)}</select></label>
 <label>Отделение<select value={department} onChange={e=>{setDepartment(e.target.value);setActiveResource(null);}}><option value="">Все</option>{departments.map(x=><option key={x} value={x}>{x||"Не указано"}</option>)}</select></label>
 <label>Режим приёма<select value={vitrinaMode} onChange={e=>{setVitrinaMode(e.target.value);setActiveResource(null);}}><option value="">Все</option>{options(orgRows.map(r=>r.mode)).map(x=><option key={x} value={x}>{x}</option>)}</select></label>
 <label>Причина<select value={failure} onChange={e=>{setFailure(Number(e.target.value));setActiveResource(null);}}><option value={0}>Все</option>{criteria.map(c=><option key={c.bit} value={c.bit}>{c.label}</option>)}</select></label>
 <label>Результат<select value={issuesOnly?"issues":"all"} onChange={e=>{setIssuesOnly(e.target.value==="issues");setActiveResource(null);}}><option value="issues">Требуют проверки</option><option value="all">Все ресурсы</option></select></label>
 <label>Поиск по ФИО / ID<input placeholder="ФИО, ID, кабинет…" value={resourceQuery} onChange={e=>{setResourceQuery(e.target.value);setActiveResource(null);}}/></label><button onClick={reset}>Сбросить</button>
 </div><p className="v213-muted">Показано {fmt(filteredResources.length)} из {fmt(orgRows.length)} ресурсов.</p>
 <div className="v213-tablewrap v213-resource-table"><table><thead><tr><th>ID / подразделение</th><th>ФИО / должность</th><th>Кабинет</th><th>Дата увольнения</th><th>Специальность</th><th>Режим приёма</th><th>O</th><th>P</th><th>Q</th><th>Итог</th></tr></thead><tbody>{filteredResources.map(r=><tr key={r.id} className={activeResource===r.id?"v213-active":""}><td><button onClick={()=>setActiveResource(r.id)}>ID {r.id}<small>{r.branch} · {r.department}</small></button></td><td>{r.position||"—"}</td><td>{r.cabinet||"—"}</td><td>{r.dismissal||"—"}</td><td>{r.specialty}</td><td>{r.mode}</td>{criteria.map(c=><td key={c.bit} className={r.mask&c.bit?"v213-good":"v213-bad"}>{r.mask&c.bit?"Да":"Нет"}</td>)}<td className={r.mask===7?"v213-good":"v213-bad"}>{r.mask===7?"Да":"Нет"}</td></tr>)}</tbody></table>{!filteredResources.length&&<p className="v213-empty">Нет ресурсов по условиям фильтра.</p>}</div>
 {active&&<section className="v213-resource-card"><h3>ID {active.id} · {active.specialty}</h3><p>{active.branch} · {active.department}</p><div className="v213-resource-fields">{[["ФИО / должность",active.position],["Кабинет",active.cabinet],["Дата увольнения (из источника)",active.dismissal]].map(([label,value])=><div key={label}><span>{label}</span><strong>{value||"Не указано"}</strong></div>)}</div>{criteria.map(c=><div className="v213-mode" key={c.bit}><span>{c.label}: <b className={active.mask&c.bit?"v213-good":"v213-bad"}>{active.mask&c.bit?"Да":"Нет"}</b>{!(active.mask&c.bit)&&<small> — {c.action}</small>}</span></div>)}</section>}
 <h3>Специальности и филиалы</h3><div className="v213-groups">{[...org.specialties].sort((a,b)=>b.no-a.no).map(s=><details open key={s.name}><summary><span>{s.name}</span><b className="v213-bad">{fmt(s.no)} нет</b><b className="v213-good">{fmt(s.yes)} да</b></summary><div className="v213-branches">{[...s.branches].sort((a,b)=>b.no-a.no).map(b=><div key={b.name}><span>{b.name}</span><span>{fmt(b.no)} нет · {fmt(b.yes)} да</span></div>)}</div></details>)}</div>
 </>}</>:<p className="v213-muted">Выберите МО в списке либо перейдите из сводной таблицы.</p>}
 </section>}
 <details open className="v213-method"><summary>Как читать отчёт и что проверить</summary><p>Единственная база — «Итоги» и «Подробно», версия 4 от {report.date}. N = O × P × Q: O — точное совпадение режима с «Принимает по прикреплениям»; P — заполнено поле G «Должность»; Q — в поле J найдено слово «федеральный». Доля = N=1 / все уникальные ресурсы. Нулевой знаменатель — нет данных.</p><p>19 исходных названий специальностей сохранены без объединения. Признаки не доказывают фактическое наличие расписания, свободных слотов, длительность визитов или готовность перехода с ФЭР. Другие режимы требуют проверки, а не автоматического исправления.</p><p>ФИО / должность, кабинет и дата увольнения отображаются как в исходном отчёте. Дата увольнения является исходным полем и сама по себе не подтверждает факт увольнения; пропуски не заменяются нулём.</p><small>Источник: {report.source}. Старая история исключена.</small></details>
 </section>;
}
