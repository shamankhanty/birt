"use client";
import { useState } from "react";
import rows from "./faq-questions.json";

export default function FaqDashboard() {
  const [query,setQuery]=useState("");
  const [group,setGroup]=useState("");
  const [status,setStatus]=useState("");
  const [expanded,setExpanded]=useState<number[]>([]);
  const groups=Array.from(new Set(rows.map(r=>r.group)));
  const visible=rows.filter(r=>(!group||r.group===group)&&(!status||r.status===status)&&(!query.trim()||[r.id,r.group,r.question,r.answer].join(" ").toLocaleLowerCase("ru").replace(/\s+/g," ").includes(query.trim().toLocaleLowerCase("ru").replace(/\s+/g," "))));
  return <section aria-label="Вопросы и ответы" style={{minWidth:0}}>
    <div className="pageHead"><div><h1>Вопросы и ответы (FAQ)</h1><p>Вопросы МО к совещанию по цифровизации · 03.12.2026</p></div></div>
    <div style={{display:"flex",gap:12,flexWrap:"wrap",marginBottom:16}}>
      {[["Всего",rows.length],["Есть ответ",rows.filter(r=>r.status==="source").length],["Ответ требует уточнения",rows.filter(r=>r.status==="partial").length],["Без ответа",rows.filter(r=>r.status==="pending").length]].map(([label,count])=><div key={label} style={{border:"1px solid #b8c7d6",borderRadius:10,padding:"10px 16px",flex:"1 1 140px"}}><strong style={{fontSize:24}}>{count}</strong><div>{label}</div></div>)}
    </div>
    <p style={{fontSize:13,opacity:0.8}}>Ответы перенесены из исходного документа; наличие текста не означает отдельного согласования. Вложения и скриншоты пока не перенесены.</p>
    <div style={{display:"flex",flexWrap:"wrap",gap:10,margin:"14px 0"}}>
      <input aria-label="Поиск по вопросам и ответам" placeholder="Поиск по вопросам и ответам" value={query} onChange={e=>setQuery(e.target.value)} style={{flex:"2 1 230px",minWidth:0,padding:10,border:"1px solid #b8c7d6",borderRadius:8,font:"inherit"}}/>
      <select aria-label="Тематика" value={group} onChange={e=>setGroup(e.target.value)} style={{flex:"1 1 190px",minWidth:0,padding:10,font:"inherit",borderRadius:8}}><option value="">Все темы</option>{groups.map(g=><option key={g} value={g}>{g}</option>)}</select>
      <select aria-label="Статус ответа" value={status} onChange={e=>setStatus(e.target.value)} style={{flex:"1 1 150px",minWidth:0,padding:10,font:"inherit",borderRadius:8}}><option value="">Все статусы</option><option value="source">Есть ответ</option><option value="pending">Без ответа</option><option value="partial">Требует уточнения</option></select>
    </div>
    <div style={{display:"flex",gap:12,alignItems:"center",flexWrap:"wrap",marginBottom:12}}><span>Найдено: {visible.length} из {rows.length}</span><button type="button" onClick={()=>setExpanded(visible.map(r=>r.id))}>Раскрыть все</button><button type="button" onClick={()=>setExpanded([])}>Свернуть все</button></div>
    <div style={{display:"grid",gap:10}}>
      {visible.map(r=><details key={r.id} open={expanded.includes(r.id)} onToggle={e=>{const open=e.currentTarget.open;setExpanded(prev=>open?(prev.includes(r.id)?prev:[...prev,r.id]):prev.filter(id=>id!==r.id));}} style={{border:"1px solid #b8c7d6",borderRadius:10,padding:"12px 16px",minWidth:0}}>
        <summary style={{cursor:"pointer",overflowWrap:"anywhere",lineHeight:1.5}}><span style={{fontSize:12,opacity:0.8}}>№ {r.id} · {r.group} · {r.status==="pending"?"Ответ готовится":r.status==="partial"?"Требует уточнения":"Ответ из исходника"}</span><div style={{fontWeight:600,marginTop:4}}>{r.question.replace(/\s+/g," ").slice(0,160)}{r.question.replace(/\s+/g," ").length>160?"…":""}</div></summary>
        <div style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",lineHeight:1.6,marginTop:16}}><strong>Вопрос МО</strong><div>{r.question}</div><hr style={{border:0,borderTop:"1px solid #b8c7d6",margin:"16px 0"}}/><strong>Ответ</strong><div>{r.answer||"Ответ в исходном документе отсутствует."}</div></div>
      </details>)}
      {!visible.length&&<p>По заданным условиям вопросов нет.</p>}
    </div>
  </section>;
}
