/* V0.24: historical flavour is presentation only. Office, accounting and save keys remain canonical. */
(function(root){
'use strict';
const places=Object.freeze({
 皇帝:'皇宫',中书令:'中书省',侍中:'门下省',门下侍中:'门下省',尚书令:'尚书省',
 吏部尚书:'吏部',户部尚书:'户部',礼部尚书:'礼部',兵部尚书:'兵部',刑部尚书:'刑部',工部尚书:'工部',
 州牧:'州牧府',州别驾:'别驾厅',别驾:'别驾厅',都督:'都督府',刺史:'刺史台',
 太守:'太守府',郡丞:'郡丞厅',都尉:'都尉府',关将:'关城守备',渡将:'渡口守备',渡尉:'渡口守备',
 未任:'候任在野'
});
const fiscalAliases=Object.freeze(Object.fromEntries(Object.entries(places)
 .filter(([office])=>office!=='未任').map(([office,place])=>[office+'署',place])));
function courtPlaceV024(office){return places[office]||String(office||'官署');}
function courtFiscalLabelV024(label){
 const value=String(label??'');
 for(const suffix of ['经费','俸粮','']){
  if(suffix&&!value.endsWith(suffix))continue;
  const key=suffix?value.slice(0,-suffix.length):value;
  if(Object.hasOwn(fiscalAliases,key))return fiscalAliases[key]+(suffix?suffix==='俸粮'?' · 俸粮':' · 经费':' · 岁给');
 }
 if(value.startsWith('要津俸 · '))return value.slice('要津俸 · '.length)+' · 守备俸给';
 return value;
}
function courtAreaPlaceV024(a,scope){
 if(a==='帝国'||a==='全国'||scope==='帝国'||scope==='中央')return '朝廷';
 const text=String(a||'');
 // Human-readable area names are supplied by the caller (not saved ids).
 if(scope==='州'||(!scope&&text.endsWith('州')))return text+(text.endsWith('州')?'府':'州府');
 if(scope==='郡'||(!scope&&text.endsWith('郡')))return text+(text.endsWith('郡')?'府':'郡府');
 return text||'地方治所';
}
root.courtPlaceV024=courtPlaceV024;root.courtFiscalLabelV024=courtFiscalLabelV024;root.courtAreaPlaceV024=courtAreaPlaceV024;
if(typeof module!=='undefined')module.exports={courtPlaceV024,courtFiscalLabelV024,courtAreaPlaceV024};
})(typeof globalThis==='undefined'?this:globalThis);
