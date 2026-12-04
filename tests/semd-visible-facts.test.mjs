import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { getVisibleSemdFacts, hasDuplicateRegistrationDetail } from '../lib/semd-visible-facts.js';
const mk=(references,period='01.01.2026–30.11.2026')=>({references,period,patches:{}});
const row=(name,count,oid=null,testCount=null)=>({name,oid,count,testCount});
test('multi-document references keep separate counts and exact matching, including zero and missing',()=>{
 const nov=mk({hospital:[row('Эпикриз в стационаре выписной',100),row('Выписной эпикриз из родильного дома',0),row('unknown',null)]});
 const op=mk({hospital:[row('Выписной эпикриз из родильного дома',5),row('Эпикриз в стационаре выписной',110)]},'01.01.2026–02.12.2026');
 const f=getVisibleSemdFacts(nov,op,'federal:agreement:99','hospital');
 assert.equal(f.kind,'registrations');
 assert.deepEqual(f.rows.map(r=>[r.november,r.operational]),[[100,110],[0,5],[null,null]]);
 assert.equal(f.novemberPeriod,nov.period);assert.equal(f.operationalPeriod,op.period);
 assert.equal(getVisibleSemdFacts(nov,op,'unmapped'),null);
});
test('FRLOZ reports coverage, not sum; missing data are not zeros',()=>{
 const key='federal:agreement:6';
 const nov=mk({[key]:[row('A',1,'1'),row('B',0,'2'),row('C',5,'3')]});
 const op=mk({[key]:[row('A',2,'1'),row('B',1,'2'),row('C',5,'3')]});
 const f=getVisibleSemdFacts(nov,op,key);
 assert.deepEqual([f.kind,f.november,f.operational,f.total],['types',2,3,3]);
 assert.equal(getVisibleSemdFacts(nov,mk({}),key).operational,null);
});
test('six production types count threshold, missing stays unknown',()=>{
 const key='federal:agreement:7';
 const a=mk({[key]:[row('A',10000,'1'),row('B',99,'2'),row('C',null,'3')]});
 const b=mk({[key]:[row('C',0,'3'),row('A',10000,'1'),row('B',100,'2')]});
 const f=getVisibleSemdFacts(a,b,key);
 assert.equal(f.kind,'sixTypes');assert.equal(f.november,1);assert.equal(f.operational,2);
 assert.equal(f.novemberMissing,1);assert.equal(f.operationalMissing,0);
});
test('visible facts remain in detailed indicators but are absent from overview cards',()=>{
 const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
 for(const fragment of ['<SemdVisibleFacts metric={selectedFederalDetail.key}', '<SemdVisibleFacts metric={matrixMetric}', '<SemdVisibleFacts metric={i.id}']) assert.ok(page.includes(fragment),fragment);
 const cards=page.slice(page.indexOf('className="federalPlanCardGrid"'),page.indexOf('className="federalPlanOriginal"'));
 assert.doesNotMatch(cards, /<SemdVisibleFacts/u);
 const sidebar=page.slice(page.indexOf('className="sideMetricList"'),page.indexOf('<p className="sideLabel">РАЗДЕЛЫ</p>'));
 assert.ok(sidebar.length>0);
 assert.doesNotMatch(sidebar, /<SemdVisibleFacts/u);
});

test('only identical registration rows on the same detailed page suppress the header',()=>{
 const nov=mk({hospital:[row('A',100,'1'),row('B',0,'2'),row('C',null,'3')]});
 const op=mk({hospital:[row('A',110,'1'),row('B',5,'2')]},'01.01.2026–02.12.2026');
 assert.equal(hasDuplicateRegistrationDetail(nov,op,'hospital'),true);
 assert.equal(hasDuplicateRegistrationDetail(nov,op,'federal:agreement:99','hospital'),false);
 assert.equal(hasDuplicateRegistrationDetail(nov,op,'unknown'),false);
 assert.equal(hasDuplicateRegistrationDetail(nov,mk({hospital:[row('B',5,'2'),row('A',110,'1')]}),'hospital'),false);
 assert.equal(hasDuplicateRegistrationDetail(nov,mk({hospital:[row('A',110,'different'),row('B',5,'2')]}),'hospital'),false);
 const key='federal:agreement:6';
 assert.equal(hasDuplicateRegistrationDetail(mk({[key]:[row('A',1,'1')]}),mk({[key]:[row('A',2,'1')]}),key),false);
 const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
 assert.ok(page.includes('<SemdVisibleFacts metric={matrixMetric} detail />'));
 assert.ok(page.includes('<SemdVisibleFacts metric={selectedFederalDetail.key} regionalId={selectedFederalDetail.row.regionalId} detail />'));
 assert.ok(page.includes('if (detail && hasDuplicateRegistrationDetail('));
 assert.ok(page.includes('<SemdLinkedReference metric={matrixMetric} />'));
 assert.ok(page.includes('<SemdLinkedReference metric={selectedFederalDetail.key} />'));
 assert.ok(page.includes('<SemdVisibleFacts metric={i.id} />'));
});
