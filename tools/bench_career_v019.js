'use strict';
const {performance}=require('node:perf_hooks'),{createHash}=require('node:crypto');
global.window=global;require('../ui/map-data.js');const P=require('../ui/people-v04.js');require('../ui/official-order-v012.js');
const fs=require('node:fs'),path=require('node:path');const traitFile=path.join(__dirname,'../ui/traits-v018.js');if(fs.existsSync(traitFile))require(traitFile);
const {makeCareerV011}=require('../ui/career-v011.js');
const d=structuredClone(LITE_DATA);P.apply(d);const officers=Object.fromEntries(d.people.map(p=>[p.id,p])),seats=d.appointments;
const ids=Object.keys(officers),scope=a=>a==='帝国'?'帝国':seats.provinces[a]?'州':seats.commanderies[a]?'郡':null,prov=a=>a?.split('/')[0],parent=a=>scope(a)==='州'?'帝国':scope(a)==='郡'?prov(a):null,realm=a=>'帝国';
const rel=P.makeRelationships({people:d.people,appointments:seats,realm,parent});
const career=makeCareerV011({seats,officers,relationships:rel,realm,parent,scope,prov,books:{},plans:{}});
const hist=[];for(const id of ids)for(let y=3;y<22;y+=3)hist.push({id:[y,id].join('|'),year:y,actor:id,area:officers[id].area,office:officers[id].office,score:50+(y+Number(id.slice(1)))%40,metrics:[{name:'测试实绩',value:60,weight:1,detail:'固定历史记录'.repeat(8)}],reviewers:[]});
career.load({version:3,lastYear:21,tenure:Object.fromEntries(ids.map(id=>[id,21])),records:hist,samples:[],legacyCredit:{},penalties:{}});
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0,16);
function bench(name,fn,n=3){fn();const ts=[];let res;for(let i=0;i<n;i++){const t=performance.now();res=fn();ts.push(performance.now()-t);}ts.sort((a,b)=>a-b);console.log(name,ts[Math.floor(ts.length/2)].toFixed(1)+'ms',digest(res));}
console.log('population',ids.length,'history',hist.length);
bench('profile roster',()=>ids.map(id=>career.profile(id)));
bench('power roster twice',()=>[...ids,...ids].map(id=>career.power(id)));
bench('favorite edges',()=>ids.flatMap(id=>ids.slice(0,12).map(b=>rel.favor(id,b))));
bench('candidate ranking',()=>ids.slice(0,12).map(id=>rel.rankCandidates(ids,id,'太守')));
