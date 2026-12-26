/* V0.18 simulation-only personalities and one selected course of study.
 * Every lottery uses immutable identity, year and subject; reloads cannot reroll.
 * Traits model fictional game characters, not claims about historical people. */
(function(root){
'use strict';
const paths=Object.freeze(['行政','军事','外交']);
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));const copy=x=>JSON.parse(JSON.stringify(x));
const people=()=>root.PEOPLE_V04||(typeof module!=='undefined'&&typeof require==='function'?require('./people-v04.js'):null);
const stats=p=>people()?.stats(p)||Object.fromEntries(['军事','行政','野心','廉洁','悟性','外交'].map(k=>[k,clamp(Number(p?.stats?.[k])||0,0,100)]));
function random(key){let h=2166136261;for(const ch of String(key)){h^=ch.codePointAt(0);h=Math.imul(h,16777619);}h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);h^=h>>>16;return (h>>>0)/4294967296;}
const identity=p=>String(p?.id??p?.name??'未辨识人物');
const axis=[
 {id:'loyalty',stat:'野心',flip:true,a:{id:'faithful',name:'忠信',description:'较重承诺，对上级忠诚 +6。',effects:{loyalty:6}},b:{id:'ambitious',name:'徇私',description:'更重私利及自身进取，对上级忠诚 −6。',effects:{loyalty:-6}}},
 {id:'integrity',stat:'廉洁',a:{id:'upright',name:'廉正',description:'处事清正，廉洁有效值 +5。',effects:{integrity:5}},b:{id:'greedy',name:'贪婪',description:'容易受利益诱惑，廉洁有效值 −5。',effects:{integrity:-5}}},
 {id:'diligence',stat:'悟性',a:{id:'diligent',name:'勤勉',description:'乐于研习，年度学习概率 +8 个百分点。',effects:{studyChance:8}},b:{id:'idle',name:'懈怠',description:'研习心力不足，年度学习概率 −8 个百分点。',effects:{studyChance:-8}}},
 {id:'temperament',stat:'军事',a:{id:'bold',name:'果敢',description:'行事勇决，军事有效值 +4、行政有效值 −2。',effects:{military:4,administration:-2}},b:{id:'circumspect',name:'谨慎',description:'重视周全，行政有效值 +4、军事有效值 −2。',effects:{administration:4,military:-2}}},
 {id:'society',stat:'外交',a:{id:'sociable',name:'善交',description:'善于与人周旋，外交有效值 +5。',effects:{diplomacy:5}},b:{id:'reserved',name:'孤介',description:'不善应酬，外交有效值 −5。',effects:{diplomacy:-5}}}
];
const lessons={
 行政:{key:'administration',names:['吏治初成','吏治通达','经世之才']},
 军事:{key:'military',names:['谙习兵略','熟谙兵法','兵略大成']},
 外交:{key:'diplomacy',names:['善于辞令','通晓纵横','纵横之才']}
};
const personalityCatalog=Object.fromEntries(axis.flatMap(x=>[x.a,x.b].map(t=>[t.id,{...t,category:'性格',axis:x.id}])));
const acquiredCatalog=Object.fromEntries(paths.flatMap(path=>lessons[path].names.map((name,i)=>{const level=i+1,id='study:'+path+':'+level;return [id,{id,name,level,category:'研习',description:path+'研习特质 '+level+' 阶，'+path+'有效值 +'+(3*level)+'。',effects:{[lessons[path].key]:3*level}}];})));
const catalog=Object.freeze({...personalityCatalog,...acquiredCatalog});
const validYear=n=>Number.isInteger(n)&&n>=0;
function validateDevelopment(d){
 if(!d||d.version!==1||!Array.isArray(d.personality)||d.personality.length!==axis.length||new Set(d.personality).size!==axis.length||!axis.every(x=>d.personality.filter(id=>id===x.a.id||id===x.b.id).length===1))return false;
 if(!d.acquired||!paths.every(k=>Number.isInteger(d.acquired[k])&&d.acquired[k]>=0&&d.acquired[k]<=3)||!validYear(d.lastYear)||!validYear(d.years)||!(d.path===null||paths.includes(d.path)))return false;
 if(d.path===null?(d.startedYear!==null||d.years!==0):(!validYear(d.startedYear)||d.years>Math.max(0,d.lastYear-d.startedYear+1)))return false;
 if(!Array.isArray(d.events)||d.events.length>48||d.events.some(e=>!e||!validYear(e.year)||e.year>d.lastYear||!paths.includes(e.path)||!Number.isInteger(e.gain)||e.gain<0||e.gain>2||!(e.trait===null||typeof e.trait==='string')||typeof e.message!=='string'))return false;
 return true;
}
function ensure(p){
 if(!p||typeof p!=='object')return null;
 if(validateDevelopment(p.development))return p.development;
 const s=stats(p),personality=axis.map(x=>{
   const tendency=x.flip?100-s[x.stat]:s[x.stat];
   const probability=clamp(.15+.7*tendency/100,.15,.85);
   return random(identity(p)+'|personality|'+x.id)<probability?x.a.id:x.b.id;
 });
 p.development={version:1,personality,acquired:Object.fromEntries(paths.map(path=>[path,0])),path:null,startedYear:null,lastYear:0,years:0,events:[]};
 return p.development;
}
function list(p){const d=ensure(p);if(!d)return [];
 return [...d.personality.map(id=>catalog[id]),...paths.filter(path=>d.acquired[path]>0).map(path=>catalog['study:'+path+':'+d.acquired[path]])];
}
function has(p,name){const alias={'逐势':'ambitious','贪求':'greedy'};return list(p).some(t=>t.id===(alias[name]||name)||t.name===name);}
function modifiers(p){
 const out={administration:0,military:0,diplomacy:0,integrity:0,loyalty:0,studyChance:0};
 for(const t of list(p))for(const [key,n] of Object.entries(t.effects))out[key]+=n;
 return out;
}
function chances(p){const s=stats(p),mod=modifiers(p);
 return {annualChance:clamp(Math.round(15+.65*s.悟性+mod.studyChance),5,90),traitChance:clamp(Math.round(10+.45*s.悟性+mod.studyChance*.5),5,65),bonusChance:Math.round(.15*s.悟性)};
}
function profile(p){const d=ensure(p);
 if(!d)return null;
 return {traits:list(p).map(({effects,axis,...t})=>copy(t)),path:d.path,years:d.years,events:copy(d.events),next:{...chances(p),nextTraitInYears:d.path?3-d.years%3:null},acquired:copy(d.acquired),modifiers:modifiers(p)};
}
function select(p,path,year){
 const d=ensure(p);if(!d||!(path===null||paths.includes(path))||!Number.isInteger(year)||year<1||year<d.lastYear)return {ok:false,message:'请选择当前年度的行政、军事、外交之一，或停止研习'};
 if(d.path===path)return {ok:true,message:path?'继续研习'+path:'当前未研习'};
 d.path=path;d.startedYear=path===null?null:year;d.years=0;
 return {ok:true,message:path?'已开始'+path+'研习':'已停止研习'};
}
function annual(p,year){
 const d=ensure(p);
 if(!d||!Number.isInteger(year)||year<=d.lastYear||year<1)return {ok:false,gain:0,trait:null,path:d?.path??null,year,message:'该年已结算或年度无效'};
 const previous=d.lastYear;d.lastYear=year;
 const path=d.path;
 if(!path||year<d.startedYear)return {ok:true,gain:0,trait:null,path,year,message:'本年未研习'};
 if(previous>0&&year>previous+1){d.years=0;d.startedYear=year;}
 d.years++;
 const chance=chances(p),s=stats(p);
 let gain=0,trait=null;
 if(random(identity(p)+'|'+year+'|'+path+'|ability')*100<chance.annualChance){
  const amount=1+(random(identity(p)+'|'+year+'|'+path+'|bonus')*100<chance.bonusChance?1:0);
  gain=Math.min(100-s[path],amount);
  if(gain>0){const api=people();if(api?.normalize)api.normalize(p);else p.stats=s;p.stats[path]+=gain;if(api?.normalize)api.normalize(p);}
 }
 if(d.years%3===0&&d.acquired[path]<3&&random(identity(p)+'|'+year+'|'+path+'|trait')*100<chance.traitChance){
  d.acquired[path]++;trait=lessons[path].names[d.acquired[path]-1];
 }
 const message=path+'研习：'+(gain?('能力 +'+gain):'本年未获能力提升')+(trait?'；获得'+trait:'')+(d.years%3===0&&!trait?'；本轮未获新研习特质':'');
 const event={year,path,gain,trait,message};d.events.push(event);if(d.events.length>48)d.events.shift();
 return {ok:true,...event};
}
const TRAITS_V018={paths,catalog,ensure,has,profile,select,annual,modifiers,validateDevelopment};
root.TRAITS_V018=TRAITS_V018;if(typeof module!=='undefined')module.exports={TRAITS_V018};
})(typeof globalThis==='undefined'?this:globalThis);