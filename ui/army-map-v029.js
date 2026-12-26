/* V0.29 fictional map interaction. All authority and movement remain in the game ledger. */
(function(root){
'use strict';
if(!root||typeof document==='undefined')return;
let selection=null,noticeTimer=null;
const BAR='v029-army-map-order',NOTICE='v029-army-map-status',byId=id=>document.getElementById(id);
function current(){return typeof roleCurrent==='function'?roleCurrent():null;}
function unit(key){if(typeof ledger==='undefined'||typeof ledger.militaryInfo!=='function')return null;const u=ledger.militaryInfo(key);return u?.mobile?u:null;}
function allowed(key){
 if(current()?.office!=='皇帝'||!unit(key)||typeof ledger.armyMarchPlan!=='function'||typeof ledger.requestArmyMarch!=='function')return false;
 if(typeof ledger.canDirectArmyMarch==='function')return !!ledger.canDirectArmyMarch(key);
 if(typeof ledger.canSetMinistryMobilization==='function')return !!ledger.canSetMinistryMobilization(key);
 const m=ledger.armyMandate?.(key);
 return !!m&&!!m.active&&m.owner==='帝国';
}
function make(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=text;return el;}
function status(text,good=false){
 let n=byId(NOTICE);if(!n){n=make('div','v029-map-status');n.id=NOTICE;n.setAttribute('role','status');document.body.append(n);}
 clearTimeout(noticeTimer);n.textContent=text||'';n.hidden=!text;n.classList.toggle('v029-map-good',good);
 if(text)noticeTimer=setTimeout(()=>n.hidden=true,7000);
}
function bar(){
 let el=byId(BAR);if(el)return el;
 el=make('section','v029-map-order');el.id=BAR;el.hidden=true;el.setAttribute('aria-label','地图移驻选点');
 const body=make('div','v029-map-order-content'),caption=make('small','','御令 · 地图选址'),title=make('strong','v029-map-order-name'),hint=make('span','v029-map-order-hint','点击郡治或州府，拖动 / 缩放地图不会提交军令。'),message=make('div','v029-map-order-message');message.setAttribute('role','status');body.append(caption,title,hint,message);
 const cancel=make('button','v029-map-order-cancel','取消  Esc');cancel.type='button';cancel.onclick=()=>v029CancelMapOrder();el.append(body,cancel);document.body.append(el);return el;
}
function errorInBar(text){const el=bar();el.querySelector('.v029-map-order-message').textContent=text||'';}
function v029CancelMapOrder(notice=''){
 selection=null;document.body.removeAttribute('data-v029-map-order');bar().hidden=true;
 if(notice)status(notice,false);
 return true;
}
function v029StartMapOrder(key){
 if(!allowed(key)){v029CancelMapOrder();status('当前身份无权直接下达该军地图移驻令。');return false;}
 const u=unit(key);if(!u)return false;
 // User explicitly chose the map. Close only game drawers and the army dossier.
 const dossier=byId('v029-army-record');if(dossier?.open)dossier.close();
 if(typeof openPanel==='function')openPanel(null);
 selection={key,actor:ledger.playerActor};document.body.dataset.v029MapOrder='true';
 const el=bar();el.querySelector('.v029-map-order-name').textContent=u.name+' · '+(typeof nameOf==='function'?nameOf(u.location):u.location);
 errorInBar('');el.hidden=false;const n=byId(NOTICE);if(n)n.hidden=true;return true;
}
function stillAllowed(){return !!selection&&selection.actor===ledger.playerActor&&allowed(selection.key);}
function destination(target){
 if(!target?.closest)return null;
 const county=target.closest('[data-cmd]')?.dataset.cmd;
 if(county&&typeof CM!=='undefined'&&Object.prototype.hasOwnProperty.call(CM,county))return county;
 const province=target.closest('[data-prov]')?.dataset.prov;
 if(province&&typeof ledger!=='undefined'){
  const plan=ledger.plans?.[province],first=plan?.keys?.[0];
  if(first&&typeof CM!=='undefined'&&Object.prototype.hasOwnProperty.call(CM,first))return first;
 }
 return null;
}
function v029HandleArmyMapClick(target){
 const flag=target?.closest?.('[data-v027-unit]');
 if(selection){
  if(!stillAllowed()){v029CancelMapOrder('身份或军令权限已变化，已取消地图选址。');return true;}
  const dest=destination(target);
  if(!dest){errorInBar('请选择实际郡治或州府，不会向空白区域发令。');return true;}
  const key=selection.key,name=typeof nameOf==='function'?nameOf(dest):dest,actor=ledger.playerActor;
  if(unit(key)?.location===dest){errorInBar(name+' 已是该军当前驻地，请另选。');return true;}
  const plan=ledger.armyMarchPlan(key,dest,actor);
  if(!plan?.ok){errorInBar(name+'：'+(plan?.message||'无法下令'));return true;}
  const result=ledger.requestArmyMarch(key,dest,actor);
  if(!result?.ok){errorInBar(name+'：'+(result?.message||'军令未获受理'));return true;}
  v029CancelMapOrder();
  if(typeof refreshAfterStateChange==='function')refreshAfterStateChange();
  status(name+' · '+(result.message||'移驻令已记录，按游戏季度结算执行。'),true);return true;
 }
 if(!flag)return false;
 if(typeof v029OpenArmy==='function'&&v029OpenArmy(flag.dataset.v027Unit))return true;
 status('当前身份无权查阅该军档案。');return true;
}
// Public map focus for a genuine saved fictional report location. Only the
// existing role-gated dossier may disclose jurisdiction-specific information.
function v030FocusBattleLocation(area){
 if(typeof area!=='string'||typeof nodeFor!=='function'||typeof sites==='undefined')return false;
 const n=nodeFor(area);if(!Number.isInteger(n)||n<0||n>=sites.length)return false;
 const p=points[n]||{x:sites[n][1],y:sites[n][2]};if(!p||![p.x,p.y].every(Number.isFinite))return false;
 if(selection)v029CancelMapOrder();
 for(const d of document.querySelectorAll('dialog[open]'))d.close();
 openPanel(null);k=Math.max(k,2.6);cx=p.x;cy=p.y;
 if(typeof r27ClearRegionTips==='function')r27ClearRegionTips();
 if(typeof V021DetailTooltip!=='undefined')V021DetailTooltip.hide();
 if(typeof roleAccess!=='undefined'&&roleAccess.canRead(area,'military')){
  if(typeof CM!=='undefined'&&Object.hasOwn(CM,area)){showCommandery(area);}
  else if(n>143&&typeof showPost==='function'){if(!showRoads)toggleRoads(true);showPost(n);}
 }
 render();return true;
}
function mount(){
 bar();const atlas=byId('atlas');
 // Capture keyboard activation before the legacy flag's own handler.
 atlas?.addEventListener('keydown',e=>{
  if((e.key==='Enter'||e.key===' ')&&e.target?.closest?.('[data-v027-unit]')){
   e.preventDefault();e.stopImmediatePropagation();v029HandleArmyMapClick(e.target);
  }
 },true);
 document.addEventListener('keydown',e=>{
  if(selection&&e.key==='Escape'){e.preventDefault();e.stopPropagation();v029CancelMapOrder();}
 },true);
 const check=()=>{if(selection&&!stillAllowed())v029CancelMapOrder('身份或军令权限已变化，已取消地图选址。');};
 const observer=new MutationObserver(check);
 const header=byId('masthead');if(header)observer.observe(header,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-label']});
}
root.v030FocusBattleLocation=v030FocusBattleLocation;root.v029CanStartMapOrder=allowed;root.v029StartMapOrder=v029StartMapOrder;
root.v029CancelMapOrder=v029CancelMapOrder;root.v029HandleArmyMapClick=v029HandleArmyMapClick;
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})(typeof window==='undefined'?null:window);
