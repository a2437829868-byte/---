/* V0.27.3 military desk: compact, read-only projections over the existing army and equipment ledger. */
const v273Disclosure=new Map();
function v273Metric(label,value,tip='',tone=''){
 return '<div class="v273-metric '+esc(tone)+'"'+(tip?v03Tip(label,tip):'')+'><small>'+esc(label)+'</small><b>'+esc(String(value??'—'))+'</b></div>';
}
function v273Fold(key,title,inside,summary='',open=false){
 const k=ledger.playerActor+'|'+key,visible=v273Disclosure.has(k)?v273Disclosure.get(k):open;
 return '<details class="v273-fold" data-v273-fold="'+esc(k)+'"'+(visible?' open':'')+'><summary><strong>'+esc(title)+'</strong><small>'+esc(summary)+'</small><i aria-hidden="true">›</i></summary><div class="v273-fold-content">'+inside+'</div></details>';
}
function v273Coverage(u){const g=u?.equipmentCoverage||{};return [['兵械',g.weapon],['护甲',g.armor],['马具',g.mount]].map(([n,v])=>'<span class="v273-coverage-chip"><small>'+n+'</small><b>'+v03Pct(v)+'</b></span>').join('');}
function v273Amount(n,unit){return Number.isFinite(Number(n))?fmt(Number(n))+' '+unit:'—';}
function v273Commander(u){return u?.commanderName||v03Commander(u?.commander)||'未任';}
function v273Current(u,a){return v03Area(u.location?.name||u.location?.key||u.location||a);}
function v273State(u){return u.mutiny?'军队哗变':u.order?u.order.status+' · '+v03Area(u.order.destination):'驻扎';}
function v273Art(u,a){
 if(u.mobile&&typeof ARMY_FLAGS_V027!=='undefined'&&ARMY_FLAGS_V027.unitVisible(u))return ARMY_FLAGS_V027.svg(ARMY_FLAGS_V027.safe(u.flag,u.area));
 return typeof regionBadgeV0272==='function'?regionBadgeV0272(a,{size:44}):'<span class="v273-seal">軍</span>';
}
function v273Row(u,a,{selected=false,roster=false}={}){
 const key=u.area||a,name=u.mobile?u.name||v03Area(a)+'机动军':v03Area(a)+'守军',state=v273State(u),current=v273Current(u,a),command=v273Commander(u);
 const flag=u.mobile&&typeof ARMY_FLAGS_V027!=='undefined'&&ARMY_FLAGS_V027.unitVisible(u)?'<button class="v273-flag-action" data-v027-open="'+esc(key)+'" type="button" aria-label="查阅或更定 '+esc(name)+'军旗">军旗</button>':'';
 const standard=u.mobile&&typeof ARMY_FLAGS_V027!=='undefined'&&ARMY_FLAGS_V027.unitVisible(u)?ARMY_FLAGS_V027.label(ARMY_FLAGS_V027.safe(u.flag,u.area)):'';
 return '<article class="v273-unit '+(selected?'v273-selected':'')+'" data-v273-unit="'+esc(key)+'"><div class="v273-unit-identity"><span class="v273-unit-art"'+(standard?r21Tip('军中旗号',standard):'')+'>'+v273Art(u,a)+'</span><div><strong>'+esc(name)+'</strong><small>'+esc(command)+' · '+(u.mobile?'机动军':'固定守军')+'</small><span class="v273-location">'+esc(current)+' · '+esc(state)+'</span></div></div><div class="v273-unit-metrics">'+v273Metric('兵员',v273Amount(u.troops,'人'))+v273Metric('实战战斗力',v03Fmt(u.combat),v22CombatDetail(u))+v273Metric('操练度',v03Pct(u.training))+v273Metric(u.hasSettlement?'实领饷率':'预计实领',v03Pct(u.receivedRate),u.hasSettlement?v22ActualPayDetail(u):'',Number(u.receivedRate)<70?'v273-warning':'')+'</div><div class="v273-gear">'+v273Coverage(u)+'</div><div class="v273-row-actions">'+flag+(roster?'<button type="button" data-v273-select="'+esc(key)+'" aria-pressed="'+selected+'">'+(selected?'已选 · 详览':'查看')+' ›</button>':'')+'</div></article>';
}
function v273ImperialOverview(armies){
 const s=roleCurrent(),states=Object.keys(A.provinces).filter(a=>ledger.realm(a)==='帝国'&&roleAccess.canRead(a,'military',s)),counties=Object.keys(CM).filter(a=>ledger.realm(a)==='帝国'&&roleAccess.canRead(a,'military',s)),posts=Object.keys(A.posts).filter(a=>ledger.realm(a)==='帝国'&&roleAccess.canRead(a,'military',s));
 const troops=keys=>keys.reduce((x,k)=>x+(ledger.militaryInfo(k)?.troops||0),0),postTroops=[...states,...counties].reduce((n,k)=>n+Math.max(0,(ledger.forecast(k)?.troops||0)-(ledger.militaryInfo(k)?.troops||0)),0),mobile=armies.reduce((x,u)=>x+Number(u.troops||0),0);
 return '<div class="v273-overview"><div><small>帝国武备 · 本职可阅</small><h2>军政簿籍</h2><p>固定守军与机动军分别核算</p></div><div class="v273-overview-metrics">'+v273Metric('机动军 '+armies.length+' 支',fmt(mobile)+' 人')+v273Metric('州府守军',fmt(troops(states))+' 人')+v273Metric('各郡守军',fmt(troops(counties))+' 人')+v273Metric('关渡守军',fmt(postTroops)+' 人')+'</div></div>';
}
function v273Bind(root){
 for(const d of root.querySelectorAll('details[data-v273-fold]'))d.addEventListener('toggle',()=>v273Disclosure.set(d.dataset.v273Fold,d.open));
}
