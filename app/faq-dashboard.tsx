"use client";
import { useState } from "react";
import items from "./faq-data.json";

export default function FaqDashboard() {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("");
  const [status, setStatus] = useState("");
  const topics = [...new Set(items.map(item => item.topic))];
  const filtered = items.filter(item => (!topic || item.topic === topic) && (!status || (status === "pending" ? !item.answer || item.needsReview : !!item.answer && !item.needsReview)) && query.toLocaleLowerCase("ru").trim().split(/\s+/).every(word => (item.id + " " + item.question + " " + item.answer + " " + item.topic).toLocaleLowerCase("ru").includes(word)));
  const pending = items.filter(item => !item.answer || item.needsReview).length;
  return <section aria-label="Вопросы и ответы" style={{padding: "16px", maxWidth: 1200, margin: "0 auto"}}>
    <h1>Вопросы и ответы (FAQ)</h1>
    <p>Вопросы МО к совещанию по цифровизации • материалы в разработке</p>
    <p>Всего: <strong>{items.length}</strong> · С текстом ответа: <strong>{items.length - items.filter(item => !item.answer).length}</strong> · Требуют уточнения или ответа: <strong>{pending}</strong></p>
    <div style={{display:"flex", gap:12, flexWrap:"wrap", marginBottom:20}}>
      <input aria-label="Поиск вопросов и ответов" placeholder="Поиск по номеру, вопросу или ответу" value={query} onChange={e=>setQuery(e.target.value)} style={{flex:"1 1 270px", padding:10, border:"1px solid #94a3b8", borderRadius:8, background:"transparent", color:"inherit"}} />
      <select aria-label="Тема" value={topic} onChange={e=>setTopic(e.target.value)} style={{padding:10,borderRadius:8}}><option value="">Все темы</option>{topics.map(t=><option key={t}>{t}</option>)}</select>
      <select aria-label="Статус ответа" value={status} onChange={e=>setStatus(e.target.value)} style={{padding:10,borderRadius:8}}><option value="">Все статусы</option><option value="ready">С ответом</option><option value="pending">Требуют уточнения или ответа</option></select>
    </div>
    <p aria-live="polite">Найдено: {filtered.length}</p>
    {topics.filter(t=>filtered.some(item=>item.topic===t)).map(t=><section key={t} style={{marginBottom:24}}><h2 style={{fontSize:18,margin:"20px 0 12px"}}>{t}</h2>{filtered.filter(item=>item.topic===t).map(item=><details key={item.id} style={{border:"1px solid #94a3b866",borderRadius:10,marginBottom:8,padding:"14px 16px"}}><summary style={{cursor:"pointer",fontWeight:600,lineHeight:1.55}}><span style={{color:"#64748b",marginRight:8}}>№ {item.id}</span>{item.question.split("\n")[0]} <small style={{fontWeight:400,color:item.needsReview||!item.answer?"#b45309":"#15803d"}}> · {!item.answer?"Ответ готовится":item.needsReview?"Требует уточнения":"Есть ответ"}</small></summary><div style={{marginTop:16,lineHeight:1.65,overflowWrap:"anywhere"}}><strong>Вопрос полностью</strong><p style={{whiteSpace:"pre-wrap"}}>{item.question}</p><strong>Ответ</strong><p style={{whiteSpace:"pre-wrap"}}>{item.answer||"Ответ готовится."}</p>{item.needsReview&&<p>Ответ требует уточнения по исходным материалам.</p>}</div></details>)}</section>)}
    {!filtered.length&&<p>Нет вопросов по выбранным условиям.</p>}
    <small>Источник: «Все вопросы (1).docx». Формулировки перенесены из документа; ответы не являются отдельно проверенными нормативными разъяснениями. Иллюстрации исходника пока не перенесены.</small>
  </section>;
}
