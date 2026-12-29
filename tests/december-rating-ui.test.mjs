import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decemberDisplayStatus as status } from '../lib/december-rating-ui.js';
const snapshot=JSON.parse(fs.readFileSync('app/rating/december-2026.json','utf8'));
const row=(place,grade='Лидер',other={})=>({complete:true,place,status:grade,critical:[],...other});
test('Rating leaders are the first three places within each group; other 95+ results retain a high status',()=>{
 assert.equal(status(row(1)),'Лидер');
 assert.equal(status(row(2,'Близко к плану')),'Лидер');
 assert.equal(status(row(3)),'Лидер');
 assert.equal(status(row(4)),'Высокий результат');
 assert.equal(status(row(4,'Близко к плану')),'Близко к плану');
});
test('An official tie is not broken for podium styling, critical or incomplete results never become leaders',()=>{
 for(let i=0;i<5;i++) assert.equal(status(row(1)),'Лидер');
 assert.equal(status(row(1,'Требует внимания')),'Требует внимания');
 assert.equal(status(row(2,'Лидер',{critical:['smp']})),'Требует внимания');
 assert.equal(status(row(null,'Предварительно',{complete:false})),'Предварительно');
});
test('Display counts reconcile with all frozen organizations without mutation',()=>{
 const counts={};
 for(const o of snapshot.rows){
  const before=JSON.stringify(o),grade=status(o);
  counts[grade]=(counts[grade]??0)+1;
  assert.equal(JSON.stringify(o),before);
  if(grade==='Лидер'){assert.ok(o.place<=3);assert.equal(o.critical.length,0);}
 }
 assert.equal(Object.values(counts).reduce((a,b)=>a+b,0),snapshot.rows.length);
});
