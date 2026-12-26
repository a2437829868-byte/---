/* V0.21 one delegated, accessible tooltip for plain game detail text. */
(function(root){
 'use strict';
 if(typeof document==='undefined'||!root||root.V021DetailTooltip)return;
 let active=null,tip=null,pinned=false,timer=null,observer=null;
 const selector='[data-v021-tip]';
 const trigger=e=>e?.target instanceof Element&&!e.target.closest('#atlas')?e.target.closest(selector):null;
 const native=e=>e.matches('button,input,select,textarea,a[href],summary,[contenteditable="true"]');
 const action=e=>{if(!native(e)||e.classList.contains('v021-info-mark'))return false;if(!e.matches('button'))return true;return e.type==='submit'||typeof e.onclick==='function'||Object.keys(e.dataset).some(k=>!k.startsWith('v021Tip'));};
 // V0.28: Existing detail text is the source of truth. Only unambiguous fields
 // become cells; equations and prose remain intact, with all supplied rows preserved.
 function node(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;}
 function nativeTitle(el){
  if(!(el instanceof HTMLElement)||!el.hasAttribute('title')||el.matches('option')||el.closest('#atlas,#zoom,.v021-detail-tooltip,.v023-preview,.r19-trait-tooltip'))return;
  const text=el.getAttribute('title')?.trim();if(!text){if(el.dataset.v028NativeTitle){delete el.dataset.v028NativeTitle;delete el.dataset.v021Tip;delete el.dataset.v021TipTitle;}el.removeAttribute('title');return;}
  if(el.closest('[data-person],[data-r19-trait]')){el.removeAttribute('title');return;}
  const existing=el.closest(selector);
  if(existing&&!existing.dataset.v028NativeTitle){el.removeAttribute('title');return;}
  if(existing&&existing!==el){el.removeAttribute('title');return;}
  el.dataset.v028NativeTitle='1';el.dataset.v021Tip=text;el.dataset.v021TipTitle=el.getAttribute('aria-label')||el.textContent.trim().replace(/\s+/g,' ').slice(0,30)||'操作提示';el.removeAttribute('title');
 }
 function kindFor(el,title){
  if(el.closest('.r27-item-tip,.r27-slot,.r27-inventory,.r27-armory,.r27-workshop,.r27-pane,[data-r27-transfer],[data-r27-forge]'))return ['装备档案','器','county_workshop'];
  if(el.closest('.r14-office-row,.r14-registry,.r11-payline')||/官职|爵位|爵禄|品秩|差遣|俸|权势/.test(title))return ['仕宦簿籍','印','imperial_office'];
  if(/行政效率|行政贡献/.test(title))return ['政务治理','印','province_office'];
  if(el.closest('.r10-six,.r10-stat,.r17-traits,.r18-development')||/^(军事|行政|野心|廉洁|悟性|外交|忠诚|特质)$/.test(title))return ['人物档案','人','imperial_academy'];
  if(/军饷|兵员|战力|战斗|军粮|战备|操练|旗号|领饷|军费|配给|满饷/.test(title)||el.closest('.v273-military,.v03-pay'))return ['军政簿籍','軍','imperial_camp'];
  if(/人口|田地|田籍|田赋|肥力|垦|产量|产粮/.test(title))return ['田籍与生民','田','county_farm'];
  if(/钱|粮|征税|税|预算|收支|岁计|财政|库|余额|拨/.test(title)||el.closest('.v03-book,.r16-money'))return ['钱粮簿籍','錢','imperial_granary'];
  if(/营造|工期|工程|造价|维护/.test(title))return ['工事营造','工','imperial_works'];
  return ['政务详情','简','county_register'];
 }
 function buildDetail(el,tip,title){
  const raw=el.dataset.v021Tip,category=kindFor(el,title);tip.classList.add('v027-rich-tooltip','v028-detail-tooltip');
  const header=node('div','v027-rich-head v028-detail-head'),glyph=node('div','v027-rich-icon v028-detail-glyph');
  const art=el.querySelector('.r27-icon svg,.r27-slot svg,.r27-item-tip svg,.building-icon-v025,.r272-region-badge');if(art&&art.tagName.toLowerCase()==='svg')glyph.append(art.cloneNode(true));else if(typeof buildingIconV025==='function'&&typeof BUILDING_BY!=='undefined'&&BUILDING_BY[category[2]])glyph.innerHTML=buildingIconV025(BUILDING_BY[category[2]]);else glyph.textContent=category[1];
  const heading=node('div','v028-detail-heading');heading.append(node('h4','',title),node('div','v027-rich-subtitle',category[0]));header.append(glyph,heading);tip.append(header);
  const body=node('div','v021-detail-body v028-detail-body');tip.append(body);
  const entries=raw.split(/\r?\n/).map(source=>{
   const line=source.trim();let match=line.match(/^([^：:。；！？]{1,43})([：:]\s*)(.+)$/u);
   if(!match&&category[0]==='装备档案')match=line.match(/^(品质|数量|个人增益|基础个人增益|满配基础军备增益|该军种满配基础增益|典籍依据|来源)(\s+)(.+)$/u);
   if(match&&(/^https?$/i.test(match[1])||/[<>]/.test(match[1])))match=null;
   return match?{line,label:match[1],left:match[1]+match[2],value:match[3]}:{line};
  });
  function pair(e,cls,tag='span'){
   const row=node('div','v021-detail-line '+cls);row.append(node(tag,'v028-detail-label',e.left),node('b','v028-detail-value',e.value));return row;
  }
  const hero=e=>body.append(pair(e,'v028-hero v021-detail-total v028-total'));
  const grid=(rows,cls='')=>{if(!rows.length)return;const g=node('div','v028-detail-grid '+cls);for(const e of rows)g.append(pair(e,'v027-rich-cell v028-detail-cell','small'));body.append(g);};
  const labelOf=e=>e.label||'';
  const adminWeights=['主官素质','财政状况','军队状况'].map(k=>entries.find(e=>labelOf(e)===k));
  const adminFinal=entries.find(e=>labelOf(e)==='有效行政效率');
  // Explicit schema for the actual three-weight model: use the ledger-generated
  // contributions verbatim (no UI-side arithmetic or invented values).
  if(adminFinal&&adminWeights.every(Boolean)){
   hero(adminFinal);body.append(node('div','v027-rich-section-title','行政贡献 · 权重与实际贡献'));grid(adminWeights,'v028-three v028-formula-grid');
   const rest=entries.filter(e=>e.line&&e!==adminFinal&&!adminWeights.includes(e));
   if(rest.length){body.append(node('div','v027-rich-section-title','基础与营造修正'));for(const e of rest)body.append(e.value?pair(e,'v028-detail-wide'):node('div','v021-detail-line v028-prose',e.line));}
   return;
  }
  const income=entries.find(e=>labelOf(e)==='预计收入'),expense=entries.find(e=>labelOf(e)==='预计支出'),net=entries.find(e=>labelOf(e)==='预计净额');
  if(income&&expense&&net&&entries.indexOf(income)<entries.indexOf(expense)&&entries.indexOf(expense)<entries.indexOf(net)){
   hero(net);
   const renderBudget=(title,heading,rows)=>{body.append(node('div','v027-rich-section-title',title));body.append(pair(heading,'v028-detail-wide v028-budget-heading'));const items=rows.filter(e=>e.value);grid(items);for(const e of rows.filter(e=>e.line&&!e.value))body.append(node('div','v021-detail-line v028-prose',e.line));};
   renderBudget('收入明细',income,entries.slice(entries.indexOf(income)+1,entries.indexOf(expense)));
   renderBudget('支出明细',expense,entries.slice(entries.indexOf(expense)+1,entries.indexOf(net)));
   for(const e of [...entries.slice(0,entries.indexOf(income)),...entries.slice(entries.indexOf(net)+1)].filter(e=>e.line))body.append(e.value?pair(e,'v028-detail-wide'):node('div','v021-detail-line v028-prose',e.line));
   return;
  }
  let pending=[],mode='';
  function flush(){if(pending.length)grid(pending,mode==='formula'?'v028-formula-grid':'');pending=[];mode='';}
  for(const e of entries){if(!e.line){flush();continue;}
   if(!e.value){flush();body.append(node('div','v021-detail-line v028-prose',e.line));continue;}
   const {label,value}=e;
   const total=/^(合计|总计|预计收入|预计支出|预计净额|有效值|有效行政效率|有效年增长率|最终战备|取整结果|总产（|以上因子|实职权势小计|个人权势（|Total)/u.test(label);
   const formula=/[×÷=]/u.test(value),number=/^[+−-]?\s*\d/u.test(value),compact=(number||/^(?:品质|来源|数量|地域|权柄|品级|类别)$/u.test(label))&&value.length<=25&&!formula;
   const fitFormula=formula&&value.length<=52&&label.length<=14;
   if(total||(!compact&&!fitFormula)){flush();body.append(pair(e,'v028-detail-wide '+(total?'v021-detail-total v028-total':'')));}
   else{const next=fitFormula?'formula':'cell';if(mode&&mode!==next)flush();mode=next;pending.push(e);}
  }
  flush();
 }
 function prepare(rootNode){
  const titled=[];if(rootNode instanceof Element&&rootNode.hasAttribute('title'))titled.push(rootNode);if(rootNode?.querySelectorAll)titled.push(...rootNode.querySelectorAll('[title]'));for(const el of titled)nativeTitle(el);
  const nodes=[];if(rootNode instanceof Element&&rootNode.matches(selector))nodes.push(rootNode);
  if(rootNode?.querySelectorAll)nodes.push(...rootNode.querySelectorAll(selector));
  for(const el of nodes){
   if(el.closest('#atlas'))continue;
   if(!native(el)&&!el.hasAttribute('tabindex'))el.tabIndex=0;
   if(!native(el)&&!el.hasAttribute('role'))el.setAttribute('role','button');
   if(!el.getAttribute('aria-label')&&!el.textContent.trim())el.setAttribute('aria-label',el.dataset.v021TipTitle||'查看说明');
  }
 }
 function cancel(){if(timer!==null){clearTimeout(timer);timer=null;}}
 function hide(){
  cancel();if(active)active.removeAttribute('aria-describedby');tip?.remove();
  active=null;tip=null;pinned=false;
 }
 function position(){
  if(!active?.isConnected||!tip)return;
  let r=active.getBoundingClientRect();const gap=tip.classList.contains('v027-rich-tooltip')?16:9;
  if(r.bottom<0||r.top>innerHeight||r.right<0||r.left>innerWidth){hide();return;}
  // Fit the whole popup above/below if possible, then alongside. Long tooltips
  // must never cover their own trigger: on a narrow viewport use a scrollable
  // panel confined to the larger vertical space, rather than clamping over it.
  tip.style.maxHeight='';
  let b=tip.getBoundingClientRect(),left=Math.max(gap,Math.min(innerWidth-b.width-gap,r.left+(r.width-b.width)/2)),top;
  const below=innerHeight-r.bottom-2*gap,above=r.top-2*gap;
  if(below>=b.height)top=r.bottom+gap;
  else if(above>=b.height)top=r.top-b.height-gap;
  else if(innerWidth-r.right-2*gap>=b.width||r.left-2*gap>=b.width){
   left=innerWidth-r.right-2*gap>=b.width?r.right+gap:r.left-b.width-gap;
   top=Math.max(gap,Math.min(innerHeight-b.height-gap,r.top));
  }else{
   const goBelow=below>=above,room=Math.max(1,goBelow?below:above);
   tip.style.maxHeight=room+'px';b=tip.getBoundingClientRect();
   top=goBelow?r.bottom+gap:r.top-b.height-gap;
   top=Math.max(gap,Math.min(innerHeight-b.height-gap,top));
  }
  tip.style.left=left+'px';tip.style.top=top+'px';
 }
 function show(el,pin=false){
  if(!el?.isConnected||el.closest('#atlas')||!el.dataset.v021Tip?.trim())return;
  hide();root.V023PersonPreview?.hide();if(typeof root.r19TooltipDismiss==="function")root.r19TooltipDismiss();else root.r19ClearTooltip?.();active=el;pinned=pin;
  tip=document.createElement('div');tip.className='v021-detail-tooltip';tip.id='v021-detail-tooltip';tip.setAttribute('role','tooltip');
  const title=el.dataset.v021TipTitle||'说明';
  const rich=typeof root.r27FillRichTooltip==='function'&&root.r27FillRichTooltip(el,tip,title);
  if(!rich)buildDetail(el,tip,title);
  tip.addEventListener('pointerenter',cancel);
  tip.addEventListener('pointerleave',()=>{if(!pinned&&active!==document.activeElement)delayHide();});
  document.body.append(tip);el.setAttribute('aria-describedby',tip.id);position();
 }
 function delayHide(){cancel();timer=setTimeout(()=>{if(!pinned&&active!==document.activeElement)hide();},160);}
 function isInside(el,target){return !!el&&target instanceof Node&&el.contains(target);}
 function mount(){
  prepare(document.body);
  observer=new MutationObserver(records=>{
   if(active&&(!active.isConnected||!active.getClientRects().length)){hide();}
   for(const record of records){if(record.type==='attributes'&&record.attributeName==='title'){if(record.target===active&&record.target.hasAttribute('title'))hide();prepare(record.target);}else for(const node of record.addedNodes)if(node instanceof Element&&node!==tip)prepare(node);}
  });
  observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['title']});
  document.addEventListener('pointerover',e=>{
   if(e.pointerType==='touch')return;const el=trigger(e);
   if(!el||isInside(el,e.relatedTarget))return;
   if(pinned&&active!==el)return;cancel();
   if(active!==el)show(el);
  });
  document.addEventListener('pointerout',e=>{
   const el=trigger(e);if(!el||el!==active||isInside(el,e.relatedTarget)||isInside(tip,e.relatedTarget)||pinned)return;
   delayHide();
  });
  document.addEventListener('focusin',e=>{const el=trigger(e);if(el&&active!==el)show(el);});
  document.addEventListener('focusout',e=>{const el=trigger(e);if(el===active&&!isInside(el,e.relatedTarget)&&!isInside(tip,e.relatedTarget))hide();});
  document.addEventListener('pointerdown',e=>{if(active&&!isInside(active,e.target)&&!isInside(tip,e.target))hide();});
  document.addEventListener('click',e=>{
   const el=trigger(e);if(!el)return;
   if(action(el))return; // Never intercept a genuine existing game action.
   e.preventDefault();
   if(active===el&&pinned)hide();else show(el,true);
  });
  document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&active){hide();e.preventDefault();e.stopPropagation();return;}
   const el=trigger(e);
   if(el===active&&tip&&!action(el)&&tip.scrollHeight>tip.clientHeight&&['ArrowDown','ArrowUp','PageDown','PageUp','Home','End'].includes(e.key)){
    const delta=e.key==='ArrowDown'?40:e.key==='ArrowUp'?-40:e.key==='PageDown'?tip.clientHeight*.8:e.key==='PageUp'?-tip.clientHeight*.8:e.key==='Home'?-tip.scrollHeight:tip.scrollHeight;
    tip.scrollTop+=delta;e.preventDefault();return;
   }
   if(el&&!native(el)&&(e.key==='Enter'||e.key===' ')){e.preventDefault();if(active===el&&pinned)hide();else show(el,true);}
  },true);
  document.addEventListener('scroll',e=>{if(active&&!isInside(tip,e.target)){if(pinned||isInside(active,document.activeElement))position();else hide();}},true);
  window.addEventListener('resize',hide);
 }
 root.V021DetailTooltip=Object.freeze({prepare,show,hide});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})(typeof window==="undefined"?null:window);
