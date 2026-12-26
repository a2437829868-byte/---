/* V0.10 character-led play: one player, one office, scoped reports. */
let roleScreen='home',roleSelectedArea=null,roleSelectedTab='summary',roleNotice='',rolePersonId=null;
const ROLE_LABEL={summary:'辖区摘要',fiscal:'钱粮',land:'田籍',build:'营造',milBuild:'军事营造',military:'军务',buffs:'加成',orders:'本职政令',papers:'案牍',audit:'监察',people:'人事',rite:'礼制',justice:'刑名'};
const ROLE_DUTIES={
 皇帝:'统御朝廷，阅览天下，裁决依法送达的御批。不得代州郡主官、六部直接行使其职权。',
 中书令:'审议中央奏案，复核政策与人事。不得代其他机关签批。',
 尚书令:'复核大额工程、军需和三省核拨，协调国家政务。',
 侍中:'门下监督与封驳。现有封驳随御批依法触发，独立封驳操作尚未开放。',
 吏部尚书:'审核地方荐任、查阅在朝官员，不代州牧提名。',
 户部尚书:'管理钱粮预算、征解、税负上限、朝廷调粮和财政请拨。',
 工部尚书:'核议营造经费，提出中央民政及基础工程。',
 兵部尚书:'提出中央军务、募兵、机动军调令、军事工程，审核到部军案。',
 礼部尚书:'呈请州府礼制教化，办理到部礼案。',
 刑部尚书:'刑名监督与司法。本版尚未实现独立刑狱操作。',
 州牧:'统辖本州与直属郡，审核州级案牍、拨付预算、举荐候选、呈请钱粮与征解。',
 州别驾:'负责州及直属郡民政、税赋与民用建设；税案依法报批。',
 都督:'负责州军训练、军事营造，查阅辖内守军。不直接调郡军或干预赋税。',
 刺史:'监察州郡，本职可确定监察对象；不代主官下达预算或军事命令。',
 太守:'统理本郡，向上级请拨，监督郡丞与都尉；不越级调税或领兵。',
 郡丞:'办理本郡赋税、民用建筑和田籍；不能任命官员或直接操练军队。',
 都尉:'办理本郡守军训练和军事营造。禁止超出本郡、征调别处守军。',
 关将:'负责本人驻守关隘的通行控制，固定驻防。',
 渡尉:'负责本人驻守渡口的通行控制，固定驻防。',
 未任:'当前人物不占实任官职。旧职权已解除，可推进时间等待新的任命。'};
const roleTitle=s=>s.office==='未任'?'候任在野':s.office;
const r11SeatTitle=s=>{if(!s)return '候任';return typeof r12OfficeTitle==='function'?r12OfficeTitle({...s,area:s.area==='全国'?'帝国':s.area}):s.office==='州牧'?s.area+'牧':s.office==='太守'?nameOf(s.area).replace(/郡$/,'')+'太守':roleTitle(s);};
const roleAreaName=a=>a==='帝国'?'帝国 · 长安':nameOf(a);
const roleCurrent=()=>roleAccess.get();
const rolePrimary=s=>roleAccess.areaOf(s)||'帝国';
function roleEnsure(){if(!ledger.playerActor){const e=A.court.find(o=>o.office==='皇帝');if(e)ledger.selectPlayerActor(e.actor);}return roleCurrent();}
function roleEmperor(){return roleAccess.isEmpire(roleCurrent());}
function rolePersonalCase(r){return roleAccess.canSeeCase(r);}
function roleCaseCounts(){const rows=ledger.requests.filter(r=>roleAccess.canReview(r)),grants=ledger.grants.filter(g=>roleAccess.canGrant(g)),complaints=roleCurrent().office==='吏部尚书'?(ledger.interactionProfile?.().ministerInbox||[]).filter(r=>r.status==='待审'):[];return {ready:rows.filter(r=>ledger.caseTiming(r).ready).length+grants.filter(g=>ledger.caseTiming(g).ready).length+complaints.filter(r=>ledger.tick>=r.readyTick&&ledger.tick<=r.deadlineTick).length,all:rows.length+grants.length+complaints.length};}
function roleHeader(){
 if(typeof r27ClearRegionTips==='function')r27ClearRegionTips();
 const s=roleEnsure(),p=BY[s.actor],b=$('playerButton'),c=roleCaseCounts();
 if(b){b.innerHTML=(typeof r13PortraitMini==='function'?r13PortraitMini(p,'r10-mini-seal',(p?.name||'无').slice(0,1)):'<span class="r10-mini-seal">'+esc((p?.name||'无').slice(0,1))+'</span>')+'<span><b>'+esc(p?.name||'选择人物')+'</b><small>'+esc(r11SeatTitle(s))+'</small></span>';b.title='当前扮演人物 · '+roleTitle(s)+' · 可随时切换';}
 $('emperorInbox').innerHTML=(s.office==='皇帝'?'御前案牍':'本职案牍')+' <span id="emperorInboxCount">'+c.ready+'</span>';$('emperorInbox').title='当前职任 '+c.ready+' 件已到案，'+c.all+' 件待办';
 $('imperialGov').textContent=typeof courtPlaceV024==='function'?courtPlaceV024(s.office):'我的官署';const central=document.querySelector('[data-open="central"]');if(central)central.hidden=!roleAccess.isCentral(s);
 $('reopen').hidden=true;
 const mode=$('localLens').value,domain={cash:'fiscal',grain:'fiscal',pop:'land',troops:'military',support:'audit',admin:'audit'};
 const allowed=roleAccess.domains(s);
 for(const opt of $('localLens').options)if(opt.value)opt.hidden=!allowed.includes(domain[opt.value])&&!roleEmperor();
 if(mode&&!allowed.includes(domain[mode])&&!roleEmperor())$('localLens').value='';
 $('total').textContent=D.people.filter(p=>roleAccess.canSeePerson(p.id)).length+' 人';
}
function rolePersonBody(p,s=roleAccess.get(p.id),self=p.id===ledger.playerActor){
 const stats=PEOPLE_V04.stats(p),rank=D.catalog.find(x=>x.name===s.office)?.grade||'';
 const abilities={军事:'守军操练、军事营造及军事政务的重要能力。',行政:'治理、征收及民政执行的重要能力。',野心:'影响人物进取倾向；与对朝廷忠诚分开记录。',廉洁:'影响贪腐倾向及相关履职效率。',悟性:'影响人物研习与能力成长。',外交:'影响人际往来及政治交互。'},modKeys={军事:'military',行政:'administration',廉洁:'integrity',外交:'diplomacy'},development=ledger.developmentProfile?.(p.id),mods=development?.modifiers||{};
 const effectiveStats=PEOPLE_V04.effectiveStats(p,mods);
 const attrs=Object.entries(stats).map(([k,v])=>{
 const key=modKeys[k],m=key?mods[key]||0:0,gear=key?Number(p.equipmentModifiers?.[key]||0):0,effective=effectiveStats[k],sources=key?(development?.traits||[]).filter(t=>t.effects?.[key]).map(t=>t.name+'：'+r22Signed(t.effects[key])):[],tip=[abilities[k]||'人物基础能力。','基础值：'+v,...sources,key?'特质修正：'+r22Signed(m):'无特质数值修正',...(gear?['佩饰修正：'+r22Signed(gear)]:[]),'有效值：'+effective+(v+m+gear!==effective?'（最低为0）':'')+' · 成长不封顶','条形仅作100点基准参考'+(effective>100?'；已超越100点':'')].join('\n');
 return '<div class="r10-stat'+(effective>100?' r24-stat-over':'')+'"'+r21Tip(k,tip)+'><span>'+esc(k)+'</span><b>'+effective+'</b><i><em style="width:'+Math.min(100,effective)+'%"></em></i></div>';
 }).join('');

 const info=[p.era,p.originEra,p.dynasty,p.sourceType,p.historicalType].filter(x=>typeof x==='string'&&x);
 const desc=p.profile||p.bio||p.description||p.notes||'历史人物档案';
 const relations=ledger.relationships;
 const privateVault=self&&typeof ledger.personalTreasury==='function'?ledger.personalTreasury(p.id):null;
 const powerProfile=ledger.career?.profile?.(p.id),visibleSeats=typeof r11VisibleSeats==='function'?r11VisibleSeats(p.id,self):[],showPower=self||roleEmperor()||visibleSeats.length===(ledger.officeSeats?.(p.id)||[]).length;
 const powerChip=showPower&&Number.isFinite(powerProfile?.power)?'<button type="button" class="r17-power-chip" data-role-scroll="r11-career" aria-label="查阅权势构成"'+r21Tip('累积权势',r22PowerDetail(powerProfile,visibleSeats))+'><small>累积权势</small><b>'+fmt(powerProfile.power)+'</b><em>仕途明细 ›</em></button>':'';
 const privateChip=privateVault?'<button type="button" class="r16-private-chip" data-role-scroll="r16-personal-treasury" aria-label="查看个人金库明细"'+r21Tip('个人金库',r22WalletBreakdown(privateVault,'balance'))+'><span class="r16-private-seal">私</span><span><small>个人金库 · 实际可用</small><b>'+fmt(privateVault.balance)+' 贯</b></span><em>账簿 ›</em></button>':'';
 return '<div class="r10-profile'+(typeof portraitV013==='function'&&portraitV013(p)?' r13-profile-illustrated':'')+'"><div class="r10-profile-art">'+(typeof r13PortraitArt==='function'?r13PortraitArt(p,s):'<div class="r10-art-frame"><div class="r10-monogram">'+esc(p.name.slice(0,1))+'</div><small>'+esc(s.office||'候任')+'</small></div><span class="r10-art-caption">人物印记 · 暂无专属立绘</span>')+'</div><div class="r10-profile-text"><div class="r10-overline">'+(self?'当前扮演':'人物档案')+' · '+esc(info.join(' / ')||'群英会')+'</div><h2>'+esc(p.name)+'</h2><p class="r10-rank">'+esc(typeof ledger.conclusion==='function'&&(self||roleEmperor())?ledger.conclusion(p.id):r11SeatTitle(s))+'　'+esc(rank)+'　'+esc(s.area==='全国'?'长安朝廷':nameOf(s.area||p.home||'—'))+'</p><p>'+esc(p.sex||'')+' · '+p.age+' 岁　籍贯 '+esc(p.home||'不详')+'</p><div class="r17-hero-meters">'+powerChip+privateChip+'</div><div class="r10-bio r21-bio"'+(typeof desc==='string'&&desc.length>56?r21Tip('人物略传',desc):'')+'>'+esc(typeof desc==='string'?(desc.length>56?desc.slice(0,56)+'…':desc):'人物略传')+'</div><div class="r10-badge">'+esc(p.identity||p.kind||'历史人物')+'</div>'+(typeof r18TraitChips==='function'?r18TraitChips(p,self):'')+'</div></div>'+
 '<div class="r10-six">'+attrs+'</div>'+(typeof r11CareerCard==='function'?r11CareerCard(p,self):'')+'<section class="r10-block r17-duty"><h3>职权与忠诚</h3><div class="r22-duty"><b>'+esc(r11SeatTitle(s))+'</b><small>'+esc(ROLE_DUTIES[s.office]||(s.level==='要津'?ROLE_DUTIES.关将:ROLE_DUTIES.未任))+'</small></div>'+
 (p.id!==A.court.find(x=>x.office==='皇帝')?.actor?'<div class="r10-relation"'+r21Tip('对朝廷忠诚',['当前忠诚：'+fmt(relations?.courtLoyalty(p.id)??50),'初始影响因素：野心 '+stats.野心+'、有效廉洁 '+effectiveStats.廉洁,...(development?.traits||[]).filter(t=>t.effects?.loyalty).map(t=>t.name+'：'+r22Signed(t.effects.loyalty)), '初始值 = 81 − 野心 × 0.38 + 有效廉洁 × 0.15 + 性情修正 + 人物差异（±10）；最终忠诚仍限0–100，以实际忠诚记录为准。'].join('\n'))+'><span>对朝廷忠诚</span><b>'+fmt(relations?.courtLoyalty(p.id)??50)+'</b></div>':'')+'</section>'+roleDirectHierarchy(p)+(typeof r18DevelopmentCard==='function'?r18DevelopmentCard(p,self):'')+(typeof v030PersonTactics==='function'?v030PersonTactics(p,self):'')+(typeof r27EquipmentPerson==='function'?r27EquipmentPerson(p,self):'');

}
/* V0.17: dedicate a single scroll region to the full character workspace. Existing actions keep their DOM ids. */
function r17PersonLayout(detail,screen){
 if(!['home','person','career','interactions'].includes(screen))return null;
 const shell=detail.querySelector('.r10-shell');if(!shell)return null;
 shell.classList.add('r17-person-shell');
 const nav=shell.querySelector(':scope > .r10-topnav'),scroll=document.createElement('div');
 scroll.className='r17-person-scroll';
 const content=document.createElement('div');content.className='r17-person-content';scroll.append(content);
 const nodes=[...shell.children].filter(x=>x!==nav);
 for(const node of nodes)content.append(node);
 if(screen==='career'){
  content.classList.add('r17-career-desk');
 }else{
  const hero=content.querySelector(':scope > .r10-profile'),six=content.querySelector(':scope > .r10-six'),duty=content.querySelector(':scope > .r17-duty');
  if(hero&&six){
   const stage=document.createElement('section');stage.className='r17-person-stage';hero.before(stage);stage.append(hero);
   const traits=document.createElement('section');traits.className='r17-traits';traits.innerHTML='<div class="r17-section-heading"><span>人物素质</span><small>开局0–100 · 成长无上限</small></div>';traits.append(six);if(duty)traits.append(duty);stage.append(traits);
   const deck=document.createElement('section');deck.className='r17-person-deck';stage.after(deck);
   const main=document.createElement('div'),rail=document.createElement('div');main.className='r17-career-main';rail.className='r17-person-rail';deck.append(main,rail);
   const development=content.querySelector(':scope > #r18-development'),career=content.querySelector(':scope > #r11-career'),hierarchy=content.querySelector(':scope > #r10-relation-tree'),responsibility=content.querySelector(':scope > .r17-responsibility'),history=content.querySelector(':scope > #r10-history-log'),imperial=content.querySelector(':scope > #r10-imperial-appoint'),equipment=content.querySelector(':scope > #r27-person-equipment');
   if(career)main.append(career);if(development)main.append(development);if(imperial)main.append(imperial);if(equipment)rail.append(equipment);if(hierarchy)rail.append(hierarchy);if(responsibility)rail.append(responsibility);if(history)rail.append(history);
  }
 }
 if(typeof r27CompactPerson==='function')r27CompactPerson(content,screen);
 shell.append(scroll);return scroll;
}
function roleFrame(title,markup,screen){
 if(typeof V021DetailTooltip!=='undefined')V021DetailTooltip.hide();if(typeof r27ClearRegionTips==='function')r27ClearRegionTips();
 const changed=roleScreen!==screen;roleScreen=screen;openPanel('info');$('info').classList.add('r10-info');$('info').classList.toggle('r103-area-mode',screen==='area');$('detailTitle').textContent=title;
 const notice=roleNotice?'<div role="status" class="r10-notice">'+esc(roleNotice)+'</div>':'';
 const area=screen==='area';
 if(area&&notice)markup=markup.replace('<div class="r10-area-content">','<div class="r10-area-content">'+notice);
 $('detail').innerHTML='<div class="r10-shell'+(area?' r103-area-shell':'')+'">'+(area?'':notice)+markup+'</div>';
 const personScroll=r17PersonLayout($('detail'),screen);if(area&&typeof r27CompactArea==='function')r27CompactArea($('detail'),roleSelectedArea);roleBind($('detail'));if(changed||screen==='area'||screen==='person'){$('detail').scrollTop=0;if(personScroll)personScroll.scrollTop=0;}
 if(area){const scroller=$('detail').querySelector('.r10-area-content');if(scroller)scroller.scrollTop=0;}
}
function r19ReadSnapshot(fn){return typeof roleAccess.withSnapshot==='function'?roleAccess.withSnapshot(fn):fn();}
function roleShowPicker(){return r19ReadSnapshot(roleShowPickerSnapshot);}
function roleShowPickerSnapshot(){
 const s=roleCurrent();
 const all=roleAccess.list().sort((a,b)=>({中央:0,州:1,郡:2,要津:3}[a.level]??4)-({中央:0,州:1,郡:2,要津:3}[b.level]??4));
 roleFrame('同局 · 切换扮演人物','<div class="r10-lead"><small>群英会 · 切换你要扮演的官员</small><h2>执笔天下，或守一方</h2><p>随时切换到任意实任官员，不重开、不推进时间、不改变已办政务。新身份立即获得对应职权与情报，原人物交回自主政务。</p></div><div class="r10-picker-tools"><input id="roleSearch" type="search" placeholder="姓名、官职或辖区"><select id="roleLevel"><option value="">全部层级</option><option>中央</option><option>州</option><option>郡</option><option>要津</option></select><span id="rolePickerCount"></span></div><div id="rolePickerList" class="r10-picker-list">'+all.map(o=>'<button data-role-choose="'+esc(o.actor)+'" data-office-area="'+esc(o.area)+'" data-office-name="'+esc(o.office)+'" data-level="'+esc(o.level)+'" data-search="'+esc(o.name+' '+o.office+' '+o.area+' '+nameOf(o.area))+'"'+(typeof portraitV013==='function'&&portraitV013(BY[o.actor])?' class="r13-picker-illustrated"':'')+'>'+(typeof portraitV013==='function'&&portraitV013(BY[o.actor])?r13PortraitMini(BY[o.actor],'r13-picker-thumb',''):'')+'<b>'+esc(BY[o.actor]?.name||o.name)+'</b><span>'+esc(r11SeatTitle(o))+'</span><small>'+esc(nameOf(o.area))+'</small>'+(o.actor===s.actor&&o.area===s.area&&o.office===s.office?'<i>当前</i>':'')+'</button>').join('')+'</div><button data-role-home>返回当前人物</button>','picker');
 const update=()=>{const q=$('roleSearch').value.trim(),l=$('roleLevel').value;let n=0;for(const e of $('rolePickerList').children){e.hidden=!!(q&&!e.dataset.search.includes(q)||l&&l!==e.dataset.level);if(!e.hidden)n++;}$('rolePickerCount').textContent=n+' 个职任可选';};$('roleSearch').oninput=$('roleLevel').onchange=update;update();
}
function roleHome(){roleEnsure();return r19ReadSnapshot(roleHomeSnapshot);}
function roleHomeSnapshot(){
 const s=roleCurrent(),p=BY[s.actor],a=rolePrimary(s),c=roleCaseCounts(),own=roleAccess.domains(s);
 const areas=roleAreaRows(s);
 roleFrame('我的人物 · '+(p?.name||'候任'),'<div class="r10-topnav"><button class="on" data-role-home>人物</button><button data-role-scroll="r18-development">修业与特质</button><button data-r18-open-interaction="">人际交互</button><button data-role-scroll="r11-career">职爵与俸给</button><button data-role-scroll="r27-person-equipment">随身佩饰</button><button data-role-scroll="r10-relation-tree">上下级</button><button data-role-scroll="r10-history-log">履职</button><button data-role-career>仕途考成</button><button data-role-registry>官职表</button>'+(s.office==='皇帝'?'<button data-role-scroll="r10-imperial-appoint">封疆任用</button>':'')+'<button data-role-inbox>本职案牍 <b>'+c.ready+'</b></button>'+ (s.area?'<button data-role-area="'+esc(a)+'">'+esc(typeof courtPlaceV024==='function'?courtPlaceV024(s.office):'治所')+'与辖区</button>':'')+'<button data-role-picker>切换人物</button>'+'</div>'+
 (p?rolePersonBody(p,s,true):'<p>未找到人物。</p>')+
 '<section class="r10-block r17-responsibility"><h3>当前职责 <span>本职权限与可见情报</span></h3><div class="r10-scope-chips">'+own.map(x=>'<span>'+esc(ROLE_LABEL[x]||x)+'</span>').join('')+'</div><div class="r10-tiles"><button data-role-inbox><small>到案 / 在途</small><strong>'+c.ready+' / '+c.all+'</strong><span>本人待办案牍 ›</span></button>'+(s.area?'<button data-role-area="'+esc(a)+'" data-role-tab="orders"><small>职司政务</small><strong>'+esc(roleTitle(s))+'</strong><span>办理本职政令 ›</span></button>':'')+'<button data-role-directory><small>依法可见</small><strong>'+areas.length+'</strong><span>辖区与报告 ›</span></button></div></section>'+
 (s.office==='皇帝'?'<section id="r10-imperial-appoint" class="r10-block"><h3>封疆任用 · 皇帝直辖</h3>'+roleImperialAppointment()+'</section>':'')+'<section id="r10-history-log" class="r10-block"><h3>个人履职</h3>'+roleHistory(p?.id)+'</section>','home');
}
function roleShowPerson(id){if(id===ledger.playerActor){roleHome();return;}return r19ReadSnapshot(()=>roleShowPersonSnapshot(id));}
function roleShowPersonSnapshot(id){if(!roleAccess.canSeePerson(id)){roleNotice='无权查阅其他岗位的内部人物档案。';roleHome();return;}const p=BY[id];if(!p)return;if(id===ledger.playerActor){roleHome();return;}rolePersonId=id;roleFrame(p.name+' · 人物档案','<div class="r10-topnav"><button data-role-home>‹ 我的人物</button><button data-role-scroll="r18-development">修业与特质</button>'+r18InteractionAffordance(p,false)+'<button data-role-scroll="r11-career">职爵与俸给</button><button data-role-scroll="r27-person-equipment">随身佩饰</button><button data-role-scroll="r10-relation-tree">上下级</button><button data-role-scroll="r10-history-log">履职</button><button data-role-directory>辖区</button></div>'+rolePersonBody(p,roleAccess.visibleSeat(id),false)+'<section id="r10-history-log" class="r10-block"><h3>履职记录</h3>'+roleHistory(id)+'</section>','person');}
function roleHistory(id){const p=BY[id];if(!p||!roleAccess.canSeePerson(id))return '';const rows=ledger.aiHistory().filter(x=>x.actor===id&&(!roleAccess.canSeeDecision||roleAccess.canSeeDecision(x))).slice(-6).reverse();const manual=ledger.requests.filter(r=>roleAccess.canSeeCase(r)&&(r.actor===id||r.reviews?.some(x=>x.actor===id))).slice(-6).reverse();return (manual.length?manual.map(r=>'<div class="r10-history"><b>#'+r.id+' · '+esc(r10CaseTitle(r,'request'))+'</b><small>'+esc(r.status)+' · '+esc(nameOf(r.area))+'</small>'+(roleAccess.canSeeCase(r)?'<button data-role-read="'+r.id+'" data-case-type="request">阅卷</button>':'')+'</div>').join(''):'')+(rows.length?rows.map(d=>'<div class="r10-history"><b>'+esc(d.detail||d.kind)+'</b><small>'+esc(d.year+'年'+d.quarter+'季 · '+(d.ok?'已办理':'未执行'))+'</small></div>').join(''):'')+(!manual.length&&!rows.length?'<p class="r10-muted">尚无可查履职记录。</p>':'');}
function roleAreaRows(s=roleCurrent()){
 const candidates=['帝国',...W.provinces.map(p=>p.name),...Object.keys(CM),...Object.keys(A.posts)];
 return candidates.filter(a=>roleAccess.managed(a,s));
}
function roleDirectory(){return r19ReadSnapshot(roleDirectorySnapshot);}
function roleDirectorySnapshot(){const rows=roleAreaRows(),s=roleCurrent();roleFrame('辖区与情报','<div class="r10-lead"><small>'+esc(roleTitle(s))+' · 权限内报告</small><h2>辖域图籍</h2><p>舆图公开地理不等于官署内部情报。只显示当前职权范围。</p></div><input id="roleDirSearch" type="search" placeholder="查找州、郡、关隘渡口"><div id="roleDirRows" class="r10-directory">'+rows.map(a=>'<button data-role-area="'+esc(a)+'" data-search="'+esc(roleAreaName(a))+'">'+(typeof regionBadgeV0272==='function'&&(CM[a]||A.provinces[a]||A.posts[a]||a==='帝国')?regionBadgeV0272(a,{size:36,className:'r272-directory-badge'}):'')+'<b>'+esc(roleAreaName(a))+'</b><small>'+(A.posts[a]?esc('要津 · 通行'+(roleAccess.canRead(a,'military',s)?' / 驻防':'')):esc(ledger.scope(a)||'要津')+' · '+esc(roleAccess.domains(s).map(x=>ROLE_LABEL[x]||x).slice(0,3).join(' / ')))+'</small><span>查阅 ›</span></button>').join('')+'</div><button data-role-home>返回人物</button>','directory');$('roleDirSearch').oninput=e=>{for(const b of $('roleDirRows').children)b.hidden=!b.dataset.search.includes(e.target.value.trim());};}
function roleInbox(){return r19ReadSnapshot(roleInboxSnapshot);}
function roleInboxSnapshot(){
 const filing=new Map(ledger.aiHistory().filter(x=>x.requestId!=null&&!x.advisory&&x.kind!=='review').map(x=>[x.requestId,x]));
 const s=roleCurrent(),own=ledger.requests.filter(r=>roleAccess.canSeeCase(r)),review=own.filter(r=>roleAccess.canReview(r)),other=own.filter(r=>!roleAccess.canReview(r)),grants=ledger.grants.filter(g=>roleAccess.canSeeGrant(g));
 const caseRow=r=>{
  const timing=ledger.caseTiming(r),active=roleAccess.canReview(r),mine=r.actor===s.actor,candidate=r.data?.candidate;
  const reason=r.filingReason||((filing.get(r.id)?.actor===r.actor&&filing.get(r.id)?.kind===r.kind)?filing.get(r.id).reason:'')||'',title=r10CaseTitle(r,'request'),detail=r.kind==='aid'?fmt(r.data.amount)+(r.data.resource==='money'?'贯':'石')+' · '+r.data.purpose:r.kind==='build'?BUILDING_BY[r.data.building]?.name:r.kind==='appointment'?r.data.role+' · '+(BY[candidate]?.name||candidate):r.kind==='tax'?['轻徭','常赋','加征'][r.data.value]:r.kind==='remit'?'分辖征解 '+r.data.rates?.length+' 项':r.message||'';
  return '<article class="r10-case"><div><small>#'+r.id+' · '+esc(nameOf(r.area))+'</small><h4>'+esc(title)+'</h4><span>'+esc(r.status)+' · '+esc(r.chain[r.step]||'已终结')+'</span></div><p>'+esc(detail||'')+'</p>'+(reason?'<p class="r10-case-reason">根由：'+esc(reason.length>110?reason.slice(0,110)+'…':reason)+'</p>':'<p class="r10-muted">未单独填写根由，详见奏疏案情。</p>')+'<p class="r10-muted">呈报人 '+esc(BY[r.actor]?.name||r.actor)+' · 审批链 '+esc(r.chain.join(' → '))+(r.status==='待审核'?' · '+(timing.ready?'已到案':'尚在途'):'')+'</p>'+
   '<div class="r10-case-actions"><button data-role-read="'+r.id+'" data-case-type="request">'+(active&&timing.ready?'阅奏并裁决 ›':'查阅奏疏 ›')+'</button></div>'+(r.message?'<p class="r10-muted">'+esc(r.message)+'</p>':'')+'</article>';
 };
 const grantRow=g=>'<article class="r10-case"><div><small>#'+g.id+' · '+esc(nameOf(g.area))+'</small><h4>'+esc(r10CaseTitle(g,'grant'))+'</h4><span>'+esc(g.status)+'</span></div><p>'+fmt(g.amount-g.paid)+(g.resource==='money'?' 贯':' 石')+' 未拨 · 上级 '+esc(g.parent)+'</p><button data-role-read="'+g.id+'" data-case-type="grant">阅奏与核拨 ›</button></article>';
 const memos=ledger.memoranda().filter(m=>roleCanSeeMemo(m));
 const memoRow=m=>'<article class="r10-case"><div><small>'+esc(m.id)+' · '+esc(nameOf(m.area))+'</small><h4>'+esc(r10CaseTitle(m,'memo'))+'</h4><span>'+esc(m.status==='new'?'待阅':'已处理')+'</span></div><p>'+esc(m.detail||'具名奏议')+'</p><p class="r10-case-reason">'+esc((m.reason||'').slice(0,130))+'</p><button data-role-read="'+esc(m.id)+'" data-case-type="memo">阅读奏议全文 ›</button></article>';
 roleFrame('本职案牍 · '+esc(roleTitle(s)),'<div class="r10-topnav"><button data-role-home>‹ 我的人物</button><button class="on" data-role-inbox>本职案牍</button></div><div class="r10-lead"><small>只可由本人依法核准</small><h2>案牍与来文</h2><p>已到案 '+roleCaseCounts().ready+' 项；未到处理季度不可越过审批时限。他人案件只能按照职权阅览。</p></div>'+(s.office==='吏部尚书'&&ledger.interactionProfile&&typeof r18CaseRows==='function'?'<section class="r10-block"><h3>吏部弹劾案卷 · '+(ledger.interactionProfile().ministerInbox?.length||0)+' 项待审</h3>'+r18CaseRows(ledger.interactionProfile())+'</section>':'')+'<section class="r10-block"><h3>本人审核 · '+review.length+'</h3>'+(review.length?review.map(caseRow).join(''):'<p class="r10-muted">暂无待本人审核的奏案。</p>')+'</section><section class="r10-block"><h3>财政请拨</h3>'+(grants.length?grants.slice(-25).reverse().map(grantRow).join(''):'<p class="r10-muted">暂无本职请拨案件。</p>')+'</section><section class="r10-block"><h3>奏议与陈情</h3>'+(memos.length?memos.slice(-30).reverse().map(memoRow).join(''):'<p class="r10-muted">暂无当前身份可阅的具名奏议。</p>')+'</section><section class="r10-block"><h3>呈办与可阅案卷</h3>'+(other.length?other.slice(-40).reverse().map(caseRow).join(''):'<p class="r10-muted">暂无案卷。</p>')+'</section>','inbox');
}
function roleOption(rows){return rows.map(([v,n])=>'<option value="'+esc(v)+'">'+esc(n)+'</option>').join('');}
function roleForm(kind,title,fields,help='',area=''){return '<form class="r10-form-card" data-role-command="'+kind+'" data-role-command-area="'+esc(area)+'"><h4>'+title+'</h4><div class="r10-form">'+fields+'<label class="r10-reason-field">呈报根由（可选）<textarea name="reason" maxlength="300" rows="2" placeholder="说明缘由或人选考量"></textarea></label><button type="submit" class="r10-submit">呈办</button></div>'+(help?'<small>'+help+'</small>':'')+'</form>';}
function r10Select(n,rows,label){return '<label>'+label+'<select name="'+n+'">'+roleOption(rows)+'</select></label>';}
function r10Number(n,label,value=1000,min=1){return '<label>'+label+'<input name="'+n+'" type="number" value="'+value+'" min="'+min+'" step="1" required></label>';}
function r11CandidateChoices(exclude=[]){
 const excluded=new Set(exclude),open=A.unassigned.filter(id=>!excluded.has(id)),hasPower=typeof ledger.career?.power==='function';
 const active=hasPower?roleAccess.list().map(o=>o.actor).filter(id=>!excluded.has(id)&&BY[id]?.office!=='皇帝'&&roleAccess.canSeePerson(id)):[];
 return [...new Set([...open,...active])].filter(id=>BY[id]).map(id=>({id,person:BY[id],power:hasPower?ledger.career.power(id):0})).filter(x=>!hasPower||Number.isFinite(x.power)).sort((a,b)=>b.power-a.power||b.person.admin-a.person.admin).map(x=>[x.id,x.person.name+(hasPower?' · 权势 '+fmt(x.power):'')+(x.person.office?'（现任）':'')]);
}
function r11AppointmentMode(){
 if(!ledger.career)return '';
 return r10Select('mode',[['ordinary','举荐候任'],['concurrent','建议兼领（吏部审核）'],['transfer','建议擢调（原职须有接任人）']],'任用方式')+r10Select('replacement',[['','仅擢调时选择'],...A.unassigned.map(id=>[id,BY[id].name])],'原职接任人');
}
function roleImperialAppointment(a=null){const states=W.provinces.filter(p=>ledger.parent(p.name)==='帝国'&&(!a||p.name===a)).map(p=>[p.name,p.name+' · 现任 '+BY[A.provinces[p.name].州牧.actor].name]);if(!states.length||!A.unassigned.length)return '<p class="r10-muted">当前无适用州府或候选。</p>';return roleForm('imperialAppointment','举荐州牧',r10Select('target',states,'直辖州府')+r10Select('candidate',r11CandidateChoices([ledger.playerActor]),'候选人')+r11AppointmentMode(),'仅举荐朝廷直属州牧，登记候铨；六年一铨，由吏部核议，涉及州牧升贬须御批。','帝国');}
function roleOperations(a){
 const s=roleCurrent(),own=rolePrimary(s),parts=[],kids=a==='帝国'?W.provinces.map(p=>p.name).filter(k=>ledger.parent(k)===a):ledger.subordinates(a),targets=kids.map(k=>[k,nameOf(k)]),tax=['轻徭','常赋','加征'];
 const same=a===own,form=(k,t,f,n)=>parts.push(roleForm(k,t,f,n,a));
 if(s.office==='皇帝')return '<div class="r10-note">皇帝阅览天下，并处理依法送达的御批；郡务须逐级由州、六部办理。此处不提供代办六部或州郡常务的按钮。</div><button data-role-inbox>查看御前案牍</button>'+roleImperialAppointment(a==='帝国'?null:a);
 if(roleAccess.canPropose('aid',a,{})&&ledger.parent(a))form('aid','呈请钱粮',r10Select('resource',[['money','钱（贯）'],['grain','粮（石）']],'资源')+r10Number('amount','申请额度')+'<label>用途<input name="purpose" required maxlength="160" placeholder="如守军缺粮"></label>', '依法逐级审核，到账后才计入库。');
 if(roleAccess.canPropose('remit',a,{})&&kids.length)parts.push('<section class="r10-form-card"><h4>分辖征解</h4><p>使用现有财政算法建议，或在钱粮页编辑各辖区上下解率。</p><button data-role-area="'+esc(a)+'" data-role-tab="remit">征解方案 ›</button></section>');
 if(roleAccess.canPropose('grain',a,{})&&kids.length)form('grain','官粮调拨',r10Select('to',targets,'下级仓')+r10Number('amount','粮（石）'),'按现有粮仓和审核链办理。');
 if(s.office==='州牧'&&same&&targets.length){
  form('budget','州牧预算下拨',r10Select('to',targets,'所属郡')+r10Number('amount','钱（贯）'),'直接下拨本州直属郡，不跨州。');
 }
 if((s.office==='州牧'&&same||s.office==='太守'&&same&&ledger.realm(a)===a)){
  const areas=s.office==='州牧'?[a,...kids]:[a];const posts=areas.flatMap(k=>(ledger.scope(k)==='州'?['州别驾','都督','刺史']:k===a?['郡丞','都尉']:['太守','郡丞','都尉']).map(o=>[k+'|'+o,nameOf(k)+' · '+o]));
  if(posts.length&&A.unassigned.length)form('appointment','举荐候选',r10Select('target',posts,'职位')+r10Select('candidate',r11CandidateChoices([ledger.playerActor]),'候选')+r11AppointmentMode(),'本职只举荐候选，吏部统一铨选并依法审核，不直接任免。');
 }
 const taxAreas=s.office==='州别驾'&&same?kids:s.office==='郡丞'&&same?[a]:s.office==='州别驾'&&ledger.parent(a)===own?[a]:[];
 if(taxAreas.length)form('tax','赋税奏案',r10Select('target',taxAreas.map(k=>[k,nameOf(k)]),'目标郡')+r10Select('value',tax.map((v,i)=>[i,v]),'税制'),'核准后新年度生效，须符合朝廷税负上限。');
 if(s.office==='户部尚书'&&same)form('taxCap','全国税负上限',r10Select('value',tax.map((v,i)=>[i,v]),'税限'),'报中书令，不能直接代各郡调整税率。');
 if(s.office==='礼部尚书'&&same)form('rite','礼制教化',r10Select('target',W.provinces.filter(p=>ledger.realm(p.name)==='帝国').map(p=>[p.name,p.name]),'州府'),'按中央议政程序呈请。');
 if(s.office==='刺史'&&same)form('audit','监察目标',r10Select('target',[['','暂不专项监察'],['州府','州府'],...targets],'对象'),'依据监察职权检查州府及直属郡。');
 if((s.office==='都督'||s.office==='都尉'||s.office==='兵部尚书')&&same)form('army','守军操练',r10Select('mode',[[0,'休整'],[1,'常备'],[2,'强化操练']],'操练方针'),'守军不随意移动；操练不增加实战经验。');
 if(s.office==='兵部尚书'&&same)parts.push('<section class="r10-form-card"><h4>机动军与募兵</h4><button data-role-area="帝国" data-role-tab="military">进入兵部军务 ›</button></section>');
 if(roleAccess.domains(s).some(x=>['build','milBuild'].includes(x)))parts.push('<section class="r10-form-card"><h4>营造与工程</h4><button data-role-area="'+esc(a)+'" data-role-tab="build">查看可呈请的工程 ›</button></section>');
 if(A.posts[a]&&s.actor===A.posts[a].actor)parts.push('<section class="r10-form-card"><h4>驻地通行</h4><button data-role-post="'+esc(a)+'">查看关渡与通行控制 ›</button></section>');
 return parts.join('')||'<div class="r10-note">此地没有可由本人直接办理的政令。可查阅依法送达的案牍；未实现的职权不提供虚假按钮。</div>';
}
function roleBuild(a){return r25BuildCards(a);}
function roleAreaSummary(a){
 const s=roleCurrent(),d=roleAccess.domains(s),b=ledger.books[a],rows=[];
 if(a==='帝国'&&roleAccess.isCentral(s)&&roleAccess.managed(a,s))return roleEmpireDashboard(a);
 if(CM[a]&&['fiscal','land','military','people','audit'].every(k=>d.includes(k))&&roleAccess.managed(a,s))return roleCountyDashboard(a);
 if(ledger.scope(a)==='州'&&roleAccess.managed(a,s)&&['fiscal','land','military','people','audit'].every(k=>roleAccess.canRead(a,k,s)))return roleProvinceDashboard(a);
 if(!b)return '<p>公开地理信息。驻防详情请查阅要津。</p><button data-role-post="'+esc(a)+'">驻地详情</button>';
 if(d.includes('fiscal')){const f=ledger.forecast(a);rows.push(['本级钱库',fmt(b.money)+' 贯'],['本级粮仓',fmt(b.grain)+' 石'],['年度钱余',signed(f.cash)+' 贯'],['年度粮余',signed(f.grain)+' 石']);}
 if(d.includes('land')&&CM[a]){const x=ledger.land(a);rows.push(['人口',fmt(x.population)],['耕地',fmt(x.cultivated)+' 亩']);}
 if(d.includes('military')){const m=ledger.militaryInfo(a);if(m)rows.push(['守军 / 编制人数',fmt(m.troops)+' 人'],['操练',fmt(m.drill??m.training??0)]);}
 if(d.includes('audit'))rows.push(['行政效率',fmt(ledger.administration(a).value)+'%'],['秩序',b.status||'安定']);
 const people=roleAccess.list().filter(o=>o.area===a&&roleAccess.canSeePerson(o.actor));
 return '<div class="r10-tiles">'+rows.map(([k,v])=>'<div><small>'+esc(k)+'</small><strong>'+esc(v)+'</strong></div>').join('')+'</div><section class="r10-block"><h3>可阅官员</h3><div class="r10-tree-grid">'+people.map(o=>'<button data-person="'+esc(o.actor)+'">'+(typeof r13PortraitMini==='function'?r13PortraitMini(BY[o.actor],'r102-hierarchy-symbol',(BY[o.actor].name||'—').slice(0,1)):'')+'<b>'+esc(BY[o.actor].name)+'</b><small>'+esc(o.office)+'</small></button>').join('')+'</div>'+(people.length?'':'<p class="r10-muted">此职权不开放其他岗位档案。</p>')+'</section>';
}
function roleArea(a,tab='summary'){
 roleNotice=govNotice||roleNotice; const s=roleCurrent(),d=roleAccess.domains(s);
 if(!roleAccess.managed(a,s)){roleFrame('舆图 · '+roleAreaName(a),'<div class="r10-lead"><h2>'+esc(roleAreaName(a))+'</h2><p>此处不在当前职权范围，内部钱粮、军务、人物与政令不可阅览。</p></div><button data-role-home>返回我的人物</button>','restricted');return;}
 if(tab==='papers'){roleInbox();return;}
 if(A.posts[a]){const i=sites.findIndex(x=>x[0]===a);if(i>=0)showPost(i,true);return;}
 if(roleEmperor()){if(tab==='remit')v06FinanceViews.set(a,'remittance');renderGov(a,tab==='remit'?'fiscal':tab);return;}
 roleSelectedArea=a;roleSelectedTab=tab;
 const tabs=['summary',...(d.includes('fiscal')?['fiscal']:[]),...(d.includes('land')?['land']:[]),...(d.includes('military')?['military']:[]),...(d.includes('build')||d.includes('milBuild')?['build']:[]),...(d.includes('buffs')?['buffs']:[]),'orders'];
 if(tab==='remit'&&d.includes('fiscal'))tabs.push('remit');
 if(!tabs.includes(tab))tab='summary';roleSelectedTab=tab;
 let data;
 if(tab==='orders')data=roleOperations(a);
 else if(tab==='summary'||!ledger.books[a])data=roleAreaSummary(a);
 else if(tab==='build')data=roleBuild(a);
 else if(tab==='remit'){v06FinanceViews.set(a,'remittance');data=fiscalPanel(a);}
 else if(tab==='fiscal')data=fiscalPanel(a);
 else if(tab==='land')data=landPanel(a);
 else if(tab==='military')data=militaryPanel(a);
 else if(tab==='buffs')data=buffPanel(a);
 else data=roleAreaSummary(a);
 if(tab==='summary'&&typeof r26AttachWonderOverview==='function')data=r26AttachWonderOverview(a,data);
 roleFrame(roleAreaName(a)+' · '+roleTitle(s),r103AreaHeading(a,s)+'<div class="r103-toolbar"><button data-role-home>‹ 人物</button><button data-role-directory>辖域</button><button data-role-inbox>案牍</button><small>仅列本职可阅事项</small></div><nav class="r10-area-tabs r103-tabs" aria-label="辖区管理">'+tabs.map(t=>'<button data-role-area="'+esc(a)+'" data-role-tab="'+t+'" class="'+(t===tab?'on':'')+'" aria-current="'+(t===tab?'page':'false')+'">'+esc(t==='remit'?'征解方案':ROLE_LABEL[t]||t)+'</button>').join('')+'</nav><div class="r10-area-content">'+data+'</div>','area');
 const root=$('detail'),act=f=>roleAction(f);
 r16BindAreaSummary(root);
 if(ledger.books[a]){
  bindV03Panel(root,a,act);bindV07(root,a,act);roleFilterActions(root,a);r103BindPanelLinks(root,a);
 }
 const active=root.querySelector('.r103-tabs .on');
 if(active){const nav=active.parentElement,ar=active.getBoundingClientRect(),nr=nav.getBoundingClientRect();if(ar.right>nr.right)nav.scrollLeft+=ar.right-nr.right+5;else if(ar.left<nr.left)nav.scrollLeft-=nr.left-ar.left+5;}
}
function roleCareerDesk(){return r19ReadSnapshot(roleCareerDeskSnapshot);}
function roleCareerDeskSnapshot(){const s=roleCurrent(),p=BY[s.actor];roleFrame('仕途与考成 · '+esc(p?.name||''),'<div class="r10-topnav"><button data-role-home>‹ 人物</button><button data-role-inbox>案牍</button></div>'+(typeof r11CareerCard==='function'&&p?r11CareerCard(p,true):'')+(typeof r11CareerWorkstation==='function'?r11CareerWorkstation(s,rolePrimary(s)):'<p>暂无可办理的考成事务。</p>'),'career');}
function roleRerender(){if(roleScreen==='interactions'&&typeof roleInteractionDesk==='function')roleInteractionDesk();else if(roleScreen==='registry'&&typeof r14OfficeRegistry==='function')r14OfficeRegistry();else if(roleScreen==='career')roleCareerDesk();else if(roleScreen==='legacy')renderGov(govArea,govTab);else if(roleScreen==='inbox')roleInbox();else if(roleScreen==='area'&&roleSelectedArea)roleArea(roleSelectedArea,roleSelectedTab);else if(roleScreen==='person'&&rolePersonId)roleShowPerson(rolePersonId);else if(roleScreen==='directory')roleDirectory();else roleHome();}
function roleAction(fn){
 const active=document.getElementById('r10PetitionDialog');const infoScroll=$('detail')?.scrollTop||0,areaScroll=$('detail').querySelector('.r10-area-content')?.scrollTop||0,previousArea=roleSelectedArea,previousTab=roleSelectedTab,personScroll=$('detail').querySelector('.r17-person-scroll')?.scrollTop||0;
 try{const v=fn();if(active?.open)active.close();roleNotice=v?.ok===false?v.message:v?.message||'政令已记录，请查阅审批进度。';govNotice='';refreshAfterStateChange();roleRerender();if(['home','person','career','interactions'].includes(roleScreen)){const panel=$('detail').querySelector('.r17-person-scroll');if(panel)panel.scrollTop=personScroll;}else if(roleScreen==='inbox')$('detail').scrollTop=infoScroll;else if(roleScreen==='area'&&roleSelectedArea===previousArea&&roleSelectedTab===previousTab){const panel=$('detail').querySelector('.r10-area-content');if(panel)panel.scrollTop=areaScroll;}}
 catch(e){roleNotice=e.message;roleRerender();}
}
function roleBind(root){
 if(typeof r11BindCareer==='function')r11BindCareer(root,roleAction);if(typeof r18Bind==='function')r18Bind(root,roleAction);if(typeof r27BindEquipment==='function')r27BindEquipment(root,roleAction);
 root.querySelectorAll('[data-role-scroll]').forEach(b=>b.onclick=()=>{const target=document.getElementById(b.dataset.roleScroll);if(typeof r27RevealTarget==='function')r27RevealTarget(target);target?.scrollIntoView({block:'start'});});
 root.querySelectorAll('[data-role-registry]').forEach(b=>b.onclick=()=>{roleNotice='';r14OfficeRegistry();});
 root.querySelectorAll('[data-role-career]').forEach(b=>b.onclick=()=>{roleNotice='';roleCareerDesk();});
 root.querySelectorAll('[data-role-home]').forEach(b=>b.onclick=()=>{roleNotice='';roleHome()});
 root.querySelectorAll('[data-role-inbox]').forEach(b=>b.onclick=()=>{roleNotice='';roleInbox()});
 root.querySelectorAll('[data-role-directory]').forEach(b=>b.onclick=()=>{roleNotice='';roleDirectory()});
 root.querySelectorAll('[data-role-picker]').forEach(b=>b.onclick=()=>roleShowPicker());
 root.querySelectorAll('[data-role-read]').forEach(b=>b.onclick=()=>roleOpenPetition(b.dataset.roleRead,b.dataset.caseType));
 root.querySelectorAll('[data-role-choose]').forEach(b=>b.onclick=()=>{let r=ledger.selectPlayerActor(b.dataset.roleChoose);if(r.ok&&typeof ledger.selectPlayerSeat==='function'&&b.dataset.officeArea)r=ledger.selectPlayerSeat(b.dataset.officeArea==="全国"?"帝国":b.dataset.officeArea,b.dataset.officeName);roleNotice=r.message||'已切换人物';govNotice='';rolePersonId=null;roleSelectedArea=null;roleSelectedTab='summary';refreshAfterStateChange();roleHome();});
 root.querySelectorAll('[data-role-area]').forEach(b=>b.onclick=()=>{roleNotice='';govNotice='';roleArea(b.dataset.roleArea,b.dataset.roleTab||'summary')});
 root.querySelectorAll('[data-role-post]').forEach(b=>b.onclick=()=>{const i=sites.findIndex(x=>x[0]===b.dataset.rolePost);if(i>=0)showPost(i,true);});
 for(const [key,approve] of [['review',true],['reject',false]])root.querySelectorAll('[data-role-'+key+']').forEach(b=>b.onclick=()=>roleAction(()=>{const r=ledger.requests.find(r=>r.id===Number(b.dataset['role'+key[0].toUpperCase()+key.slice(1)]));return ledger.review(r.id,r.chain[r.step],approve,ledger.playerActor);}));
 root.querySelectorAll('[data-role-cancel]').forEach(b=>b.onclick=()=>roleAction(()=>ledger.cancel(Number(b.dataset.roleCancel),ledger.playerActor)));
 root.querySelectorAll('[data-role-retry]').forEach(b=>b.onclick=()=>roleAction(()=>ledger.retry(Number(b.dataset.roleRetry),ledger.playerActor)));
 root.querySelectorAll('[data-role-grant-reject]').forEach(b=>b.onclick=()=>roleAction(()=>ledger.decideGrant(Number(b.dataset.roleGrantReject),0,ledger.playerActor)));
 root.querySelectorAll('form[data-role-command]').forEach(f=>f.onsubmit=e=>{
  e.preventDefault();const v=Object.fromEntries(new FormData(f)),a=f.dataset.roleCommandArea,id=ledger.playerActor,k=f.dataset.roleCommand;
  roleAction(()=>{
   const request=(kind,area,data)=>ledger.request(kind,area,data,id,v.reason);
   if(k==='grant')return ledger.decideGrant(Number(f.dataset.id),Number(v.amount),id);
   if(k==='aid')return request('aid',a,{resource:v.resource,amount:Number(v.amount),purpose:v.purpose,category:'relief'});
   if(k==='grain')return request('grain',a,{to:v.to,amount:Number(v.amount)});
   if(k==='budget')return ledger.budget(a,v.to,Number(v.amount),id);
   if(k==='imperialAppointment')return request('appointment',v.target,{role:'州牧',candidate:v.candidate,...(v.mode==='concurrent'?{concurrent:true}:v.mode==='transfer'?{replacement:v.replacement}: {})});
   if(k==='appointment'){const [target,role]=v.target.split('|');return request('appointment',target,{role,candidate:v.candidate,...(v.mode==='concurrent'?{concurrent:true}:v.mode==='transfer'?{replacement:v.replacement}: {})});}
   if(k==='tax')return request('tax',v.target,{value:Number(v.value)});
   if(k==='taxCap')return request('taxCap',a,{value:Number(v.value)});
   if(k==='rite')return request('rite',v.target,{});
   if(k==='audit')return ledger.audit(a,v.target,id);
   if(k==='army')return ledger.setArmy(a,Number(v.mode),id);
   if(k==='build'){const b=f.dataset.building,q=ledger.quote(a,b);return request('build',a,{building:b,edges:roadPlan(a,b,q.level,v.edge)});}
   return {ok:false,message:'该操作尚未接入'};
  });
 });
}
/* Legacy panels are still useful for reading full V0.9 reports. Remove every action
   whose underlying actor is not the player. Engine independently rejects impersonation. */
function roleFilterActions(root,a){
 const s=roleCurrent(),id=s.actor,own=rolePrimary(s),by=(k,d={})=>roleAccess.canPropose(k,a,d);
 const hide=q=>root.querySelectorAll(q).forEach(b=>{b.hidden=true;b.disabled=true;});
 if(!by('aid'))hide('.v06-aid-form,[data-v06-submit-aid],[data-v06-aid-submit]');
 if(!by('remit')){hide('[data-v06-submit-rates],[data-v06-copy],[data-v06-reset],[data-v06-use-recommended],[data-v06-use-current]');root.querySelectorAll('.v06-remit input').forEach(x=>{x.disabled=true;});}
 if(!by('taxCap'))hide('[data-v07-cap]');
 if(s.office!=='礼部尚书')hide('[data-v07-rite]');
 if(s.office!=='兵部尚书')hide('[data-v07-raise],[data-v07-open-raise],[data-v03-move],[data-v07-base],[data-v07-size]');
 if(!(a===own&&['都督','都尉','兵部尚书'].includes(s.office)))hide('[data-army],[data-v03-army]');
 if(s.office!=='州牧'||a!==own)hide('[data-budget]');
 if(!by('appointment'))hide('[data-appoint]');
 if(!by('grain'))hide('[data-grain]');
 if(s.office!=='州别驾'||a!==own)hide('[data-prov-tax]');
 if(s.office!=='郡丞'||a!==own)hide('[data-tax]');
 if(s.office!=='刺史'||a!==own)hide('#audit');
 for(const b of root.querySelectorAll('[data-build]'))if(!by('build',{building:b.dataset.build})){b.hidden=true;b.disabled=true;}
 for(const b of root.querySelectorAll('[data-review],[data-reject]')){const r=ledger.requests.find(x=>x.id===Number(b.dataset.review??b.dataset.reject));if(!roleAccess.canReview(r)){b.hidden=true;b.disabled=true;}}
 for(const b of root.querySelectorAll('[data-cancel],[data-retry]')){const r=ledger.requests.find(x=>x.id===Number(b.dataset.cancel??b.dataset.retry));if(r?.actor!==id){b.hidden=true;b.disabled=true;}}
 for(const b of root.querySelectorAll('[data-v05-grant],[data-v05-reject-grant],[data-v03-grant],[data-v03-reject]')){const g=ledger.grants.find(x=>x.id===Number(b.dataset.v05Grant??b.dataset.v05RejectGrant??b.dataset.v03Grant??b.dataset.v03Reject));if(!roleAccess.canGrant(g)){b.hidden=true;b.disabled=true;}}
 hide('[data-v04-memo-convert],[data-v04-memo-dismiss],#v04-ai-toggle');
 if(!roleEmperor()&&!roleAccess.canRead('帝国','fiscal'))hide('[data-v07-remit]');
}

/* The petition reader is an independent, modal document. The list is not an approval surface. */
function roleCanSeeMemo(m){
 if(!m)return false;const id=ledger.playerActor;
 return roleEmperor()||roleAccess.canSeeDecision({...m,kind:"memorandum"});
}
function rolePetitionRecord(id,type){
 if(type==='memo')return ledger.memoranda().find(m=>String(m.id)===String(id));
 if(type==='grant')return ledger.grants.find(g=>String(g.id)===String(id));
 return ledger.requests.find(r=>String(r.id)===String(id));
}
function rolePetitionReadable(r,type){
 return !!r&&(type==='memo'?roleCanSeeMemo(r):type==='grant'?roleAccess.canSeeGrant(r):roleAccess.canSeeCase(r));
}
function roleOpenPetition(id,type='request'){
 const r=rolePetitionRecord(id,type);
 if(!rolePetitionReadable(r,type)){roleNotice='本身份没有这份奏疏的查阅权限。';roleRerender();return;}
 const prev=document.getElementById('r10PetitionDialog');if(prev){prev.close();prev.remove();}
 const d=document.createElement('dialog');d.id='r10PetitionDialog';d.className='r10-petition-dialog';
 d.setAttribute('aria-labelledby','r10PetitionTitle');
 let actions='<span class="r10-petition-readonly">查阅档案 · 不改变现有政务</span>';
 const ready=type!=='memo'&&ledger.caseTiming(r).ready,mine=r.actor===ledger.playerActor;
 if(type==='request'){
  const parts=[];
  if(roleAccess.canReview(r))parts.push(ready?'<button class="r10-petition-approve" data-role-review="'+r.id+'">核准此奏</button><button class="r10-petition-reject" data-role-reject="'+r.id+'">驳回此奏</button>':'<span class="r10-petition-readonly">尚未到案，暂不可批</span>');
  if(mine&&['待审核','待资金','执行中'].includes(r.status))parts.push('<button data-role-cancel="'+r.id+'">撤回本人奏案</button>');
  if(mine&&r.status==='待资金')parts.push('<button data-role-retry="'+r.id+'">补款后重提</button>');
  if(parts.length)actions=parts.join('');
 }else if(type==='grant'&&roleAccess.canGrant(r)){
  const left=Math.max(0,r.amount-r.paid);
  actions=ready&&left?'<form data-role-command="grant" data-id="'+r.id+'" class="r10-petition-grant"><label>准拨额度<input name="amount" type="number" required step="1" min="1" max="'+left+'" value="'+left+'"></label><button type="submit" class="r10-petition-approve">核拨</button><button type="button" class="r10-petition-reject" data-role-grant-reject="'+r.id+'">驳回</button></form>':'<span class="r10-petition-readonly">未到拨款时点或已结清</span>';
 }else if(type==='memo'&&r.status==='new'){
  const parts=[];
  if(mine&&r.suggest?.kind==='aid')parts.push('<button data-role-memo-convert="'+esc(r.id)+'" class="r10-petition-approve">转为正式请拨</button>');
  if(mine||ledger.relationships?.superiorOf(r.actor)===ledger.playerActor)parts.push('<button data-role-memo-dismiss="'+esc(r.id)+'">阅毕归档</button>');
  if(parts.length)actions=parts.join('');
 }
 d.innerHTML='<header class="r10-petition-head"><div><small>庙堂案牍 · '+(type==='memo'?'具名奏议':type==='grant'?'请拨奏疏':'正式奏案')+' · '+esc(r.id)+'</small><h2 id="r10PetitionTitle">'+esc(r10CaseTitle(r,type))+'</h2></div><button type="button" id="r10PetitionClose" aria-label="关闭奏疏">×</button></header><div class="r10-petition-scroll">'+r10CaseReaderHtml(r,type)+'</div><footer class="r10-petition-foot">'+actions+'<button type="button" id="r10PetitionBack">返回案牍</button></footer>';
 document.body.append(d);d.addEventListener('close',()=>d.remove(),{once:true});d.querySelector('#r10PetitionClose').onclick=d.querySelector('#r10PetitionBack').onclick=()=>d.close();roleBind(d);
 d.querySelectorAll('[data-role-memo-convert]').forEach(b=>b.onclick=()=>roleAction(()=>ledger.convertMemoranda(b.dataset.roleMemoConvert)));
 d.querySelectorAll('[data-role-memo-dismiss]').forEach(b=>b.onclick=()=>roleAction(()=>ledger.dismissMemoranda(b.dataset.roleMemoDismiss)));
 d.showModal();d.querySelector('#r10PetitionClose').focus();
}

/* 郡治总览：复用国家账本、田籍、军册，不另造统计。 */
/* 州郡行政总览：高频政务在首屏，下折财年预算。数据来源仍为原有财政、田籍军册。 */
function r21AreaTip(label,detail=''){
 const help=detail;
 return help?' data-v021-tip="'+esc(help)+'" data-v021-tip-title="'+esc(label)+'"':'';
}
function r21AreaInfo(label,detail=''){return '<span class="r21-info"'+r21AreaTip(label,detail)+' aria-label="'+esc(label)+'说明">?</span>';}
function r16DashboardParts(a,s=roleCurrent()){
 const value=(n,u='')=>Number.isFinite(n)?fmt(Math.round(n))+(u?' '+u:''):'—';
 const percentage=n=>Number.isFinite(n)?(Math.round(n*100)/100)+'%':'—';
 const change=(n,u)=>Number.isFinite(n)?signed(n)+' '+u:'尚未结算';
 const go=(area,tab,label)=>roleAccess.canRead(area,['summary','orders'].includes(tab)?'summary':tab,s)?'<button class="r102-link" data-role-area="'+esc(area)+'" data-role-tab="'+esc(tab)+'">'+esc(label)+' ›</button>':'';
 const kpi=(label,n,sub='')=>'<div class="r16-kpi"'+r21AreaTip(label,sub)+'><span>'+esc(label)+'</span><strong>'+esc(n)+'</strong></div>';
 const row=(label,num,cls='',detail='')=>'<div class="r16-row"'+r21AreaTip(label,detail)+'><span>'+esc(label)+'</span><b class="'+cls+'">'+esc(num)+'</b></div>';
 const gauge=(label,n,detail='')=>'<div class="r16-gauge"'+r21AreaTip(label,detail)+'><div><span>'+esc(label)+'</span><b>'+esc(percentage(n))+'</b></div><i><em style="width:'+Math.max(0,Math.min(100,Number(n)||0))+'%"></em></i></div>';
 const box=(id,title,sub,tab,label,body)=>'<section id="r16-'+id+'" class="r102-sheet r16-card r16-'+id+'"><div class="r102-sheet-head"><div><h3>'+esc(title)+'</h3></div>'+go(a,tab,label)+'</div>'+body+'</section>';
 const budget=(f,b,labels)=>'<div class="r16-money-grid">'+['money','grain'].map((k,i)=>{const q=f.forecast[k],u=i?'石':'贯';return '<div class="r16-money"'+r21AreaTip(labels[i]+'岁计构成',v22BudgetDetail(q,u))+'><span>'+labels[i]+'实存</span><strong>'+esc(value(b[k]))+' <small>'+u+'</small></strong><div><small>预计岁计</small><b class="'+(q.balance<0?'r102-loss':'r102-gain')+'">'+esc(change(q.balance,u))+'</b></div></div>';}).join('')+'</div><details class="r16-budget-detail"><summary>年度预算 · 上年实绩</summary><div class="r16-budget-grid">'+['money','grain'].map((k,i)=>{const q=f.forecast[k],u=i?'石':'贯',last=f.last?.[k];return '<div><strong>'+labels[i]+'</strong>'+row('预计收入',value(q.totalIncome,u))+row('预计支出',value(q.totalExpense,u))+row('上年实收',last?value(last.totalIncome,u):'尚未结算')+row('上年实支',last?value(last.totalExpense,u):'尚未结算')+row('上年结余',change(last?.balance,u))+row('累计欠付',value(f.arrears[k],u),f.arrears[k]?'r102-loss':'')+'</div>';}).join('')+'</div></details>';
 const officers=(off,labels)=>'<div class="r16-officer-list">'+off.filter(o=>o?.actor&&roleAccess.canSeeSeat(o,s)&&roleAccess.canSeePerson(o.actor,s)).map(o=>'<button data-person="'+esc(o.actor)+'">'+(typeof r13PortraitMini==='function'?r13PortraitMini(BY[o.actor],'r102-office-seal',o.office.slice(-1)):'<span class="r102-office-seal">'+esc(o.office.slice(-1))+'</span>')+'<span><small>'+esc(o.office)+'</small><b>'+esc(BY[o.actor]?.name||o.name||'—')+'</b></span><small>'+esc(o.actor===s.actor?'当前扮演':(typeof courtPlaceV024==='function'?courtPlaceV024(o.office):labels[o.office]||'官署'))+'</small><i>›</i></button>').join('')+'</div>';
 return {value,percentage,change,go,kpi,row,gauge,box,budget,officers};
}
function roleCountyDashboard(a){
 const s=roleCurrent(),b=ledger.books[a],x=ledger.land(a),f=ledger.fiscal(a),r=ledger.forecast(a),m=ledger.militaryInfo(a),staff=A.staff[a]||{};
 const {value:v,percentage:p,change,go,kpi,row,gauge,box,budget,officers}=r16DashboardParts(a,s);
 const warn=[];if(r.unpaid||b.arrears.money>0)warn.push(go(a,'fiscal','钱款待补'));if(r.hungry||b.arrears.grain>0)warn.push(go(a,'fiscal','粮饷告急'));if(m?.mutiny||m?.lowPayYears>0)warn.push(go(a,'military',m.mutiny?'守军哗变':'低饷待查'));if(b.status!=='安定')warn.push(go(a,'summary',b.status));
 const active=ledger.orders.filter(o=>o.area===a&&o.status==='施工中'),cases=ledger.requests.filter(q=>q.area===a&&['待审核','待资金','执行中','待生效'].includes(q.status)&&roleAccess.canSeeCase(q));
 const fill=ledger.capacity(a)?100*b.grain/ledger.capacity(a):null;
 const finance=box('fiscal','钱粮收支','郡库实存 · 当年预算','fiscal','查钱粮簿',budget(f,b,['郡库钱','粮仓粮'])+gauge('仓容使用',fill,v22RatioDetail(b.grain,ledger.capacity(a),'石')));
 const land=box('land','户口与田赋','本郡田籍与民生','land','查田籍',row('在籍人口',v(x.population,'人'))+row('预计人口年增',p(x.growthRate*100),'',v22GrowthDetail(x))+row('已耕田地',v(x.cultivated,'亩'))+row('土地肥力',Number.isFinite(x.fertility)?x.fertility.toFixed(2):'—')+row('预计全年粮产',v(x.grainPotential,'石'),'',v22YieldDetail(x))+gauge('田地开发率',x.arableCap?100*x.cultivated/x.arableCap:null,v22RatioDetail(x.cultivated,x.arableCap,'亩')));
 const military=box('military','郡城守备','固定驻防 · 不含中央移动军','military','查军务',row('驻军兵员',v(m?.troops,'人'))+row('操练方针',['休整','常备','强化操练'][m?.mode]||'—')+row('战斗经验',v(m?.experience))+gauge('军队操练度',m?.training)+gauge(m?.hasSettlement?'上期实领军饷率':'预计满饷率',m?.hasSettlement?m?.receivedRate:m?.fullPayRate,m?.hasSettlement?v22ActualPayDetail(m):v22FullPayDetail(m))+gauge('军队战备',m?.readiness,v22ReadinessDetail(m)));
 const admin=box('admin','行政与民情','本郡秩序及郡府运转','orders','本职政令',gauge('行政效率',f.admin.value,v22AdminDetail(f.admin))+gauge('民心',b.support)+row('地方秩序',b.status||'安定')+row('现行税制',['轻徭','常赋','加征'][b.tax]||'未知'));
 const personnel=box('officers','郡府政务','三司分职 · 点击官员查看档案','orders','本职政令',officers([A.commanderies[a],staff.郡丞,staff.都尉],{太守:'主官',郡丞:'民政',都尉:'军务'})+'<div class="r16-quick-actions">'+go(a,'build','在建工程 '+active.length+' 项')+'<button class="r102-link" data-role-inbox>待办与执行 '+cases.length+' 案 ›</button></div>');
 const high='<div class="r16-overview">'+kpi('在籍人口',v(x.population,'人'),v22GrowthDetail(x))+kpi('行政效率',p(f.admin.value),v22AdminDetail(f.admin))+kpi('民心',p(b.support))+kpi('守军人数',v(m?.troops,'人'))+'<div class="r16-status">'+(warn.length?'<b>待处置</b>'+warn.join(''):'<b>运行平稳</b>')+'<button class="r102-link" data-role-scroll="r16-officers">查看郡府 ›</button></div></div>';
 return '<div class="r102-county-dashboard r16-board r16-county" data-county-dashboard="'+esc(a)+'">'+high+'<div class="r16-primary">'+finance+land+military+'</div><div class="r16-secondary">'+admin+personnel+'</div></div>';
}
/* 帝国总览：按实际朝廷统辖范围及当前官职逐项授权，钱粮合并直接使用财政引擎。 */
function roleEmpireDashboard(a='帝国'){
 const s=roleCurrent(),can=(domain,area=a)=>roleAccess.isCentral(s)&&roleAccess.canRead(area,domain,s);
 if(a!=='帝国'||!can('summary'))return '<p class="r10-muted">帝国详情不在当前职权范围。</p>';
 const owned=k=>ledger.realm(k)==='帝国';
 const provinceKeys=W.provinces.map(p=>p.name).filter(k=>owned(k)&&ledger.parent(k)===a&&can('summary',k));
 const countyKeys=Object.keys(CM).filter(k=>owned(k)&&provinceKeys.includes(ledger.parent(k))&&can('summary',k));
 const regionKeys=[...provinceKeys,...countyKeys];
 const b=ledger.books[a],f=can('fiscal')?ledger.fiscal(a):null;
 const total=(keys,fn)=>keys.reduce((n,k)=>n+(Number(fn(k))||0),0);
 const value=(n,u='')=>Number.isFinite(n)?fmt(Math.round(n))+(u?' '+u:''):'—';
 const pct=n=>Number.isFinite(n)?(Math.round(n*100)/100)+'%':'—',ratio=n=>Math.max(0,Math.min(100,Number(n)||0));
 const signedVal=(n,u)=>Number.isFinite(n)?signed(n)+' '+u:'尚未结算';
 const go=(area,tab,label,cls='r102-link')=>can(['orders','summary'].includes(tab)?'summary':tab,area)?'<button class="'+cls+'" data-role-area="'+esc(area)+'" data-role-tab="'+esc(tab)+'">'+esc(label)+' ›</button>':'';
 const metric=(label,num,sub='')=>'<div class="r102-metric r21-empire-metric"'+r21AreaTip(label,sub)+'><small>'+esc(label)+'</small><strong>'+esc(num)+'</strong></div>';
 const gauge=(label,n,sub='')=>'<div class="r102-gauge"'+r21AreaTip(label,sub)+'><div><span>'+esc(label)+'</span><b>'+esc(pct(n))+'</b></div><i><em style="width:'+ratio(n)+'%"></em></i></div>';
 const sheet=(title,sub,tab,label,body)=>'<section class="r102-sheet r21-empire-sheet"><div class="r102-sheet-head"><div><h3>'+title+'</h3></div>'+(tab?go(a,tab,label):'')+'</div>'+body+'</section>';
 const scoped=(keys,domain)=>keys.filter(k=>can(domain,k));
 const landKeys=scoped(countyKeys,'land'),land=Object.fromEntries(landKeys.map(k=>[k,ledger.land(k)]));
 const guards=scoped(regionKeys,'military'),mil=Object.fromEntries(guards.map(k=>[k,ledger.militaryInfo(k)]));
 const mobiles=can('military')?ledger.mobileArmies():[];
 const fiscalKeys=scoped(regionKeys,'fiscal'),auditKeys=scoped(regionKeys,'audit');
 const pop=total(landKeys,k=>land[k]?.population),farm=total(landKeys,k=>land[k]?.cultivated),cap=total(landKeys,k=>land[k]?.arableCap);
 const top=[['朝廷直属州',value(provinceKeys.length,'州')],['朝廷领郡',value(countyKeys.length,'郡')]];
 if(can('land'))top.push(['朝廷辖人口',value(pop,'人')]);
 if(can('military'))top.push(['州郡守军',value(total(guards,k=>mil[k]?.troops),'人')]);
 if(can('audit'))top.push(['中央行政效率',pct(ledger.administration(a).value)]);
 const quick='<div class="r102-quickstrip">'+top.map(([label,v])=>'<div><small>'+label+'</small><b>'+esc(v)+'</b></div>').join('')+'</div><div class="r112-territory-note"><b>实际统辖</b>'+'<small>不含独立政权</small>'+'<button class="r102-link" data-role-scroll="r21-empire-states">查看直属州府 ›</button><button class="r102-link" data-role-scroll="r21-empire-offices">查看朝廷诸司 ›</button></div>';
 const content=[];
 if(f){
  const fiscalBlock=(q,last,label,u,stock,arrears)=>{
   const sub=(name,n)=>'<div class="r112-year-row"><span>'+name+'</span><b>'+esc(n)+'</b></div>';
   return '<article class="r102-budget r21-compact-budget"><div class="r102-budget-top"'+r21AreaTip(label+'岁计构成',v22BudgetDetail(q,u))+'><span>'+label+'</span><small class="'+(q.balance<0?'r102-loss':'r102-gain')+'">预计岁计 '+esc(signedVal(q.balance,u))+'</small></div><strong>'+esc(value(stock))+' <i>'+u+'</i></strong><details class="r16-budget-detail"><summary>年度预算 · 上年实绩</summary><div class="r21-budget-rows">'+sub('预计收入',value(q.totalIncome,u))+sub('预计支出',value(q.totalExpense,u))+sub('上一年实际收入',last?value(last.totalIncome,u):'尚未结算')+sub('上一年实际支出',last?value(last.totalExpense,u):'尚未结算')+sub('上一年实际结余',signedVal(last?.balance,u))+sub('累计欠付',value(arrears,u))+'</div></details></article>';
  };
  const central='<div class="r102-budget-grid">'+fiscalBlock(f.forecast.money,f.last?.money,'国库存钱','贯',b.money,f.arrears.money)+fiscalBlock(f.forecast.grain,f.last?.grain,'国库存粮','石',b.grain,f.arrears.grain)+'</div>';
  const regionalStock='<div class="r112-subtitle">直属州郡各库合计'+'<small>非国库可直接支取</small>'+'</div><div class="r102-metrics r112-two">'+metric('州郡实存钱',value(total(fiscalKeys,k=>ledger.books[k].money),'贯'),['直属州府：'+value(total(provinceKeys.filter(k=>fiscalKeys.includes(k)),k=>ledger.books[k].money),'贯'),'直辖郡府：'+value(total(countyKeys.filter(k=>fiscalKeys.includes(k)),k=>ledger.books[k].money),'贯'),'不可直接支取。'].join('\n'))+metric('州郡实存粮',value(total(fiscalKeys,k=>ledger.books[k].grain),'石'),['直属州府：'+value(total(provinceKeys.filter(k=>fiscalKeys.includes(k)),k=>ledger.books[k].grain),'石'),'直辖郡府：'+value(total(countyKeys.filter(k=>fiscalKeys.includes(k)),k=>ledger.books[k].grain),'石'),'不可直接支取。'].join('\n'))+'</div>';
  const allOwned=Object.keys(ledger.books).filter(k=>k!==a&&owned(k));
  const completeScope=allOwned.every(k=>fiscalKeys.includes(k))&&fiscalKeys.every(k=>allOwned.includes(k));
  const c=completeScope?f.consolidated:null;
  const consolidation=c?'<div class="r112-subtitle">朝廷实辖合并收支'+'<small>抵消内部征解与调拨</small>'+'</div><div class="r102-budget-grid">'+fiscalBlock(c.forecast.money,c.last?.money,'中央与州郡实存钱','贯',b.money+total(fiscalKeys,k=>ledger.books[k].money),f.arrears.money+total(fiscalKeys,k=>ledger.books[k].arrears.money))+fiscalBlock(c.forecast.grain,c.last?.grain,'中央与州郡实存粮','石',b.grain+total(fiscalKeys,k=>ledger.books[k].grain),f.arrears.grain+total(fiscalKeys,k=>ledger.books[k].arrears.grain))+'</div>':'';
  content.push(sheet('帝国钱粮','中央预算、地方库存、合并预算与上年实绩','fiscal','查钱粮簿',central+regionalStock+consolidation));
 }
 if(can('land')){
  content.push(sheet('版籍与民生','直属郡统计，不含独立地方','land','查全国田籍','<div class="r102-metrics">'+metric('在籍人口',value(pop,'人'),'可阅郡数：'+landKeys.length+'\n预计年增：'+value(total(landKeys,k=>land[k]?.annualGrowth),'人'))+metric('已垦田地',value(farm,'亩'),v22RatioDetail(farm,cap,'亩'))+metric('预计全年粮产',value(total(landKeys,k=>land[k]?.grainPotential),'石'),'')+'</div><div class="r102-gauge-grid">'+gauge('田地开发率',cap?farm/cap*100:null,v22RatioDetail(farm,cap,'亩'))+gauge('人口年增长率',pop?100*total(landKeys,k=>land[k].population*land[k].growthRate)/pop:null,'可阅郡数：'+landKeys.length+'\n人口总数：'+value(pop,'人')+'\n预计新增：'+value(total(landKeys,k=>land[k]?.annualGrowth),'人'))+'</div>'));
 }
 if(can('military')){
  const postTroops=total(guards,k=>Math.max(0,(ledger.forecast(k).troops||0)-(mil[k]?.troops||0)));
  const mobileTotal=mobiles.reduce((n,u)=>n+(Number(u.troops)||0),0);
  const list=mobiles.map(u=>'<div class="r112-year-row"><span>'+esc(u.name||'中央军团')+' · '+esc(nameOf(u.location||u.area||'—'))+'</span><b>'+esc(value(u.troops,'人'))+'</b></div>').join('');
  content.push(sheet('帝国武备','地方固定守军与中央移动军团分开','military','查全国军务','<div class="r102-metrics">'+metric('州府守军',value(total(scoped(provinceKeys,'military'),k=>mil[k]?.troops),'人'),'')+metric('各郡守军',value(total(scoped(countyKeys,'military'),k=>mil[k]?.troops),'人'),'')+metric('关隘渡口守军',value(postTroops,'人'),'')+'</div><div class="r112-subtitle">中央机动军'+'<small>不计入地方守军</small>'+'</div><div class="r102-metrics r112-two">'+metric('可移动军团',value(mobiles.length,'支'),'')+metric('中央军团兵员',value(mobileTotal,'人'),'')+'</div>'+list));
 }
 if(can('audit')){
  const admin=ledger.administration(a).value;
  const countyAudit=scoped(countyKeys,'audit'),stateAudit=scoped(provinceKeys,'audit');
  content.push(sheet('朝廷与地方治理','行政能力与民意分别列示','orders','本职政令','<div class="r102-gauge-grid">'+gauge('中央行政效率',admin,v22AdminDetail(ledger.administration(a)))+gauge('中央民心',b.support,'')+'</div><div class="r112-subtitle">州郡运行'+'<small>行政区等权平均</small>'+'</div><div class="r102-gauge-grid">'+gauge('州府行政效率',stateAudit.length?total(stateAudit,k=>ledger.administration(k).value)/stateAudit.length:null,'')+gauge('辖郡行政效率',countyAudit.length?total(countyAudit,k=>ledger.administration(k).value)/countyAudit.length:null,'')+'</div><div class="r102-metrics r112-two">'+metric('地方非安定',value(auditKeys.filter(k=>ledger.books[k].status!=='安定').length,'处'),'')+metric('地方民心',pct(auditKeys.length?total(auditKeys,k=>ledger.books[k].support)/auditKeys.length:null),'')+'</div>'));
 }
 const primary=content.splice(0);
 const list=provinceKeys.map(k=>{
  const kids=countyKeys.filter(q=>ledger.parent(q)===k),state=ledger.books[k],fiscal=can('fiscal',k)?ledger.fiscal(k):null,military=mil[k];
  const fields=[];
  if(can('land',k))fields.push(['辖郡人口',value(total(scoped(kids,'land'),q=>land[q]?.population),'人')]);
  if(fiscal)fields.push(['州府预计钱余',signedVal(fiscal.forecast.money.balance,'贯')]);
  if(can('military',k))fields.push(['州府守军',value(military?.troops,'人')]);
  if(can('audit',k))fields.push(['州府行政效率',pct(ledger.administration(k).value)]);
  const chief=A.provinces[k]?.州牧;
  const by=chief&&roleAccess.canSeeSeat(chief,s)&&roleAccess.canSeePerson(chief.actor,s)?'<button class="r102-link" data-person="'+esc(chief.actor)+'">'+esc(BY[chief.actor]?.name||chief.name)+' · 州牧 ›</button>':'';
  return '<article class="r112-county-card" data-empire-province="'+esc(k)+'"><div class="r112-county-head"><div><b>'+esc(roleAreaName(k))+'</b><small>'+kids.length+' 领郡'+(can('audit',k)?' · '+esc(state.status||'安定'):'')+'</small></div>'+go(k,'summary','概览')+'</div><div class="r112-county-metrics">'+fields.map(([label,v])=>'<div><span>'+label+'</span><b>'+esc(v)+'</b></div>').join('')+'</div><div class="r112-empire-actions">'+['fiscal','land','military','build','buffs'].map(t=>go(k,t,ROLE_LABEL[t]||t)).join('')+by+'</div></article>';
 }).join('');
 content.push('<section id="r21-empire-states" class="r102-sheet"><div class="r102-sheet-head"><div><h3>直辖州府</h3><small>'+provinceKeys.length+' 州 · 按当前官职查阅各州概况</small></div></div><div class="r112-county-list">'+(list||'<p class="r10-muted">当前无可阅直属州。</p>')+'</div></section>');
 const offices=roleAccess.list().filter(o=>roleAccess.isCentral(o)&&roleAccess.canSeeSeat(o,s)&&roleAccess.canSeePerson(o.actor,s));
 const people=offices.map(o=>'<button data-person="'+esc(o.actor)+'" data-empire-office="'+esc(o.office)+'">'+(typeof r13PortraitMini==='function'?r13PortraitMini(BY[o.actor],'r102-office-seal',o.office.slice(-1)):'<span class="r102-office-seal">'+esc(o.office.slice(-1))+'</span>')+'<span><small>'+esc(o.office)+'</small><b>'+esc(BY[o.actor]?.name||o.name||'—')+'</b></span><span class="r102-office-role">'+esc(o.actor===s.actor?'当前扮演':(typeof courtPlaceV024==='function'?courtPlaceV024(o.office):'朝廷诸司'))+'</span></button>').join('');
 content.push('<section id="r21-empire-offices" class="r102-sheet"><div class="r102-sheet-head"><div><h3>朝廷诸司</h3><small>在任且符合当前官职可阅范围</small></div></div><div class="r102-office-list r112-state-offices">'+(people||'<p class="r10-muted">此职权无其他朝廷诸司档案可阅。</p>')+'</div><div class="r102-duty-links"><button class="r102-link" data-role-inbox>查本职案牍 ›</button>'+go(a,'orders','本职政令')+'</div></section>');
 return '<div class="r102-county-dashboard r112-province-dashboard r114-empire-dashboard r21-empire-board" data-empire-dashboard="'+esc(a)+'">'+quick+'<div class="r21-empire-primary">'+primary.join('')+'</div>'+content.join('')+'</div>';
}
function roleProvinceDashboard(a){
 const s=roleCurrent(),b=ledger.books[a],f=ledger.fiscal(a),own=ledger.forecast(a),m=ledger.militaryInfo(a);
 const scopes=['fiscal','land','military','audit','people'];
 const counties=ledger.subordinates(a).filter(k=>CM[k]&&ledger.parent(k)===a&&ledger.realm(k)===ledger.realm(a)&&scopes.every(d=>roleAccess.canRead(k,d,s)));
 const data=counties.map(k=>({key:k,b:ledger.books[k],x:ledger.land(k),f:ledger.fiscal(k),r:ledger.forecast(k),m:ledger.militaryInfo(k)}));
 const total=fn=>data.reduce((n,r)=>n+(Number(fn(r))||0),0),weighted=(fn,weight)=>{const d=total(weight);return d?total(r=>(Number(fn(r))||0)*(Number(weight(r))||0))/d:null;};
 const {value:v,percentage:p,change,go,kpi,row,gauge,box,budget,officers}=r16DashboardParts(a,s);
 const pop=total(r=>r.x.population),farm=total(r=>r.x.cultivated),cap=total(r=>r.x.arableCap),troops=total(r=>r.m?.troops);
 const trouble=r=>r.b.status!=='安定'||r.b.arrears.money>0||r.b.arrears.grain>0||r.r.unpaid||r.r.hungry||r.m?.mutiny;
 const warnings=data.filter(trouble);const areaWarn=b.status!=='安定'||b.arrears.money>0||b.arrears.grain>0||own.unpaid||own.hungry||m?.mutiny;
 const all=ledger.subordinates(a).filter(k=>CM[k]&&ledger.parent(k)===a&&ledger.realm(k)===ledger.realm(a)),combined=data.length&&all.length===data.length?f.consolidated?.forecast:null;
 const finance=box('fiscal','州府钱粮','本级实存 · 当年预算','fiscal','查钱粮簿',budget(f,b,['州库钱','州仓粮'])+'<div class="r16-rule">直属郡库合计'+'<small>不属州府可支取</small>'+'</div>'+row('各郡钱实存',v(total(r=>r.b.money),'贯'))+row('各郡粮实存',v(total(r=>r.b.grain),'石'))+(combined?'<div class="r16-rule">州郡合并预计岁计'+'<small>抵消内部征解与调拨</small>'+'</div>'+row('钱余',change(combined.money.balance,'贯'),combined.money.balance<0?'r102-loss':'r102-gain')+row('粮余',change(combined.grain.balance,'石'),combined.grain.balance<0?'r102-loss':'r102-gain'):''));
 const land=box('land','辖境田籍','现辖直属郡 · 不计独立郡','land','查田籍',row('辖郡人口',v(pop,'人'))+row('预计人口年增',v(total(r=>r.x.annualGrowth),'人'))+row('已耕田地',v(farm,'亩'))+row('可垦上限',v(cap,'亩'))+row('预计粮产',v(total(r=>r.x.grainPotential),'石'))+gauge('田地开发率',cap?100*farm/cap:null,v22RatioDetail(farm,cap,'亩'))+gauge('人口年增长率',weighted(r=>100*r.x.growthRate,r=>r.x.population),'可阅郡数：'+data.length+'\n人口：'+v(pop,'人')+'\n预计新增：'+v(total(r=>r.x.annualGrowth),'人')+'\n各郡按人口加权。'));
 const guard=box('military','州郡守备','州府与郡城守军分列','military','查军务',row('州府守军',v(m?.troops,'人'))+row('直属郡守军',v(troops,'人'))+row('州郡合计',v((m?.troops||0)+troops,'人'),'','州府守军：'+v(m?.troops,'人')+'\n直属郡守军：'+v(troops,'人'))+gauge(m?.hasSettlement?'州府实领军饷率':'州府预计满饷率',m?.hasSettlement?m.receivedRate:m?.fullPayRate,m?.hasSettlement?v22ActualPayDetail(m):v22FullPayDetail(m))+gauge('州府战备',m?.readiness,v22ReadinessDetail(m))+gauge('辖郡操练度',weighted(r=>r.m?.training,r=>r.m?.troops))+gauge('辖郡战备',weighted(r=>r.m?.readiness,r=>r.m?.troops)));
 const admin=box('admin','州郡行政与民情','本级及人口加权直属郡','orders','本职政令','<div class="r16-dual-gauges"><div><h4>州府本级</h4>'+gauge('行政效率',f.admin.value,v22AdminDetail(f.admin))+gauge('民心',b.support)+'</div><div><h4>辖郡综合</h4>'+gauge('行政效率',weighted(r=>r.f.admin.value,r=>r.x.population))+gauge('民心',weighted(r=>r.b.support,r=>r.x.population))+'</div></div>');
 const officials=Object.values(A.provinces[a]||{}).filter(o=>o?.actor&&o.office);
 const active=ledger.orders.filter(o=>o.area===a&&o.status==='施工中'),cases=ledger.requests.filter(q=>(q.area===a||counties.includes(q.area))&&['待审核','待资金','执行中','待生效'].includes(q.status)&&roleAccess.canSeeCase(q));
 const personnel=box('officers','州府诸司','四职分务 · 点击官员查看档案','orders','本职政令',officers(officials,{州牧:'主官',州别驾:'民政',都督:'军务',刺史:'监察'})+'<div class="r16-quick-actions">'+go(a,'build','州府在建 '+active.length+' 项')+'<button class="r102-link" data-role-inbox>待办与执行 '+cases.length+' 案 ›</button></div>');
 const list='<section id="r16-counties" class="r102-sheet r16-card r16-counties"><div class="r102-sheet-head"><div><h3>直属郡治</h3><small>在册 '+data.length+' 郡 · 独立郡不计入</small></div><div class="r16-filters"><input type="search" data-r16-county-search placeholder="搜郡名" aria-label="按郡名筛选"><select data-r16-county-state aria-label="郡况筛选"><option value="">全部郡况</option><option value="alert">待处置</option><option value="stable">运行平稳</option></select><span data-r16-county-count>'+data.length+' / '+data.length+'</span></div></div><div class="r16-county-list">'+(data.length?data.map(r=>'<article class="r112-county-card r16-county-shortcut" data-province-county="'+esc(r.key)+'" data-name="'+esc(roleAreaName(r.key))+'" data-state="'+(trouble(r)?'alert':'stable')+'"><div class="r112-county-head"><div><b>'+esc(roleAreaName(r.key))+'</b><small class="'+(trouble(r)?'r102-loss':'')+'">'+(trouble(r)?'待处置':esc(r.b.status||'安定'))+'</small></div>'+go(r.key,'summary','概览')+'</div><div class="r112-county-metrics"><div><span>人口</span><b>'+esc(v(r.x.population,'人'))+'</b></div><div><span>预计钱余</span><b class="'+(r.f.forecast.money.balance<0?'r102-loss':'r102-gain')+'">'+esc(change(r.f.forecast.money.balance,'贯'))+'</b></div><div><span>守军</span><b>'+esc(v(r.m?.troops,'人'))+'</b></div><div><span>行政效率</span><b>'+esc(p(r.f.admin.value))+'</b></div></div><div class="r112-county-actions">'+go(r.key,'fiscal','钱粮')+go(r.key,'land','田籍')+go(r.key,'military','军务')+'</div></article>').join(''):'<p class="r10-muted">当前无可阅直属郡。</p>')+'</div></section>';
 const high='<div class="r16-overview">'+kpi('直属郡',v(data.length,'处'))+kpi('辖郡人口',v(pop,'人'))+kpi('州府行政效率',p(f.admin.value),v22AdminDetail(f.admin))+kpi('州郡驻军',v((m?.troops||0)+troops,'人'),'州府守军：'+v(m?.troops,'人')+'\n直属郡守军：'+v(troops,'人'))+'<div class="r16-status">'+(areaWarn||warnings.length?'<b>待处置</b><small>辖郡告警 '+warnings.length+' 处</small>'+go(a,'fiscal','钱粮'):'<b>运行平稳</b>')+'<button class="r102-link" data-role-scroll="r16-counties">查看直属郡 ›</button></div></div>';
 return '<div class="r102-county-dashboard r112-province-dashboard r16-board r16-province" data-province-dashboard="'+esc(a)+'">'+high+'<div class="r16-primary">'+finance+land+guard+'</div><div class="r16-secondary">'+admin+personnel+'</div>'+list+'</div>';
}
function r16BindAreaSummary(root){
 const q=root.querySelector('[data-r16-county-search]'),state=root.querySelector('[data-r16-county-state]'),count=root.querySelector('[data-r16-county-count]');
 if(!q||!state||!count)return;
 const cards=[...root.querySelectorAll('[data-province-county]')];
 const update=()=>{let n=0;for(const c of cards){c.hidden=!c.dataset.name.includes(q.value.trim())||(state.value&&c.dataset.state!==state.value);if(!c.hidden)n++;}count.textContent=n+' / '+cards.length;};
 q.oninput=state.onchange=update;
}
function roleDirectHierarchy(p){
 const rel=ledger.relationships,id=p.id,seat=id===ledger.playerActor?roleCurrent():roleAccess.visibleSeat(id),upper=roleAccess.superiorForSeat?roleAccess.superiorForSeat(seat):rel?.superiorOf(id),sup=BY[upper&&typeof upper==='object'?upper.actor:upper],all=roleAccess.list(),children=(roleAccess.directSubordinates?roleAccess.directSubordinates(seat):all.filter(o=>o.actor!==id&&rel?.superiorOf(o.actor)===id)).filter(o=>o.actor!==id&&roleAccess.canSeePerson(o.actor));
 function card(o,kind){
  const person=BY[o.actor]||o,can=roleAccess.canSeePerson(o.actor),tag=can?'button':'div';
  return '<'+tag+' class="r102-hierarchy-person" data-hierarchy="'+kind+'" data-hierarchy-id="'+esc(o.actor)+'"'+''+(can?' data-person="'+esc(o.actor)+'"':'')+'>'+(can&&typeof r13PortraitMini==='function'?r13PortraitMini(person,'r102-hierarchy-symbol',(person.name||'—').slice(0,1)):'<span class="r102-hierarchy-symbol">'+esc((person.name||'—').slice(0,1))+'</span>')+'<span><strong>'+esc(person.name||'—')+'</strong><small>'+esc(o.office||person.office||'未任')+' · '+esc((o.area||person.area)==='全国'?'朝廷':nameOf(o.area||person.area||'—'))+'</small></span>'+(can?'<span class="r102-hierarchy-arrow">›</span>':'')+'</'+tag+'>';
 }
 const up=sup?card(typeof upper==='object'?upper:roleAccess.get(upper),'superior'):'<p class="r102-hierarchy-empty">无直属上级</p>';
 const sub=children.length?'<div class="r102-hierarchy-grid">'+children.map(o=>card(o,'subordinate')).join('')+'</div>':'<p class="r102-hierarchy-empty">暂无直属下属</p>';
 return '<section id="r10-relation-tree" class="r10-block r102-hierarchy"><h3>直属上下级</h3><div class="r102-hierarchy-group"><small>直属上级</small>'+up+'</div><div class="r102-hierarchy-self"><span>'+esc(p.name)+'</span><small>'+(p.id===ledger.playerActor?'当前扮演':'查看人物')+'</small></div><div class="r102-hierarchy-group"><small>直属下属 · '+children.length+' 人</small>'+sub+'</div></section>';
}

function r103AreaHeading(a,s=roleCurrent(),options={}){
 const scope=ledger.scope(a)||'要津',name=scope==='帝国'?'中华帝国':nameOf(a);
 const b=ledger.books[a],region=scope==='帝国'?'长安 · 三省六部':scope==='州'?A.provinces[a]?.region:CM[a]?.geography;
 const parent=ledger.parent(a),basis=scope==='帝国'?'国政':parent?nameOf(parent)+' · '+scope+'府':'自治'+scope+'府';
 const role=options.legacy?'朝廷查阅':roleTitle(s);
 const status=b&&roleAccess.canRead(a,'audit')?(b.status||'安定'):'';
 const score=scope==='帝国'?'國':scope==='州'?'州':'郡';
 return '<div class="r103-area-heading" data-fixed-area-title="'+esc(a)+'"><div class="r103-area-seal r272-heading-seal">'+(typeof regionBadgeV0272==='function'?regionBadgeV0272(a,{name,size:64}):score+'<small>印</small>')+'</div><div class="r103-area-name"><div class="r103-area-kicker">'+esc(basis)+' · '+esc(v05DateLabel())+'</div><h2>'+esc(name)+'</h2><p>'+esc(region||'辖区政务')+'</p></div><div class="r103-area-role"><span>'+esc(role)+'</span>'+(status?'<small class="'+(status==='安定'?'ok':'warn')+'">'+esc(status)+'</small>':'')+'</div></div>';
}
function r103BindPanelLinks(root,a){
 const bind=(q,fn)=>root.querySelectorAll(q).forEach(b=>{if(!b.hidden)b.onclick=e=>{e?.preventDefault?.();e?.stopPropagation?.();fn(b);};});
 const navigate=(area,tab)=>{
  if(!area)return;roleNotice='';govNotice='';
  if(tab==='papers'){roleInbox();return;}
  if(tab==='fiscal')v06FinanceViews.set(area,'overview');
  if(roleEmperor())renderGov(area,tab||'summary');else roleArea(area,tab||'summary');
 };
 const restricted=(b,area,domain)=>{
  if(!roleAccess.canRead(area,domain)){b.disabled=true;b.title='不在当前职权范围';return true;}return false;
 };
 bind('.r10-area-content [data-tab]',b=>navigate(a,b.dataset.tab));
 bind('[data-v03-land]',b=>navigate(b.dataset.v03Land,'land'));
 bind('[data-v06-area]',b=>navigate(b.dataset.v06Area,'fiscal'));
 bind('[data-v07-province]',b=>navigate(b.dataset.v07Province,'fiscal'));
 bind('[data-v07-remit]',()=>{v06FinanceViews.set('帝国','remittance');roleEmperor()?renderGov('帝国','fiscal'):roleArea('帝国','fiscal');});
 bind('[data-v07-desk]',()=>roleInbox());
 bind('[data-v06-case-jump],[data-v07-case],[data-v05-forward]',b=>roleOpenPetition(b.dataset.v06CaseJump||b.dataset.v07Case||b.dataset.v05Forward,'request'));
 bind('[data-v09-build]',b=>navigate(b.dataset.v09Build,'build'));
 root.querySelectorAll('[data-v09-build]').forEach(b=>{if(!roleAccess.canRead(b.dataset.v09Build,'build')&&!roleAccess.canRead(b.dataset.v09Build,'milBuild')){b.disabled=true;b.title='加成可见，来源治所在本职查阅范围之外';}});
 for(const [q,field,domain] of [['[data-v03-land]','v03Land','land'],['[data-v06-area]','v06Area','fiscal'],['[data-v07-province]','v07Province','fiscal']]){
  root.querySelectorAll(q).forEach(b=>restricted(b,b.dataset[field],domain));
 }
 root.querySelectorAll('[data-v06-case-jump],[data-v07-case],[data-v05-forward]').forEach(b=>{
  const r=rolePetitionRecord(b.dataset.v06CaseJump||b.dataset.v07Case||b.dataset.v05Forward,'request');
  if(!rolePetitionReadable(r,'request')){b.disabled=true;b.title='该案尚不在本职查阅范围';}
 });
}
