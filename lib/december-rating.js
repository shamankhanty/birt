// December policy uses the menu groups, not the historical September blocks.
import { metricScore } from './september-rating.js';
const mean = values => values.reduce((sum,value)=>sum+value,0)/values.length;

export function decemberMetricFamily(id,group) {
  return group==='collegium' ? (id.startsWith('tvsp')?'tvsp':id.startsWith('doctor500_')?'500':'activity') : group;
}

// The source row explicitly names a branch; never attribute it to the parent.
// The full legal name of Urussinskaya CRB includes its verified district.
export function resolveDecemberSmpOid(runtime,row) {
  if (/Спасская ЦРБ/iu.test(row.name)) return 'context:spassk-crb';
  if (row.name==='ГАУЗ Уруссинская ЦРБ Ютазинского муниципального района РТ') {
    const org=runtime.byOid.get('1.2.643.5.1.13.13.12.2.16.1097');
    return org?.district==='Ютазинский' && org?.shortName==='УРУССИНСКАЯ ЦРБ' ? org.oid : null;
  }
  return row.oid ?? runtime.organizationByMetricAndName('smp',row.name)?.oid;
}
export function decemberSmpComponents(row) {
  return row && !row.sourceStatus && Number.isFinite(row.registered) && row.registered>=0 &&
    Number.isFinite(row.volume) && row.volume>0 && Number.isFinite(row.fact) &&
    Math.abs(100*row.registered/row.volume-row.fact)<1e-6 ? row : null;
}

export function calculateDecemberOrganization(org,policy) {
  if (new Set(org.metrics.map(m=>m.id)).size!==org.metrics.length) throw new Error('Duplicate metric for '+org.key);
  const expected=org.metrics.filter(m=>m.status!=='not_applicable' && m.status!=='reference_only');
  for(const metric of org.metrics) {
    if(!Object.hasOwn(policy.weights,metric.block) || metric.family!==decemberMetricFamily(metric.id,metric.block)) throw new Error('Unknown December group/family: '+metric.id);
  }
  const blocks={};
  for (const [group,weight] of Object.entries(policy.weights)) {
    const metrics=expected.filter(m=>m.block===group);
    if (!metrics.length) {blocks[group]=null;continue;}
    const families=group==='collegium'?policy.collegiumFamilies:{[group]:100};
    const results=Object.entries(families).flatMap(([family,w])=>{
      const values=metrics.filter(m=>m.family===family).map(metricScore);
      return values.length?[{weight:w,low:mean(values.map(v=>v??0)),high:mean(values.map(v=>v??100))}]:[];
    });
    const familyWeight=results.reduce((sum,r)=>sum+r.weight,0);
    const low=results.reduce((sum,r)=>sum+r.low*r.weight,0)/familyWeight;
    const high=results.reduce((sum,r)=>sum+r.high*r.weight,0)/familyWeight;
    blocks[group]={weight,low,high,complete:metrics.every(m=>m.status==='available')};
  }
  const active=Object.values(blocks).filter(Boolean);
  const totalWeight=active.reduce((sum,b)=>sum+b.weight,0);
  for(const b of active)b.effectiveWeight=100*b.weight/totalWeight;
  const low=totalWeight?active.reduce((sum,b)=>sum+b.low*b.weight,0)/totalWeight:null;
  const high=totalWeight?active.reduce((sum,b)=>sum+b.high*b.weight,0)/totalWeight:null;
  const available=expected.filter(m=>m.status==='available');
  const complete=expected.length>0 && available.length===expected.length;
  const critical=available.filter(m=>policy.criticalCareMetrics.includes(m.id)&&metricScore(m)<policy.criticalCareExecution);
  const score=complete?low:null;
  return {...org,score,low,high,blocks,complete,coverage:expected.length?available.length/expected.length*100:0,
    available:available.length,total:expected.length,missing:expected.filter(m=>m.status==='missing'),
    passed:available.filter(m=>m.fact>=m.plan-1e-9).length,critical,
    status:!complete?'Предварительно':score>=policy.leaderScore&&!critical.length?'Лидер':critical.length?'Требует внимания':score>=80?'Близко к плану':'Требует внимания'};
}

/** Excellence is a discretionary addition, never a fourth normalized block.
 * Base status/critical indicators are preserved. An unassigned award is not
 * a missing mandatory result. The approved recipient list is keyed by OID.
 */
export function applyDecemberExcellence(rows, awardPolicy) {
  if (awardPolicy.bonusPoints!==10 || !Array.isArray(awardPolicy.awards)) throw new Error('Invalid excellence bonus policy');
  const keys=new Set(rows.map(r=>r.key));
  const awards=new Set(awardPolicy.awards);
  if(awards.size!==awardPolicy.awards.length || [...awards].some(key=>!keys.has(key))) throw new Error('Unknown or duplicate excellence award OID');
  return rows.map(row=>{
    const excellence=awards.has(row.key);
    const bonusPoints=excellence?awardPolicy.bonusPoints:0;
    return {...row,baseScore:row.score,excellence,bonusPoints,
      score:row.score===null?null:row.score+bonusPoints,
      low:row.low===null?null:row.low+bonusPoints,
      high:row.high===null?null:row.high+bonusPoints};
  });
}
