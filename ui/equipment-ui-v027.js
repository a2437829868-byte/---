/* V0.27 · The equipment engine owns stock, ownership, crafting, payment and military effects. */
const r27E=value=>esc(String(value??''));
const r27N=value=>value!=null&&Number.isFinite(Number(value))?Number(value).toLocaleString('zh-CN',{maximumFractionDigits:2}):'—';
const r27Model=()=>typeof EQUIPMENT_V027!=='undefined'?EQUIPMENT_V027:null;
const r27Quality=id=>r27Model()?.qualities?.find(v=>v.id===id)||{id,name:id||'凡品',multiplier:1};
const r27Template=id=>r27Model()?.catalog?.[id]||{};
const r27QualityText=id=>r27Quality(id).name;
const r27Area=a=>a==='帝国'?'长安朝廷':typeof nameOf==='function'?nameOf(a):a;
const r27ItemName=x=>x?.name||r27Template(x?.templateId).name||x?.templateId||'装备';
const r27IconFamily=(item={})=>{
 const id=String(item.templateId||item.id||item.icon||'')+' '+String(item.icon||'')+' '+String(item.name||'');
 if(/mount|harness|horse|骑|坐骑|马具|马/.test(id))return 'mount';
 if(/bow|弓|弩/.test(id))return 'bow';
 if(/armor|甲|胄/.test(id))return 'armor';
 if(/book|策|书|卷/.test(id))return 'book';
 if(/seal|绶|印/.test(id))return 'seal';
 if(/jade|玉|佩饰/.test(id))return 'jade';
 if(/spear|blades|长兵|枪|矛/.test(id))return 'spear';
 return 'sword';
};
function r27EquipmentIcon(item){
 // Readable silhouettes and restrained enamel colors distinguish famous named items at 32px.
 const special=String(item?.name||''),quality=item?.quality||'common';
 const named={
  '青龙偃月刀':'<path d="M15 28L20 9" stroke="#9c7945" stroke-width="3"/><path d="M19 11C13 2 25 0 30 4C23 4 30 12 18 17Z" fill="#89aaa0" stroke="#4d7469" stroke-width="1.2"/><path d="M20 11q-3-5 3-6m-4 8 3 2" stroke="#e9d89c" stroke-width="1.4" fill="none"/><path d="M15 16l6 2" stroke="#bd9857" stroke-width="2"/>',
  '方天画戟':'<path d="M15 29V5" stroke="#826044" stroke-width="3"/><path d="M15 2l3 6-3 5-3-5z" fill="#c5ddd5"/><path d="M17 9q12-5 10 7-3-4-10-1M13 10Q5 5 5 17q3-4 8-3" stroke="#e0c78b" stroke-width="2.1" fill="#aebeb9"/><path d="M10 17h10" stroke="#bb8f4c" stroke-width="2"/>',
  '丈八蛇矛':'<path d="M5 29L17 13" stroke="#89663c" stroke-width="3"/><path d="M17 15l-2-5 7-1-2-4 8-3-1 7-4 3 1 5z" fill="#91b7b4" stroke="#466f69"/><path d="M12 18l5 3" stroke="#d5aa60" stroke-width="2"/>',
  '倚天剑':'<path d="M16 2l4 5-3 15-3-1-2-14z" fill="#dce3d6" stroke="#c5a766" stroke-width="1.2"/><path d="M7 21h18l-2 4H9z" fill="#bd9748"/><path d="M16 24v5" stroke="#584268" stroke-width="4"/><circle cx="16" cy="28" r="2" fill="#c4ab70"/><path d="M16 5v13" stroke="#fff4cb"/>',
  '青釭剑':'<path d="M27 3L17 23 12 20 22 4z" fill="#94bac5" stroke="#476772" stroke-width="1.2"/><path d="M24 6l-9 15" stroke="#e6f5e9" stroke-width="1.4"/><path d="M8 18l11 7-2 3-11-7z" fill="#789a97"/><path d="M11 23l-5 6" stroke="#36645d" stroke-width="4"/>',
  '双股剑':'<path d="M5 3l15 17-4 4L2 7zM27 3L12 20l4 4L30 7z" fill="#c9d9ca" stroke="#a98b5c"/><path d="M9 19l7 7m7-7-7 7" stroke="#d4af6f" stroke-width="3"/><path d="M10 25l-4 5m16-5 4 5" stroke="#8b714c" stroke-width="3"/>',
  '赤兔':'<path fill="#a85f42" stroke="#6e4232" stroke-width="1.2" d="M8 27l3-11 2-8 5 2 5-7 1 7 6 10-5 5-5-4-4 7z"/><path d="M13 10l-4 8 3 1M17 13l6 6" stroke="#7e462f" fill="none" stroke-width="2.2"/><circle cx="23" cy="15" r="1.5" fill="#31382c"/><path d="M15 22l10 3" stroke="#e1bd79" stroke-width="2"/>',
  '的卢':'<path fill="#eee0b9" stroke="#978568" stroke-width="1.2" d="M7 27l3-11 5-7 2-6 5 7 6 8-2 6-6-1-4 5z"/><path d="M15 8q4 2 3 11L11 28H7L10 15z" fill="#5e6255"/><path d="M23 15l-1 5" stroke="#9b815b" stroke-width="2"/><circle cx="23" cy="14" r="1.6" fill="#343425"/><path d="M15 24l7 3" stroke="#9c7448" stroke-width="2"/>',
  '公明大斧':'<path d="M7 28L21 7" stroke="#926643" stroke-width="3"/><path d="M18 6L30 3 28 17 17 13Z" fill="#aebdb3" stroke="#62766e"/><path d="M15 15l5 3" stroke="#cba969" stroke-width="2"/>',
  '祝融飞刀':'<path d="M25 3L15 22 8 17 16 9z" fill="#b2c6bd" stroke="#9d834f"/><path d="M12 20L6 27" stroke="#a35e45" stroke-width="4"/><path d="M10 17l7 6" stroke="#ca9a53" stroke-width="2"/>',
  '周郎古琴':'<path d="M5 4l20 3 2 21-21-3z" fill="#9a7042" stroke="#714e33"/><path d="M9 6l1 18m3-17 1 18m3-17 1 18m3-17 1 18" stroke="#eedaa4" stroke-width="1"/><path d="M7 10l18 3M7 23l19 3" stroke="#b88a4d" stroke-width="2"/>'
 };
 const art={
  sword:'<path fill="#d6e0d7" d="M22 3l-1 7-10 11-4-4L17 6z"/><path fill="#9b763c" d="M4 16l4 3 3-3 3 3-3 3 2 2-2 2-2-2-5 5-3-3 5-5-3-3z"/><path fill="none" stroke="#f9f1d2" d="M21 5L9 19"/>',
  spear:'<path d="M20 2l2 8-4 3-3-2 1-5z" fill="#adbfba"/><path d="M17 11L4 29" stroke="#926434" stroke-width="3"/><path d="M13 14l5 3m-7-1 5 3" stroke="#b69b5d" stroke-width="1.6"/>',
  bow:'<path d="M7 3Q30 16 7 29L13 16z" fill="#b58b4c" stroke="#76562d"/><path d="M7 3L13 16 7 29" fill="none" stroke="#f3e2b3" stroke-width="1.3"/><path d="M2 16h25m-4-4 4 4-4 4" stroke="#a2b6b0" stroke-width="2" fill="none"/>',
  armor:'<path fill="#8f9f97" d="M11 4l5 4 5-4 7 7-4 5-3-2 2 14H9l2-14-3 2-4-5z"/><path d="M10 14h12M10 19h12M10 24h12M16 8v19" stroke="#d9c89b" fill="none"/><path fill="#9b763c" d="M7 10l4 3-2 4-4-3zm18 0-4 3 2 4 4-3z"/>',
  mount:'<path fill="#a8844f" d="M22 3l-3 6 7 4 2 8-4 3-6-4-4 8H4l3-9 6-5 1-5 4-2z"/><path d="M18 10l-4 4 7 7M6 21l10 5" fill="none" stroke="#725333" stroke-width="1.4"/><circle cx="22.2" cy="13" r="1.3" fill="#1e3d36"/>',
  book:'<path fill="#9c7141" d="M3 5h12l2 3 3-3h9v22H19l-3 2-3-2H3z"/><path fill="#e5d4a2" d="M6 7h8l2 3 3-3h7v17h-8l-2 2-2-2H6z"/><path d="M8 11h5m-5 4h5m-5 4h5m7-8h4m-4 4h4m-4 4h4" stroke="#98773f" fill="none"/><path d="M16 10v16" stroke="#b18e55"/>',
  seal:'<path fill="#a5bcb4" d="M11 6q5-6 10 0l2 10 3 2v9H6v-9l3-2z"/><path fill="#a05a42" d="M6 23h20v5H6z"/><path d="M12 8l4 2 4-2m-7 8h6" fill="none" stroke="#d9d7b8" stroke-width="2"/>',
  jade:'<circle cx="16" cy="15" r="11" fill="#9cb99e" stroke="#527663" stroke-width="1.3"/><circle cx="16" cy="15" r="4.6" fill="#f7efda" stroke="#56806a"/><path d="M16 3v7m0 9v7m-12-11h7m10 0h7" stroke="#def0ce" stroke-width="1.4"/><path d="M15 25l-3 5m5-5 3 5" stroke="#a7853d" stroke-width="2.5"/>'
 };
 const variant={
  army_shields:'<path d="M16 2Q22 5 28 5v9Q27 24 16 30 5 24 4 14V5Q10 5 16 2Z" fill="#9b763c" stroke="#735333" stroke-width="1.2"/><path d="M16 5Q21 8 25 8v6q-1 8-9 13Q8 22 7 14V8q5-1 9-3Z" fill="#8f9f97" stroke="#e4cc8c"/><path d="M16 10l5 6-5 7-5-7z" fill="#d6e0d7" stroke="#735333"/><circle cx="16" cy="16" r="1.8" fill="#f8edc7"/>',
  army_crossbows:'<path d="M4 5q12 9 24 0l-3 7-9 5-9-5z" fill="#9b763c" stroke="#735333" stroke-width="1.1"/><path d="M5 7q11 10 22 0" fill="none" stroke="#e7d9a8" stroke-width="1.2"/><path d="M16 6l3 9-1 11-2 3-2-3-1-11z" fill="#adbfba" stroke="#607a72" stroke-width="1.2"/><path d="M7 23l3-4m15 4-3-4" fill="none" stroke="#9b763c" stroke-width="2.2" stroke-linecap="round"/><circle cx="16" cy="16" r="2.3" fill="#d9c79b"/>',
  army_chariots:'<path d="M6 15V8l2-3h16l2 3v7z" fill="#9b763c" stroke="#735333" stroke-width="1"/><path d="M7 7h18l-1 3H8zM9 12h14v4H9z" fill="#d6e0d7"/><circle cx="16" cy="20" r="11" fill="#8f9f97" stroke="#6c5a3b" stroke-width="1.2"/><circle cx="16" cy="20" r="8.2" fill="#e7d7af" stroke="#9b763c" stroke-width="1.2"/><path d="M16 12v16M8 20h16m-14-6 12 12m0-12-12 12" fill="none" stroke="#9b763c" stroke-width="1.8"/><circle cx="16" cy="20" r="3" fill="#adbfba" stroke="#735333"/>',
  army_imperial:'<path d="M16 4C10 5 8 9 8 14v7l-3 6 6 2 5-4 5 4 6-2-3-6v-7c0-5-2-9-8-10z" fill="#8f9f97" stroke="#735333" stroke-width="1.3"/><path d="M8 17h16l-2 6-6 3-6-3z" fill="#9b763c" stroke="#d9c79b"/><path d="M12 7q2-5 10-5-3 5-7 7m0-3q4 1 8-1" stroke="#e7d29c" stroke-width="1.4" fill="#a65e49" stroke-linecap="round"/><path d="M9 15h14M16 8v7" stroke="#d6e0d7" stroke-width="1.7"/><path d="M16 18l2 3-2 3-2-3z" fill="#f7e6ba"/>',
  army_bows:'<path d="M4 3Q23 11 4 19L9 11zM10 12Q31 20 10 29L15 21z" fill="#b58b4c" stroke="#76562d"/><path d="M4 3l5 8-5 8M10 12l5 9-5 8" stroke="#f3e2b3" stroke-width="1.3" fill="none"/><path d="M2 11h17M11 21h18" stroke="#a2b6b0" stroke-width="1.9"/>',
  army_armor:'<path d="M7 4l4 3 4-3 5 6-3 4-2-1 1 12H5l1-12-2 1-3-4zM20 9l4 3 4-3 4 6-3 4-1-1 1 11H17l1-11-1 1-3-4z" fill="#8f9f97" stroke="#9b763c" stroke-width=".8"/><path d="M5 15h11m-11 5h10M18 20h11m-11 5h10" stroke="#dbc796" stroke-width="1.3"/>',
  army_blades:'<path d="M4 28L17 6M11 29L24 7M18 29L31 7" stroke="#987844" stroke-width="2.3"/><path d="M15 7l2-6 3 2-3 7zM22 8l2-6 3 2-3 7zM29 8l1-6 2 3-1 6z" fill="#adbfba"/><path d="M3 24l17 4" stroke="#a98950" stroke-width="3"/>',
  army_elite:'<path d="M3 27L18 5M13 29L28 7" stroke="#987844" stroke-width="3"/><path d="M15 5l4-4 4 1-2 8zM25 7l4-4 3 2-2 7z" fill="#adbfba" stroke="#b99e57" stroke-width="1.2"/><path d="M7 16l12 5M5 19l12 5" stroke="#9b763c" stroke-width="2"/><path d="M15 10l4 2 5-3-2 7z" fill="#b58b4c"/>',
  army_fine_armor:'<path d="M10 3l6 5 6-5 8 11-6 4-3-2 2 13H9l2-13-3 2-6-4z" fill="#8f9f97" stroke="#9b763c" stroke-width="1.3"/><path d="M9 15h14M10 20h12M11 25h10M16 9v18" stroke="#d7c090" fill="none" stroke-width="1.5"/><path d="M4 12l5-3 5 4-4 6zm24 0-5-3-5 4 4 6z" fill="#9b763c"/>',
  army_harness:'<path d="M4 4q12 10 24 0M4 4l7 25M28 4l-7 25" fill="none" stroke="#a8844f" stroke-width="4"/><path d="M8 17h16M5 9h22" fill="none" stroke="#d6c39b" stroke-width="3"/><circle cx="16" cy="17" r="4" fill="#9b763c" stroke="#e5d5ad" stroke-width="2"/>',
  army_fine_harness:'<path d="M3 4q13 12 26 0M3 4l7 25M29 4l-7 25" fill="none" stroke="#a8844f" stroke-width="4"/><path d="M8 14h16M6 8h20M9 22h14" stroke="#d6c39b" stroke-width="3"/><path d="M16 9l5 7-5 6-5-6z" fill="#9b763c" stroke="#f4e4af" stroke-width="1.2"/><circle cx="16" cy="16" r="2" fill="#eee1b9"/>',
  p_ceremonial_sword:'<path d="M16 2l5 5-3 15h-4L11 7z" fill="#d6e0d7" stroke="#9b763c"/><path d="M7 21q9-5 18 0l-3 4H10z" fill="#9b763c"/><path d="M16 25v5" stroke="#426f62" stroke-width="4"/><path d="M15 4q-3 5 2 8t-2 7" stroke="#bd9751" fill="none" stroke-width="1.5"/>',
  p_mingguang:'<path d="M11 4l5 4 5-4 8 8-6 5-1 11H10L9 17l-6-5z" fill="#8f9f97" stroke="#9b763c"/><circle cx="12" cy="15" r="4.3" fill="#9b763c" stroke="#f2ddb0"/><circle cx="20" cy="15" r="4.3" fill="#9b763c" stroke="#f2ddb0"/><path d="M11 22h10M11 26h10" stroke="#d7c69a" stroke-width="1.2"/>',
  p_fine_mount:'<path fill="#a8844f" d="M6 28l4-12 5-7 1-5 5 5 6 8-2 7-6-2-4 6z"/><path d="M9 20h12l-5 8H6z" fill="#9b763c" stroke="#f5deb0"/><path d="M15 14l9 7" stroke="#f5deb0" stroke-width="2"/><circle cx="22" cy="15" r="1.3" fill="#293b30"/>',
  p_scroll:'<rect x="7" y="4" width="18" height="24" rx="3" fill="#d6e0d7" stroke="#9b763c"/><path d="M4 4h24M4 28h24" stroke="#9c7141" stroke-width="3"/><path d="M11 9h10m-10 4h10m-10 4h10m-10 4h10" stroke="#9b763c"/><path d="M16 4v24" stroke="#bca35c" stroke-width="1"/>',
  p_ritual_jade:'<path d="M16 2l10 5 4 10-6 10-8 3-10-5-4-10 6-10z" fill="#9cb99e" stroke="#7b9d82" stroke-width="1.5"/><circle cx="16" cy="16" r="6" fill="#f5e9d0" stroke="#709581" stroke-width="1.5"/><path d="M16 4v5m12 7h-5m-7 12v-5M4 16h5M8 8l4 4m12 12-4-4" stroke="#e7e7bf" stroke-width="1.5"/>'
 };
 let shape=named[special]||variant[item?.templateId||item?.id]||art[r27IconFamily(item)];
 // Metallurgy is represented solely by stylized game-icon color, not construction.
 const colors={common:['#a1aaa0','#997442','#b8b08c'],fine:['#b9dccc','#ae8848','#d9d4a0'],rare:['#94d5ca','#c3a35b','#d5ecbf'],legend:['#f3db91','#b6813d','#fff1b7']}[quality]||['#a1aaa0','#997442','#b8b08c'];
 if(!named[special])shape=shape.replace(/#d6e0d7|#adbfba|#8f9f97|#a2b6b0|#a5bcb4/g,colors[0]).replace(/#9b763c|#926434|#b58b4c|#9c7141|#9cb99e|#a8844f/g,colors[1]);
 const mark=quality==='legend'?'<path d="M27 1l1.7 3.3L32 6l-3.3 1.7L27 11l-1.7-3.3L22 6l3.3-1.7z" fill="'+colors[2]+'" stroke="#a6823a" stroke-width=".6"/>':quality==='rare'?'<path d="M28 2l3 3-3 3-3-3z" fill="#7bc6b3"/>':quality==='fine'?'<circle cx="28" cy="4" r="2.2" fill="#b2c8a4" stroke="#7d9d7d" stroke-width=".6"/>':'';
 return '<span class="r27-icon" data-r27-icon-quality="'+r27E(quality)+'" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" stroke-linejoin="round">'+shape+mark+'</svg></span>';
}
const r27Names={military:'军事',administration:'行政',integrity:'廉洁',diplomacy:'外交',loyalty:'忠诚',ambition:'野心',learning:'悟性',wisdom:'悟性',studyChance:'研习概率',training:'操练',combat:'战斗力',infantry:'步军',cavalry:'骑军',archer:'弓兵',defense:'守备',attack:'战斗',army:'全军',weapon:'兵刃',armor:'甲胄',mount:'马具'};
function r27ModText(v){
 if(typeof v==='string')return v;
 if(Number.isFinite(v))return (v>=0?'+':'')+r27N(v)+(Math.abs(v)<=1?'':'');
 if(!v||typeof v!=='object')return '';
 return Object.entries(v).filter(([,n])=>n!==0&&n!=null).map(([k,n])=>(r27Names[k]||k)+' '+(typeof n==='number'?(n>0?'+':'')+String(Math.round(n*1000)/1000):String(n))).join(' · ');
}
function r27Detail(x){
 const t=r27Template(x.templateId||x.id),q=r27Quality(x.quality);
 return [x.description||t.description||'',x.quality?'品质 '+q.name+(Number.isFinite(q.multiplier)?' · 品质系数 ×'+q.multiplier:''):'',x.quantity!=null?'数量 '+r27N(x.quantity):'',r27ModText(x.modifiers)?'个人增益 '+r27ModText(x.modifiers):r27ModText(t.modifiers)?'基础个人增益 '+r27ModText(t.modifiers):'',x.bonus>0?'满配基础军备增益 '+r27ModText(x.bonus)+'%':t.bonus>0?'该军种满配基础增益 '+r27ModText(t.bonus)+'%':'',x.basis||'',x.reference?'典籍依据 '+x.reference:'',x.source?'来源 '+(typeof x.source==='string'?x.source:x.source.name||'工匠作坊'):''].filter(Boolean).join('\n');
}
function r27Tip(x){return typeof r21Tip==='function'?r21Tip(r27ItemName(x),r27Detail(x)||'装备档案'):'';}
function r27Grade(id){return id?'<span class="r27-grade" data-quality="'+r27E(id)+'">'+r27E(r27QualityText(id))+'</span>':'';}
function r27Line(x,count){
 return '<div class="r27-line r27-item-tip" tabindex="0"'+r27Tip(x)+'>'+r27EquipmentIcon(x)+'<span class="r27-item-text"><b>'+r27E(r27ItemName(x))+'</b><small>'+r27E(r27QualityText(x.quality))+(x.basis&&x.source==='历史开局'?' · '+r27E(x.basis):'')+'</small></span><span class="r27-count">'+r27E(count??(x.quantity!=null?'× '+r27N(x.quantity):''))+'</span></div>';
}
function r27Pane(id,title,sub,body){return '<section class="r27-pane" id="'+r27E(id)+'"><header><h3>'+r27E(title)+'</h3><small>'+r27E(sub)+'</small></header><div class="r27-content">'+body+'</div></section>';}
function r27Meter(label,value,detail=''){return '<div class="r27-meter"'+(detail&&typeof r21Tip==='function'?r21Tip(label,detail):'')+'><small>'+r27E(label)+'</small><strong>'+r27E(value)+'</strong></div>';}
function r27Disclosure(title,inside,open=false){return '<details class="r27-disclosure"'+(open?' open':'')+'><summary>'+r27E(title)+'</summary><div>'+inside+'</div></details>';}
function r27Orders(orders=[]){
 if(!orders.length)return '<p class="r27-note">暂无打造委托。</p>';
 const shown=[...orders].sort((a,b)=>Number(b.status==='打造中')-Number(a.status==='打造中')||(b.startedTick||0)-(a.startedTick||0)).slice(0,12);
 return '<div class="r27-grid">'+shown.map(x=>{
  const label=r27ItemName(x),status=x.status||'打造中',remaining=x.remainingQuarters??x.remaining??x.quartersLeft,quarters=x.quarters??x.totalQuarters??(x.dueTick-x.startedTick),percent=Number.isFinite(x.progress)?(x.progress<=1?100*x.progress:x.progress):Number.isFinite(remaining)&&quarters?100*(quarters-remaining)/quarters:null;
  return '<article class="r27-order"><b>'+r27E(label)+' · '+r27E(status)+'</b><small>'+r27E(x.quantity!=null?'数量 '+r27N(x.quantity):'个人装备')+(remaining!=null?' · 余 '+r27E(remaining)+' 季':'')+(x.cost!=null?' · 已投 '+r27N(x.cost)+' 贯':'')+'</small>'+((x.result||[]).length?'<small>成品：'+x.result.map(v=>r27E(r27QualityText(v.quality))+' × '+r27N(v.quantity)).join(' · ')+'</small>':'')+(percent!==null?'<span class="r27-progress"><em style="width:'+Math.max(0,Math.min(100,percent))+'%"></em></span>':'')+'</article>';
 }).join('')+'</div>'+(orders.length>shown.length?'<p class="r27-note">另有 '+(orders.length-shown.length)+' 项历史委托记录。</p>':'');
}
function r27Odds(odds=[]){
 return odds.map(o=>{let n=Number(o.chance);if(!Number.isFinite(n))return '';return r27E(o.name||r27QualityText(o.quality))+' '+r27N(n)+'%';}).filter(Boolean).join(' · ');
}
function r27ForgeForm(area,purpose,templates,canManage){
 if(!canManage||!area||typeof ledger.equipmentQuote!=='function'||!templates.length)return '';
 const model=r27Model(),opts=templates.map(t=>'<option value="'+r27E(t.id)+'">'+r27E(t.name)+' · 作坊 '+r27E(t.level)+' 级</option>').join('');
 const investments=(model.investments||[]).map(i=>'<option value="'+r27E(i.id)+'"'+(i.id==='standard'?' selected':'')+'>'+r27E(i.name)+'</option>').join('');
 return '<form class="r27-forge-form" data-r27-forge="'+r27E(purpose)+'" data-r27-area="'+r27E(area)+'"><div class="r27-actions"><label>委托打造<select name="template" aria-label="打造种类">'+opts+'</select></label>'+(purpose==='army'?'<label>数量<input name="quantity" aria-label="装备数量" type="number" min="1" max="1000" step="1" value="100" required></label>':'')+'<label>投入档次<select name="investment" aria-label="投入档次">'+investments+'</select></label><button type="submit">委托打造</button></div><div class="r27-quote" aria-live="polite"></div></form>';
}
function r27WorkshopLabel(w={}){return (w.name||'工匠作坊')+' · '+r27N(w.level||0)+' 级';}
function r27EquipmentPerson(p,self){
 if(!p||!r27Model()||typeof ledger.equipmentProfile!=='function')return '';
 if(typeof roleAccess!=='undefined'&&!roleAccess.canSeePerson(p.id))return '';
 const profile=ledger.equipmentProfile(p.id);if(!profile)return '';
 const slots=Array.isArray(profile.slots)?profile.slots:[];
 const body=slots.map(s=>{
  const x=s.item;
  return '<div class="r27-slot'+(!x?' r27-empty':'')+'" data-r27-slot="'+r27E(s.key)+'"'+(x?' tabindex="0"'+r27Tip(x):'')+'>'+r27EquipmentIcon(x||{icon:s.key==='weapon'?'sword':s.key==='accessory'?'jade':s.key})+'<span class="r27-item-text"><small>'+r27E(s.label)+'</small><b>'+r27E(x?r27ItemName(x):'空置')+'</b></span>'+r27Grade(x?.quality)+'</div>';
 }).join('');
 const active=slots.filter(s=>s.item).length,modText=r27ModText(profile.modifiers);
 const can=self===true&&profile.canManage===true,inv=Array.isArray(profile.inventory)?profile.inventory:[];
 const equipped=slots.filter(s=>s.item).map(s=>s.item.id);
 let action='';
 if(can){
  const invRows=inv.length?inv.map(x=>'<article>'+r27Line(x,equipped.includes(x.id)?'在佩':'私藏')+(!equipped.includes(x.id)?'<div class="r27-actions"><button type="button" data-r27-equip="'+r27E(x.id)+'">佩戴</button></div>':'')+'</article>').join(''):'<p class="r27-note">个人藏品为空，可赴作坊委托打造。</p>';
  const unequip=slots.filter(s=>s.item).map(s=>'<button type="button" data-r27-unequip="'+r27E(s.key)+'">卸下 '+r27E(s.label)+'</button>').join('');
  action=r27Disclosure('个人藏品 · '+inv.length+' 件',invRows+(unequip?'<div class="r27-actions">'+unequip+'</div>':''));
  const gifts=inv.filter(x=>!equipped.includes(x.id)),contacts=typeof ledger.interactionContacts==='function'?ledger.interactionContacts().filter(x=>ledger.interactionReachable?.(x.id)):[];
  if(gifts.length&&contacts.length&&typeof ledger.giftEquipment==='function')action+=r27Disclosure('转赠个人藏品','<form class="r27-actions" data-r27-gift><label>藏品<select name="item" aria-label="转赠藏品">'+gifts.map(x=>'<option value="'+r27E(x.id)+'">'+r27E(r27ItemName(x))+' · '+r27E(r27QualityText(x.quality))+'</option>').join('')+'</select></label><label>受赠人物<select name="target" aria-label="受赠人物">'+contacts.map(x=>'<option value="'+r27E(x.id)+'">'+r27E(x.name)+(x.office?' · '+r27E(x.office):'')+'</option>').join('')+'</select></label><button type="submit">转赠</button></form>');
  const templates=Object.values(r27Model().catalog).filter(x=>x.purpose==='personal');
  const forge=r27ForgeForm(profile.craftArea,'personal',templates,can);
  if(forge)action+=r27Disclosure('委托工匠打造 · 私人金库', '<p class="r27-note">所在地：'+r27E(r27Area(profile.craftArea))+'。品质由真实作坊等级与投入决定。</p>'+forge+r27Orders(profile.orders||[]));
 }
 const summary='<div class="r27-slot-row">'+body+'</div>'+(modText?'<p class="r27-note"><b>实际佩饰增益</b> '+r27E(modText)+'</p>':'<p class="r27-note">未佩戴有增益的装备。</p>');
 return '<section class="r27-pane" id="r27-person-equipment"><header><h3>随身佩饰</h3><small>'+r27E(active+' / '+slots.length+' 槽 · '+(self?'本人可阅':'人物公开佩饰'))+'</small></header><div class="r27-content r27-equipment-summary">'+summary+'</div>'+(action?'<div class="r27-content r27-equipment-actions">'+action+'</div>':'')+'</section>';
}
function r27ArmoryPanel(area,key,u){
 if(!r27Model()||typeof ledger.equipmentArsenal!=='function')return '';
 if(typeof roleAccess!=='undefined'&&!roleAccess.canRead(area,'military'))return '';
 const warehouse=ledger.recruitPayer?.(area)||area,a=ledger.equipmentArsenal(warehouse);if(!a)return '';
 const unit=(a.units||[]).find(x=>x.id===key||x.id===u?.id||x.name===u?.name),stock=a.stock||[],items=unit?.equipment||[];
 const coverage=unit?.coverage,coverageText=Number.isFinite(coverage)?r27N(coverage)+'%':coverage&&typeof coverage==='object'?Object.entries(coverage).map(([k,n])=>(r27Names[k]||k)+' '+r27N(n)+'%').join(' · '):'—';
 const bonus=unit?.equipmentBonus,bonusText=Number.isFinite(bonus)?'+'+r27N(bonus)+'%':r27ModText(bonus)||'暂无';
 const stats=r27Meter('武库待发',r27N(stock.reduce((n,x)=>n+(x.quantity||0),0))+' 件')+r27Meter('部队已配',r27N(items.reduce((n,x)=>n+(x.quantity||0),0))+' 件')+r27Meter('装备覆盖',coverageText)+r27Meter('实战增益',bonusText);
 const rows=items.length?items.map(x=>r27Line(x)).join(''):'<p class="r27-note">本部队尚未领用武库装备。</p>';
 const inventory=stock.length?stock.map(x=>r27Line(x)).join(''):'<p class="r27-note">本地武库暂无待发装备。</p>';
 let transfer='';
 if(a.canManage&&unit){
  const entries=(rows,action)=>rows.filter(x=>x.quantity>0).map(x=>'<option value="'+r27E(x.templateId+'|'+x.quality)+'">'+r27E(r27ItemName(x))+' · '+r27E(r27QualityText(x.quality))+'（'+r27N(x.quantity)+' 件）</option>').join('');
  for(const [rows,action,label] of [[stock,'issue','拨发军备'],[items,'return','交还武库']]){
   const options=entries(rows,action);if(options)transfer+='<form class="r27-actions" data-r27-transfer="'+action+'" data-r27-area="'+r27E(warehouse)+'" data-r27-unit="'+r27E(unit.id)+'"><label>'+label+' · 品类<select name="item" aria-label="'+label+'品类">'+options+'</select></label><label>数量<input name="quantity" aria-label="'+label+'数量" type="number" min="1" step="1" value="1" required></label><button type="submit">'+label+'</button></form>';
  }
 }
 const inner='<div class="r27-meter-row">'+stats+'</div>'+r27Disclosure('武库待发明细',inventory)+r27Disclosure('本部队领装明细',rows)+(transfer?r27Disclosure('军备调拨',transfer):'')+(a.canManage&&typeof roleAccess!=='undefined'&&(roleAccess.canRead(area,'build')||roleAccess.canRead(area,'milBuild'))?'<div class="r27-actions"><button data-role-area="'+r27E(area)+'" data-role-tab="build" type="button">前往营造 · 工匠作坊 ›</button></div>':'');
 const summary=r27Area(warehouse)+' · 待发 '+r27N(stock.reduce((n,x)=>n+(x.quantity||0),0))+' 件 · 已配 '+r27N(items.reduce((n,x)=>n+(x.quantity||0),0))+' 件';
 return '<section id="r27-armory" class="v273-armory">'+v273Fold('armory|'+key,'武库与兵装',inner,summary)+'</section>';
}
function r27WorkshopPanel(area){
 if(!r27Model()||typeof ledger.equipmentArsenal!=='function')return '';
 if(typeof roleAccess!=='undefined'&&!roleAccess.canRead(area,'build')&&!roleAccess.canRead(area,'milBuild'))return '';
 const a=ledger.equipmentArsenal(area);if(!a)return '';
 const w=a.workshop||{},orders=a.orders||[];
 const op=Number.isFinite(w.operating)?r27N(w.operating*100)+'%':'—';
 const header=r27Meter('作坊等级',r27N(w.level||0)+' 级')+r27Meter('运转',op)+r27Meter('工匠委托',r27N(w.occupied||0)+' / '+r27N(w.slots||0));
 const personal=ledger.equipmentProfile?.(ledger.playerActor),militaryForm=r27ForgeForm(area,'army',Object.values(r27Model().catalog).filter(t=>t.purpose==='army'),a.canManage),personalForm=personal?.craftArea===area?r27ForgeForm(area,'personal',Object.values(r27Model().catalog).filter(t=>t.purpose==='personal'),personal.canManage):'';
 const body='<div class="r27-meter-row">'+header+'</div>'+(w.level>0?'':'<p class="r27-locked">尚未建造作坊。请先完成工匠作坊营造，再委托打造。</p>')+(militaryForm?r27Disclosure('公库军备打造',militaryForm):'')+(personalForm?r27Disclosure('私人佩饰打造',personalForm):'')+r27Disclosure('打造队列 · '+orders.length+' 项',r27Orders(orders));
 return r27Pane('r27-workshop',w.name||'工匠作坊',r27Area(area)+' · 打造按季结算',body);
}
function r27BindEquipment(root,act){
 if(!root||typeof act!=='function')return;
 const fail=message=>({ok:false,message});
 for(const form of root.querySelectorAll('form[data-r27-forge]')){
  const tpl=form.elements.template,qty=form.elements.quantity,invest=form.elements.investment,out=form.querySelector('.r27-quote'),button=form.querySelector('button[type=submit]');
  const opts=()=>({quantity:qty?Number(qty.value):1,investment:invest.value,purpose:form.dataset.r27Forge});
  const quote=()=>{try{return ledger.equipmentQuote(form.dataset.r27Area,tpl.value,opts());}catch(e){return fail(e.message);}};
  const update=()=>{
   const q=quote();if(!q){out.textContent='当前不可打造。';button.disabled=true;return;}
   const t=r27Template(tpl.value),detail=[t.description||'',q.requiredLevel!=null?'所需作坊等级：'+q.requiredLevel:'',q.workshopLevel!=null?'当前作坊等级：'+q.workshopLevel:'',q.cost!=null?'真实投入：'+r27N(q.cost)+' 贯':'',q.quarters!=null?'工期：'+q.quarters+' 季':'',t.base!=null?'基础造价：'+r27N(t.base)+' 贯 / 件':'',q.capacity!=null?'当前作坊产能：'+r27N(q.capacity)+' 件':'',q.odds?.length?'品质概率：'+r27Odds(q.odds):'',...(q.odds||[]).filter(o=>o.chance>0).map(o=>{const mult=r27Quality(o.quality).multiplier||1;const gain=t.purpose==='army'?'满百兵对应百件的理论战力增益 +'+r27N(t.bonus*mult)+'%（实际按配发比例折算）':r27ModText(Object.fromEntries(Object.entries(t.modifiers||{}).map(([k,n])=>[k,Math.round(n*mult)])));return (o.name||r27QualityText(o.quality))+'：'+gain;}),q.message||''].filter(Boolean).join('\n');
   out.innerHTML='<div class="r27-forge-icon-row">'+r27EquipmentIcon(t)+'<div class="r27-note" tabindex="0"'+(typeof r21Tip==='function'?r21Tip(t.name||'打造报价',detail):'')+'>'+[q.cost!=null?r27N(q.cost)+' 贯':'',q.quarters!=null?q.quarters+' 季':'',q.odds?.length?r27Odds(q.odds):''].filter(Boolean).join(' · ')+'</div></div>'+(q.message?'<div class="'+(q.ok?'r27-note':'r27-locked')+'">'+r27E(q.message)+'</div>':'');
   button.disabled=!q.ok;
  };
  form.addEventListener('input',update);form.addEventListener('change',update);update();
  form.onsubmit=e=>{e.preventDefault();act(()=>{const q=quote();return q?.ok?ledger.orderEquipment(form.dataset.r27Area,tpl.value,opts()):fail(q?.message||'当前不可打造');});};
 }
 root.querySelectorAll('[data-r27-equip]').forEach(b=>b.onclick=()=>act(()=>ledger.equipItem(b.dataset.r27Equip)));
 root.querySelectorAll('[data-r27-unequip]').forEach(b=>b.onclick=()=>act(()=>ledger.unequipItem(b.dataset.r27Unequip)));
 for(const form of root.querySelectorAll('[data-r27-gift]'))form.onsubmit=e=>{e.preventDefault();act(()=>ledger.giftEquipment(form.elements.namedItem('item').value,form.elements.target.value));};
 for(const form of root.querySelectorAll('[data-r27-transfer]'))form.onsubmit=e=>{e.preventDefault();act(()=>{const [t,q]=form.elements.namedItem('item').value.split('|'),n=Number(form.elements.quantity.value);if(!Number.isSafeInteger(n)||n<1)return fail('请输入正整数装备数量');return ledger.transferArmyEquipment(form.dataset.r27Area,form.dataset.r27Unit,t,q,n,form.dataset.r27Transfer);});};
}
