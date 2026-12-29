import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { applyDecemberExcellence } from '../lib/december-rating.js';
const snapshot=JSON.parse(fs.readFileSync('app/rating/december-2026.json','utf8'));
const awardPolicy=JSON.parse(fs.readFileSync('config/december-rating-excellence.json','utf8'));
const base=(key,score,critical=[])=>({key,score,low:score,high:score,complete:score!==null,critical,status:score===null?'Предварительно':critical.length?'Требует внимания':'Лидер'});
test('Excellence adds fixed 10 points on top of the base 100, never changes the three weights',()=>{
 const rows=applyDecemberExcellence([base('a',100),base('b',85),base('c',93)],{...awardPolicy,awards:['a','b']});
 assert.deepEqual(rows.map(o=>[o.baseScore,o.bonusPoints,o.score,o.excellence]),[[100,10,110,true],[85,10,95,true],[93,0,93,false]]);
 assert.deepEqual(snapshot.policy.weights,{'agreement-regular':60,max:30,collegium:10});
});
test('Bonus never conceals critical performance or missing mandatory results',()=>{
 const rows=applyDecemberExcellence([base('a',90,['smp']),base('b',null)],{...awardPolicy,awards:['a','b']});
 assert.equal(rows[0].status,'Требует внимания');assert.equal(rows[0].score,100);
 assert.equal(rows[1].score,null);assert.equal(rows[1].complete,false);
});
test('Unknown/duplicate awards are rejected and only approved OIDs get a medal',()=>{
 assert.throws(()=>applyDecemberExcellence([base('a',100)],{...awardPolicy,awards:['b']}));
 assert.throws(()=>applyDecemberExcellence([base('a',100)],{...awardPolicy,awards:['a','a']}));
 assert.deepEqual(snapshot.rows.filter(r=>r.excellence).map(r=>r.key).sort(),[...awardPolicy.awards].sort());
 for(const r of snapshot.rows){
  assert.equal(r.bonusPoints,r.excellence?awardPolicy.bonusPoints:0);
  assert.equal(r.score,r.baseScore===null?null:r.baseScore+r.bonusPoints);
 }
 assert.equal(snapshot.excellencePolicy.description,'Оказал существенную помощь в достижении региональных показателей');
});
test('All five approved December excellence awards yield their verified new group places',()=>{
 const expected={'1.2.643.5.1.13.13.12.2.16.1208':8,'1.2.643.5.1.13.13.12.2.16.1120':30,'1.2.643.5.1.13.13.12.2.16.1044':1,'1.2.643.5.1.13.13.12.2.16.1163':1,'1.2.643.5.1.13.13.12.2.16.1113':1};
 assert.deepEqual(Object.fromEntries(snapshot.rows.filter(r=>r.excellence).map(r=>[r.key,r.place])),expected);
});
