/* V0.19 fictional character traits. Sparse starting personalities, twelve slots,
 * three levels per trait, and deterministic learning outcomes tied to identity/year.
 * These are game mechanics, not claims about the real historical namesakes. */
(function(root){
'use strict';
const paths=Object.freeze(['行政','军事','外交']),MAX_SLOTS=12,MAX_LEVEL=3;
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));const copy=x=>JSON.parse(JSON.stringify(x));
const people=()=>root.PEOPLE_V04||(typeof module!=='undefined'&&typeof require==='function'?require('./people-v04.js'):null);
const historical=()=>root.HISTORICAL_TRAITS_V020||(typeof module!=='undefined'&&typeof require==='function'?require('./historical-traits-v020.js').HISTORICAL_TRAITS_V020:null);
const historicalEntry=p=>{const row=historical()?.[p?.id];return row&&row.name===p.name?row:null;};
const stats=p=>people()?.stats(p)||Object.fromEntries(['军事','行政','野心','廉洁','悟性','外交'].map(k=>[k,Math.max(0,Math.round(Number.isFinite(+p?.stats?.[k])?+p.stats[k]:0))]));
function random(key){let h=2166136261;for(const ch of String(key)){h^=ch.codePointAt(0);h=Math.imul(h,16777619);}h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);h^=h>>>16;return (h>>>0)/4294967296;}
const identity=p=>String(p?.id??p?.name??'未辨识人物');
const axes=[
 ['loyalty','野心',true,['faithful','忠信','信','重诺守义',{loyalty:6}],['ambitious','徇私','私','更重私利与自己的前途',{loyalty:-6}]],
 ['integrity','廉洁',false,['upright','廉正','廉','不为金帛移节',{integrity:5}],['greedy','贪婪','财','易受财货诱惑',{integrity:-5}]],
 ['diligence','悟性',false,['diligent','勤勉','勤','乐于用心研习',{studyChance:8}],['idle','懈怠','逸','容易懈于研习',{studyChance:-8}]],
 ['temperament','军事',false,['bold','果敢','勇','行事勇决',{military:4,administration:-2}],['circumspect','谨慎','慎','重视周全与风险',{administration:4,military:-2}]],
 ['society','外交',false,['sociable','善交','和','善与旁人周旋',{diplomacy:5}],['reserved','孤介','竹','不善应酬',{diplomacy:-5}]],
 ['patience','行政',false,['patient','沉稳','山','处置政务沉着有序',{administration:3,diplomacy:1}],['impulsive','急躁','火','性急而欠周全',{administration:-3,military:2}]],
 ['thrift','廉洁',false,['frugal','俭朴','俭','节用守度',{integrity:3,administration:2}],['lavish','奢侈','锦','偏爱排场仪饰',{integrity:-3,diplomacy:2}]],
 ['temper','外交',false,['benevolent','宽厚','仁','社交中宽容仁厚',{diplomacy:3,loyalty:2}],['stern','严厉','严','重纪律而少宽容',{military:3,diplomacy:-2}]],
 ['curiosity','悟性',false,['curious','好学','书','欣然钻研新知',{studyChance:5,administration:1}],['rigid','守旧','古','习惯旧制、不轻改易',{studyChance:-5,loyalty:2}]],
 ['initiative','野心',true,['modest','谦抑','谦','愿意听取旁人意见',{diplomacy:2,loyalty:3}],['assertive','好胜','争','积极争取个人功名',{military:2,loyalty:-3}]]
];
const lessons={
 行政:[
 ['core','吏治初成','政','善理日常政务',{administration:3},'普通'],
 ['tax','理财有方','税','通晓钱粮与财政运转',{administration:3,integrity:1},'普通'],
 ['granary','仓廪筹谋','仓','擅长备荒及物资管理',{administration:2,integrity:2},'普通'],
 ['works','营造通识','工','熟悉工程组织与执行',{administration:4},'普通'],
 ['law','明刑慎法','律','秉法断事、严防私曲',{administration:2,integrity:3},'稀有'],
 ['audit','精察钱谷','察','善辨财务漏洞并核验文书',{integrity:4,administration:1},'稀有'],
 ['records','文案娴熟','牍','熟练整理案牍及上下文移',{administration:2,studyChance:2},'普通'],
 ['relief','抚民有术','民','擅长调和民政与地方关系',{administration:2,diplomacy:2},'普通'],
 ['policy','经世致用','策','善以全局取舍筹谋制度',{administration:4,diplomacy:1},'卓越'],
 ['govern','清勤能治','治','善兼顾勤政和清廉',{administration:3,integrity:3},'卓越']
 ],
 军事:[
 ['core','谙习兵略','兵','熟悉基本军政与指挥',{military:3},'普通'],
 ['drill','严整营伍','练','擅整训练与军纪',{military:4},'普通'],
 ['logistics','运筹辎重','辎','精于军需筹措及后勤',{military:2,administration:2},'普通'],
 ['discipline','肃军持正','纪','重军纪、严防侵饷',{military:2,integrity:3},'稀有'],
 ['fortification','坚城善守','垒','通晓守备工事与布防',{military:3,administration:1},'普通'],
 ['strategy','奇正相生','略','善统筹作战与军政计划',{military:4,studyChance:1},'卓越'],
 ['recon','知彼善察','侦','善观察局势、权衡风险',{military:2,studyChance:2},'普通'],
 ['command','临阵有序','令','擅长上下协调及执行号令',{military:3,loyalty:1},'稀有'],
 ['morale','得士之心','士','善安定军心及统合部属',{military:2,diplomacy:2},'稀有'],
 ['campaign','经略多方','师','兼顾指挥、筹措与部署',{military:4,administration:2},'卓越']
 ],
 外交:[
 ['core','善于辞令','言','熟悉交涉礼仪',{diplomacy:3},'普通'],
 ['negotiation','折冲有术','谈','擅长斟酌求同、化解争端',{diplomacy:4},'普通'],
 ['etiquette','通礼明仪','礼','善处理礼节与人际秩序',{diplomacy:2,loyalty:2},'普通'],
 ['mediation','善解嫌隙','解','擅长调停立场冲突',{diplomacy:3,administration:1},'普通'],
 ['networks','广结人望','望','善发现并维系有用关系',{diplomacy:4},'稀有'],
 ['counsel','嘉言善谏','谏','敢于进言又能体察人心',{diplomacy:2,integrity:2},'稀有'],
 ['debate','辨辞明理','辩','思路清楚、善于阐明己见',{diplomacy:3,studyChance:1},'普通'],
 ['coalition','合纵连横','纵','擅长团结不同立场之人',{diplomacy:4,administration:1},'卓越'],
 ['confidence','信义相交','诺','注重信任与承诺的建立',{diplomacy:2,loyalty:3},'稀有'],
 ['statescraft','纵横通达','衡','兼顾长远关系与政务大局',{diplomacy:4,administration:2},'卓越']
 ]
};
const catalog=Object.freeze(Object.fromEntries([
 ...axes.flatMap(([axis,stat,flip,a,b])=>[a,b].map(([id,name,icon,description,effects])=>[id,Object.freeze({id,name,icon,description,effects:Object.freeze(effects),category:'性格',rarity:'普通',axis,maxLevel:3})])),
 ...paths.flatMap(path=>lessons[path].map(([key,name,icon,description,effects,rarity])=>{const id='study:'+path+':'+key;return [id,Object.freeze({id,name,icon,description,effects:Object.freeze(effects),category:'研习',path,rarity,maxLevel:3})];}))
]));
const keys={administration:'行政',military:'军事',diplomacy:'外交',integrity:'廉洁',loyalty:'忠诚',studyChance:'年度研习概率'};
const zero=()=>({administration:0,military:0,diplomacy:0,integrity:0,loyalty:0,studyChance:0});
const validYear=n=>Number.isInteger(n)&&n>=0;
function validateCommon(d){
 if(!d||!validYear(d.lastYear)||!validYear(d.years)||!(d.path===null||paths.includes(d.path)))return false;
 if(d.path===null?(d.startedYear!==null||d.years!==0):(!validYear(d.startedYear)||d.years>Math.max(0,d.lastYear-d.startedYear+1)))return false;
 return Array.isArray(d.events)&&d.events.length<=48&&!d.events.some(e=>!e||!validYear(e.year)||e.year>d.lastYear||!paths.includes(e.path)||!Number.isInteger(e.gain)||e.gain<0||e.gain>2||!(e.trait===null||typeof e.trait==='string')||typeof e.message!=='string');
}
function validateDevelopment(d){
 if(!validateCommon(d))return false;
 if(d.version===1)return Array.isArray(d.personality)&&d.personality.length===5&&new Set(d.personality).size===5&&axes.slice(0,5).every(([,,,a,b])=>d.personality.filter(id=>id===a[0]||id===b[0]).length===1)&&!!d.acquired&&paths.every(k=>Number.isInteger(d.acquired[k])&&d.acquired[k]>=0&&d.acquired[k]<=3);
 if(![2,3].includes(d.version)||!Array.isArray(d.traits)||d.traits.length>MAX_SLOTS)return false;
 const ids=new Set(),groups=new Set();
 for(const t of d.traits){const def=t&&catalog[t.id];if(!def||!Number.isInteger(t.level)||t.level<1||t.level>MAX_LEVEL||ids.has(t.id)||def.axis&&groups.has(def.axis)||t.origin!==undefined&&!['history','start','study'].includes(t.origin))return false;ids.add(t.id);if(def.axis)groups.add(def.axis);}
 return true;
}
const seenState=new WeakMap(),cache=new WeakMap();
function initial(p){
 const entry=historicalEntry(p);
 if(entry)return entry.traits.filter(id=>catalog[id]).map(id=>({id,level:1,origin:'history'}));
 if(historical()?.[p?.id]||['历史人物','演义人物'].includes(p?.identity))return []; // renamed or unmatched historical identity: never guess.
 const s=stats(p),key=identity(p);
 // Fictional extras: sparse neutral tendencies, without guessing moral virtue/vice.
 const draw=random(key+'|starting-slots'),count=draw<.05?0:draw<.28?1:draw<.70?2:3;
 const permitted=new Set(['diligent','bold','circumspect','sociable','reserved','patient','stern','curious','modest','assertive','frugal']);
 const candidates=axes.flatMap(([axis,stat,flip,a,b])=>{
  const tendency=flip?100-s[stat]:s[stat],prob=clamp(.12+.76*tendency/100,.12,.88);
  const id=random(key+'|personality|'+axis)<prob?a[0]:b[0];
  return permitted.has(id)?[{id,weight:random(key+'|personality-order|'+axis)+Math.abs(tendency-50)/150}]:[];
 }).sort((a,b)=>b.weight-a.weight||a.id.localeCompare(b.id));
 return candidates.slice(0,count).map(({id})=>({id,level:1,origin:'start'}));
}
function migrate(p,d){
 const entry=historicalEntry(p),historicalIdentity=entry||historical()?.[p?.id]||['历史人物','演义人物'].includes(p?.identity);
 let earned=[],prior=[];
 if(d.version===1){
  for(const path of paths)if(d.acquired[path])earned.push({id:'study:'+path+':core',level:d.acquired[path],origin:'study'});
  const key=identity(p),count=1+Math.floor(random(key+'|legacy-slots')*3);
  prior=d.personality.slice().sort((a,b)=>random(key+'|legacy|'+b)-random(key+'|legacy|'+a)||a.localeCompare(b)).slice(0,count).map(id=>({id,level:1,origin:'start'}));
 }else{
  earned=d.traits.filter(t=>catalog[t.id]?.path||t.origin==='study').map(t=>({...t,origin:'study'}));
  prior=d.traits.filter(t=>!earned.some(e=>e.id===t.id)).map(t=>({...t,origin:'start'}));
 }
 const starters=historicalIdentity?initial(p):prior;
 const traits=earned.slice();for(const t of starters)if(traits.length<MAX_SLOTS&&!traits.some(x=>x.id===t.id||catalog[x.id].axis&&catalog[x.id].axis===catalog[t.id].axis))traits.push(t);
 // Display the new starting traits first when migrating, while keeping all earned levels.
 if(historicalIdentity)traits.sort((a,b)=>(a.origin==='history'?0:1)-(b.origin==='history'?0:1));
 return {version:3,traits,path:d.path,startedYear:d.startedYear,lastYear:d.lastYear,years:d.years,events:copy(d.events)};
}
function ensure(p){
 if(!p||typeof p!=='object')return null;
 const d=p.development;
 if(d&&d.version===3&&seenState.get(p)===d)return d;
 if(d&&validateDevelopment(d)){
  if(d.version!==3)p.development=migrate(p,d);
 }else p.development={version:3,traits:initial(p),path:null,startedYear:null,lastYear:0,years:0,events:[]};
 seenState.set(p,p.development);cache.delete(p);return p.development;
}
function derived(p){
 const d=ensure(p);if(!d)return {lookup:new Map(),rows:[],modifiers:zero(),acquired:Object.fromEntries(paths.map(x=>[x,0]))};
 const old=cache.get(p);
 // At most twelve cheap ID/level comparisons; no JSON/validator/list allocation on cache hits.
 if(old&&old.state===d&&old.rows.length===d.traits.length&&old.rows.every((x,i)=>x.id===d.traits[i]?.id&&x.level===d.traits[i]?.level&&x.origin===(d.traits[i]?.origin??(catalog[x.id]?.path?'study':'start'))))return old;
 const rows=[],lookup=new Map(),mods=zero(),acquired=Object.fromEntries(paths.map(x=>[x,0]));
 for(const t of d.traits){const def=catalog[t.id];if(!def||!Number.isInteger(t.level)||t.level<1||t.level>3)continue;
  const row={id:t.id,level:t.level,origin:t.origin??(def.path?'study':'start'),definition:def};rows.push(row);lookup.set(t.id,row);if(def.path)acquired[def.path]+=Math.max(0,t.level-(row.origin==='history'?1:0));
  for(const [key,n] of Object.entries(def.effects))mods[key]+=n*t.level;
 }
 const result={state:d,rows,lookup,modifiers:Object.freeze(mods),acquired:Object.freeze(acquired)};cache.set(p,result);return result;
}
const aliases={'逐势':'ambitious','贪求':'greedy','吏治通达':'study:行政:core','经世之才':'study:行政:core','熟谙兵法':'study:军事:core','兵略大成':'study:军事:core','通晓纵横':'study:外交:core','纵横之才':'study:外交:core'};
function has(p,name){
 let id=aliases[name]||name;
 if(/^study:(行政|军事|外交):[123]$/.test(id)){const [,path,level]=id.split(':');return (derived(p).lookup.get('study:'+path+':core')?.level||0)>=+level;}
 const d=derived(p);return d.lookup.has(id)||d.rows.some(t=>t.definition.name===name);
}
function modifiers(p){return derived(p).modifiers;}
function chances(p,school=0){const s=stats(p),mod=modifiers(p);school=Number.isFinite(school)?Math.max(0,school):0;
 return {annualChance:clamp(Math.round(15+.65*s.悟性+mod.studyChance+school),5,90),traitChance:clamp(Math.round(10+.45*s.悟性+(mod.studyChance+school)*.5),5,65),bonusChance:clamp(Math.round(.15*s.悟性),0,100)};
}
function options(p,path){
 const d=ensure(p),found=derived(p).lookup;const valid=paths.includes(path);
 const upgrades=valid?d.traits.filter(t=>catalog[t.id]?.path===path&&t.level<MAX_LEVEL):[];
 const fresh=valid&&d.traits.length<MAX_SLOTS?lessons[path].map(([key])=>'study:'+path+':'+key).filter(id=>!found.has(id)):[];
 return {upgrades,fresh};
}
function details(t){const def=t.definition,level=t.level,effects=Object.fromEntries(Object.entries(def.effects).map(([k,n])=>[k,n*level]));
 const description=def.description+'；当前'+level+'阶：'+Object.entries(effects).map(([key,n])=>keys[key]+' '+(n>=0?'+':'')+n+(key==='studyChance'?' 个百分点':'')).join('，')+'。';
 return {id:t.id,name:def.name,level,maxLevel:MAX_LEVEL,description,category:def.category,path:def.path,icon:def.icon,rarity:def.rarity,effects,origin:t.origin};
}
function profile(p,school=0){const d=ensure(p);if(!d)return null;const der=derived(p),v=options(p,d.path);
 const historicalBasis=historicalEntry(p);return {historicalBasis:historicalBasis?{basis:historicalBasis.basis,note:historicalBasis.note,source:historicalBasis.source}:null,traits:der.rows.map(details),slotsUsed:d.traits.length,slotsMax:MAX_SLOTS,path:d.path,years:d.years,events:copy(d.events),next:{...chances(p,school),nextTraitInYears:d.path?3-d.years%3:null,eligibleNew:v.fresh.length,eligibleUpgrade:v.upgrades.length,canGainTrait:!!(v.fresh.length||v.upgrades.length)},acquired:{...der.acquired},modifiers:{...der.modifiers}};
}
function select(p,path,year){
 const d=ensure(p);if(!d||!(path===null||paths.includes(path))||!Number.isInteger(year)||year<1||year<d.lastYear)return {ok:false,message:'请选择当前年度的行政、军事、外交之一，或停止研习'};
 if(d.path===path)return {ok:true,message:path?'继续研习'+path:'当前未研习'};
 d.path=path;d.startedYear=path===null?null:year;d.years=0;
 return {ok:true,message:path?'已开始'+path+'研习':'已停止研习'};
}
function pickFresh(ids,key){const weight=id=>catalog[id].rarity==='卓越'?1:catalog[id].rarity==='稀有'?2:4;let ticket=random(key)*ids.reduce((n,id)=>n+weight(id),0);for(const id of ids){ticket-=weight(id);if(ticket<0)return id;}return ids[ids.length-1];}
function annual(p,year,school=0){
 const d=ensure(p);
 if(!d||!Number.isInteger(year)||year<=d.lastYear||year<1)return {ok:false,gain:0,trait:null,path:d?.path??null,year,message:'该年已结算或年度无效'};
 const previous=d.lastYear;d.lastYear=year;const path=d.path;
 if(!path||year<d.startedYear)return {ok:true,gain:0,trait:null,path,year,message:'本年未研习'};
 if(previous>0&&year>previous+1){d.years=0;d.startedYear=year;}
 d.years++;
 const chance=chances(p,school),s=stats(p),key=identity(p)+'|'+year+'|'+path+'|';
 let gain=0,trait=null,action=null,note='';
 if(random(key+'ability')*100<chance.annualChance){
  const amount=1+(random(key+'bonus')*100<chance.bonusChance?1:0);
  gain=Math.max(0,Math.min(Number.MAX_SAFE_INTEGER-s[path],amount));
  if(gain>0){const api=people();if(api?.normalize)api.normalize(p);else p.stats=s;p.stats[path]+=gain;if(api?.normalize)api.normalize(p);}
 }
 if(d.years%3===0){const v=options(p,path);
  if(!v.fresh.length&&!v.upgrades.length)note='；本轮无可学习或升级的'+path+'特质'+(d.traits.length>=MAX_SLOTS?'（十二槽已满，只可升级已有同系特质）':'');
  else if(random(key+'trait')*100<chance.traitChance){
   if(v.upgrades.length&&(!v.fresh.length||random(key+'upgrade-kind')<.42)){
    const t=v.upgrades[Math.floor(random(key+'upgrade-pick')*v.upgrades.length)];t.level++;trait=catalog[t.id].name;action='upgrade';note='；'+trait+'升至'+t.level+'阶';
   }else{const id=pickFresh(v.fresh,key+'new-pick');d.traits.push({id,level:1,origin:'study'});trait=catalog[id].name;action='new';note='；获得'+trait+'（一阶）';}
   cache.delete(p);
  }else note='；本轮未获新特质或升级';
 }
 const message=path+'研习：'+(gain?('能力 +'+gain):'本年未获能力提升')+note;
 const event={year,path,gain,trait,action,message};d.events.push(event);if(d.events.length>48)d.events.shift();
 return {ok:true,...event};
}
const TRAITS_V018={paths,catalog,ensure,has,profile,select,annual,modifiers,validateDevelopment};
root.TRAITS_V018=TRAITS_V018;if(typeof module!=='undefined')module.exports={TRAITS_V018};
})(typeof globalThis==='undefined'?this:globalThis);