import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(fn, label, timeout=18000) {
  const end = Date.now()+timeout;
  let last;
  while(Date.now()<end) {
    try { if(await fn()) return; } catch(e) { last=e; }
    await pause(120);
  }
  throw new Error("Browser timeout: "+label+(last?"; "+last.message:""));
}
export async function testDeepLinksInBrowser(t) {
  let chrome;
  for (const candidate of ["google-chrome","chromium","chromium-browser"]) {
    try { chrome=execFileSync("which",[candidate],{encoding:"utf8"}).trim(); break; } catch {}
  }
  if (!chrome) {
    if (process.env.CI) throw new Error("Chrome is required for CI browser regression");
    t.skip("No local Chromium installation"); return;
  }
  const dir=await mkdtemp(join(tmpdir(),"birt-deep-link-"));
  let child, server, socket;
  try {
    execFileSync(process.execPath,["scripts/build-offline.mjs"],{
      env:{...process.env,OFFLINE_WORK_DIR:join(dir,"work"),OFFLINE_OUTPUT_DIR:dir,OFFLINE_BASENAME:"index"},
      stdio:"pipe", timeout:90000
    });
    const html=await readFile(join(dir,"index.html"));
    server=createServer((req,res)=>{
      if(new URL(req.url,"http://localhost").pathname==="/birt/") {
        res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});res.end(html);
      }else{res.writeHead(404);res.end();}
    });
    await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
    const base="http://127.0.0.1:"+server.address().port+"/birt/";
    child=spawn(chrome,["--headless=new","--no-sandbox","--disable-dev-shm-usage","--remote-debugging-port=0","--user-data-dir="+join(dir,"chrome"),"about:blank"],{stdio:"ignore"});
    let port;
    await until(async()=>{port=(await readFile(join(dir,"chrome","DevToolsActivePort"),"utf8")).split("\n")[0];return !!port;},"Chrome startup");
    let ws;
    await until(async()=>{const targets=await (await fetch("http://127.0.0.1:"+port+"/json/list")).json();ws=targets.find(x=>x.type==="page")?.webSocketDebuggerUrl;return !!ws;},"CDP page");
    socket=new WebSocket(ws);
    await new Promise((resolve,reject)=>{socket.addEventListener("open",resolve,{once:true});socket.addEventListener("error",reject,{once:true});});
    let id=0;
    const pending=new Map();
    const exceptions=[];
    socket.addEventListener("message",e=>{
      const m=JSON.parse(e.data);
      if(m.method==="Runtime.exceptionThrown")exceptions.push(m.params.exceptionDetails.text+" "+(m.params.exceptionDetails.exception?.description??""));
      if(m.id&&pending.has(m.id)){
        const {resolve,reject}=pending.get(m.id);pending.delete(m.id);
        m.error?reject(new Error(m.error.message)):resolve(m.result);
      }
    });
    const send=(method,params={})=>new Promise((resolve,reject)=>{
      const key=++id;pending.set(key,{resolve,reject});socket.send(JSON.stringify({id:key,method,params}));
    });
    await send("Runtime.enable");await send("Page.enable");
    const run=async expression=>{
      const response=await send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true,userGesture:true});
      if(response.exceptionDetails)throw new Error(response.exceptionDetails.exception?.description??response.exceptionDetails.text);
      return response.result.value;
    };
    const screen=async (q,condition,label)=>{
      await send("Page.navigate",{url:base+q});
      await until(()=>run("!!document.querySelector('.copyScreenLink:not(:disabled)') && ("+condition+")"),label);
    };
    const tab=id=>"new URLSearchParams(location.search).get('tab')==="+JSON.stringify(id);
    const metric=id=>"document.querySelector('#mobile-metric')?.value==="+JSON.stringify(id);
    const oid="1.2.643.5.1.13.13.12.2.16.1094";
    const category="Переданная должность сотрудника не соответствует должности, зарегистрированной в ФРМР";
    await screen("?tab=vitrina",tab("vitrina")+" && document.querySelector('.v213-head h1')?.textContent.includes('Витрина 2.0')","Vitrina 2.0");
    await screen("?tab=remdErrors&category=frmr-position",tab("remdErrors")+" && document.querySelector('#remd-error-guide-select')?.value==="+JSON.stringify(category),"FRMR mismatch category");
    await screen("?tab=remdErrors&view=time",tab("remdErrors")+" && !!document.querySelector('.remdTimeSection')","REMD time");
    await screen("?tab=remdErrors&view=errors&errorView=organizations&oid="+oid,"document.querySelector('.errorMoDetail')?.textContent.includes("+JSON.stringify(oid)+")","REMD MO");
    await screen("?tab=hearings&oid="+oid,"!!document.getElementById("+JSON.stringify("hearing-card-"+oid)+")?.querySelector('details[open]')","hearing MO");
    await run("document.getElementById("+JSON.stringify("hearing-card-"+oid)+").querySelector('summary').click()");
    await until(()=>run("!document.getElementById("+JSON.stringify("hearing-card-"+oid)+").querySelector('details').open && !new URLSearchParams(location.search).has('oid')"),"close hearing card and update URL");
    await run("document.getElementById("+JSON.stringify("hearing-card-"+oid)+").querySelector('summary').click()");
    await until(()=>run("document.getElementById("+JSON.stringify("hearing-card-"+oid)+").querySelector('details').open && new URLSearchParams(location.search).get('oid')==="+JSON.stringify(oid)),"open hearing card and update URL");
    await screen("?tab=frmr&oid="+oid,tab("frmr")+" && document.body.innerText.includes("+JSON.stringify("OID: "+oid)+")","FRMR MO");
    for(const id of ["egpu","egpu2days","ambulatoryCase","hospital","semd228","smp","federal:agreement:4"])
      await screen("?tab=matrix&metric="+encodeURIComponent(id),tab("matrix")+" && "+metric(id),"matrix "+id);
    await screen("?tab=matrix&metric=egpu",tab("matrix")+" && "+metric("egpu"),"matrix navigation baseline");
    await run("(()=>{const s=document.querySelector('#mobile-metric');s.value='semd228';s.dispatchEvent(new Event('change',{bubbles:true}));})()");
    await until(()=>run(metric("semd228")+" && new URLSearchParams(location.search).get('metric')==='semd228'"),"UI changes URL");
    await run("history.back()");
    await until(()=>run(metric("egpu")),"browser back");
    await run("history.forward()");
    await until(()=>run(metric("semd228")),"browser forward");
    await send("Page.reload");
    await until(()=>run(metric("semd228")+" && !!document.querySelector('.copyScreenLink:not(:disabled)')"),"reload");
    await run("Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.__copiedLink=text;}}});document.querySelector('.copyScreenLink').click()");
    await until(()=>run("window.__copiedLink==='https://shamankhanty.github.io/birt/?tab=matrix&metric=semd228'"),"copy link");
    await screen("?tab=matrix&metric=invalid",metric("egpu"),"invalid metric");
    await screen("?tab=invalid",tab("unified"),"invalid section");
    const local=join(dir,"presentation.html");
    await writeFile(local,'<!doctype html><meta charset="utf-8"><a id="open" href="'+base+'?tab=vitrina">BI</a>');
    await send("Page.navigate",{url:pathToFileURL(local).href});
    await until(()=>run("!!document.querySelector('#open')"),"local HTML");
    await run("document.querySelector('#open').click()");
    await until(()=>run("!!document.querySelector('.v213-head h1')"),"local HTML to static Pages-like site");
    assert.deepEqual(exceptions,[],"uncaught browser exceptions");
  } finally {
    socket?.close();child?.kill("SIGKILL");
    if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
    await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200});
  }
}
