import fs from 'node:fs';
import { isArchivedOrganizationOid } from '../../lib/mo-reorganization.js';
import { monthlyRatingBranchKeys, excludeMonthlyRatingBranches } from '../../lib/monthly-rating-scope.js';
import { calculateDecemberOrganization, applyDecemberExcellence, decemberMetricFamily, resolveDecemberSmpOid, decemberSmpComponents } from '../../lib/december-rating.js';
import { createMoRegistryRuntime } from '../../lib/mo-registry.js';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const base=read('app/rating/september-v2-inputs.json'), mo=read('app/mo-data.json'),
 details=read('app/mo-detail-oids.json'), physicians=read('app/physician-weekly-snapshot.json'),
 policy=read('config/december-rating-v2.json'), registry=read('app/mo-registry.json'),
 branch=read('config/rkb-spassk-branch.json'), plans=read('config/max-targets-2026.json'),
 maxNov=read('app/max-hearing-november-202611.json'), maxDec=read('app/max-semd40-current.json'),
 preventive=read('app/preventive-semd-audit.json');
const by=(rows)=>new Map((rows??[]).filter(r=>r.oid).map(r=>[r.oid,r]));
const moRows=Object.fromEntries(Object.entries(mo).map(([k,v])=>[k,by(v.rows)]));
const runtime=createMoRegistryRuntime(registry);
const smpRows=new Map(mo.smp.rows.map(r=>[resolveDecemberSmpOid(runtime,r),r]).filter(([key])=>key));
const physicianRows=Object.fromEntries(Object.entries(physicians.datasets).map(([k,v])=>[k,by(v)]));
const prevAudit=by(preventive.rows);
const maxRows=Object.fromEntries(['tmk','eln'].map(k=>[k,by(maxDec.operational.metrics[k].sourceRows)]));
const dateFor=id=>physicians.periods?.[id]?.period ?? (mo[id]?.period ? mo[id].period + (mo[id].period.includes(mo[id].date) ? '' : ' · срез ' + mo[id].date) : '');
const participation=read('app/rating/december-participation.json');
const metadata=read('config/indicator-registry.json').indicators;
const exclusions=read('config/december-rating-exclusions.json');
const excludedMetrics=new Set(participation.indicators.filter(i=>exclusions.excludedMenuKeys.includes(i.key)&&i.metric).map(i=>i.metric));
const visitRows=by(read('app/max-appointment-plan.json').december.rows);
const groupsByMetric=new Map(participation.indicators.filter(i=>i.metric).map(i=>[i.metric,i.group]));
const participationByMetric=new Map(participation.indicators.filter(i=>i.metric && i.complete).map(i=>[i.metric,i]));
const keys=monthlyRatingBranchKeys(registry,branch);
const organizations=excludeMonthlyRatingBranches(base.organizations,keys)
 .filter(o=>!isArchivedOrganizationOid(o.key,{date:'31.12.2026'}))
 .map(org=>{
  const metrics=org.metrics.filter(old=>!['tmkMaxCount','elnMaxCount'].includes(old.id)).map(old=>{
   const {id,block,family,plan}=old;
   let n=null,d=null,status='missing',reason=null,period=dateFor(id);
   if(id.startsWith('doctor') && physicianRows[id]){
    const r=physicianRows[id].get(org.key);
    if(r && Number.isFinite(r.count) && r.volume>0){n=r.count;d=r.volume;status='available';}
    if(id==='doctorsAll'){
      status=n===null?'missing':'reference_only';
      reason='Доступен декабрьский срез врачей. Для накопительного расчёта нужны уникальные подписанты за год и состав ФРМР на дату среза.';
    }
   } else if(id==='smp'){
    const r=decemberSmpComponents(smpRows.get(org.key));
    if(r){n=r.registered;d=r.volume;status='available';}
   } else if(mo[id]){
    const r=moRows[id].get(org.key), component=details[id]?.[org.key];
    if(r && !r.sourceStatus && Number.isFinite(r.fact) && component && Number.isFinite(component.registered) && Number.isFinite(component.volume)){
      n=component.registered;d=component.volume;
      if(d>0 && Math.abs(100*n/d-r.fact)<1e-6) status='available';
      else if(d===0) status='not_applicable';
      else reason='Компоненты не совпадают с фактом источника.';
    }
    if(id==='semd228'){
      const a=prevAudit.get(org.key);
      if(!a || a.selected!==n || a.foms!==d){status='missing';reason='Нет сверки MAX(122;228) и знаменателя ФОМС.';}
    }
   }
   if(status==='missing'&&!reason)reason='Нет подтверждённой пары компонентов в доступном срезе.';
   return {id,name:old.name,block,family,plan,period,periodKind:old.periodKind,numerator:n,denominator:d,fact:n!==null&&d>0?100*n/d:null,status,reason};
  });
  const target=plans.organizationPlans[org.key];
  for(const [id,k,name] of [['tmkMaxCount','tmk','ТМК посредством МАХ — выполнение плана'],['elnMaxCount','eln','ЛВН посредством МАХ — выполнение плана']]){
   const decemberTarget=target?.[k]?.['2026-12'], novemberTarget=target?.[k]?.['2026-11'];
   const plan=Number.isFinite(decemberTarget)&&Number.isFinite(novemberTarget)?decemberTarget-novemberTarget:null;
   const dec=maxRows[k].get(org.key)?.fact;
   const status=!target||plan===0?'not_applicable':plan>0&&Number.isFinite(dec)?'available':'missing';
   metrics.push({id,name,block:'services',family:'services',plan:100,period:'01.12–28.12.2026',periodKind:'monthly',numerator:status==='available'?dec:null,denominator:plan>0?plan:null,fact:status==='available'?100*dec/plan:null,status,reason:status==='missing'?'Нет декабрьского факта или утверждённого месячного плана МО.':status==='not_applicable'?(target?'Декабрьский план равен нулю.':'Для МО не установлен план МАХ.'):null});
  }
  // Add source-backed indicators from the selected menu groups that were absent
  // from the historical rating template. Unverified components remain missing.
  for(const table of participation.indicators){
   const id=table.metric;
   if(!id || !table.complete || !table.members.includes(org.key) || metrics.some(m=>m.id===id)) continue;
   const meta=metadata[id];
   if(!meta?.rating?.block) continue;
   const block=meta.rating.block;
   const family=block==='readiness'?(id.startsWith('tvsp')?'tvsp':id.startsWith('doctor500_')?'500':'activity'):block;
   const plan=id==='visitMax'?100:meta.plan?.value;
   if(!(plan>0)) continue;
   let n=null,d=null;
   if(id==='smp'){
    const r=decemberSmpComponents(smpRows.get(org.key));n=r?.registered??null;d=r?.volume??null;
   } else if(id==='visitMax'){
    const r=visitRows.get(org.key);n=r?.fact??null;d=r?.plan??null;
   } else if(physicianRows[id]){
    const r=physicianRows[id].get(org.key);n=r?.count??null;d=r?.volume??null;
   } else if(mo[id]){
    const c=details[id]?.[org.key];n=c?.registered??null;d=c?.volume??null;
   }
   const valid=Number.isFinite(n)&&Number.isFinite(d)&&d>0&&n>=0;
   // Cumulative physician activity cannot be inferred from an operational slice.
   const reference=id==='doctorsAll';
   const status=reference?'reference_only':valid?'available':'missing';
   metrics.push({id,name:table.name,block,family,plan,period:table.period??'',periodKind:id==='visitMax'?'monthly':'source',
    numerator:valid?n:null,denominator:valid?d:null,fact:valid?100*n/d:null,status,
    reason:reference?'Нужен накопительный годовой срез уникальных подписантов.':valid?null:'Нет подтверждённых компонентов расчёта.'});
  }
  // The source table, including an explicit zero row, determines membership.
  // Never infer non-applicability from an unavailable or partial table.
  for(const metric of metrics){
   const table=participationByMetric.get(metric.id);
   if(!table) continue;
   if(!table.members.includes(org.key)){
    metric.status='not_applicable';metric.numerator=null;metric.denominator=null;metric.fact=null;
    metric.reason='МО отсутствует в таблице показателя · '+table.source;
   } else if(metric.status==='not_applicable'){
    metric.status='missing';metric.reason='МО есть в таблице. Требуется подтверждение компонентов расчёта.';
   }
  }
  for(const metric of metrics){
   const reason=excludedMetrics.has(metric.id)?'Исключено из декабрьского рейтинга по решению руководителя.'
    :exclusions.maxExcludedOids.includes(org.key)&&['visitMax','tmkMaxCount','elnMaxCount'].includes(metric.id)?'Для МО не установлен план МАХ.'
    :metric.status==='missing'&&exclusions.excludeUnconfirmedRows.includes(metric.id)?'Строка исключена из декабрьского рейтинга: компоненты не подтверждены.':null;
   if(reason){metric.status='not_applicable';metric.fact=null;metric.numerator=null;metric.denominator=null;metric.reason=reason;}
  }
  for(const metric of metrics){
   metric.block=groupsByMetric.get(metric.id);
   if(!metric.block) throw new Error('Metric outside selected menu: '+metric.id);
   metric.family=decemberMetricFamily(metric.id,metric.block);
  }
  return {...org,metrics};
 });
const excellencePolicy=read('config/december-rating-excellence.json');
if(excellencePolicy.month!==policy.month) throw new Error('Wrong excellence award period');
const crbPolicy=read('config/december-rating-crb.json');
const crbType='Центральные районные больницы';
const specializedType='Республиканские и специализированные МО';
const rows=applyDecemberExcellence(organizations.map(o=>calculateDecemberOrganization(o,policy)),excellencePolicy)
 .map(row=>row.type===crbType&&!Object.hasOwn(crbPolicy.allowedCrbOids,row.key)?{...row,type:specializedType}:row);
for(const type of new Set(rows.map(r=>r.type))){
 const ranked=rows.filter(r=>r.type===type&&r.complete).sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name,'ru'));
 ranked.forEach((r,i)=>r.place=i&&Math.abs(r.score-ranked[i-1].score)<1e-9?ranked[i-1].place:i+1);
}
for(const r of rows)r.place??=null;
const output={policy,excellencePolicy:{label:excellencePolicy.label,description:excellencePolicy.description,bonusPoints:excellencePolicy.bonusPoints},month:'2026-12',label:'Декабрь 2026 · итоговый срез по доступным данным',note:'Даты срезов различаются. Динамика и изменение места не рассчитываются. Официальное место только при полном наборе обязательных применимых показателей.',sources:{...Object.fromEntries(Object.entries(mo).map(([k,v])=>[k,{period:v.period,date:v.date}])),physicians:physicians.periods,max:'СЭМД 40: 01.12–28.12; план декабря = накопительный план декабря минус план ноября',preventive:preventive.summary?.formula},rows:rows.map(({key,name,type,score,baseScore,excellence,bonusPoints,low,high,blocks,complete,coverage,available,total,passed,critical,status,metrics,place})=>({key,name,type,score,baseScore,excellence,bonusPoints,low,high,blocks,complete,coverage,available,total,passed,critical:critical.map(m=>m.id),status,metrics,place}))};
fs.writeFileSync('app/rating/december-2026.json',JSON.stringify(output)+'\n');
console.log({organizations:rows.length,complete:rows.filter(r=>r.complete).length,missing:rows.reduce((s,r)=>s+r.missing.length,0)});
