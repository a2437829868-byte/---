'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../ui/map-data.js');
const P=require('../ui/people-v04.js');
const {PORTRAITS_V013:manifest,portraitV013}=require('../ui/portraits-v013.js');
const d=LITE_DATA;P.apply(d);
const by=Object.fromEntries(d.people.map(p=>[p.id,p]));
const entries=Object.entries(manifest),prefix=entries.slice(0,77),prior=new Set(prefix.map(([id])=>id));
const grouped={};
for(const s of Object.values(d.appointments.commanderies).filter(t=>!prior.has(t.actor))){
 (grouped[s.area.split('/')[0]]??=[]).push(s);
}
const ordered=[];
while(Object.values(grouped).some(g=>g.length)){
 for(const p of d.world.provinces){const s=grouped[p.name]?.shift();if(s)ordered.push(s);}
}
const selected=ordered.slice(0,100),expected=selected.map(s=>[s.actor,by[s.actor].name]);
assert.equal(ordered.length,128);
assert.equal(expected.length,100);
assert.deepEqual(expected[0],['P0256','黄宗炎']);
assert.deepEqual(expected.at(-1),['P0125','萧统']);
assert.equal(new Set(selected.map(s=>s.area.split('/')[0])).size,12);
assert(entries.length>=177);
assert.deepEqual(entries.slice(77,177),expected);
assert.equal(new Set(entries.map(([id])=>id)).size,entries.length);
for(const [id,name] of expected){
 const p=by[id];assert(p);assert.equal(p.name,name);
 const seat=selected.find(s=>s.actor===id);
 assert(seat);assert.equal(seat.office,'太守');assert.equal(p.office,seat.office);
 const src='portraits-v013/'+id+'.webp';
 assert.equal(portraitV013(p),src);
 assert.equal(portraitV013({...p,office:'中书令',area:'调任试验'}),src);
 assert.equal(portraitV013({...p,name:name+'改名'}),null);
 assert.equal(portraitV013({...p,id:'unknown'}),null);
}
const remaining=ordered.slice(100);
assert.equal(remaining.length,28);
for(const t of remaining)if(entries.length===177)assert.equal(portraitV013(by[t.actor]),null);else assert.equal(portraitV013(by[t.actor]),'portraits-v013/'+t.actor+'.webp');
assert.equal(portraitV013(null),null);
console.log('V0.21: exact 100 county-prefect roster entries, 12-region ordered round robin, 177 immutable legacy IDs and 100 exact prior county-prefect bindings, name/appointment invariance and remaining county coverage verified.');
