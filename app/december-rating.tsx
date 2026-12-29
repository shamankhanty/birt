"use client";
import { useMemo, useState } from "react";
import snapshot from "./rating/december-2026.json";
import participation from "./rating/december-participation.json";
import exclusions from "../config/december-rating-exclusions.json";

type Metric = {id:string;name:string;block:string;plan:number|null;period:string; numerator:number|null;denominator:number|null;fact:number|null;status:string;reason:string|null};
type Block = {low:number;high:number;complete:boolean;effectiveWeight:number};
type Organization = {blocks:Record<string,Block|null>;key:string;name:string;type:string;score:number|null;low:number|null;high:number|null;coverage:number;available:number;total:number;status:string;place:number|null;metrics:Metric[]};
const organizations = snapshot.rows as Organization[];
const format = (v:number|null, digits=1) => v===null ? "—" : v.toLocaleString("ru-RU",{maximumFractionDigits:digits});
const blocks:Record<string,string> = {"agreement-regular":"Соглашение · регулярный контроль",max:"МАХ",collegium:"Коллегия"};
const policy=snapshot.policy;
const descriptions:Record<string,string>={"agreement-regular":"Применимые показатели соглашения и регулярного контроля, включая карты вызова СМП.",max:"Запись на приём, ТМК и ЛВН — выполнение декабрьских планов.",collegium:"ТВСП — 50% блока, активность — 25%, все применимые специальности 500+ — 25%. Месячный срез врачей с ≥1 СЭМД справочный."};
const statuses:Record<string,string> = {available:"Рассчитано",missing:"Нет данных",not_applicable:"Не применяется",reference_only:"Справочно"};
export default function DecemberRating(){
 const types=Array.from(new Set(organizations.map(o=>o.type)));
 const [type,setType]=useState(types[0]);
 const [query,setQuery]=useState("");
 const [selected,setSelected]=useState<string|null>(null);
 const rows=useMemo(()=>organizations.filter(o=>o.type===type && o.name.toLocaleLowerCase("ru").includes(query.toLocaleLowerCase("ru")))
  .sort((a,b)=>(a.place===null?1:0)-(b.place===null?1:0)||(a.place??999)-(b.place??999)||a.name.localeCompare(b.name,"ru")),[type,query]);
 const org=organizations.find(o=>o.key===selected);
 const membership=(key:string)=>participation.indicators.filter(i=>i.members.includes(key));

 return <section className="septemberRating">
  <div className="pageHead ratingHead"><div><p className="eyebrow">ИТОГОВЫЙ СРЕЗ</p><h1>Месячный рейтинг МО — декабрь 2026</h1><p>Сравнение внутри типа МО. Даты источников различаются. Динамика к ноябрю не рассчитывается.</p></div>
  <div className="ratingFormula"><small>Период</small><strong>Декабрь 2026</strong><span>По доступным данным</span></div></div>
  <details className="ratingMethod" open><summary><span><b>Методика и полнота</b><small>{Object.values(policy.weights).map(w=>w+"%").join(" / ")}</small></span><i>⌄</i></summary><div>
   {Object.entries(policy.weights).map(([key,weight])=><article key={key}><strong>{weight}%</strong><b>{blocks[key]}</b><p>{descriptions[key]}</p></article>)}
   <p>Баллы каждого показателя ограничены 100. Веса неприменимых блоков перераспределяются пропорционально; нет плана МАХ — нет штрафа. В соглашении и МАХ применимые показатели равновесны. При отсутствии обязательных данных показан диапазон возможных баллов. Место присваивается при полной оценке текущего набора. Полный состав показателей требует проверки таблиц без детализации. ЕПГУ использует накопительный срез на 28.12. МАХ: запись — 01–29.12, ТМК и ЛВН (СЭМД 40) — 01–28.12. План ТМК и ЛВН за декабрь равен разнице накопительных планов декабря и ноября.</p>
  </div></details>
  <details className="ratingMethod"><summary><span><b>Участие по таблицам показателей</b><small>Соглашение · регулярный контроль, Коллегия, МАХ</small></span><i>⌄</i></summary><div>
   <p>Показателей в меню: {participation.indicators.length}. Исключено из декабрьского рейтинга по решению руководителя: {exclusions.excludedMenuKeys.length}. МО без плана МАХ исключены из блока МАХ. Согласованные строки без подтверждённых компонентов исключены из расчёта.</p>
   <div className="tableWrap"><table className="matrix"><thead><tr><th>Показатель</th><th>МО в таблице</th><th>Источник</th></tr></thead><tbody>
   {participation.indicators.map(i=><tr key={i.key}><td>{i.name}</td><td>{exclusions.excludedMenuKeys.includes(i.key)?"Исключён":i.complete?i.members.length:"Исключён"}</td><td>{i.source??"Таблица не подключена"}</td></tr>)}
   </tbody></table></div></div></details>
  <div className="ratingTypeTabs">{types.map(t=><button key={t} className={t===type?"active":""} onClick={()=>{setType(t);setSelected(null)}}><span>{t}</span><b>{organizations.filter(o=>o.type===t).length}</b></button>)}</div>
  <p><input aria-label="Поиск МО" placeholder="Поиск МО" value={query} onChange={e=>setQuery(e.target.value)}/></p>
  <div className="decemberList">{rows.map(r=><article className="decemberOrganization" key={r.key}>
   <button onClick={()=>setSelected(selected===r.key?null:r.key)}><b>{r.place??"—"} · {r.name}</b><span>{r.score===null?`Диапазон ${format(r.low)}–${format(r.high)}`:`${format(r.score)} балла`} · данные ${r.available} из ${r.total}</span></button>
   {selected===r.key && <div><details className="ratingMethod"><summary><span><b>Участие МО по таблицам</b><small>{membership(r.key).length} подтверждено строкой</small></span><i>⌄</i></summary><div>
    {membership(r.key).map(i=><p key={i.key}>{i.name} · {i.period??"период не указан"}{exclusions.excludedMenuKeys.includes(i.key)?" · исключён из рейтинга":""}</p>)}
    <p>Отсутствие в полной таблице означает неучастие. Для неподключённых таблиц участие требует проверки.</p>
    </div></details>{Object.entries(blocks).map(([key,label])=><section className="septMetricGroup" key={key}><h3>{label} · {r.blocks[key]?r.blocks[key]!.complete?format(r.blocks[key]!.low)+" балла · вес "+format(r.blocks[key]!.effectiveWeight)+"%":"неполные данные":"не применяется"}</h3>{r.metrics.filter(m=>m.block===key).map(m=><div className="septMetric" key={m.id}><span>{m.name}<small>{m.period}</small></span><strong>{m.status==="available"?`${format(m.numerator,0)} из ${format(m.denominator,0)} · ${format(m.fact)}% · план ${format(m.plan)}%`:m.status==="reference_only" && m.numerator!==null ? `${format(m.numerator,0)} из ${format(m.denominator,0)} · справочно` : statuses[m.status]}<small>{m.reason??""}</small></strong></div>)}</section>)}</div>}
  </article>)}</div>
  {org && !rows.some(r=>r.key===org.key) && <p>Выбранная МО скрыта фильтром.</p>}
 </section>;
}
