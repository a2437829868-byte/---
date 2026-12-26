/* V0.23: one scoped person-preview surface for every existing data-person link. */
(function(root){
 'use strict';
 if(!root||typeof document==='undefined'||root.V023PersonPreview)return;
 const selector='[data-person]', tooltipId='v023-person-preview', competing='[data-v021-tip],[data-r19-trait]';
 let active=null,tip=null,pending=null,timer=null,origin=null,modality='keyboard';
 const inside=(el,target)=>!!el&&target instanceof Node&&el.contains(target);
 const trigger=e=>e.target instanceof Element?e.target.closest(selector):null;
 const native=e=>e.matches('button,a[href],input,select,textarea,summary');
 const readable=el=>!!el?.isConnected&&!el.closest('[hidden],[aria-hidden="true"]')&&!el.disabled&&el.getClientRects().length>0;
 function cancel(){if(timer!==null)clearTimeout(timer);timer=null;pending=null;}
 function hide(){
  cancel();
  if(active){
   const ids=(active.getAttribute('aria-describedby')||'').split(/\s+/).filter(id=>id&&id!==tooltipId);
   if(ids.length)active.setAttribute('aria-describedby',ids.join(' '));else active.removeAttribute('aria-describedby');
  }
  tip?.remove();active=null;tip=null;origin=null;
 }
 function viewModel(id){
  if(typeof roleAccess==='undefined'||typeof BY==='undefined'||typeof ledger==='undefined'||!roleAccess.canSeePerson(id))return null;
  const person=BY[id],seat=roleAccess.visibleSeat(id);if(!person||!seat)return null;
  const current=roleAccess.get(),self=current.actor===id,emperor=roleAccess.isEmpire(current);
  const full=self||emperor||(typeof r11VisibleSeats==='function'&&r11VisibleSeats(id,self).length===(ledger.officeSeats?.(id)||[]).length);
  const d=ledger.developmentProfile?.(id),mods=d?.modifiers||{},modKeys={军事:'military',行政:'administration',廉洁:'integrity',外交:'diplomacy'};
  const stats=Object.entries(PEOPLE_V04.stats(person)).map(([name,base])=>[name,Math.max(0,Math.min(100,base+(mods[modKeys[name]]||0)))]);
  const title=full&&typeof ledger.conclusion==='function'?ledger.conclusion(id):typeof r11SeatTitle==='function'?r11SeatTitle(seat):seat.office;
  const where=seat.area==='全国'||seat.area==='帝国'?'长安朝廷':seat.area?(typeof nameOf==='function'?nameOf(seat.area):seat.area):'暂无实任';
  // The exact same complete-power rule as the full dossier; no private treasury or pay data.
  const power=full?ledger.career?.profile?.(id)?.power:null;
  const favor=!self&&ledger.interactionReachable?.(id)?ledger.relationships?.favor?.(id,current.actor):null;
  const traits=Array.isArray(d?.traits)?d.traits:[];
  return {person,title:title||seat.office||'未任',where,stats,power,favor,traits,self,portrait:typeof portraitV013==='function'?portraitV013(person):null};
 }
 function node(tag,cls,content){const e=document.createElement(tag);if(cls)e.className=cls;if(content!==undefined&&content!==null)e.textContent=String(content);return e;}
 function compose(m){
  const box=node('div','v023-preview'),header=node('div','v023-preview-header'),portrait=node('div','v023-preview-portrait'),p=m.person;
  const surname=node('span','v023-preview-monogram',(p.name||'？').slice(0,1));portrait.append(surname);
  if(m.portrait){
   const img=node('img','');img.src=m.portrait;img.alt='';img.width=72;img.height=72;
   img.addEventListener('error',()=>img.remove(),{once:true});portrait.append(img);
  }
  const details=node('div','v023-preview-headtext');
  details.append(node('small','v023-preview-kicker',(m.self?'当前扮演 · ':'人物略传 · ')+(m.person.identity||m.person.era||'群英会')));
  details.append(node('h3','',p.name||'未名'));
  details.append(node('div','v023-preview-office',m.title));
  details.append(node('small','v023-preview-meta',[p.age!=null?p.age+' 岁':'',p.sex,p.era,m.where].filter(Boolean).join(' · ')));
  header.append(portrait,details);box.append(header);
  const stats=node('div','v023-preview-stats');stats.setAttribute('aria-label','人物六维能力（含特质修正）');
  for(const [label,value] of m.stats){
   const stat=node('div','v023-preview-stat'), bar=node('span','v023-preview-bar');
   bar.style.setProperty('--v023-progress',value+'%');stat.append(node('small','',label),node('b','',value),bar);stats.append(stat);
  }
  box.append(stats);
  const metrics=node('div','v023-preview-metrics');
  if(Number.isFinite(m.power)){const item=node('div','');item.append(node('small','','累积权势'),node('b','',typeof fmt==='function'?fmt(m.power):m.power));metrics.append(item);}
  if(Number.isFinite(m.favor)){const item=node('div','');item.append(node('small','','对我的好感'),node('b','',m.favor));metrics.append(item);}
  if(metrics.childElementCount)box.append(metrics);
  if(m.traits.length){
   const traits=node('div','v023-preview-traits');traits.append(node('small','','特质'));
   const list=node('div','v023-preview-traitlist');for(const trait of m.traits.slice(0,4))list.append(node('span','',trait.name||trait.id||'未名'));
   if(m.traits.length>4)list.append(node('span','v023-preview-more','另 '+(m.traits.length-4)+' 项'));traits.append(list);box.append(traits);
  }
  box.append(node('small','v023-preview-foot','点击人物查阅完整档案'));
  return box;
 }
 function place(){
  if(!active||!tip||!readable(active))return hide();
  const r=active.getBoundingClientRect(),b=tip.getBoundingClientRect(),g=10,maxX=innerWidth-b.width-g,maxY=innerHeight-b.height-g;
  if(r.bottom<0||r.top>innerHeight||r.right<0||r.left>innerWidth)return hide();
  let x,y;
  // Prefer an adjacent side to avoid obscuring the row being examined.
  if(r.right+b.width+g<innerWidth){x=r.right+g;y=r.top+(r.height-b.height)/2;}
  else if(r.left-b.width-g>=0){x=r.left-b.width-g;y=r.top+(r.height-b.height)/2;}
  else{x=r.left+(r.width-b.width)/2;y=r.bottom+b.height+g<innerHeight?r.bottom+g:r.top-b.height-g;}
  tip.style.left=Math.max(g,Math.min(maxX,x))+'px';tip.style.top=Math.max(g,Math.min(maxY,y))+'px';
 }
 function show(el,how){
  cancel();if(!readable(el)||el.matches(competing))return;
  const id=el.dataset.person,vm=typeof roleAccess!=='undefined'&&typeof roleAccess.withSnapshot==='function'?roleAccess.withSnapshot(()=>viewModel(id)):viewModel(id);
  if(!vm)return hide();
  hide();root.V021DetailTooltip?.hide();root.r19TooltipDismiss?.();
  active=el;origin=how;tip=compose(vm);tip.id=tooltipId;tip.dataset.actor=id;tip.setAttribute('role','tooltip');
  const ids=(el.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean);if(!ids.includes(tooltipId))ids.push(tooltipId);el.setAttribute('aria-describedby',ids.join(' '));
  document.body.append(tip);place();
 }
 function prepare(base){
  const rows=[];if(base instanceof Element&&base.matches(selector))rows.push(base);
  if(base?.querySelectorAll)rows.push(...base.querySelectorAll(selector));
  for(const el of rows){if(!native(el)){if(!el.hasAttribute('tabindex'))el.tabIndex=0;if(!el.hasAttribute('role')&&el.tagName!=='TR')el.setAttribute('role','button');}}
 }
 function mount(){
  prepare(document.body);
  const observer=new MutationObserver(records=>{
   if(active&&(!readable(active)||typeof roleAccess==='undefined'||!roleAccess.canSeePerson(active.dataset.person)))hide();
   if(pending&&!readable(pending))cancel();
   for(const record of records)for(const n of record.addedNodes)if(n instanceof Element&&n!==tip)prepare(n);
  });
  observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','aria-hidden','data-person']});
  document.addEventListener('pointerover',e=>{
   if(e.pointerType==='touch')return;
   if(e.target instanceof Element&&e.target.closest(competing)){if(active||pending)hide();return;}
   const el=trigger(e);if(!el||inside(el,e.relatedTarget))return;
   if(active===el)return;
   hide();pending=el;timer=setTimeout(()=>{if(pending===el)show(el,'hover');},170);
  },true);
  document.addEventListener('pointerout',e=>{
   const el=trigger(e);if(!el||inside(el,e.relatedTarget))return;
   if(pending===el)cancel();
   if(active===el&&origin!=='focus')hide();
  },true);
  document.addEventListener('focusin',e=>{
   if(e.target instanceof Element&&e.target.closest(competing)){hide();return;}
   const el=trigger(e);if(el&&modality!=='touch'&&modality!=='mouse')show(el,'focus');else if(active&&el!==active)hide();
  },true);
  document.addEventListener('focusout',e=>{if(active&&!inside(active,e.relatedTarget)&&origin==='focus')hide();},true);
  document.addEventListener('pointerdown',e=>{modality=e.pointerType==='touch'?'touch':'mouse';hide();},true);
  document.addEventListener('click',()=>hide(),true);
  document.addEventListener('keydown',e=>{
   modality='keyboard';
   if(e.key==='Escape'&&(active||pending)){hide();e.preventDefault();e.stopPropagation();return;}
   const el=trigger(e);
   if(el&&!native(el)&&(e.key==='Enter'||e.key===' ')&&typeof roleAccess!=='undefined'&&roleAccess.canSeePerson(el.dataset.person)){
    e.preventDefault();el.click();return;
   }
   if(el&&e.key!=='Tab'&&!active&&e.key!=='Enter'&&e.key!==' '&&e.key!=='Escape')show(el,'focus');
  },true);
  document.addEventListener('scroll',()=>hide(),true);
  root.addEventListener('resize',hide);root.addEventListener('blur',hide);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)hide();});
 }
 root.V023PersonPreview=Object.freeze({hide});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})(typeof window==='undefined'?null:window);
