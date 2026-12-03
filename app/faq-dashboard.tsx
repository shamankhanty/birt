"use client";
import { useState } from "react";
import items from "./faq-data.json";

export default function FaqDashboard() {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("");
  const [status, setStatus] = useState("");
  const topics = ["СЭМД 500+", "Эпикризы и ТВСП", "ТМК и ЛВН через МАХ", "Запись на приём, И38 и Витрина", "Профосмотры", "СЭМД и РЭМД", "Электронный путевой лист и оснащение", "Организационные вопросы"];
  const inProgress = (item: typeof items[number]) => !item.answer || item.needsReview;
  const matches = items.filter(item => (!status || (status === "pending" ? inProgress(item) : !inProgress(item))) && query.toLocaleLowerCase("ru").trim().split(/\s+/).every(word => (item.id + " " + item.question + " " + item.answer + " " + item.topic).toLocaleLowerCase("ru").includes(word)));
  const filtered = matches.filter(item => !topic || item.topic === topic);
  const pending = items.filter(item => !item.answer || item.needsReview).length;
  return <section aria-label="Вопросы и ответы" style={{padding: "16px", maxWidth: 1200, margin: "0 auto"}}>
    <h1>Вопросы и ответы (FAQ)</h1>
    <p>Вопросы МО к совещанию по цифровизации • материалы в разработке</p>
    <div style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:10,margin:"18px 0"}}>
      {[["Всего вопросов",items.length],["С ответами",items.length-pending],["В проработке",pending]].map(([label,count])=><div key={label} style={{padding:14,border:"1px solid #94a3b866",borderRadius:10,minWidth:0}}><small>{label}</small><div style={{fontSize:28,fontWeight:700}}>{count}</div></div>)}
    </div>
    <input aria-label="Поиск вопросов и ответов" placeholder="Поиск по номеру, вопросу или ответу" value={query} onChange={e=>setQuery(e.target.value)} style={{width:"100%",boxSizing:"border-box",padding:12,border:"1px solid #94a3b8",borderRadius:8,background:"transparent",color:"inherit"}} />
    <div role="group" aria-label="Статус ответа" style={{display:"flex",gap:8,flexWrap:"wrap",margin:"12px 0 20px"}}>
      {[["","Все"],["ready","С ответами"],["pending","В проработке"]].map(([value,label])=><button key={value} type="button" aria-pressed={status===value} onClick={()=>setStatus(value)} style={{padding:"8px 14px",borderRadius:8,border:"1px solid #94a3b8",background:status===value?"#176653":"transparent",color:status===value?"white":"inherit",cursor:"pointer"}}>{label}</button>)}
    </div>
    <h2 style={{fontSize:16}}>Тематические категории</h2>
    <div role="group" aria-label="Тема" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,240px),1fr))",gap:8,marginBottom:20}}>
      {["",...topics].map(t=><button key={t} type="button" aria-pressed={topic===t} onClick={()=>setTopic(t)} style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,textAlign:"left",padding:12,borderRadius:8,border:"1px solid #94a3b8",background:topic===t?"#176653":"transparent",color:topic===t?"white":"inherit",cursor:"pointer",overflowWrap:"anywhere"}}><span>{t||"Все категории"}</span><strong>{matches.filter(item=>!t||item.topic===t).length}</strong></button>)}
    </div>
    <p aria-live="polite">Найдено: {filtered.length}</p>
    {topics.filter(t=>filtered.some(item=>item.topic===t)).map(t=><section key={t} style={{marginBottom:24}}><h2 style={{fontSize:18,margin:"20px 0 12px"}}>{t}</h2>{filtered.filter(item=>item.topic===t).map(item=><details key={item.id} style={{border:"1px solid #94a3b866",borderRadius:10,marginBottom:8,padding:"14px 16px"}}><summary style={{cursor:"pointer",fontWeight:600,lineHeight:1.55}}><span style={{color:"#64748b",marginRight:8}}>№ {item.id}</span>{item.question.split("\n")[0]} <small style={{fontWeight:400,color:item.needsReview||!item.answer?"#b45309":"#15803d"}}> · {!item.answer?"Ответ готовится":item.needsReview?"Требует уточнения":"Есть ответ"}</small></summary><div style={{marginTop:16,lineHeight:1.65,overflowWrap:"anywhere"}}><strong>Вопрос полностью</strong><p style={{whiteSpace:"pre-wrap"}}>{item.question}</p><strong>Ответ</strong><p style={{whiteSpace:"pre-wrap"}}>{item.answer||"Ответ готовится."}</p>{item.needsReview&&<p>Ответ требует уточнения по исходным материалам.</p>}</div></details>)}</section>)}
    {!filtered.length&&<p>Нет вопросов по выбранным условиям.</p>}
    <small>Источник: «Все вопросы (1).docx». Формулировки перенесены из документа; ответы не являются отдельно проверенными нормативными разъяснениями. Иллюстрации исходника пока не перенесены.</small>
  </section>;
}
