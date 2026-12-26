/* V0.21 one delegated, accessible tooltip for plain game detail text. */
(function(root){
 'use strict';
 if(typeof document==='undefined'||!root||root.V021DetailTooltip)return;

 const selector='[data-v021-tip]';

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
      const row=node('div','v021-detail-line '+cls);row.append(node(tag,'v028-detail-label',e.left),node('b','v028-detail-value',e.value));
   const explanations={'主官素质':'行政效率采用当前实际主官的有效行政能力，权重为50%。','财政状况':'按本级财政真实健康指标参与行政效率核算，权重为25%。','军队状况':'按本级实际军事状况指标参与行政效率核算，权重为25%。'};
   if(explanations[e.label]&&entries.some(x=>x.label==='有效行政效率')){
    row.dataset.v021TipTitle=e.label;row.dataset.v021Tip='本项实际贡献：'+e.value+'\n'+explanations[e.label];
   }
   return row;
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
    // V0.29: separate personal accumulated prestige from live office/command.
  const powerTotal=entries.find(e=>labelOf(e)==='合计'),powerPersonal=entries.find(e=>labelOf(e).startsWith('个人权势（')),powerOffice=entries.find(e=>labelOf(e)==='实职权势小计'),powerCommand=entries.find(e=>labelOf(e)==='当前统兵权势');
  if(title==='累积权势'&&powerTotal&&powerPersonal&&powerOffice&&powerCommand){
   hero(powerTotal);
   const prior=entries.filter(e=>['从官年资','关系网络','散阶权势','爵位权势','历次考课累积','永久战功威望'].includes(labelOf(e)));
   body.append(node('div','v027-rich-section-title','个人积累 · 资序与已得威望'));grid(prior,'v028-formula-grid');body.append(pair(powerPersonal,'v028-detail-wide v021-detail-total v028-total'));
   body.append(node('div','v027-rich-section-title','在任职权 · 实职与实际掌兵'));
   const officeRows=entries.slice(entries.findIndex(e=>labelOf(e)==='永久战功威望')+1,entries.indexOf(powerPersonal)).filter(e=>e.value);
   grid(officeRows);body.append(pair(powerOffice,'v028-detail-wide'));body.append(pair(powerCommand,'v028-detail-wide v021-detail-total v028-total'));
   const used=new Set([powerTotal,powerPersonal,powerOffice,powerCommand,...prior,...officeRows]);
   for(const e of entries.filter(e=>e.line&&!used.has(e)))body.append(e.value?pair(e,'v028-detail-wide'):node('div','v021-detail-line v028-prose',e.line));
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
 // V0.29 one interactive hover stack for detail, person, trait and registered cards.
 const MAX_DEPTH=3,LOCK_MS=580,HOVER_MS=115,GRACE_MS=420,providers=[];
 let stack=[],pending=null,pendingTimer=null,leaveTimer=null,observer=null,modality='keyboard',hoverTarget=null,pointerAnchor=null,pointerStamp=-Infinity;
 const inside=(el,target)=>!!el&&target instanceof Node&&el.contains(target);
 const readable=el=>!!el?.isConnected&&!el.closest('#atlas,[hidden],[aria-hidden="true"]')&&!el.disabled&&el.getClientRects().length>0;
 const cardIndex=target=>stack.findIndex(x=>inside(x.card,target));
 const member=target=>stack.some(x=>inside(x.anchor,target)||inside(x.card,target));
 const localDetail={selector,id:'v021-detail-tooltip',build(el){
  if(!el.dataset.v021Tip?.trim())return null;
  const card=document.createElement('div');card.className='v021-detail-tooltip';
  const title=el.dataset.v021TipTitle||'说明';
  const rich=typeof root.r27FillRichTooltip==='function'&&root.r27FillRichTooltip(el,card,title);
  if(!rich)buildDetail(el,card,title);
  return card;
 },action};
 function providerFor(el){
  if(!(el instanceof Element)||el.closest('#atlas'))return null;
  let best=null;
  // Most specific DOM anchor wins; explicit ordinary detail wins on an equal anchor.
  for(const p of [localDetail,...providers]){
   const anchor=el.closest(p.selector);if(!anchor||anchor.closest('#atlas'))continue;
   if(!best||best.anchor!==anchor&&best.anchor.contains(anchor))best={anchor,provider:p};
  }
  return best;
 }
 function registerProvider(p){
  if(!p||typeof p.selector!=='string'||typeof p.build!=='function')return false;
  providers.push(p);if(document.body)prepare(document.body);return true;
 }
 function prepare(base){
  const titled=[];if(base instanceof Element&&base.hasAttribute('title'))titled.push(base);if(base?.querySelectorAll)titled.push(...base.querySelectorAll('[title]'));for(const el of titled)nativeTitle(el);
  for(const p of [localDetail,...providers]){
   const nodes=[];if(base instanceof Element&&base.matches(p.selector))nodes.push(base);if(base?.querySelectorAll)nodes.push(...base.querySelectorAll(p.selector));
   for(const el of nodes){if(el.closest('#atlas'))continue;if(!native(el)&&!el.hasAttribute('tabindex'))el.tabIndex=0;
    if(!native(el)&&!el.hasAttribute('role')&&el.tagName!=='TR')el.setAttribute('role','button');
    if(!el.getAttribute('aria-label')&&!el.textContent.trim())el.setAttribute('aria-label',el.dataset.v021TipTitle||'查看说明');
   }
  }
 }
 function cancelPending(){if(pendingTimer!==null)clearTimeout(pendingTimer);pendingTimer=null;pending=null;}
 function cancelLeave(){if(leaveTimer!==null)clearTimeout(leaveTimer);leaveTimer=null;}
 function removeFrom(depth=0){
  cancelLeave();if(pending&&pending.depth>=depth)cancelPending();
  for(let i=stack.length-1;i>=depth;i--){
   const item=stack[i];clearTimeout(item.lockTimer);const ids=(item.anchor.getAttribute('aria-describedby')||'').split(/\s+/).filter(id=>id&&id!==item.card.id);
   if(ids.length)item.anchor.setAttribute('aria-describedby',ids.join(' '));else item.anchor.removeAttribute('aria-describedby');
   item.card.remove();
  }
  stack.splice(depth);
 }
 function hide(){cancelPending();removeFrom(0);}
 function hasOpen(){return !!stack.length;}
 function lock(item){
  if(!stack.includes(item))return;
  item.locked=true;item.card.classList.add('v029-card-locked');
  if(item.hint)item.hint.textContent='已固定 · 移入查阅 · Esc 关闭';
 }
 function position(item,depth){
  if(!readable(item.anchor)||!item.card.isConnected)return false;
  const r=item.anchor.getBoundingClientRect(),card=item.card,g=14,W=innerWidth,H=innerHeight;
  if(r.bottom<0||r.top>H||r.right<0||r.left>W)return false;
  card.style.maxHeight='';card.style.maxWidth=Math.max(90,W-2*g)+'px';
  let b=card.getBoundingClientRect(),left,top;
  const room=(axis,side)=>axis==='x'?(side==='before'?r.left-2*g:W-r.right-2*g):(side==='before'?r.top-2*g:H-r.bottom-2*g);
  const fit=(axis,side,size)=>room(axis,side)>=size;
  const clampPos=(n,dim,size)=>Math.max(g,Math.min(dim-size-g,n));
  if(depth>0){
   const parent=stack[depth-1].card.getBoundingClientRect();
   // Keep the ancestor in view whenever the viewport has a free column.
   if(W-parent.right-2*g>=b.width){left=parent.right+g;top=clampPos(r.top,H,b.height);}
   else if(parent.left-2*g>=b.width){left=parent.left-b.width-g;top=clampPos(r.top,H,b.height);}
  }
  if(left===undefined){
   const sideFirst=item.provider.id==='v023-person-preview';
   if(sideFirst&&(fit('x','after',b.width)||fit('x','before',b.width))){
    left=fit('x','after',b.width)?r.right+g:r.left-b.width-g;top=clampPos(r.top+(r.height-b.height)/2,H,b.height);
   }else if(fit('y','after',b.height)||fit('y','before',b.height)){
    left=clampPos(r.left+(r.width-b.width)/2,W,b.width);top=fit('y','after',b.height)?r.bottom+g:r.top-b.height-g;
   }else if(fit('x','after',b.width)||fit('x','before',b.width)){
    left=fit('x','after',b.width)?r.right+g:r.left-b.width-g;top=clampPos(r.top,H,b.height);
   }else{
    const down=room('y','after')>=room('y','before'),space=Math.max(70,room('y',down?'after':'before'));
    card.style.maxHeight=Math.min(H-2*g,space)+'px';b=card.getBoundingClientRect();
    left=clampPos(r.left+(r.width-b.width)/2,W,b.width);top=clampPos(down?r.bottom+g:r.top-b.height-g,H,b.height);
   }
  }
  card.style.left=clampPos(left,W,b.width)+'px';card.style.top=clampPos(top,H,b.height)+'px';
  return true;
 }
 function open(found,depth=0,pin=false,started=performance.now()){
  cancelPending();cancelLeave();
  if(!found||depth>=MAX_DEPTH||!readable(found.anchor))return false;
  const {anchor,provider}=found;
  if(stack[depth]?.anchor===anchor){if(pin)lock(stack[depth]);return true;}
  if(depth>0&&(!stack[depth-1]?.locked||!inside(stack[depth-1].card,anchor)))return false;
  let card;try{card=provider.build(anchor);}catch(error){console.error('hover card:',error);return false;}
  if(!(card instanceof HTMLElement))return false;
  removeFrom(depth);const baseId=provider.id||'v021-detail-tooltip';
  card.id=depth?baseId+'-level'+(depth+1):baseId;card.classList.add('v029-hover-card');
  card.dataset.v029Level=String(depth+1);card.setAttribute('role','tooltip');
  const hint=node('div','v029-card-hint','稍停即可固定 · 可继续查阅');card.append(hint);
  const parent=depth?stack[depth-1].container:null,container=parent||provider.container?.(anchor)||anchor.closest('dialog[open]')||document.body;
  const item={anchor,card,provider,container,locked:false,hint,lockTimer:null};stack.push(item);
  container.append(card);card.style.zIndex=String(container===document.body?200100+depth:100+depth);
  const ids=(anchor.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean);if(!ids.includes(card.id))ids.push(card.id);anchor.setAttribute('aria-describedby',ids.join(' '));
  prepare(card);
  if(!position(item,depth)){removeFrom(depth);return false;}
  if(pin)lock(item);else item.lockTimer=setTimeout(()=>lock(item),Math.max(0,LOCK_MS-(performance.now()-started)));
  return true;
 }
 function foundAt(target){
  const f=providerFor(target);if(!f)return null;const parent=cardIndex(f.anchor);
  return {found:f,depth:parent<0?0:parent+1};
 }
 function show(el,pin=false){const f=foundAt(el);return f?open(f.found,f.depth,pin):false;}
 function schedule(found,depth,wait=HOVER_MS){
  if(pending?.anchor===found.anchor&&pending.depth===depth)return;
  cancelPending();const started=performance.now();pending={anchor:found.anchor,depth};
  pendingTimer=setTimeout(()=>{if(pending?.anchor===found.anchor)open(found,depth,false,started);},wait);
 }
 function delayClose(depth=0,delay=GRACE_MS){
  cancelLeave();leaveTimer=setTimeout(()=>{if(depth===0&&!member(hoverTarget))hide();else if(depth>0&&cardIndex(hoverTarget)<depth&&!inside(stack[depth]?.anchor,hoverTarget))removeFrom(depth);},delay);
 }
 function pointerOver(e){
  if(e.pointerType==='touch')return;
  hoverTarget=e.target;
  if(e.target?.closest?.('#atlas')){hide();return;}
  if(member(e.target)){cancelLeave();if(pending?.depth===0&&pending.anchor!==stack[0]?.anchor)cancelPending();}
  const f=foundAt(e.target);if(!f||inside(f.found.anchor,e.relatedTarget))return;
  const {found,depth}=f;if(stack[depth]?.anchor===found.anchor){cancelPending();return;}
  if(depth>0){if(stack[depth-1]?.locked)schedule(found,depth);return;}
  cancelLeave();schedule(found,0,stack[0]?.locked?GRACE_MS:HOVER_MS);
 }
 function pointerOut(e){
  if(e.pointerType==='touch')return;
  hoverTarget=e.relatedTarget;
  if(pending&&!inside(pending.anchor,e.relatedTarget))cancelPending();
  if(!stack.length)return;
  if(member(e.relatedTarget)){cancelLeave();const i=cardIndex(e.relatedTarget);if(i>=0&&i<stack.length-1&&!inside(stack[i+1].anchor,e.relatedTarget))delayClose(i+1,GRACE_MS);return;}
  delayClose(0,stack[0].locked?GRACE_MS:20);
 }
 function activation(found){return typeof found.provider.action==='function'?!!found.provider.action(found.anchor):false;}
 function mount(){
  prepare(document.body);
  observer=new MutationObserver(records=>{
   for(let i=0;i<stack.length;i++)if(!readable(stack[i].anchor)){removeFrom(i);break;}
   if(pending&&!readable(pending.anchor))cancelPending();
   for(const record of records){if(record.type==='attributes'&&record.attributeName==='title')prepare(record.target);else for(const n of record.addedNodes)if(n instanceof Element&&!n.classList.contains('v029-hover-card'))prepare(n);}
  });
  observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['title','hidden','aria-hidden']});
  document.addEventListener('pointerover',pointerOver);
  document.addEventListener('pointerout',pointerOut);
  document.addEventListener('focusin',e=>{const f=foundAt(e.target),pointerFocus=modality!=='keyboard'&&f&&f.found.anchor===pointerAnchor&&performance.now()-pointerStamp<250;if(f&&!pointerFocus)open(f.found,f.depth,false);else if(!f&&!member(e.target))hide();});
  document.addEventListener('focusout',e=>{if(modality==='keyboard'&&stack.length&&!member(e.relatedTarget))delayClose(0);});
  document.addEventListener('pointerdown',e=>{modality=e.pointerType==='touch'?'touch':'mouse';hoverTarget=e.target;pointerAnchor=providerFor(e.target)?.anchor||null;pointerStamp=performance.now();if(!member(e.target)&&!pointerAnchor)hide();},true);
  document.addEventListener('click',e=>{
   const f=foundAt(e.target);if(!f)return;
   const {found,depth}=f,realAction=activation(found),current=stack[depth]?.anchor===found.anchor;
   if(realAction&&modality!=='touch'){if(depth===0)hide();return;}
   if(realAction&&modality==='touch'&&current&&stack[depth]?.locked){hide();return;}
   e.preventDefault();e.stopImmediatePropagation();
   if(current&&stack[depth]?.locked&&!realAction){if(modality!=='keyboard')removeFrom(depth);return;}
   open(found,depth,true);
  },true);
  document.addEventListener('keydown',e=>{
   modality='keyboard';
   if(e.key==='Escape'&&hasOpen()){hide();e.preventDefault();e.stopImmediatePropagation();return;}
   const f=foundAt(e.target);if(!f)return;const {found,depth}=f,item=stack[depth];
   if(item?.anchor===found.anchor&&!activation(found)&&item.card.scrollHeight>item.card.clientHeight&&['ArrowDown','ArrowUp','PageDown','PageUp','Home','End'].includes(e.key)){
    const d=e.key==='ArrowDown'?40:e.key==='ArrowUp'?-40:e.key==='PageDown'?item.card.clientHeight*.8:e.key==='PageUp'?-item.card.clientHeight*.8:e.key==='Home'?-item.card.scrollHeight:item.card.scrollHeight;
    item.card.scrollTop+=d;e.preventDefault();return;
   }
   if(!native(found.anchor)&&(e.key==='Enter'||e.key===' ')){e.preventDefault();if(activation(found)){hide();found.anchor.click();}else open(found,depth,true);}
  },true);
  document.addEventListener('scroll',e=>{if(!stack.length)return;const scrolledCard=cardIndex(e.target);if(scrolledCard<0){hide();return;}for(let i=scrolledCard+1;i<stack.length;i++)if(!position(stack[i],i)){removeFrom(i);break;}},true);
  root.addEventListener('resize',hide);root.addEventListener('blur',hide);document.addEventListener('visibilitychange',()=>{if(document.hidden)hide();});
 }
 root.V021DetailTooltip=Object.freeze({prepare,show,hide,hasOpen,registerProvider});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})(typeof window==="undefined"?null:window);
