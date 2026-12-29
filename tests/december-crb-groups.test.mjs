import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const snapshot=read('app/rating/december-2026.json');
const config=read('config/december-rating-crb.json');
const baseline=read('app/rating/september-v2-inputs.json');
const crb='Центральные районные больницы';
const specialized='Республиканские и специализированные МО';
const prefix='1.2.643.5.1.13.13.12.2.16.';
test('Only approved CRB OIDs remain in the December CRB comparison group',()=>{
 const rows=snapshot.rows.filter(r=>r.type===crb);
 assert.equal(rows.length,41);
 assert.deepEqual(rows.map(r=>r.key).sort(),Object.keys(config.allowedCrbOids).sort());
 assert.equal(rows.filter(r=>r.key===prefix+'1097').length,1);
 assert.ok(rows.every(r=>r.key!==prefix+'1094'));
});
test('Exactly five former CRB organizations move to specialized; no other types change',()=>{
 const by=new Map(baseline.organizations.map(r=>[r.key,r]));
 const changed=snapshot.rows.filter(r=>r.type!==by.get(r.key)?.type);
 assert.deepEqual(changed.map(r=>r.key).sort(),['44921','1065','1165','1192','1171'].map(id=>prefix+id).sort());
 assert.ok(changed.every(r=>r.type===specialized&&by.get(r.key).type===crb));
 assert.equal(snapshot.rows.filter(r=>r.type===specialized).length,25);
 assert.equal(snapshot.rows.length,107);
});
test('Places are recalculated independently within the approved comparison groups',()=>{
 for(const type of new Set(snapshot.rows.map(r=>r.type))){
  const ranked=snapshot.rows.filter(r=>r.type===type&&r.complete).sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name,'ru'));
  ranked.forEach((r,i)=>assert.equal(r.place,i&&Math.abs(r.score-ranked[i-1].score)<1e-9?ranked[i-1].place:i+1));
 }
});
