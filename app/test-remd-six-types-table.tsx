"use client";
import { useState } from "react";
type Fact = {name:string; oid:string|null; count:number|null};
type SortKey = "name"|"oid"|"november"|"operational"|"status";
const collator=new Intl.Collator("ru",{numeric:true,sensitivity:"base"});
const fmt=(n:number|null)=>n===null?"Нет данных":n.toLocaleString("ru-RU");
const status=(n:number|null)=>n===null?2:n>=100?0:1;
const date=(p:string)=>p.match(/(\d{2}\.\d{2})\.\d{4}$/u)?.[1]??p;
export default function SixSemdTypesTable({directions,november,operational,novemberPeriod,operationalPeriod,novemberFormed,operationalFormed}:{directions:(number|null)[];november:Fact[];operational:Fact[];novemberPeriod:string;operationalPeriod:string;novemberFormed:string;operationalFormed:string}){
 const [sortKey,setSortKey]=useState<SortKey>("oid");
 const [descending,setDescending]=useState(false);
 const rows=november.map((row,index)=>{
   const matches=operational.filter(x=>x.oid===row.oid&&x.name===row.name);
   return {...row,index,november:row.count,operational:row.oid==="331"&&directions.length===2&&directions.every(x=>x!==null&&x>0)?Math.min(...directions as number[]):matches.length===1?matches[0].count:null};
 });
 const sorted=[...rows].sort((a,b)=>{
   if(sortKey==="november"||sortKey==="operational"||sortKey==="status"){
     const field=sortKey==="november"?"november":"operational";
     if(a[field]===null&&b[field]!==null)return 1;
     if(b[field]===null&&a[field]!==null)return -1;
   }
   const result=sortKey==="name"?collator.compare(a.name,b.name):sortKey==="oid"?collator.compare(a.oid??"",b.oid??""):sortKey==="status"?status(a.operational)-status(b.operational):(a[sortKey]??0)-(b[sortKey]??0);
   return (descending?-result:result)||a.index-b.index;
 });
 const ready=rows.filter(x=>x.operational!==null&&x.operational>0).length;
 const missing=rows.filter(x=>x.operational===null).length;
 const header=(key:SortKey,label:string)=><th aria-sort={sortKey===key?(descending?"descending":"ascending"):"none"}><button type="button" className="frlozSort" onClick={()=>{if(sortKey===key)setDescending(!descending);else{setSortKey(key);setDescending(key==="november"||key==="operational");}}}>{label}<span aria-hidden="true">{sortKey===key?(descending?" ↓":" ↑"):" ↕"}</span></button></th>;
 return <section className="federalDetailAvailability" data-testid="six-semd-production-table">
   <h2>Шесть видов СЭМД · есть регистрация {ready} из 6{missing?" · нет данных: "+missing:""}</h2>
   <p>Накопительные срезы: на {date(novemberPeriod)} (сформирован {novemberFormed}) и на {date(operationalPeriod)} (сформирован {operationalFormed}). Оперативный критерий РТ — наличие регистрации в промышленном РЭМД. OID в сводке не указан. Для направления 331 использованы две отдельные строки ВМП и СМП. Федеральный порог — 100 каждого вида.</p>
   <div className="tableWrap"><table className="matrix"><thead><tr>{header("name","Вид СЭМД")}{header("oid","OID")}<th>План</th>{header("november","На "+date(novemberPeriod))}{header("operational","На "+date(operationalPeriod))}{header("status","Выполнение")}</tr></thead><tbody>
   {sorted.map(row=><tr key={row.oid??row.name}><td>{row.name}</td><td>{row.oid}</td><td>100</td><td>{fmt(row.november)}</td><td>{row.oid==="331"&&directions.length===2?"ВМП: "+fmt(directions[0])+" / СМП: "+fmt(directions[1]):fmt(row.operational)}</td><td style={{color:row.operational===null?"#64748b":row.operational>0?"#166534":"#b91c1c",fontWeight:600}}>{row.operational===null?"Нет данных":row.operational>0?(row.operational>=100?"Есть регистрация":"Есть регистрация · менее 100"):"Нет регистрации"}</td></tr>)}
   </tbody></table></div>
 </section>;
}
