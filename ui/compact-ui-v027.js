/* V0.27: compact dossiers, progressive disclosure and structured, scoped previews. */
const r27FoldState=new Map(),r27RegionTips=new Set();
function r27Fold(scope,key,label,nodes,sub='',atEnd=false){
 nodes=[...nodes].filter(Boolean);if(!nodes.length||!nodes[0].parentElement)return null;
 const parent=nodes[0].parentElement;nodes=nodes.filter(x=>x.parentElement===parent);
 const d=document.createElement('details');d.className='r27-fold';d.dataset.r27Fold=key;
 const stateKey=scope+'|'+key;d.open=r27FoldState.get(stateKey)===true;
 const summary=document.createElement('summary'),title=document.createElement('b'),hint=document.createElement('small'),chev=document.createElement('span');
 title.textContent=label;hint.textContent=sub;chev.className='r27-chevron';chev.textContent='›';summary.append(title,hint,chev);
 const body=document.createElement('div');body.className='r27-fold-body';
 d.append(summary,body);if(atEnd)parent.append(d);else nodes[0].before(d);for(const n of nodes)body.append(n);
 d.addEventListener('toggle',()=>{if(d.isConnected)r27FoldState.set(stateKey,d.open);});
 return d;
}
function r27RevealTarget(target){
 if(!target)return;
 for(let p=target.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
 const direct=target.querySelector('[data-r27-nav]');if(direct?.tagName==='DETAILS')direct.open=true;
}
function r27CompactPerson(content,screen){
 if(!content||!['home','person'].includes(screen))return;
 const scope='person|'+ledger.playerActor+'|'+(screen==='person'?rolePersonId:ledger.playerActor);
 content.classList.add('r27-compact-person');
 const duty=content.querySelector('.r22-duty'),dutyText=duty?.querySelector('small')?.textContent;
 if(duty&&dutyText){duty.dataset.v021TipTitle='职权说明';duty.dataset.v021Tip=dutyText;}
 const career=content.querySelector('#r11-career .r11-inner');
 if(career){
  const cols=career.querySelector(':scope > .r17-career-columns'),fold=r27Fold(scope,'career-pay','职爵、差遣与俸给',[cols],'展开明细');if(fold)fold.dataset.r27Nav='';
  const assess=[...career.children].find(x=>x.tagName==='H4'&&x.textContent.includes('三年考课'));
  if(assess){const rows=[...career.children].slice([...career.children].indexOf(assess));r27Fold(scope,'career-assess','三年考课',rows,'考成与考评记录');}
 }
 const development=content.querySelector('#r18-development .r11-inner');
 if(development){
  const board=development.querySelector(':scope > .r19-trait-board');
  if(board){const heading=board.previousElementSibling,f=r27Fold(scope,'traits','完整特质图鉴',[heading?.tagName==='H4'?heading:null,board],'12 槽位');if(f)f.dataset.r27Nav='';}
  const learning=development.querySelector(':scope > .r18-learning-levels');
  if(learning)r27Fold(scope,'learning','三科累积研习',[learning],'成长明细',true);
  const hist=[...development.children].find(x=>x.tagName==='H4'&&x.textContent.includes('历次研习记录'));
  if(hist){const nodes=[];for(let n=hist;n&&n!==development.querySelector('.r27-fold[data-r27-fold="learning"]');n=n.nextElementSibling)nodes.push(n);r27Fold(scope,'study-history','历次研习记录',nodes,'成长履历');}
 }
 const hierarchy=content.querySelector('#r10-relation-tree'),groups=hierarchy?[...hierarchy.querySelectorAll(':scope > .r102-hierarchy-group')]:[];
 if(groups.length>1){const last=groups[groups.length-1],n=last.querySelectorAll('[data-hierarchy="subordinate"]').length,fold=r27Fold(scope,'subordinates','直属下属',[last],n+' 人');if(fold)fold.dataset.r27Nav='';}
 const responsibilities=content.querySelector('.r17-responsibility .r10-scope-chips');if(responsibilities)r27Fold(scope,'role-scope','职权范围',[responsibilities],'按岗位授权');
 for(const [selector,key,label] of [['#r10-history-log','person-history','履职记录'],['#r10-imperial-appoint','appoint','封疆任用'],['#r27-person-equipment','equipment','个人装备']]){
  const e=content.querySelector(selector);if(!e||e.tagName==='DETAILS')continue;
  const nodes=[...e.children].filter(x=>!x.matches('h3,header,.r27-equipment-summary'));
  const fold=r27Fold(scope,key,label,nodes,'展开 '+(key==='equipment'?'装备管理':'详细记录'));if(fold)fold.dataset.r27Nav='';
 }
}
function r27CompactRegionRow(card,scope){
 const head=card.querySelector(':scope > .r112-county-head'),button=head?.querySelector('button[data-role-tab="summary"]');
 if(!head||!button)return;
 const label=head.querySelector(':scope > div'),key=button.dataset.roleArea;if(!label||!key)return;
 card.classList.add('r27-region-row');button.classList.add('r27-region-jump');button.dataset.r27Area=key;
 button.removeAttribute('title');button.replaceChildren();
 const seal=document.createElement('span');seal.className='r27-region-seal';if(typeof regionBadgeV0272==='function')seal.innerHTML=regionBadgeV0272(key,{size:38});else seal.textContent=CM[key]?'郡':'州';
 const arrow=document.createElement('i');arrow.textContent='›';arrow.className='r27-region-arrow';
 button.append(seal,label,arrow);head.replaceChildren(button);
 const more=[...card.children].filter(x=>x.matches('.r112-county-metrics,.r112-county-actions,.r112-empire-actions'));
 r27Fold(scope,'region-'+key,'快捷政务',more,'明细',true);
}
function r27CompactArea(root,a){
 const board=root?.querySelector('[data-empire-dashboard],[data-province-dashboard],[data-county-dashboard]');if(!board)return;
 const scope='area|'+ledger.playerActor+'|'+a;board.classList.add('r27-compact-board');
 for(const c of board.querySelectorAll('[data-province-county],[data-empire-province]'))r27CompactRegionRow(c,scope);
 const finance=board.querySelector('#r16-fiscal');
 if(finance){const rule=finance.querySelector(':scope > .r16-rule');if(rule)r27Fold(scope,'regional-fiscal','属郡合计与合并岁计',[...finance.children].slice([...finance.children].indexOf(rule)),'财政口径');}
 const land=board.querySelector('#r16-land'),guard=board.querySelector('#r16-military');
 if(land){const rows=[...land.children].filter(e=>e.matches('.r16-row,.r16-gauge')&&/预计人口年增|可垦上限|人口年增长率/.test(e.querySelector('span')?.textContent||''));r27Fold(scope,'extra-land','田籍补充',rows,'人口增长与土地上限',true);}
 if(guard){const rows=[...guard.children].filter(e=>e.matches('.r16-row,.r16-gauge')&&/操练方针|战斗经验|辖郡操练度|辖郡战备/.test(e.querySelector('span')?.textContent||''));r27Fold(scope,'extra-guard','军务补充',rows,'操练、经验与辖郡战备',true);}
 const admin=board.querySelector('#r16-admin');
 if(admin){const rows=[...admin.children].filter(e=>!e.classList.contains('r102-sheet-head')&&!e.matches('.r16-row'));r27Fold(scope,'admin','行政细目',rows,'行政与民情',true);}
 const officials=board.querySelector('#r16-officers>.r16-officer-list');
 if(officials&&officials.children.length>3)r27Fold(scope,'officials','州府诸司官员',[officials],officials.children.length+' 位在任');
 const empire=board.querySelector('.r21-empire-primary');
 if(empire){
  for(const [i,sheet] of [...empire.children].entries()){
   const subtitles=[...sheet.children].filter(x=>x.classList.contains('r112-subtitle'));
   for(const [j,sub] of subtitles.entries()){
    const nodes=[sub];for(let n=sub.nextElementSibling;n&&!n.classList.contains('r112-subtitle');n=n.nextElementSibling)nodes.push(n);
    const label=sub.childNodes[0]?.textContent?.trim()||'详细统计';
    r27Fold(scope,'empire-'+i+'-'+j,label,nodes,'展开细目');
   }
  }
  const offices=board.querySelector('#r21-empire-offices>.r102-office-list');if(offices){const f=r27Fold(scope,'empire-offices','朝廷诸司名册',[offices],offices.children.length+' 位在任');if(f)f.dataset.r27Nav='';}
 }
}
/* Structured cards are generated from game data; renderer treats all strings as text. */
function r27RichAttr(meta){return meta?' data-v027-card="'+esc(JSON.stringify(meta))+'"':'';}
function r27RichLine(parent,cls,text){const n=document.createElement('div');n.className=cls;n.textContent=String(text??'');parent.append(n);return n;}
function r27FillRichTooltip(el,tip,title){
 if(!el.dataset.v027Card)return false;
 let m;try{m=JSON.parse(el.dataset.v027Card);}catch{return false;}
 if(!m||!['building','wonder','region'].includes(m.kind))return false;
 tip.classList.add('v027-rich-tooltip','v027-rich-'+m.kind);
 const head=document.createElement('div');head.className='v027-rich-head';
 const icon=document.createElement('div');icon.className='v027-rich-icon';
 if(['wonder','building'].includes(m.kind)&&BUILDING_BY[m.icon]&&typeof buildingIconV025==='function')icon.innerHTML=buildingIconV025(BUILDING_BY[m.icon]);
 else if(m.kind==='region'&&m.area&&typeof regionBadgeV0272==='function')icon.innerHTML=regionBadgeV0272(m.area,{size:42});else icon.textContent=m.icon||'郡';
 const h=document.createElement('div');const h4=document.createElement('h4');h4.textContent=title;h.append(h4);if(m.subtitle)r27RichLine(h,'v027-rich-subtitle',m.subtitle);
 head.append(icon,h);if(m.badge)r27RichLine(head,'v027-rich-badge',m.badge);tip.append(head);
 if(m.flavor)r27RichLine(tip,'v027-rich-flavor',m.flavor);
 const addGrid=(items,cls='v027-rich-grid')=>{
  if(!Array.isArray(items)||!items.length)return;
  const grid=document.createElement('div');grid.className=cls+(items.length===1?' v027-rich-grid-single':'');
  for(const x of items){
   const row=document.createElement('div');row.className='v027-rich-cell'+(x.tone==='bad'?' v027-negative':x.tone==='good'?' v027-positive':'');
   const k=document.createElement('small'),v=document.createElement('b');k.textContent=x.label;v.textContent=x.value;if(typeof x.detail==='string'&&x.detail.trim()){row.dataset.v021TipTitle=x.label;row.dataset.v021Tip=x.detail;}row.append(k,v);grid.append(row);
  }
  tip.append(grid);
 };
 addGrid(m.metrics);
 for(const section of m.sections||[]){
  if(!section.items?.length&&!section.text)continue;
  const title=r27RichLine(tip,'v027-rich-section-title',section.title);
  if(section.text)r27RichLine(tip,'v027-rich-section-text',section.text);
  if(section.items?.length)addGrid(section.items,section.compact?'v027-rich-grid v027-rich-grid-tight':'v027-rich-grid');
 }
 if(m.beneficiaries?.length){
  r27RichLine(tip,'v027-rich-section-title','受益范围 · 分期 / 权重');
  const grid=document.createElement('div');grid.className='v027-beneficiaries';
  for(const item of m.beneficiaries){const row=document.createElement('div');row.className='v027-beneficiary'+(item.active?' v027-benefit-on':item.blocked?' v027-benefit-off':'');
   const b=document.createElement('b'),small=document.createElement('small');b.textContent=item.name;small.textContent=item.detail;row.append(b,small);grid.append(row);}
  tip.append(grid);
 }
 if(m.note)r27RichLine(tip,'v027-rich-note',m.note);
 return true;
}
function r27ShortEffect(b,v){
 return r26CompactEffect(b,v).replace(/^朝廷辖.*?驻防守军战力/,'驻防守军战力').replace(/沿线.*?州属郡钱粮税效/,'沿线钱粮税效').replace(/工程本址标准：/g,'').replace(/（[^）]{16,}）/g,'').replace(/；其余受益郡.*$/,'');
}
function r27EffectItems(text){
 const items=[];for(const row of String(text||'').split(/；/)){
  const m=row.match(/^(.+?)\s*([+−-]\s*\d[\d,.]*(?:%|点|万石|项)?)(.*)$/);
  if(m)items.push({label:m[1].trim(),value:(m[2]+(m[3]?.length<=6?m[3]:'')).trim(),tone:'good'});
  else if(row.trim())items.push({label:'效果',value:row.trim()});
 }
 return items;
}
/* V0.27.1: ordinary works and effect-source cards use the same structured surface. */
function r271EffectParts(text){
 const items=[],notes=[];
 const normalized=String(text||'').replace(/（([^）]+)）/g,(_,x)=>{notes.push(x);return '';});
 for(const fragment of normalized.split(/[；。]|[，、](?=[^；。]*?[+−-]\s*\d)/)){
  const part=fragment.trim();if(!part)continue;
  const m=part.match(/^(.+?)\s*([+−-]?\s*\d[\d,.]*(?:万石|个百分点|%|点|年|季|亩|件|项|段|级|名|匹|郡|石)?)(.*)$/);
  if(!m||!m[1].trim()||m[3].trim().length>14){notes.push(part);continue;}
  const label=m[1].trim(),value=(m[2]+m[3]).trim();
  items.push({label,value,tone:/开支|费用|成本.*增加/.test(label)&&/^[+]/.test(value)?'bad':/^[+−-]/.test(value)?'good':undefined});
 }
 return {items,text:[...new Set(notes)].join('；')};
}
function r271Section(title,text){const parts=r271EffectParts(text);return {title,...parts,compact:true};}
function r27BuildingCard(a,b,c,q,road,why,order,completed,req,can){
 if(b.special)return r27WonderCard(a,b,c,q,why,order,completed,req,can);
 const max=r25LevelMax(b),level=c?.level||0,source=req||((order||completed)?ledger.requests.find(r=>r.id===(order||completed).id&&roleAccess.canSeeCase(r)):null),filed=source?.quote||q;
 const metrics=[],sections=[],notes=[];
 if(b.enabled&&q){metrics.push({label:'下阶造价',value:money(filed?.cost??q.cost)},{label:'基准工期',value:(filed?.quarters??(filed?.years??q.years)*4)+' 季'},{label:'下阶维护 / 年',value:money(filed?.upkeep??q.upkeep)});}
 if(level)metrics.push({label:'当前维护 / 年',value:money(buildingUpkeep(b,level))},{label:'耐久',value:c.condition+'%'},{label:'运转',value:(c.condition<40?0:Math.round((c.operating??1)*100))+'%'});
 if(!b.enabled){sections.push({title:'规划效果 · 尚未启用',text:r25Nominal(b,1).replace(/^未开放：/,'')});notes.push(b.locked||'关联机制尚未启用','工程造价、工期及维护未启用；不计入结算。');}
 else{
  if(level)sections.push(r271Section('当前运转效益',r25Live(a,b,c)));
  else sections.push({title:'当前',text:'尚未营造 · 无当前收益'});
  if(q){sections.push(r271Section('下阶收益 · 第 '+q.level+' 级',r25Nominal(b,q.level)));}
  if(!q||q.level!==max)sections.push(r271Section('最高等级 · '+max+' 级',r25Nominal(b,max)));
  if(q&&road?.choices?.length){const cap=typeof buildingRoadLimit==='function'?buildingRoadLimit(b,q.level):1;sections.push({title:'路线规划',items:[{label:road.label,value:road.choices.find(e=>e.id===String(road.selected))?.label||'待选择'},{label:'既有道路上限',value:cap+' 段'}],compact:true});}
  if(order)sections.push({title:'工程施工',items:[{label:'进度',value:Math.round(100*order.progress/order.years)+'%'},{label:'目标等级',value:order.target+' 级'},{label:'剩余工程款',value:money(order.remaining)}],compact:true});
  if(completed)notes.push('已完工 · 第 '+completed.activationYear+' 年春投运');
  if(req)notes.push('呈案 #'+req.id+' · '+req.status);
  if(source?.source)notes.push('呈案来源：'+source.source);
  if(why&&!order&&!completed&&!req&&q)notes.push(why);
  if(!can)notes.push('非本职呈案权限');
  if(level&&c.condition<40)notes.push('耐久低于40，停运待修。');
  if(!q)notes.push('已达最高等级，无升级工期。');
  notes.push('实际结算按运转、辖属、行政效率及各项上限折算。');
 }
 const repeated=new Map();
 for(const section of sections){if(section.items?.length&&section.text)repeated.set(section.text,(repeated.get(section.text)||0)+1);}
 for(const [rule,count] of repeated){if(count>1){for(const section of sections)if(section.text===rule)section.text='';notes.unshift(rule);}}
 return {kind:'building',icon:b.id,subtitle:b.scope+'级营造 · '+b.category,badge:'当前 '+level+' / 最高 '+max+'级',flavor:(b.description||'').replace(/。$/,''),metrics,sections,note:[...new Set(notes)].join(' · ')};
}
function r271SourceCard(a,area,b,x,restricted,detail){
 const sections=[r271Section(restricted?'本地所得增益':'当前运转效益',detail)];
 const scope=restricted?'来源受限':(area===a?'本级来源':'上级 / 关联来源');
 return {kind:b.special?'wonder':'building',icon:b.id,subtitle:b.category+' · '+scope,badge:restricted?'权限内收益':'当前 '+x.level+' / '+r25LevelMax(b)+'级',metrics:restricted?[]:[{label:'运转',value:Math.round((x.operating||0)*100)+'%'},{label:'当前维护 / 年',value:money(buildingUpkeep(b,x.level))}],sections,note:'所示为对本地的运转增益；实效按辖属、行政效率及各项上限折算。'};
}
function r27WonderCard(a,b,c,q,why,order,completed,req,can){
 const max=r25LevelMax(b),isCentral=b.funding==='central',source=req||((order||completed)?ledger.requests.find(r=>r.id===(order||completed).id&&roleAccess.canSeeCase(r)):null);
 const quote=source?.quote||q,metrics=[];
 const stage=c?.level||0;
 if(q){metrics.push({label:'下阶造价',value:money(quote?.cost??q.cost)},{label:'基本工期',value:(quote?.quarters??(quote?.years??q.years)*4)+' 季'},{label:'维护 / 年',value:money(quote?.upkeep??q.upkeep)});}
 else metrics.push({label:'维护 / 年',value:money(buildingUpkeep(b,stage))});
 const sections=[];
 if(stage)sections.push({title:'当前运转收益',items:r27EffectItems(r27ShortEffect(b,r25Live(a,b,c))),compact:true});
 else sections.push({title:'当前',text:'尚未营建 · 无当前收益'});
 if(q)sections.push({title:'下阶收益 · 第 '+q.level+' 期',items:r27EffectItems(r27ShortEffect(b,r25Nominal(b,q.level))),compact:true});
 const funding=source?.quote?.funding||(!order&&!completed&&!req?q?.funding:null);
 if(funding){const records=(funding.sources||[]).map(x=>({label:x.area==='帝国'?'国库专款':r26AreaLabel(x.area)+(CM[x.area]?'·郡库':'·州库'),value:money(x.amount)}));if(funding.unfunded>0)records.push({label:'缺额',value:money(funding.unfunded),tone:'bad'});
 sections.push({title:order||completed?'已核准筹资':req?'呈案筹资 · 待核':'拟筹资 · 尚未批准',items:records,compact:true});}
 const active=stage?r26OperatingBeneficiaries(a,b,c):[],potential=r26WonderBeneficiaries(a,b),rules=b.benefitRules;
 const beneficiaries=rules?Object.entries(rules).map(([key,v])=>({name:r26AreaLabel(key),detail:v.phase+'期 · '+Math.round(v.weight*100)+'%',active:active.includes(key),blocked:!potential.includes(key)})):isCentral&&potential.length?[...new Set(potential.map(k=>CM[k]?ledger.prov(k):k))].map(k=>({name:r26AreaLabel(k),detail:active.includes(k)?'投运受益':'规划范围',active:active.includes(k)})):[];
 if(isCentral&&b.benefitLabel)sections.push({title:'规划受益',text:b.benefitLabel});
 const status=order?'施工 '+Math.round(100*order.progress/order.years)+'%':completed?'已竣工 · 待投运':req?(req.source==='官员自主'?'官议 · ':'')+req.status:why&&!why.startsWith('专项筹资缺额')?why:!can?'非本人呈请':stage&&c.condition<40?'停运待修':'';
 const flavor=(b.description||'').split(/[。；]/)[0];
 return {kind:'wonder',icon:b.id,subtitle:(isCentral?'中央专办 · 国库专款':'地方名胜 · '+(b.region||r26AreaLabel(a))),badge:'当前 '+stage+' / 最高 '+max+'期',flavor,metrics,sections,beneficiaries,note:[status,'实效按同政权、投运、分期权重折算。'].filter(Boolean).join(' · ')};
}
function r27WonderOverviewCard(b,host,c,readable,connected,localTargets){
 const potential=r26WonderBeneficiaries(host,b),active=c?r26OperatingBeneficiaries(host,b,c):[],rules=b.benefitRules;
 const beneficiaries=rules?Object.entries(rules).map(([k,v])=>({name:r26AreaLabel(k),detail:v.phase+'期 · '+Math.round(v.weight*100)+'%',active:!!c&&active.includes(k),blocked:!potential.includes(k)})):[];
 const sections=[];if(c&&c.level)sections.push({title:'当前运转收益',items:r27EffectItems(r27ShortEffect(b,r25Live(host,b,c))),compact:true});
 if(!rules&&b.benefitLabel)sections.push({title:'规划受益',text:b.benefitLabel});
 if(localTargets?.length)sections.push({title:'本辖适用',text:localTargets.map(r26AreaLabel).join('、')});
 return {kind:'wonder',icon:b.id,subtitle:(b.funding==='central'?'中央专办 · 国库专款':'落址 '+(b.region||r26AreaLabel(host))),badge:c?'当前 '+c.level+' / '+r25LevelMax(b)+'期':'状态限阅',flavor:(b.description||'').split(/[。；]/)[0],sections,beneficiaries,note:!connected?'异政权不受益':readable?'点击营造查阅完整预算与阶段':'仅地理规划；工程等级、账目、奏案限阅。'};
}
function r27PostCard(a){
 const s=roleCurrent(),post=A.posts?.[a],i=sites.findIndex(x=>x[0]===a),place=sites[i],allowed=roleAccess.canRead(a,'military',s);
 const meta={kind:'region',area:a,icon:place?.[4]==='渡'?'渡':'關',subtitle:place?.[3]||'要津图籍',badge:allowed?'权限内驻防':'地理公开',metrics:[],note:'点击查阅详细政务 · 仅显示本职可阅情报。'};
 if(!allowed||!post){meta.note='无当前驻防查阅权限；兵员及驻将不公开。';return meta;}
 const owner=ledger.recruitPayer(a);
 if(roleAccess.canSeeSeat(post,s)&&roleAccess.canSeePerson(post.actor,s))meta.flavor=(post.office||'驻将')+' · '+(BY[post.actor]?.name||post.name||'未详');
 meta.metrics.push({label:'固定驻军',value:fmt(post.troops||0)+' 人',detail:'实有兵员：'+fmt(post.troops||0)+' 人\n此为本要津固定守军，不包含其他机动军。'},{label:'军马',value:fmt(post.horses||0)+' 匹',detail:'实有军马：'+fmt(post.horses||0)+' 匹\n兵籍按当前要津实际登记。'},{label:'所属辖区',value:nameOf(owner),detail:'本级付款辖区：'+nameOf(owner)+'\n固定驻军由其法定所属财政承担。'});
 if(i>=0)meta.metrics.push({label:'通行状态',value:blocked.has(i)?'封锁':'通行',detail:'当前通行状态：'+(blocked.has(i)?'封锁':'通行')+'\n实际相邻道路：'+(links[i]||[]).map(([n])=>sites[n][0]).join('、')});
 return meta;
}
function r27RegionCard(a){
 if(A.posts?.[a])return r27PostCard(a);
 const s=roleCurrent(),scope=ledger.scope(a),can=d=>roleAccess.canRead(a,d,s),sections=[],metrics=[];
 const province=scope==='州',county=!!CM[a],parent=ledger.parent(a),b=ledger.books[a];
 const subtitle=province?'州府 · '+(A.provinces[a]?.region||'辖境政务'):county?(parent?nameOf(parent):'自治政权')+' · 郡府':'国政 · 长安';
 if(!can('summary'))return {kind:'region',area:a,icon:county?'郡':province?'州':'國',subtitle:'地理档案',badge:'权限外',note:'非当前职权查阅范围，内部政务不公开。'};
 const book=ledger.books[a],kids=province?ledger.subordinates(a).filter(k=>!!CM[k]&&ledger.parent(k)===a&&ledger.realm(k)===ledger.realm(a)):[];
 const scoped=d=>kids.filter(k=>roleAccess.canRead(k,d,s));
 const sum=(keys,fn)=>keys.reduce((n,k)=>n+(Number(fn(k))||0),0);
 const metric=(label,value,tone,detail='')=>({label,value,tone,detail});
 if(can('land')){
  if(county){const land=ledger.land(a);if(land)sections.push({title:'田籍与生民',items:[metric('人口',fmt(land.population)+' 人',null,v22GrowthDetail(land)),metric('已垦田地',fmt(land.cultivated)+' 亩',null,v22YieldDetail(land)),metric('有效肥力',Number(land.fertility).toFixed(2),null,v22YieldDetail(land))],compact:true});}
    else if(province){const keys=scoped('land'),lands=keys.map(k=>({key:k,land:ledger.land(k)})),pop=sum(keys,k=>ledger.land(k)?.population),arable=sum(keys,k=>ledger.land(k)?.cultivated);
   const populationDetail=['辖郡人口：'+fmt(pop)+' 人','可阅直属郡：'+keys.length+' 郡',...lands.map(({key,land})=>nameOf(key)+'：'+fmt(land?.population||0)+' 人'),'本辖人口是权限内直属郡实际在籍人口合计，不含未获准查看或已独立辖郡。'].join('\n');
   const landDetail=['已耕田地：'+fmt(arable)+' 亩',...lands.map(({key,land})=>nameOf(key)+'：'+fmt(land?.cultivated||0)+' 亩'),'仅汇总已垦而非全部可垦土地。'].join('\n');
   sections.push({title:'辖境与生民',items:[metric('辖郡人口',fmt(pop)+' 人',null,populationDetail),metric('可阅直属郡',keys.length+' 郡',null,['可阅直属郡：'+keys.length+' 郡',...keys.map(k=>nameOf(k))].join('\n')),metric('已耕田地',fmt(arable)+' 亩',null,landDetail)],compact:true});}
 }
 if(can('fiscal')&&book){const f=ledger.fiscal(a)?.forecast;
  sections.push({title:province?'州府钱粮 · 本级':'官库钱粮 · 本级',items:[metric('钱库实存',money(book.money),null,'钱库实存：'+fmt(book.money)+' 贯\n当前已入本级官库的钱款，不含未实际到账的预计收入。'),metric('粮仓实存',grain(book.grain),null,'粮仓实存：'+fmt(book.grain)+' 石\n当前本级官库粮食，不包含尚未收取的田赋。'),...(Number.isFinite(f?.money?.balance)?[metric('预计岁余',signed(f.money.balance)+' 贯',f.money.balance<0?'bad':'good',v22BudgetDetail(f.money,'贯'))]:[])],compact:true});
 }
 if(can('military')){const m=ledger.militaryInfo(a);if(m){const items=[metric(province?'州府守军':'固定守军',fmt(m.troops)+' 人',null,'兵员：'+fmt(m.troops)+' 人\n实有军马：'+fmt(m.horses)+' 匹\n固定辖地守军不包含另设的机动军。'),metric('本级战备',Math.round(m.readiness)+'%',null,v22ReadinessDetail(m))];if(province){const keys=scoped('military'),troops=sum(keys,k=>ledger.militaryInfo(k)?.troops);items.push(metric('直属郡守军',fmt(troops)+' 人',null,['兵员合计：'+fmt(troops)+' 人',...keys.map(k=>nameOf(k)+'：'+fmt(ledger.militaryInfo(k)?.troops||0)+' 人'),'仅统计权限内直属郡。'].join('\n')));}sections.push({title:'军政守备',items,compact:true});}}
  if(can('audit')&&book){
  const mood=['当前民心：'+Math.round(book.support)+'%','民心受财用缺口、军心和赋税政策等游戏内因素影响；状态取自本级实际记录。'].join('\n');
  const status=['当前秩序：'+(book.status||'安定'),'财政危机年数：'+(book.crisisYears||0)+' 年','综合预警风险：'+Math.round(book.risk||0)+'%','财政危机和政治叛乱分别判定；该状态仅反映当前实际政权及地方秩序。'].join('\n');
  metrics.push(metric('行政效率',Math.round(ledger.administration(a).value)+'%',null,v22AdminDetail(ledger.administration(a))),metric('民心',Math.round(book.support)+'%',null,mood),metric(province?'州况':county?'郡况':'国况',book.status||'安定',book.status&&book.status!=='安定'?'bad':'good',status));
 }
 const chief=province?A.provinces[a]?.州牧:county?A.commanderies[a]:null;
 const identity=chief&&roleAccess.canSeeSeat(chief,s)&&roleAccess.canSeePerson(chief.actor,s)?chief.office+' · '+(BY[chief.actor]?.name||chief.name):'';
 return {kind:'region',area:a,icon:county?'郡':province?'州':'國',subtitle:identity||subtitle,flavor:identity?subtitle:'',badge:ledger.realm(a)==='帝国'?'朝廷统辖':'自治政权',metrics,sections,note:'点击查阅详细政务 · 仅显示本职可阅情报。'};
}
function r27ClearRegionTips(){
 for(const el of r27RegionTips){if(el.dataset.r27RegionDecorated){delete el.dataset.v027Card;delete el.dataset.v021Tip;delete el.dataset.v021TipTitle;delete el.dataset.r27RegionDecorated;delete el.dataset.r27Anchor;el.removeAttribute('aria-describedby');}}
 r27RegionTips.clear();
}
function r27RegionTarget(el){
 if(!el?.closest)return null;
 const hit=el.closest('button[data-r27-area],a[data-r27-area],button[data-role-area],a[data-role-area],button[data-role-post]');
 if(!hit||hit.closest('form,#atlas')||hit.dataset.roleTab&&hit.dataset.roleTab!=='summary')return null;
 const a=hit.dataset.r27Area||hit.dataset.roleArea||hit.dataset.rolePost;
 if(!a||(!CM[a]&&!A.provinces[a]&&!A.posts?.[a]))return null;
 return {hit,a};
}
function r27PrepareRegionTip(e){
 const found=r27RegionTarget(e.target);if(!found)return;
 const {hit,a}=found;
 if(e.type==='pointerover'&&(e.pointerType==='touch'||hit.contains(e.relatedTarget)))return;
 // Build fresh under the current seat on intent, only in management UI.
 const meta=roleAccess.withSnapshot(()=>r27RegionCard(a));
 hit.dataset.v027Card=JSON.stringify(meta);hit.dataset.v021TipTitle=roleAreaName(a);
 hit.dataset.v021Tip=[meta.subtitle,...(meta.metrics||[]).map(x=>x.label+'：'+x.value),...(meta.sections||[]).flatMap(s=>[s.title,...(s.items||[]).map(x=>x.label+'：'+x.value)]),meta.note].join('\n');
 hit.dataset.r27RegionDecorated='1';r27RegionTips.add(hit);
}
if(typeof document!=='undefined'){
 document.addEventListener('pointerover',r27PrepareRegionTip,true);
 document.addEventListener('focusin',r27PrepareRegionTip,true);
 document.addEventListener('pointerdown',r27PrepareRegionTip,true);
 document.addEventListener('pointerover',e=>{if(e.target?.closest?.('#atlas')){window.V021DetailTooltip?.hide();window.V023PersonPreview?.hide();}},true);
}
