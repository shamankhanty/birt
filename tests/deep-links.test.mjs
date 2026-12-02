import test from "node:test";
import assert from "node:assert/strict";
import { readDeepLink, writeDeepLink, DEEP_LINK_TABS, FRMR_POSITION_CATEGORY } from "../lib/deep-links.js";
const oid = "1.2.643.5.1.13.13.12.2.16.1094";
const category = FRMR_POSITION_CATEGORY;
const errorOrg = { key: "oid:"+oid, oid };
const catalog = { metrics: ["egpu","semd228","federal:agreement:4"], hearingOids:[oid], isFrmrOid: x=>x===oid, errors:{
 weekly:{items:[{name:category},{name:"Непредвиденная ошибка"}],organizations:[errorOrg,{key:"__unassigned__",oid:null}]},
 cumulative:{items:[{name:category},{name:"Только накопительно"}],organizations:[errorOrg]}
}};
const read = s => readDeepLink(s,catalog);
test("every supported section survives direct link",()=>{for(const tab of DEEP_LINK_TABS)assert.equal(read("?tab="+tab).tab,tab);});
test("regional/federal metrics and month mode",()=>{for(const metric of catalog.metrics){const q=writeDeepLink({tab:"matrix",metric,mode:"month"});const s=read(q);assert.equal(s.metric,metric);assert.equal(s.mode,"month");}});
test("invalid inputs safely fall back",()=>{assert.equal(read("?tab=bad&metric=semd228").tab,"unified");assert.equal(read("?tab=matrix&metric=__proto__").metric,"egpu");assert.equal(read("?tab=frmr&oid=unknown").frmrOid,null);assert.equal(read("?tab=hearings&oid=unknown").hearingOid,null);assert.equal(read("?tab=remdErrors&category=bad").category,null);});
test("REMD priority category alias, exact Cyrillic names, and period boundaries",()=>{assert.equal(read("?tab=remdErrors&category=frmr-position").category,category);assert.equal(read(writeDeepLink({tab:"remdErrors",category,period:"cumulative"})).category,category);assert.equal(read(writeDeepLink({tab:"remdErrors",category:"Только накопительно",period:"weekly"})).category,null);assert.equal(read(writeDeepLink({tab:"remdErrors",category:"Только накопительно",period:"cumulative"})).category,"Только накопительно");});
test("REMD views, OID and fallback organization key",()=>{assert.equal(read("?tab=remdErrors&view=time").view,"time");assert.equal(read("?tab=remdErrors&view=semd&category=frmr-position").category,null);const route=read(writeDeepLink({tab:"remdErrors",errorView:"organizations",category,errorOrg}));assert.equal(route.errorOrg,errorOrg.key);assert.equal(route.errorView,"organizations");assert.equal(read("?tab=remdErrors&org=__unassigned__").errorOrg,"__unassigned__");assert.equal(read("?tab=remdErrors&oid=unknown").errorOrg,null);});
test("OID routes do not leak across tabs",()=>{assert.equal(read(writeDeepLink({tab:"hearings",hearingOid:oid})).hearingOid,oid);assert.equal(read(writeDeepLink({tab:"frmr",frmrOid:oid})).frmrOid,oid);assert.equal(read(writeDeepLink({tab:"vitrina",hearingOid:oid,frmrOid:oid,category})).hearingOid,null);});

import { readFileSync } from "node:fs";
test("registry URLs match published source catalogs and round-trip all REMD categories and organization keys",()=>{
 const registry=JSON.parse(readFileSync(new URL("../docs/deep-links.json",import.meta.url),"utf8"));
 const source=file=>JSON.parse(readFileSync(new URL("../app/"+file,import.meta.url),"utf8"));
 const weekly=source("error-categories.json"), cumulative=source("error-cumulative.json");
 const toOrgs=b=>[...b.organizations,...(b.unassignedErrors>0?[{key:"__unassigned__",oid:null}]:[])];
 const real={...catalog,metrics:registry.metrics.map(x=>x.id),errors:{
 weekly:{items:weekly.items,organizations:toOrgs(source("error-organizations.json"))},
 cumulative:{items:cumulative.items,organizations:toOrgs(cumulative.organizationBreakdown)}
 }};
 for(const x of registry.sections)assert.equal(readDeepLink(new URL(x.url).search,real).tab,x.id);
 for(const x of registry.metrics)assert.equal(readDeepLink(new URL(x.url).search,real).metric,x.id);
 for(const group of registry.remd){
   assert.equal(group.categories.length,real.errors[group.period].items.length);
   assert.equal(group.organizations.length,real.errors[group.period].organizations.length);
   for(const x of group.categories){const s=readDeepLink(new URL(x.url).search,real);assert.equal(s.category,x.name);assert.equal(s.period,group.period);}
   for(const x of group.organizations){const s=readDeepLink(new URL(x.url).search,real);assert.equal(s.errorOrg,x.key);assert.equal(s.errorView,"organizations");}
 }
});

test("legacy REMD parameter names are accepted and canonicalized",()=>{
 assert.equal(read("?tab=remdErrors&remdView=time").view,"time");
 assert.equal(read("?tab=remdErrors&errorCategory=frmr-position").category,category);
 assert.equal(read("?tab=remdErrors&errorOrganization="+encodeURIComponent(errorOrg.key)).errorOrg,errorOrg.key);
});
test("registry has exact section 03 and 06 OIDs from the existing scope",()=>{
 const registry=JSON.parse(readFileSync(new URL("../docs/deep-links.json",import.meta.url),"utf8"));
 const mo=JSON.parse(readFileSync(new URL("../app/mo-registry.json",import.meta.url),"utf8"));
 const fr=JSON.parse(readFileSync(new URL("../app/frmr-all-specialties.json",import.meta.url),"utf8"));
 const re=JSON.parse(readFileSync(new URL("../config/mo-reorganizations.json",import.meta.url),"utf8"));
 const archived=new Set(re.groups.filter(g=>g.effectiveDate<="2026-10-31").flatMap(g=>g.predecessors.map(o=>o.oldOid)));
 const hearingOids=mo.organizations.filter(o=>o.type!=="Вне рейтинга"&&!archived.has(o.oid)).map(o=>o.oid);
 const frmrOids=fr.summary.rows.map(r=>"1.2.643.5.1.13.13.12.2.16."+r[0]);
 assert.deepEqual(registry.details.hearingCard.organizations.map(o=>o.oid),hearingOids);
 assert.deepEqual(registry.details.frmrCard.organizations.map(o=>o.oid),frmrOids);
 const actual={...catalog,hearingOids,isFrmrOid:oid=>frmrOids.includes(oid)};
 for(const o of registry.details.hearingCard.organizations)assert.equal(readDeepLink(new URL(o.url).search,actual).hearingOid,o.oid);
 for(const o of registry.details.frmrCard.organizations)assert.equal(readDeepLink(new URL(o.url).search,actual).frmrOid,o.oid);
});
