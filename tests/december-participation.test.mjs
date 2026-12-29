import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildIndicatorMenuGroups} from '../lib/federal-navigation.js';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog=read('app/rating/december-participation.json');
const mo=read('app/mo-data.json');
const readRegistry=new Set(read('app/mo-registry.json').organizations.map(o=>o.oid));
test('participation uses exactly the three menu groups',()=>{
 const groups=buildIndicatorMenuGroups(read('app/federal-control.json'),Object.keys(mo)).filter(g=>['agreement-regular','collegium','max'].includes(g.id));
 assert.deepEqual(catalog.indicators.map(i=>i.key).sort(),groups.flatMap(g=>g.items.map(i=>i.sourceKey)).sort());
});
test('attachment membership follows the actual table including zero values',()=>{
 const entry=catalog.indicators.find(i=>i.key==='agreement:16');
 assert.equal(entry.complete,true);
 assert.deepEqual(entry.members.sort(),mo.egpu2days.rows.map(r=>r.oid).filter(oid=>readRegistry.has(oid)).sort());
});
test('missing source tables cannot establish nonparticipation',()=>{
 assert.ok(catalog.indicators.some(i=>!i.complete));
 for(const i of catalog.indicators) if(i.complete) assert.ok(i.source);
});
test('december excludes absent rows for indicators with complete tables',()=>{
 const rating=read('app/rating/december-2026.json');
 for(const org of rating.rows) for(const m of org.metrics){
  const table=catalog.indicators.find(i=>i.metric===m.id&&i.complete);
  if(table&&!table.members.includes(org.key)) assert.equal(m.status,'not_applicable',org.name+' '+m.id);
 }
});
