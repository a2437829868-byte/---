/* V0.21 one delegated, accessible tooltip for plain game detail text. */
(function(root){
 'use strict';
 if(typeof document==='undefined'||!root||root.V021DetailTooltip)return;
 let active=null,tip=null,pinned=false,timer=null,observer=null;
 const selector='[data-v021-tip]';
 const trigger=e=>e?.target instanceof Element?e.target.closest(selector):null;
 const native=e=>e.matches('button,input,select,textarea,a[href],summary,[contenteditable="true"]');
 const action=e=>{if(e?.dataset?.r27RegionDecorated&&e.closest('#atlas'))return true;if(!native(e)||e.classList.contains('v021-info-mark'))return false;if(!e.matches('button'))return true;return e.type==='submit'||typeof e.onclick==='function'||Object.keys(e.dataset).some(k=>!k.startsWith('v021Tip'));};
 function prepare(rootNode){
  const nodes=[];if(rootNode instanceof Element&&rootNode.matches(selector))nodes.push(rootNode);
  if(rootNode?.querySelectorAll)nodes.push(...rootNode.querySelectorAll(selector));
  for(const el of nodes){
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
  if(active.dataset.r27Anchor){try{const a=JSON.parse(active.dataset.r27Anchor);if(Number.isFinite(a.x)&&Number.isFinite(a.y))r={left:a.x-4,right:a.x+4,top:a.y-4,bottom:a.y+4,width:8,height:8};}catch{}}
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
  if(!el?.isConnected||!el.dataset.v021Tip?.trim())return;
  hide();if(typeof root.r19TooltipDismiss==="function")root.r19TooltipDismiss();else root.r19ClearTooltip?.();active=el;pinned=pin;
  tip=document.createElement('div');tip.className='v021-detail-tooltip';tip.id='v021-detail-tooltip';tip.setAttribute('role','tooltip');
  const title=el.dataset.v021TipTitle||'说明';
  const rich=typeof root.r27FillRichTooltip==='function'&&root.r27FillRichTooltip(el,tip,title);
  if(!rich){
  const head=document.createElement('h4');head.textContent=title;tip.append(head);
  const body=document.createElement('div');body.className='v021-detail-body';
  const lines=el.dataset.v021Tip.split(/\r?\n/);
  if(lines.length===1){body.textContent=lines[0];}
  else{
   for(const line of lines){
    if(!line.trim())continue;
    const row=document.createElement('div');row.className='v021-detail-line';row.textContent=line;
    if(/^(?:合计|总计|预计合计|Total)\s*[：:]/u.test(line.trim()))row.classList.add('v021-detail-total');
    body.append(row);
   }
  }
  tip.append(body);
  }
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
   for(const record of records)for(const node of record.addedNodes)if(node instanceof Element&&node!==tip)prepare(node);
  });
  observer.observe(document.body,{childList:true,subtree:true});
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
