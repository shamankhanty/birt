import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build } from 'esbuild';
import { pathToFileURL } from 'node:url';
import { createIndicatorCalculationRuntime } from '../lib/calculation-engine.js';

// Exercise the same module and parameters used by the real sidebar and summary.
const root = path.resolve(import.meta.dirname, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'current-card-audit-'));
const target = path.join(tmp, 'runtime.mjs');
await build({stdin:{contents:fs.readFileSync(path.join(root,'app/page.tsx'),'utf8') + '\nexport { calculatedIndicatorById, unitData, assessFederalPlan, assessFederalSummaryPlan, federalSummaryPhysician, countFederalPlanBands, federalLowerIsBetter, federalControl, regionalControlStatus };',loader:'tsx',resolveDir:path.join(root,'app')},bundle:true,platform:'node',format:'esm',outfile:target,logLevel:'silent'});
const runtime = await import(pathToFileURL(target));
process.on('exit',()=>fs.rmSync(tmp,{recursive:true,force:true}));

test('all five object indicators use current object components, date and exact fact',()=>{
  assert.equal(Object.keys(runtime.unitData).length,5);
  for(const[id,u]of Object.entries(runtime.unitData)){
    const item=runtime.calculatedIndicatorById[id];
    assert.equal(item.fact,u.fact/u.plan*100,id);
    assert.equal(item.quantity,u.fact,id);
    assert.equal(item.calculation.denominator,u.plan,id);
    assert.equal(item.date,u.date,id);
    const row=runtime.federalControl.collegium.find(r=>r.regionalId===id);
    const assessment=runtime.assessFederalPlan(row);
    assert.equal(assessment.zone==='achieved',u.fact>=u.plan,id);
    assert.equal(assessment.volume,`${new Intl.NumberFormat('ru-RU').format(u.fact)} из ${new Intl.NumberFormat('ru-RU').format(u.plan)}`,id);
  }
});
test('90 percent minimum must not classify a below-target current EPGU share as achieved',()=>{
  const row=runtime.federalControl.agreement.find(r=>r.id==='16');
  assert.equal(runtime.federalLowerIsBetter(row),false);
  assert.notEqual(runtime.assessFederalPlan(row).zone,'achieved');
  for(const plan of ['не менее 90%','НЕ МЕНЕЕ 90%','≥ 90%'])assert.equal(runtime.federalLowerIsBetter({...row,plan}),false);
  for(const plan of ['не более 5%','≤ 5%','менее 5%'])assert.equal(runtime.federalLowerIsBetter({...row,name:'Доля',plan}),true);
});
test('all 69 card zones and current status agree, including manual and missing facts',()=>{
  const rows=['agreement','collegium'].flatMap(set=>runtime.federalControl[set].filter(r=>r.type!=='Компонент'));
  assert.equal(rows.length,69);
  for(const row of rows){
    const a=runtime.assessFederalPlan(row), display=runtime.assessFederalSummaryPlan(row), status=runtime.regionalControlStatus(row);
    if(row.id==='5' && row.name.includes('РСОСЗ') && row.regionalManualStatus==='reference'){
      assert.equal(a.zone,'reference');
      assert.equal(display.zone,'reference');
      assert.equal(status,'reference');
      assert.equal(display.score,null);
      assert.equal(display.fact,row.regionalFact);
      assert.match(display.deviation,/уникальных граждан/);
      continue;
    }
    assert.equal(status,display.zone==='other'?'contract':display.zone==='reference'?'reference':display.zone==='achieved'?'achieved':'notAchieved',row.name);
    if(!runtime.federalSummaryPhysician(row)) {
      const missingContract = a.zone==='other' || (row.status==='В контракте' && a.zone==='reference');
      assert.equal(display.fact,missingContract?'0':a.fact,row.name);
      assert.equal(display.score,missingContract?0:a.score,row.name);
    }
    if(row.status==='В контракте') {
      assert.equal(display.zone,['other','reference'].includes(a.zone)?'critical':a.zone,row.name);
      assert.notEqual(display.zone,'other',row.name);
    }
    if(row.status==='В контракте' && a.zone==='achieved') assert.equal(display.zone,'achieved',row.name);
    if(a.score!==null)assert.equal(a.zone==='achieved',row.regionalManualStatus==='achieved'||(row.regionalManualStatus!=='notAchieved'&&a.score>=100),row.name);
    if(a.volume&&a.zone==='achieved'&&row.regionalManualStatus!=='achieved')assert.equal(a.shortage,0,row.name);
  }
  for(const set of ['agreement','collegium']){
    const items=runtime.federalControl[set].filter(r=>r.type!=='Компонент').map(row=>({row,assessment:runtime.assessFederalSummaryPlan(row)}));
    for(const eligible of [items,items.filter(x=>x.assessment.zone!=='other'),items.filter(x=>x.row.name.toLowerCase().includes('сэмд'))]){
      const counts=runtime.countFederalPlanBands(eligible);
      assert.equal(Object.values(counts).reduce((a,b)=>a+b,0),eligible.length,set);
      for(const [zone,n] of Object.entries(counts)) assert.equal(n,eligible.filter(x=>x.assessment.zone===zone).length,set+' '+zone);
    }
    console.log('CARD_COUNTS '+set+' '+JSON.stringify(runtime.countFederalPlanBands(items)));
  }
  assert.equal(runtime.regionalControlStatus(runtime.federalControl.agreement.find(r=>r.id==='10')),'achieved');
  assert.equal(runtime.regionalControlStatus(runtime.federalControl.agreement.find(r=>r.id==='22')),'achieved');
});
test('unavailable object components stay missing instead of using old percentage or zero',()=>{
  const runtime=createIndicatorCalculationRuntime({staticIndicators:[{id:'kdl',fact:96.83,plan:100}],unitData:{kdl:{fact:null,plan:125,date:'29.10.2026'}}});
  assert.equal(runtime.byId.kdl.fact,null);
  assert.equal(runtime.byId.kdl.quantity,null);
});

 test('extended summary uses accepted December physician source without changing closed month or cumulative indicator',()=>{
   const snapshot=JSON.parse(fs.readFileSync(path.join(root,'app/physician-weekly-snapshot.json'),'utf8'));
   const rows=runtime.federalControl.collegium.filter(r=>r.regionalId==='doctorsLevel3'||r.regionalId?.startsWith('doctor500_'));
   assert.equal(rows.length,10);
   for(const row of rows){
     const expected=snapshot.summary[row.regionalId];
     const current=runtime.federalSummaryPhysician(row);
     const a=runtime.assessFederalSummaryPlan(row);
     assert.equal(current.indicator.fact,expected.numerator/expected.denominator*100,row.id);
     assert.equal(current.indicator.calculation.numerator,expected.numerator,row.id);
     assert.equal(current.indicator.calculation.denominator,expected.denominator,row.id);
     assert.ok(a.period.includes(snapshot.periods[row.regionalId].period),row.id);
     assert.equal(a.score,current.indicator.fact/Number(row.plan.match(/\d+(?=%)/)[0])*100,row.id);
     console.log('CURRENT_CARD '+JSON.stringify({id:row.id,period:a.period,fact:a.fact,zone:a.zone,volume:a.volume}));
   }
   const cumulative=runtime.federalControl.collegium.find(r=>r.id==='1.3');
   assert.equal(runtime.federalSummaryPhysician(cumulative),undefined);
   assert.equal(runtime.assessFederalSummaryPlan(cumulative).fact,runtime.assessFederalPlan(cumulative).fact);
   const frloz=runtime.federalControl.agreement.find(r=>r.id==='6');
   assert.equal(frloz.status,'Достигнут');
   for(const id of ['6','7','11','12','13','14','15','37','38','39']){
     const row=runtime.federalControl.agreement.find(r=>r.id===id);
     if(id==='7') {
       assert.equal(row.regionalManualStatus,'achieved');
       assert.match(row.sourceNote,/Оперативное решение РТ от 31.12.2026/u);
       assert.equal(runtime.assessFederalSummaryPlan(row).zone,'achieved');
     }
     else if(id==='6') assert.equal(row.regionalPeriod,'01.01.2026–27.12.2026',id);
     else if(row.sourceNote?.startsWith('Статус «Достигнут» указан пользователем по данным Федерации')) {
       assert.equal(row.regionalPeriod,'Решение на 31.12.2026',id);
       assert.equal(runtime.assessFederalSummaryPlan(row).zone,'achieved',id);
     }
     else assert.match(row.regionalPeriod,/(?:2[3456789]|30)\.12\.2026/u,id);
   }
 });
