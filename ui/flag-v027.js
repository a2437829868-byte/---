/* V0.27 军旗图鉴。旗形、旗色、纹章三维独立组合；纯矢量原创，无外部字图或 SVG ID。
 * 本模块同时提供持久化 schema 和浏览器编辑器；装备、战力、调令不依赖军旗外观。 */
(function(root){
'use strict';
const shapes=Object.freeze([
 {id:'square',name:'方旌',edge:'M15 12Q30 8 44 13L61 12V47Q37 51 15 46Z',rim:'M18 15Q31 11 44 16L58 15V44Q36 47 18 43Z'},
 {id:'swallow',name:'燕尾旌旗',edge:'M15 12Q31 8 45 13L62 11 51 29 62 49Q40 46 15 47Z',rim:'M18 15Q31 11 45 16L57 15 48 29 57 45Q37 43 18 44Z'},
 {id:'triangle',name:'三角飞旌',edge:'M15 11Q37 16 62 30Q36 43 15 49Z',rim:'M18 15Q37 19 56 30Q35 40 18 45Z'},
 {id:'hanging',name:'垂幡',edge:'M15 12H56V48L35 60 15 48Z',rim:'M18 15H53V46L35 56 18 46Z'},
 {id:'serrated',name:'锯齿飞旌',edge:'M15 12H55L61 16 55 21 62 27 55 33 62 39 55 45 61 49H15Z',rim:'M18 15H54L57 17 51 22 57 27 51 33 57 39 51 45 56 46H18Z'}
]);
const palettes=Object.freeze([
 {id:'crimson',name:'绛红·金',cloth:'#9e3e33',shade:'#652b28',trim:'#e8c477',light:'#fff0bd',ink:'#4e241d'},
 {id:'jade',name:'苍青·金',cloth:'#356558',shade:'#21473d',trim:'#cfb574',light:'#f2daa3',ink:'#163d35'},
 {id:'indigo',name:'靛蓝·银',cloth:'#375b79',shade:'#203c5b',trim:'#c2d3dc',light:'#f2e9cc',ink:'#182f47'},
 {id:'black',name:'玄黑·赤金',cloth:'#332d2a',shade:'#201b1c',trim:'#d3a760',light:'#f4d699',ink:'#371e1c'},
 {id:'ochre',name:'赭黄·墨',cloth:'#c79c52',shade:'#a67d3e',trim:'#4d4d37',light:'#254a40',ink:'#362d20'},
 {id:'ivory',name:'素白·朱',cloth:'#e5d3a5',shade:'#b9a77c',trim:'#8f4636',light:'#8f392d',ink:'#584033'},
 {id:'purple',name:'绛紫·铜',cloth:'#69516d',shade:'#49364f',trim:'#d3a773',light:'#f0d7af',ink:'#3c2942'},
 {id:'teal',name:'碧蓝·铜',cloth:'#417d80',shade:'#24585e',trim:'#e2bf83',light:'#f9e5b6',ink:'#23484a'}
]);
const motifs=Object.freeze([
 {id:'dragon',name:'蟠龙',d:'M9 8L5 5 9 2 13 5 17 3 20 6 18 9 13 10Q22 10 22 15Q22 21 15 20L10 18 7 21 4 17 8 13 13 14Q15 16 18 15Q18 13 13 13L9 11 6 12Z M13 5L11 1 15 3 17 1 17 5',line:'M10 7H12M10 13L8 10M18 17L21 19M7 19L5 22'},
 {id:'tiger',name:'伏虎',d:'M4 4L10 7 14 5 18 7 24 4 23 12 22 20 14 25 6 20 5 12Z',line:'M8 9L11 12M20 9L17 12M9 15L11 14M19 15L17 14M12 17H16L14 20 11 22M14 20L17 22M13 7V12M9 6L11 9M19 6L17 9'},
 {id:'phoenix',name:'凤鸟',d:'M14 6L18 2 21 5 19 8 16 9Q22 10 24 16L18 13 21 20 15 16 14 25 11 17 6 21 9 13 3 17Q5 9 13 10L12 7 8 5 11 3Z',line:'M15 6L17 5M14 10V16M10 13L6 16M18 13L21 16'},
 {id:'crane',name:'白鹤',d:'M15 4Q19 0 23 5L19 7 17 7Q15 12 17 14L24 10 26 13 19 18 15 19 14 25 11 24 12 18 7 17 2 9 11 13Q11 8 15 4Z',line:'M16 7L18 6M8 13L13 16M19 15L23 13'},
 {id:'tortoise',name:'玄武',d:'M4 13Q5 6 14 6Q22 6 24 13L22 20 14 23 6 20Z M11 6L14 1 17 3 17 7M4 15L1 18 5 20M24 15L27 18 23 20M11 21L10 25M17 21L18 25',line:'M14 7L8 12 10 18 18 18 20 12 14 7M14 7V20M8 12H20'},
 {id:'sun',name:'曜日',d:'M14 1L17 6 22 3 22 9 27 11 23 15 27 20 21 21 20 27 14 24 8 27 7 21 1 20 5 15 1 11 6 9 6 3 11 6Z',line:'M14 8A6 6 0 1 0 14 20A6 6 0 1 0 14 8Z'},
 {id:'moon',name:'弦月',d:'M19 2Q5 2 5 15Q5 28 19 26Q11 21 11 14Q11 6 19 2Z M22 7L24 11 28 12 24 14 22 18 20 14 16 12 20 11Z',line:'M10 9Q7 15 10 20'},
 {id:'mountain',name:'三山',d:'M1 23L9 12 12 16 17 3 27 23Z',line:'M3 23H25M12 16L17 3 20 14M14 13L17 11 20 14M7 15L10 17'},
 {id:'water',name:'沧浪',d:'M2 13Q8 3 14 13Q20 23 26 13V20Q20 27 14 20Q8 13 2 20Z M2 7Q8 0 14 7Q20 14 26 7V10Q20 17 14 10Q8 3 2 10Z',line:'M4 17Q8 12 14 17T24 17'},
 {id:'cloud',name:'云雷',d:'M10 4H23L26 7V14H19V11H23V8H14V16H5V20H12V17H16V24H2V13H10Z M15 18H25V25H19V21H15Z',line:'M11 5H23M3 14V22H10'},
 {id:'stars',name:'北辰七星',d:'M5 4L7 6 5 8 3 6Z M13 3L15 5 13 7 11 5Z M21 7L23 9 21 11 19 9Z M23 15L25 17 23 19 21 17Z M15 16L17 18 15 20 13 18Z M9 19L11 21 9 23 7 21Z M4 23L6 25 4 27 2 25Z',line:'M5 6L13 5 21 9 23 17 15 18 9 21 4 25'},
 {id:'seal',name:'玉璧',d:'M14 1A13 13 0 1 0 14 27A13 13 0 1 0 14 1Z M14 9A5 5 0 1 1 14 19A5 5 0 1 1 14 9Z',line:'M14 3V7M14 21V25M3 14H7M21 14H25M6 6L9 9M19 19L22 22M22 6L19 9M9 19L6 22'}
]);
for(const list of [shapes,palettes,motifs])for(const item of list)Object.freeze(item);
const shapeBy=Object.fromEntries(shapes.map(x=>[x.id,x])),paletteBy=Object.fromEntries(palettes.map(x=>[x.id,x])),motifBy=Object.fromEntries(motifs.map(x=>[x.id,x]));
const has=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k);
const valid=f=>!!f&&typeof f==='object'&&!Array.isArray(f)&&Object.keys(f).length===3&&['shape','palette','motif'].every(k=>Object.hasOwn(f,k))&&has(shapeBy,f.shape)&&has(paletteBy,f.palette)&&has(motifBy,f.motif);
function defaultFlag(key){
 if(key==='帝国')return {shape:'swallow',palette:'crimson',motif:'dragon'};
 const serial=Number(String(key).split('·募').at(-1));
 const n=Number.isSafeInteger(serial)&&serial>0?serial:1;
 return {shape:shapes[(n-1)%shapes.length].id,palette:palettes[n%palettes.length].id,motif:motifs[(n+1)%motifs.length].id};
}
function safe(f,key='帝国'){return valid(f)?{shape:f.shape,palette:f.palette,motif:f.motif}:defaultFlag(key);}
function label(f){const a=safe(f);return shapeBy[a.shape].name+' · '+paletteBy[a.palette].name+' · '+motifBy[a.motif].name;}
const path=(d,fill,stroke,w=1.2,extra='')=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" '+extra+'/>';
function art(f){
 const v=safe(f),a=shapeBy[v.shape],p=paletteBy[v.palette],m=motifBy[v.motif];
 const tx=v.shape==='triangle'?26:23,ty=v.shape==='hanging'?20:17;
 const emblem='<g transform="translate('+tx+' '+ty+') scale(.85)">'+path(m.d,p.light,p.ink,1.05,'fill-rule="evenodd"')+path(m.line,'none',m.id==='stars'?p.trim:p.ink,1.25)+'</g>';
 // No reusable ID or backing frame. All fabric colors are from the trusted palette.
 return '<ellipse cx="13" cy="60" rx="9" ry="2.8" fill="#222c25" opacity=".25"/>'+
 '<rect x="10" y="7" width="4" height="54" rx="1.5" fill="#bd8d53" stroke="#362a22" stroke-width="1.4"/>'+
 '<path d="M11.5 12V58" stroke="#efc481" stroke-width=".9"/>'+
 '<path d="M12 2L16 7 12 11 8 7Z" fill="#f1ca75" stroke="#564532" stroke-width="1.3"/>'+
 path(a.edge,p.shade,'#211e19',2.4)+path(a.rim,p.cloth,p.trim,1.45)+
 path('M18 17Q21 22 19 29Q21 35 18 42','none',p.shade,2.2)+
 path('M18 15Q30 12 40 16','none',p.trim,1.1)+emblem+
 '<circle cx="17" cy="14" r="1.5" fill="'+p.trim+'"/><circle cx="17" cy="43" r="1.5" fill="'+p.trim+'"/>'+
 '<path d="M12 12H18M12 46H18" fill="none" stroke="#e4b876" stroke-width="1.6"/>';
}
function svg(f){return '<svg xmlns="http://www.w3.org/2000/svg" class="r27-flag-svg" viewBox="0 0 66 66" width="44" height="44" aria-hidden="true" focusable="false">'+art(f)+'</svg>';}
const esc27=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const equal=(a,b)=>valid(a)&&valid(b)&&a.shape===b.shape&&a.palette===b.palette&&a.motif===b.motif;
function unitVisible(u){
 return u?.mobile===true&&typeof roleAccess!=='undefined'&&(roleAccess.canRead(u.owner||'帝国','military')||(typeof ledger!=='undefined'&&u.mandate?.commander===ledger.playerActor));
}
function visibleUnit(key){return typeof ledger!=='undefined'?ledger.mobileArmies().find(u=>u.area===key&&unitVisible(u)):null;}
function mayEdit(key){return typeof ledger!=='undefined'&&typeof ledger.canSetArmyFlag==='function'&&ledger.canSetArmyFlag(key);}
function panel(u){
 if(!u||!unitVisible(u))return '';
 const f=safe(u.flag,u.area);
 return '<div class="r27-field-standard">'+svg(f)+'<div><small>军中旗号</small><strong>'+esc27(label(f))+'</strong></div><button type="button" data-v027-open="'+esc27(u.area)+'">'+(mayEdit(u.area)?'更定军旗 ›':'阅军旗 ›')+'</button></div>';
}
// Read-only projection of saved virtual game progress on the existing map edge.
function mapPosition(unit,lookup){
 const p=lookup(unit.location);if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))return null;
 const t=unit.order?.travel;
 if(!t||!Number.isFinite(t.progress)||!Number.isFinite(t.total)||t.total<=0||t.progress<0||t.progress>t.total)return {key:'node:'+unit.location,x:p.x,y:p.y,travel:null};
 const a=lookup(t.from),b=lookup(t.to);if(!a||!b||![a.x,a.y,b.x,b.y].every(Number.isFinite))return {key:'node:'+unit.location,x:p.x,y:p.y,travel:null};
 const f=t.progress/t.total;return {key:'edge:'+t.from+'>'+t.to+'@'+t.progress+'/'+t.total,x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,travel:{from:t.from,to:t.to,progress:t.progress,total:t.total}};
}
function appendMapMarker(parent,where,scale,units,el){
 if(!Array.isArray(units)||!(scale>0))return;
 units.forEach((u,i)=>{
  const x=where.x+(14+(i%4)*42)/scale,y=where.y-(70+Math.floor(i/4)*43)/scale;
  // A short leader ties the offset standard to its actual map tile without
  // painting over the capital star, labels, or the underlying county point.
  if(i===0)el('line',{x1:where.x,y1:where.y,x2:x+8/scale,y2:y+40/scale,stroke:'#67543a','stroke-width':1.1/scale,opacity:.75,'pointer-events':'none'},parent);
  const g=el('g',{'data-v027-unit':u.area,'data-anchor-x':where.x,'data-anchor-y':where.y,'data-in-transit':String(!!where.travel),'class':'r27-map-flag'+(u.mutiny?' r27-mutiny':''),role:'button',tabindex:'0',transform:'translate('+x+' '+y+') scale('+(1/scale)+')','aria-label':u.name+' · '+label(safe(u.flag,u.area))+' · '+u.troops+' 人'},parent);
  g.innerHTML='<rect x="0" y="0" width="44" height="44" rx="5" fill="transparent" pointer-events="all"/>'+svg(safe(u.flag,u.area));
  g.setAttribute('aria-label',u.name+' · '+nameOf(u.location)+' · '+fmt(u.troops)+' 人 · '+label(safe(u.flag,u.area))+(where.travel?' · 在途 '+where.travel.progress+'/'+where.travel.total:'')+(u.mutiny?' · 哗变':''));
  if(where.travel)el('circle',{cx:36,cy:4,r:4.5,fill:'#d89f41',stroke:'#fff2ca','stroke-width':1.2},g);
  if(u.mutiny)el('circle',{cx:36,cy:36,r:4.5,fill:'#9d3829',stroke:'#f3d5aa','stroke-width':1.2},g);
  g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();open(u.area);}};
 });
}
function bind(rootEl){for(const b of rootEl.querySelectorAll('[data-v027-open]'))b.onclick=()=>open(b.dataset.v027Open);}
function open(key){
 const u=visibleUnit(key);if(!u||typeof document==='undefined')return false;
 const before=safe(u.flag,u.area);let draft={...before};const edit=mayEdit(key);
 const old=document.getElementById('r27-flag-dialog');if(old){old.close();old.remove();}
 const d=document.createElement('dialog');d.id='r27-flag-dialog';d.className='r27-flag-dialog';d.setAttribute('aria-labelledby','r27-flag-title');
 const groups=[['shape','旗形',shapes],['palette','旗色',palettes],['motif','纹章',motifs]];
 const choice=(type,item)=>type==='palette'
  ?'<span class="r27-swatch" style="background:'+item.cloth+';border-color:'+item.trim+'"><i style="background:'+item.light+'"></i></span>'
  :svg({...draft,[type]:item.id});
 d.innerHTML='<div class="r27-dialog-head"><div><small>兵部 · 行军旗号</small><h2 id="r27-flag-title">'+esc27(u.name)+'</h2></div><button type="button" data-r27-close aria-label="关闭军旗界面">×</button></div>'+
 '<div class="r27-dialog-scroll"><div class="r27-preview-wrap"><div class="r27-standard-stage" data-r27-preview>'+svg(draft)+'</div><div><span class="r27-kicker">'+(edit?'军中旗旌 · 任选配式':'军中旗旌 · 仅可阅览')+'</span><h3 data-r27-title></h3><p>'+esc27(nameOf(u.location))+' · '+fmt(u.troops)+' 人'+(u.mutiny?' · 哗变':'')+'</p><small>'+(edit?(shapes.length*palettes.length*motifs.length)+' 种原创配式 · 旗色只用于辨识，不影响军力。':'只有实任皇帝或兵部尚书，且该军可受调令，方可更定军旗。')+'</small></div></div>'+
 (edit?groups.map(([type,title,list])=>'<section class="r27-options"><div class="r27-options-head"><h4>'+title+'</h4><span>'+list.length+' 式</span></div><div class="r27-choice-grid r27-'+type+'">'+list.map(item=>'<button type="button" data-r27-kind="'+type+'" data-r27-value="'+item.id+'" aria-pressed="'+(draft[type]===item.id)+'"><span data-r27-choice-art>'+choice(type,item)+'</span><small>'+item.name+'</small></button>').join('')+'</div></section>').join(''):'')+
 '<p class="r27-dialog-status" role="status" aria-live="polite"></p></div><footer class="r27-dialog-footer"><button type="button" data-r27-close>'+(edit?'取消':'返回')+'</button>'+
 (edit?'<button type="button" data-r27-default>恢复军制原旗</button><button type="button" data-r27-apply class="r27-apply" disabled>采用军旗</button>':'')+
 (roleAccess.canRead('帝国','military')?'<button type="button" data-r27-roster>兵部机动军名册 ›</button>':'')+'</footer>';
 function update(){
  d.querySelector('[data-r27-preview]').innerHTML=svg(draft);
  d.querySelector('[data-r27-title]').textContent=label(draft);
  for(const b of d.querySelectorAll('[data-r27-kind]')){
   const type=b.dataset.r27Kind,value=b.dataset.r27Value;
   b.setAttribute('aria-pressed',String(draft[type]===value));
   if(type!=='palette')b.querySelector('[data-r27-choice-art]').innerHTML=choice(type,(type==='shape'?shapeBy:motifBy)[value]);
  }
  const apply=d.querySelector('[data-r27-apply]');if(apply)apply.disabled=equal(before,draft);
 }
 for(const b of d.querySelectorAll('[data-r27-close]'))b.onclick=()=>d.close();
 for(const b of d.querySelectorAll('[data-r27-kind]'))b.onclick=()=>{draft={...draft,[b.dataset.r27Kind]:b.dataset.r27Value};update();};
 const def=d.querySelector('[data-r27-default]');if(def)def.onclick=()=>{draft=defaultFlag(key);update();};
 const roster=d.querySelector('[data-r27-roster]');if(roster)roster.onclick=()=>{
  if(!roleAccess.canRead('帝国','military'))return;
  d.close();v07View.army=key;v07View.mode='roster';v07View.destination='';govNotice='';showEmpire('military');
 };
 const apply=d.querySelector('[data-r27-apply]');if(apply)apply.onclick=()=>{
  const result=ledger.setArmyFlag(key,draft);
  if(!result?.ok){d.querySelector('.r27-dialog-status').textContent=result?.message||result?.reason||'无权更定军旗';return;}
  const inRoster=document.querySelector('.v07-field [data-v07-army]')?.value===key;
  d.close();saveGame();render();
  if(inRoster){v07View.army=key;showEmpire('military');}
 };
 d.addEventListener('close',()=>{d.remove();});
 document.body.append(d);update();d.showModal();return true;
}
const api=Object.freeze({shapes,palettes,motifs,valid,safe,defaultFlag,label,svg,panel,bind,mapPosition,appendMapMarker,open,unitVisible});
if(typeof module!=='undefined'&&module.exports)module.exports={ARMY_FLAGS_V027:api};
if(root)root.ARMY_FLAGS_V027=api;
})(typeof globalThis!=='undefined'?globalThis:this);
