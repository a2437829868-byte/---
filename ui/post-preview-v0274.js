/* V0.27.4 关隘渡口概览：仅非地图管理入口，按现任席位即时生成。
 * 沿用 V0.27 富卡片悬浮及既有点击/封关交互，不提供虚构贸易量。 */
const r274PostSelector='button[data-role-area],a[data-role-area],button[data-role-post],a[data-role-post],button[data-gate],[data-v0274-post]';
function postEscapeV0274(x){return String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function postIndexV0274(name){
 if(typeof sites==='undefined'||typeof A==='undefined'||!Object.hasOwn(A.posts||{},name))return -1;
 return sites.findIndex((row,i)=>i>=144&&row[0]===name);
}
function postPreviewAttrV0274(name){
 return typeof name==='string'&&typeof POST_BADGES_V0274!=='undefined'&&Object.hasOwn(POST_BADGES_V0274,name)?' data-v0274-post="'+postEscapeV0274(name)+'"':'';
}
function postCardV0274(name){
 const i=postIndexV0274(name);if(i<0)return null;
 const s=roleCurrent(),station=A.posts[name],site=sites[i],type=station.office==='关将'?'关隘':'渡口';
 const summary=roleAccess.canRead(name,'summary',s),military=roleAccess.canRead(name,'military',s);
 const meta={kind:'region',area:name,icon:type,subtitle:type+' · '+(summary?nameOf(ledger.recruitPayer(name)):'地理档案'),flavor:site[3]||'',metrics:[],sections:[]};
 if(!summary){meta.badge='权限外';meta.note='本处不在当前辖域，通行状态与驻防内部情报限阅。';return meta;}
 const sealed=blocked.has(i);
 meta.badge=sealed?'已封锁':'准许通行';
 meta.metrics.push({label:'通行',value:sealed?'封锁':'准许',tone:sealed?'bad':'good'},{label:'要津类型',value:type==='关隘'?'陆路关门':'水路津渡'});
 if(!military){meta.note='仅阅辖域通行情报；守军兵力、守将及军务细目限阅。';return meta;}
 // These posts are fixed garrisons in the actual opening and saved roster.
 // militaryInfo() may not expose post metrics in older saves; use live office
 // roster for immutable troop/horse counts, never fabricate missing values.
 const m=typeof ledger.militaryInfo==='function'?ledger.militaryInfo(name):null;
 const items=[];
 const identity=roleAccess.canSeeSeat(station,s)&&roleAccess.canSeePerson(station.actor,s);
 if(identity)items.push({label:'驻防主将',value:station.office+' · '+(BY[station.actor]?.name||station.name)});
 const troops=m?.troops??station.troops,horses=m?.horses??station.horses;
 if(Number.isFinite(troops))items.push({label:'固定守军',value:fmt(troops)+' 人'});
 if(Number.isFinite(horses))items.push({label:'战马',value:fmt(horses)+' 匹'});
 if(Number.isFinite(m?.readiness))items.push({label:'战备',value:Math.round(m.readiness)+'%'});
 if(items.length)meta.sections.push({title:'驻防军情 · 本职可阅',items,compact:true});
 const own=s.actor===station.actor&&s.area===name;
 meta.note=own?'点击查阅驻地详情；仅本处守将可封关或启渡。':'点击查阅驻地详情；非本处守将不得操作通行。';
 return meta;
}
function postDetailHeadingV0274(name,geo){
 const i=postIndexV0274(name);if(i<0)return '';
 const s=roleCurrent(),station=A.posts[name],type=station.office==='关将'?'关隘':'渡口',summary=roleAccess.canRead(name,'summary',s),military=roleAccess.canRead(name,'military',s);
 const status=summary?(blocked.has(i)?'已封锁':'准许通行'):'权限外';
 return '<div class="v274-post-heading"><span class="v274-post-heading-emblem" tabindex="0" role="button" aria-label="查看'+postEscapeV0274(name)+'概略"'+postPreviewAttrV0274(name)+'>'+regionBadgeV0272(name,{size:64})+'</span>'+
 '<div class="v274-post-heading-title"><small>'+type+' · '+postEscapeV0274(summary?nameOf(ledger.recruitPayer(name)):'地理档案')+'</small><h3>'+postEscapeV0274(name)+'</h3><p>'+postEscapeV0274(geo||sites[i][3]||'')+'</p></div>'+
 '<span class="v274-post-status '+(status==='准许通行'?'v274-open':status==='已封锁'?'v274-closed':'v274-restricted')+'">'+postEscapeV0274(status)+'</span></div>';
}
function r274Hit(el){
 if(!el?.closest||el.closest('#atlas'))return null;
 const hit=el.closest(r274PostSelector);if(!hit||hit.closest('#atlas,select'))return null;
 let name=hit.dataset.v0274Post||hit.dataset.rolePost||hit.dataset.roleArea;
 if(!name&&hit.matches('button[data-gate]')&&typeof sites!=='undefined')name=sites[Number(hit.dataset.gate)]?.[0];
 if(typeof name!=='string'||postIndexV0274(name)<0)return null;
 return {hit,name};
}
function r274Decorate(node){
 if(!(node instanceof Element)||node.closest('#atlas'))return;
 const all=[];if(node.matches(r274PostSelector))all.push(node);
 all.push(...node.querySelectorAll(r274PostSelector));
 for(const el of all){
  const found=r274Hit(el);if(!found||found.hit!==el)continue;
  const {hit,name}=found;
  hit.dataset.v0274Post=name;
  if(hit.matches('button,a')&&!hit.querySelector('.r272-region-badge')){
   const badge=document.createElement('span');badge.className='v274-post-entry-icon';
   badge.innerHTML=regionBadgeV0272(name,{size:26});
   hit.classList.add('v274-post-entry');hit.prepend(badge);
  }
 }
}
function r274Prepare(e){
 const found=r274Hit(e.target);if(!found)return;
 const {hit,name}=found;
 if(e.type==='pointerover'&&(e.pointerType==='touch'||hit.contains(e.relatedTarget)))return;
 const meta=roleAccess.withSnapshot(()=>postCardV0274(name));if(!meta)return;
 hit.dataset.v027Card=JSON.stringify(meta);hit.dataset.v021TipTitle=name;
 hit.dataset.v021Tip=[meta.subtitle,meta.flavor,meta.badge,...meta.metrics.map(x=>x.label+'：'+x.value),...meta.sections.flatMap(section=>[section.title,...(section.items||[]).map(x=>x.label+'：'+x.value)]),meta.note].filter(Boolean).join('\n');
 // The existing role/frame reset cleans every registered region tip, including
 // posts. No cached identity, numbers or permissions survive a role switch.
 hit.dataset.r27RegionDecorated='1';if(typeof r27RegionTips!=='undefined')r27RegionTips.add(hit);
}
if(typeof document!=='undefined'){
 document.addEventListener('pointerover',r274Prepare,true);
 document.addEventListener('focusin',r274Prepare,true);
 const mount=()=>{
  r274Decorate(document.body);
  new MutationObserver(records=>{for(const rec of records)for(const n of rec.addedNodes){
   if(n instanceof Element)r274Decorate(n);
   else if(n.nodeType===Node.TEXT_NODE&&rec.target instanceof Element&&rec.target.matches('button[data-gate]'))r274Decorate(rec.target);
  }}).observe(document.body,{childList:true,subtree:true});
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
}
