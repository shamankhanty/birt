import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

const read = async path => JSON.parse(await readFile(new URL("../" + path, import.meta.url), "utf8"));
const data = await read("app/electronic-waybill.json");
const weekly = await read("app/electronic-waybill-weekly.json");
const octSource = await read("docs/waybill/epl-source-202610.json");
const fields = ["vehicles","ambulanceVehicles","otherVehicles","moved","drivers","mechanics","medics","waybills","ambulanceWaybills","otherWaybills","driversWithWaybills"];
const validNumbers = Array.from({length:126},(_,i)=>i+1).filter(n=>![39,40,41].includes(n));
const parseRows = src => src.raw.split(";").map(line=>line.split(",").map(Number));
const detailTotals = src => fields.map((field,idx)=>parseRows(src).reduce((sum,r)=>sum+r[idx],0));

test("monthly October and latest weekly are separate observed periods", () => {
  assert.equal(data.period,"01.10.2026–31.10.2026");
  assert.equal(weekly.previous.period,"23.11.2026–29.11.2026");
  assert.equal(weekly.current.period,"30.11.2026–06.12.2026");
  const d = period => period.split("–").map(value=>{
    const [day,month,year] = value.split(".").map(Number);
    return Date.UTC(year,month-1,day);
  });
  const [a,b] = d(weekly.previous.period),[c,e]=d(weekly.current.period);
  const day=86400000;
  assert.equal(b-a,6*day);assert.equal(e-c,6*day);assert.equal(c-b,day);
});

test("regional October summary is not replaced by organizational waybill counts",()=>{
  assert.equal(data.summary.organizations,126);
  assert.equal(data.summary.vehicles,1693);
  assert.equal(data.summary.vehiclesWithWaybills,162);
  assert.equal(data.summary.vehiclesWithMovement,113);
  assert.equal(data.detail.waybills,608);
  assert.equal(data.detail.driversWithWaybills,176);
  assert.equal(data.summary.vehiclesWithWaybillsShare,162/1693*100);
  assert.equal(data.summary.vehiclesWithMovementShare,113/1693*100);
  assert.equal(data.summary.ambulanceVehiclesWithWaybillsShare,32/497*100);
  assert.notEqual(data.summary.vehiclesWithWaybills,data.detail.waybills);
});

test("weekly regional headers and detail match both December 7 primary reports",()=>{
  assert.deepEqual(weekly.previous.systemSummary,{organizations:123,vehicles:1643,vehiclesWithWaybills:1123,vehiclesWithMovement:995});
  assert.deepEqual(weekly.current.systemSummary,{organizations:123,vehicles:1638,vehiclesWithWaybills:1135,vehiclesWithMovement:1012});
  const expected=[[1643,468,1175,995,2304,353,521,5321,1821,3500,1764],[1638,468,1170,1012,2313,353,521,5314,1799,3515,1775]];
  for(const [i,slice] of [weekly.previous,weekly.current].entries()){
    assert.deepEqual(fields.map(f=>slice.rows.reduce((n,r)=>n+r[f],0)),expected[i]);
    assert.equal(slice.detail.vehicles,slice.systemSummary.vehicles);
    assert.equal(slice.detail.vehiclesWithMovement,slice.systemSummary.vehiclesWithMovement);
    assert.equal(slice.detail.waybills,expected[i][7]);
    assert.equal(slice.detail.driversWithWaybills,expected[i][10]);
    assert.equal(slice.detail.organizationsWithMovement,[116,114][i]);
    assert.equal(slice.detail.zeroMovementOrganizations,[5,7][i]);
    assert.equal(slice.detail.zeroVehicleOrganizations,2);
    assert.ok(Math.abs(slice.detail.movementShare-slice.systemSummary.vehiclesWithMovement/slice.systemSummary.vehicles*100)<1e-10);
  }
});

test("October retains 168 source rows; new weekly reports retain all 169 rows",()=>{
  for(const [slice,source] of [[data,octSource]]){
    assert.equal(source.declaredOrganizations,126);
    assert.equal(source.numberedGroups,123);
    assert.equal(source.sourceRows,168);
    assert.deepEqual(source.missingGroupNumbers,[39,40,41]);
    assert.equal(slice.rows.length,123);
    assert.equal(slice.detail.organizations,123);
    assert.deepEqual(slice.rows.map(r=>r.sourceNumber),validNumbers);
    assert.equal(slice.rows.reduce((n,r)=>n+r.components.length,0),168);
    assert.equal(new Set(slice.rows.map(r=>r.sourceNumber)).size,123);
    for(const row of slice.rows){
      assert.ok(row.components.length>0);
      for(const field of fields)
        assert.equal(row[field],row.components.reduce((n,c)=>n+c[field],0),`${row.sourceNumber}:${field}`);
    }
    assert.deepEqual(detailTotals(source),source.detailTotal);
    const raw=parseRows(source);
    const restored=slice.rows.flatMap(r=>r.components);
    assert.deepEqual(restored.map(r=>fields.map(f=>r[f])),raw);
    assert.equal(slice.detail.vehicles,source.systemSummary.vehicles);
    assert.equal(slice.detail.vehiclesWithMovement,source.systemSummary.vehiclesWithMovement);
  }
  for(const slice of [weekly.previous,weekly.current]){
    assert.equal(slice.rows.length,123);
    assert.equal(slice.detail.organizations,123);
    assert.deepEqual(slice.rows.map(r=>r.sourceNumber),Array.from({length:123},(_,i)=>i+1));
    assert.equal(slice.sourceRows,169);
    assert.equal(slice.rows.reduce((n,r)=>n+r.components.length,0),169);
    for(const row of slice.rows) for(const field of fields)
      assert.equal(row[field],row.components.reduce((n,c)=>n+c[field],0),`${row.name}:${field}`);
  }
  assert.deepEqual(weekly.missingCurrentGroups,[]);
  assert.match(weekly.periodCorrection,/169 строк/);
  assert.equal(data.quality.find(x=>x.field==="Состав организаций").difference,-3);
});

test("source names and subsidiary membership retain attribution by organization identity",async()=>{
  const registry=await read("app/mo-registry.json");
  const crosswalk=await read("config/epl-mo-crosswalk.json");
  const before=new Map(weekly.previous.rows.map(r=>[r.sourceName,r]));
  const mapping=new Map(crosswalk.organizations.map(r=>[r.sourceName,r]));
  assert.equal(before.size,123);
  assert.equal(mapping.size,123);
  assert.equal(new Set(weekly.current.rows.map(r=>r.name)).size,123);
  for(const row of weekly.current.rows){
    const base=before.get(row.sourceName), item=mapping.get(row.sourceName);
    assert.ok(base&&item,row.sourceName);
    assert.equal(row.name,item.displayName);
    assert.equal(base.name,row.name);
    assert.deepEqual(row.components.map(c=>c.name),base.components.map(c=>c.name));
    if(item.registryOid){
      const org=registry.organizations.find(o=>o.oid===item.registryOid);
      assert.ok(org,row.sourceName);
      assert.equal(row.name,org.shortName);
    }
  }
  assert.equal(data.rows.find(x=>x.sourceNumber===45).name,'ГАУЗ "Городская детская больница №1 имени М.Ш.Уразаевой"');
  assert.equal(weekly.current.rows.find(x=>x.sourceName.includes("Уразаевой")).name,"ДГБ № 1 г.Казань");
  const kazan=weekly.current.rows.find(x=>x.name==="ССМП г.Казань");
  assert.equal(kazan.vehicles,111);
  assert.equal(kazan.moved,82);
  assert.equal(kazan.components.length,10);
  assert.equal(kazan.components.reduce((sum,c)=>sum+c.moved,0),82);
  assert.ok(weekly.current.rows.some(x=>x.name==="Спасская ЦРБ"));
  assert.ok(weekly.current.rows.some(x=>x.name==="РКБ МЗ РТ"));
});

test("UI preserves October discrepancy, current comparison by name and avoids an invented plan",async()=>{
  const page=await readFile(new URL("../app/page.tsx",import.meta.url),"utf8");
  assert.match(page,/Закрытый октябрь показан отдельно/u);
  assert.match(page,/data-testid="epl-source-perimeter-warning"/u);
  assert.equal(data.plan,null);
  assert.match(page,/previousWaybillByName\.get\(row\.name\)/);
  assert.doesNotMatch(page,/previousWaybillByNumber/);
  assert.ok(weekly.comparisonRule.includes("23–29"));
  assert.ok(weekly.comparisonRule.includes("30.11–06.12"));
});
