/* V0.30 presentation only. All game values and records come from the ledger. */
const v030E=x=>typeof v029E==='function'?v029E(x):String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const v030N=x=>Number.isFinite(x)?x.toLocaleString('zh-CN'):'—';
const v030Catalog=()=>ledger.tacticsCatalog?.tactics||{};
const v030Profile=id=>typeof ledger.commandProgression==='function'?ledger.commandProgression(id):null;
const v030ClassIcon=k=>typeof tacticsClassIconV030==='function'?tacticsClassIconV030(k,{size:30,className:'v030-class-icon'}):'<svg class="v030-class-icon" viewBox="0 0 40 40" aria-hidden="true"><path fill="#d5bd8d" stroke="#655330" stroke-width="1.5" d="'+({infantry:'M20 3 34 9 32 24 20 37 8 24 6 9Z',ranged:'M8 5Q36 20 8 35L20 20Z',cavalry:'M7 33 10 15 19 6 23 12 32 8 34 19 27 22 18 33Z'}[k]||'M8 8H32V32H8Z')+'"/><path fill="none" stroke="#385a52" stroke-width="2" stroke-linecap="round" d="'+({infantry:'M20 8V28M12 15H28M15 25 20 31 25 25',ranged:'M8 5V35M4 20H32M27 16 32 20 27 24',cavalry:'M17 16H20M27 12 29 17M12 30H21'}[k]||'M10 20H30')+'"/></svg>';
function v030Skill(id,{small=false}={}){
 const t=v030Catalog()[id];if(!t)return '<span class="v030-empty">战法记录不可阅</span>';
 const badge=typeof tacticsIconV030==='function'?tacticsIconV030(t,{size:32}):typeof traitBadgeV021==='function'&&traitBadgeV021(t.icon)||v030ClassIcon('infantry'),phase=TACTICS_V030.phaseNames[t.phase]||t.phase,style=TACTICS_V030.styles[t.style]?.name||t.style,content=[phase+' · '+style+' · 发动率 '+t.chance+'%',TACTICS_V030.conditions[t.condition],t.description,t.titleBasis].filter(Boolean).join('\n');
 return '<button type="button" class="v030-skill'+(small?' v030-small':'')+'"'+(typeof r21Tip==='function'?r21Tip(t.name,content):'')+'><span class="v030-badge">'+badge+'</span><span><b>'+v030E(t.name)+'</b><small>'+v030E(phase)+' · '+v030E(t.chance)+'%</small></span></button>';
}
function v030Aptitude(apt){
 if(!apt)return '';
 return '<div class="v030-aptitudes">'+Object.entries(TACTICS_V030.classes).map(([k,c])=>'<span class="v030-aptitude"'+(typeof r21Tip==='function'?r21Tip(c.name+'适性',apt.basis||'本局虚构数值'):'')+'>'+v030ClassIcon(k)+'<span>'+v030E(c.name)+'<b>'+v030E(apt.grades[k])+'</b></span><small>'+v030N(apt.values[k])+'</small></span>').join('')+'</div>';
}
function v030ProfileBody(profile,person,{self=false}={}){
 if(!profile)return '<p class="v030-empty">尚无武将专属战法记录。</p>';
 const main=v030Catalog()[profile.main],apt=profile.aptitude||main?.aptitude,cap=profile.nextLevelXP,base=TACTICS_V030.LEVEL_XP[Math.max(0,profile.level-1)]||0,pct=cap?Math.max(0,Math.min(100,100*(profile.xp-base)/(cap-base))):100;
 const slots=Array.from({length:3},(_,i)=>profile.slots[i]?v030Skill(profile.slots[i]):'<span class="v030-lock">'+(i<profile.unlockedSlots?'待研习':'未解锁 · 武将 Lv.'+(i===1?5:10))+'</span>').join('');
 return '<div class="v030-profile-core"><div class="v030-level"><span>武将阅历 <b>Lv.'+v030N(profile.level)+'</b></span><span>'+v030N(profile.xp)+(cap?' / '+v030N(cap):' · 已满级')+'</span><i><i style="width:'+pct+'%"></i></i></div>'+v030Aptitude(apt)+'</div><div class="v030-slots">'+slots+'</div>'+(self?'<p class="v030-study-note">专属主战法固定；实录战报增长武将阅历。Lv.5、Lv.10 开放新战法槽，选择军事进修后年度有几率习得。'+(typeof ledger.commandSchool==='function'?' 当前学宫折合 '+v030N(ledger.commandSchool(person.id))+' 级。':'')+' <button type="button" data-role-scroll="r18-development">查看研习方向 ›</button></p>':'');
}
function v030PersonTactics(p,self){
 if(typeof TACTICS_V030==='undefined'||!p||!self&&typeof roleAccess!=='undefined'&&!roleAccess.canSeePerson(p.id))return '';
 const profile=v030Profile(p.id);if(!profile)return '';
 return '<section class="v030-person r27-content" id="v030-person-tactics"><div class="v030-heading"><h3>武将战法</h3><small>武将阅历 · 兵种适性</small></div>'+v030ProfileBody(profile,p,{self})+'</section>';
}
function v030BindTactics(root,act){} // Learning is the existing annual military-study action, not a second mutation API.
function v030CommanderCard(u){
 if(typeof TACTICS_V030==='undefined'||!u)return '';
 const id=u.commander?.id||u.commander,profile=v030Profile(id),person=typeof BY!=='undefined'?BY[id]:null;
 return '<section class="v030-commander"><div class="v030-heading"><h4>统帅战法 · '+v030E(u.commanderName||person?.name||'未授将领')+'</h4><small>本军将领实录</small></div>'+v030ProfileBody(profile,person)+'</section>';
}
function v030TypeInputs(composition,single){
 return Object.entries(TACTICS_V030.classes).map(([k,c])=>{
  const ids=Object.keys(TACTICS_V030.typeClasses).filter(id=>TACTICS_V030.typeClasses[id]===k),total=ids.reduce((a,id)=>a+(Number(composition[id])||0),0);
  return '<details class="v030-class" '+(total?'open':'')+'><summary>'+v030ClassIcon(k)+'<span><b>'+v030E(c.name)+'</b><small>'+ids.length+' 种进阶编成</small></span><span class="v030-class-total" data-v030-class="'+k+'">'+v030N(total)+' 人</span></summary><div class="v030-type-fields">'+ids.map(id=>single(id)).join('')+'</div></details>';
 }).join('');
}
function v030SideReport(r,key){
 const s=r[key]||{},data=r.tactical?.[key]||r.tactics?.[key]||s,ids=Array.isArray(data.tactics)?data.tactics:Array.isArray(s.tactics)?s.tactics:[],cls=data.classes;
 const labels=key==='attacker'?'攻方':'守方', counts=cls?.counts?Object.entries(cls.counts).map(([k,n])=>'<span>'+v030ClassIcon(k)+v030N(n)+'</span>').join(''):'';
 return '<section class="v030-side"><b>'+labels+' · '+v030E(s.name||s.commanderName||'军籍')+'</b>'+(s.commanderName||s.commander?'<small>'+v030E(s.commanderName||v030Catalog()[ids[0]]?.person||'将领姓名未记')+'</small>':'')+'<div class="v030-side-numbers">'+[['战前',s.before?.troops??s.before],['战后',s.after?.troops??s.after],['损失',s.losses?.troops??s.losses],['军队经验',s.experienceGain]].map(([k,v])=>'<span><small>'+k+'</small><strong>'+v030N(v)+'</strong></span>').join('')+'</div>'+(counts?'<div class="v030-class-counts">'+counts+'</div>':'')+(Array.isArray(s.members)?'<div class="v030-member-results">'+s.members.map(m=>'<div><b>'+v030E(m.name||ledger.militaryInfo(m.id)?.name||m.id)+'</b><span>'+v030N(m.before)+' → '+v030N(m.after)+' · 损 '+v030N(m.losses)+'</span></div>').join('')+'</div>':'')+(ids.length?'<div class="v030-report-skills">'+ids.map(id=>v030Skill(id,{small:true})).join('')+'</div>':'')+'</section>';
}
function v030Event(e){
 const phase=TACTICS_V030.phaseNames[e.phase]||e.phase, status=TACTICS_V030.STATUS[e.key]?.name||'游戏状态',v=v030N(e.value);
 const msg={trigger:'发动 '+(e.name||v030Catalog()[e.tactic]?.name||'战法'),pressure:'虚拟阵势减 '+v,restore:'本方阵势恢复 '+v,cleanse:e.removed?'解除 '+(TACTICS_V030.STATUS[e.removed]?.name||'状态'):'无负面状态可解除',status:status+' '+v+(e.expires!=null?' · 至第 '+e.expires+' 轮':'')+(e.accepted===false?' · 既有状态保留':''),expiry:status+' 到期',growth:status+' 增至 '+v,blocked:status+' · 行动受限',miss:'未发动',notTriggered:'未发动'}[e.type]||e.message||'游戏结算记录';
 return '<div class="v030-event'+(e.type==='trigger'?' fired':'')+'"><small>'+v030E(phase)+'</small><span>'+v030E(msg)+'</span></div>';
}
function v030Round(r,ids,label){
 const n=r.round,events=r.events||[];
 return '<details class="v030-round"><summary><b>'+v030E(label)+'</b><span>攻方 '+v030N(r.attackerBalance)+' · 守方 '+v030N(r.defenderBalance)+'</span><small>'+events.filter(e=>e.type==='trigger').length+' 次发动</small></summary><div class="v030-round-sides">'+['attacker','defender'].map(side=>{
 const es=events.filter(e=>e.side===side),fired=new Set(es.filter(e=>e.type==='trigger').map(e=>e.tactic)),eligible=(ids[side]||[]).filter(id=>{const p=v030Catalog()[id]?.phase;return n===0?['preparation','passive','command'].includes(p):['active','followup'].includes(p);});
 return '<div><h5>'+(side==='attacker'?'攻方':'守方')+'</h5>'+eligible.map(id=>'<div class="v030-cast"><span>'+v030E(v030Catalog()[id]?.name||id)+'</span><b class="'+(fired.has(id)?'fired':'')+'">'+(fired.has(id)?'已发动':'未发动')+'</b></div>').join('')+(es.length?es.map(v030Event).join(''):'<p class="v030-empty">本轮无该方事件记录</p>')+'</div>';
 }).join('')+'</div></details>';
}
function v030BattleReport(r){
 const data=r.tactical||r.tactics||r,rounds=Array.isArray(data.rounds)?data.rounds:[],events=Array.isArray(data.events)?data.events:[],before=events.filter(x=>x.round===0);
 if(!rounds.length&&!before.length)return '';
 const ids=Object.fromEntries(['attacker','defender'].map(k=>[k,Array.isArray(data[k]?.tactics)?data[k].tactics:Array.isArray(r[k]?.tactics)?r[k].tactics:[]]));
 const result=({attacker:'攻方获胜',defender:'守方获胜',draw:'相持'})[r.winner]||'已结算';
 return '<details class="v029-report v030-report"><summary><b>'+v030E(r.title||'已结算战报')+'</b> · '+result+' <span>'+rounds.length+' 轮结算</span></summary>'+v030BattleLocation(r)+'<div class="v030-battle-grid">'+v030SideReport(r,'attacker')+v030SideReport(r,'defender')+'</div><div class="v030-heading"><h4>逐轮战法实录</h4><small>按实际回合记录；未发动不推断原因</small></div>'+(before.length?v030Round({round:0,events:before},ids,'战前整备'):'')+rounds.map(x=>v030Round(x,ids,'第 '+x.round+' 回合')).join('')+'</details>';
}
function v030Travel(t){
 if(!t||!Number.isFinite(t.total)||t.total<=0)return '';
 const done=Math.max(0,Math.min(100,t.progress/t.total*100));
 return '<div class="v030-travel"><span>'+v030E(v029Name(t.from))+' → '+v030E(v029Name(t.to))+'</span><span>'+v030N(t.progress)+' / '+v030N(t.total)+' 游戏里</span><progress class="v030-travel-progress" value="'+done+'" max="100" aria-label="当前路线段进度">'+Math.round(done)+'%</progress></div>';
}
function v030MovementCard(u){
 if(!u?.mobile)return '';
 const id=v029UnitId(u),r=u.order||ledger.armyMovement?.(id),speed=u.speed;
 const speedText=speed&&Number.isFinite(speed.quarterMiles)?'<span class="v030-speed"'+r21Tip('季度游戏移驻速度',['实际季度额度：'+v030N(speed.quarterMiles)+' 游戏里','将领军事：'+v030N(speed.military),'将领行政：'+v030N(speed.administration),'游戏兵种机动指标：'+v030N(speed.weightedMobility),'能力修正：×'+v030N(speed.abilityFactor),'兵种修正：×'+v030N(speed.mobilityFactor)].join('\n'))+'>每季 '+v030N(speed.quarterMiles)+' 游戏里</span>':'';
 return '<section class="v030-movement"><div class="v030-heading"><h4>'+v030E(r?(r.campaign?'联合军案':'季度移驻'):'驻地')+'</h4>'+speedText+'</div><div class="v030-movement-location"><span><small>最近抵达节点</small><b>'+v030E(v029Name(u.location))+'</b></span>'+(r?'<span><small>目的地</small><b>'+v030E(v029Name(r.destination))+'</b></span><span><small>案件 / 状态</small><b>#'+v030E(r.id)+' · '+v030E(r.memberStatus||r.status)+'</b></span>':'<span><small>当前状态</small><b>驻扎 · 暂无在途军令</b></span>')+'</div>'+(r?.travel?v030Travel(r.travel):'')+(r?.message?'<small class="v030-order-note">'+v030E(r.message)+'</small>':'')+'</section>';
}
function v030CampaignPanel(a){
 if(typeof ledger.armyCampaigns!=='function'||!roleAccess.canRead(a,'military'))return '';
 const actor=ledger.playerActor,targets=(ledger.armyCampaignTargets?.(actor)||[]).filter(t=>{const p=ledger.armyCampaignPlan(t.id,actor);return p?.area===a;});
 const rows=(ledger.armyCampaigns()||[]).filter(c=>a==='帝国'||c.region===a||ledger.parent(c.region)===a||ledger.prov(c.region)===a);
 const targetOpts=targets.map(t=>v029Opt(t.id,v029Name(t.region||t.id)+' · '+(t.kind==='local'?'州级':'中央'),targets[0]?.id)).join('');
 const form=targets.length?'<form data-v030-campaign><div class="v029-fields"><label>法定军案<select name="target">'+targetOpts+'</select></label><button type="submit">呈请联合军案</button></div><div data-v030-campaign-quote aria-live="polite"></div></form>':'';
 if(!rows.length&&!form)return '';
 return '<section class="v030-campaign"><div class="v030-heading"><h4>联合军案</h4><small>同案成员逐季抵达 · 统一结算</small></div>'+form+rows.map(c=>'<details class="v030-round"><summary><b>#'+v030E(c.id)+' · '+v030E(v029Name(c.region))+'</b><span>'+v030E(c.status)+'</span><small>'+c.members.length+' 支编组</small></summary><div class="v030-campaign-members">'+c.members.map(m=>'<div><b>'+v030E(ledger.militaryInfo(m.unit)?.name||m.unit)+'</b><small>'+v030E(m.status)+' · '+v030E(v029Name(m.location))+' → '+v030E(v029Name(m.destination))+'</small>'+(m.total>0?'<progress class="v030-travel-progress" value="'+Math.max(0,Math.min(m.total,m.progress))+'" max="'+m.total+'" aria-label="成员当前路线段进度"></progress>':'')+'</div>').join('')+'</div></details>').join('')+'</section>';
}
function v030BindCampaign(root,a,act){
 for(const b of root.querySelectorAll('[data-v030-battle-location]'))b.onclick=()=>{if(typeof v030FocusBattleLocation==='function')v030FocusBattleLocation(b.dataset.v030BattleLocation);};
 for(const form of root.querySelectorAll('[data-v030-campaign]')){
  const sel=form.querySelector('select'),out=form.querySelector('[data-v030-campaign-quote]'),btn=form.querySelector('button');
  const refresh=()=>{const q=ledger.armyCampaignPlan(sel.value,ledger.playerActor);btn.disabled=!q?.ok;out.textContent=q?.ok?q.rows.length+' 支实际编组 · '+(q.chain.length?q.chain.join(' → '):'本职直接法定办理')+' · '+q.message:q?.message||'当前无法呈办';};
  sel.onchange=refresh;form.onsubmit=e=>{e.preventDefault();const q=ledger.armyCampaignPlan(sel.value,ledger.playerActor);if(q?.ok)act(()=>ledger.requestArmyCampaign(sel.value,ledger.playerActor));};refresh();
 }
}

function v030BattleLocation(r){return r.destination?'<div class="v030-battle-location"><small>交战地：'+v030E(v029Name(r.destination))+'</small><button type="button" data-v030-battle-location="'+v030E(r.destination)+'">前往交战地 ›</button></div>':'';}
