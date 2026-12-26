'use strict';
const assert=require('node:assert/strict');
let api;try{api=require('../ui/command-prestige-v029.js').COMMAND_PRESTIGE_V029;}catch{}
assert(api,'V0.29 live command prestige module must exist');
const rows=[{id:'a',commander:'X',troops:12000,area:'p'},{id:'a',commander:'X',troops:12000,area:'p'},{id:'b',commander:'X',troops:3500,area:'q'},{id:'c',commander:'Y',troops:8000,area:'p'},{id:'d',commander:'X',troops:4000,mutiny:true},{id:'e',commander:'X',troops:99999,active:false}];
assert.deepEqual(api.commanding(rows,'X'),{troops:15500,bonus:155,units:['a','b']});
assert.equal(api.commanding(rows,'Y').bonus,80);assert.equal(api.commanding([], 'X').bonus,0);
const moved=structuredClone(rows);for(const r of moved)if(r.commander==='X')r.commander='Y';assert.equal(api.commanding(moved,'X').bonus,0,'Loss of command takes live bonus immediately');
assert.equal(api.commanding([{id:'big',commander:'X',troops:1000000}],'X').bonus,10000,'Growth uncapped');
const input={power:900,emperorPower:1100,ambition:92,loyalty:20,commandTroops:8000,traits:{}};
const base=api.risk(input);assert(base.eligible&&base.chance>0&&base.chance<.5);
assert(!api.risk({...input,power:550}).eligible);assert(!api.risk({...input,power:549}).eligible);assert(!api.risk({...input,ambition:69}).eligible);assert(!api.risk({...input,loyalty:36}).eligible);
assert(api.risk({...input,loyalty:5}).chance>base.chance);
assert(api.risk({...input,traits:{loyalty:9,caution:true}}).chance<base.chance);
assert(api.risk({...input,traits:{loyalty:-9,bold:true}}).chance>base.chance);
assert.deepEqual(api.risk({...input,cash:0,shortage:1}),api.risk({...input,cash:1e9,shortage:0}));
assert(!api.risk({...input,emperorPower:0}).eligible);
assert(!api.risk({...input,kind:'field',commandTroops:0}).eligible);
const sample={seed:'fixture',actor:'X',area:'p',tick:11};assert.equal(api.roll(sample),api.roll({...sample}));
const events=new Set(Array.from({length:100},(_,tick)=>api.roll({...sample,tick})));assert.equal(events.size,100);
assert([...events].every(n=>n>=0&&n<1));
const candidates=[{actor:'X',area:'p',...input},{actor:'Y',area:'q',...input,power:200},{actor:'Z',area:'p',...input,power:700},{actor:'I',area:'r',realm:'independent',...input}];
const found=api.evaluate({tick:0,seed:'fixture',candidates});assert.deepEqual(found,api.evaluate({tick:0,seed:'fixture',candidates:[...candidates].reverse()}));
for(let t=0;t<120;t++){const result=api.evaluate({tick:t,seed:'fixture',candidates});assert(result.every(e=>e.actor==='X'&&e.area==='p'));assert(result.length<=1);}
assert(Array.from({length:120},(_,tick)=>api.evaluate({tick,seed:'fixture',candidates})).some(a=>a.length));
const field=[{actor:'G',area:'p',kind:'field',units:['m1','m2'],...input},{actor:'H',area:'p',kind:'field',units:['h1'],...input,commandTroops:0}];assert(Array.from({length:120},(_,tick)=>api.evaluate({tick,seed:'fixture',candidates:field})).some(a=>a.some(e=>e.kind==='field'&&e.actor==='G'&&e.units.length===2)));
assert(Array.from({length:120},(_,tick)=>api.evaluate({tick,seed:'fixture',candidates:field})).every(a=>a.every(e=>e.actor==='G')));
console.log('V0.29 live command, strict threshold, political/fiscal independence, traits, deterministic quarter and territorial dedup PASS');
