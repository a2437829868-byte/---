'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
global.window=global;
require('../ui/map-data.js');
require('../ui/people-v04.js').apply(LITE_DATA);
const {PORTRAITS_V013:manifest,portraitV013}=require('../ui/portraits-v013.js');
const d=LITE_DATA,by=Object.fromEntries(d.people.map(p=>[p.id,p])),entries=Object.entries(manifest);
const prior=new Set(entries.slice(0,177).map(([id])=>id));
assert.equal(prior.size,177);assert(entries.length>=277);
function balanced(seats){const groups={};for(const s of seats.filter(s=>s?.actor&&!prior.has(s.actor))){(groups[s.area.split('/')[0]]??=[]).push(s)}
 const result=[];while(Object.values(groups).some(g=>g.length)){for(const p of d.world.provinces){const s=groups[p.name]?.shift();if(s)result.push(s)}}return result;
}
const heads=balanced(Object.values(d.appointments.commanderies));assert.equal(heads.length,28);
const staff=balanced(Object.values(d.appointments.staff).flatMap(v=>[v.郡丞,v.都尉]));
const seats=[...heads,...staff].slice(0,100),expected=seats.map(s=>[s.actor,by[s.actor].name]);
assert.deepEqual(expected[0],['P0015','陈寔']);assert.deepEqual(expected.at(-1),['P0367','颜良']);
assert.deepEqual(entries.slice(177,277),expected);
assert.equal(new Set(expected.map(([id])=>id)).size,100);
assert.equal(new Set(seats.map(s=>s.area.split('/')[0])).size,13);
assert.equal(seats.filter(s=>s.office==='太守').length,28);
assert.equal(seats.filter(s=>s.office==='都尉').length,33);
assert.equal(seats.filter(s=>s.office==='郡丞').length,39);
const files=fs.readdirSync(path.join(__dirname,'../ui/portraits-v013')).filter(f=>f.endsWith('.webp'));
assert.equal(files.length,entries.length);
const hashes=[];
for(const [id,name] of entries){
 const p=by[id];assert(p);assert.equal(name,p.name);
 const src='portraits-v013/'+id+'.webp';
 assert.equal(portraitV013(p),src);assert.equal(portraitV013({...p,office:'调任试验',area:'任意辖区'}),src);
 assert.equal(portraitV013({...p,name:name+'改名'}),null);
 const buf=fs.readFileSync(path.join(__dirname,'../ui',src));
 assert.equal(buf.subarray(0,4).toString(),'RIFF');assert.equal(buf.subarray(8,12).toString(),'WEBP');
 hashes.push(crypto.createHash('sha256').update(buf).digest('hex'));
}
assert.equal(new Set(hashes).size,entries.length);
for(const s of Object.values(d.appointments.commanderies))assert(portraitV013(by[s.actor]));
const unpictured=d.people.find(p=>!manifest[p.id]);assert(unpictured);assert.equal(portraitV013(unpictured),null);
console.log('V0.26: 277 distinct assets; next 100 exact balanced roster bindings, all 143 county-prefects, 39 civil & 33 military staff, 13 provinces; identity independent of appointment PASS.');