/* Public rules only: never reads a player, office incumbent, ledger balance, save or dossier. */
(function(){
'use strict';
if(typeof document==='undefined'||typeof window==='undefined')return;
const cats=[['guide','总纲','卷一'],['region','山河州郡','卷二'],['office','官秩典章','卷三'],['fiscal','钱粮民政','卷四'],['military','军政武备','卷五'],['build','营造工程','卷六'],['people','人物修业','卷七'],['traits','人物特质','卷八'],['equipment','工坊制品','卷九'],['heirloom','历史名物','卷十']];
const fmt=n=>typeof n==='number'?n.toLocaleString('zh-CN'):String(n??'');
const esc=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const statNames={administration:'行政',military:'军事',diplomacy:'外交',integrity:'廉洁',loyalty:'忠诚',studyChance:'研习概率'};
const modText=m=>Object.entries(m||{}).map(([k,n])=>(statNames[k]||k)+' '+(n>=0?'+':'')+n+(k==='studyChance'?'个百分点':'')).join(' · ')||'无';
const signed=n=>(n>=0?'+':'')+n;
const P=(...ps)=>ps.map(p=>'<p>'+esc(p)+'</p>').join('');

const formulaGuides={
 '年度战法学习概率':['基础学习率28%，悟性每增加1点增加0.2个百分点，每级有效官学增加2.8个百分点。最终最低30%、最高80%。','悟性80，官学5级，学习率28%＋16%＋14%＝58%。'],
 '适性游戏系数':['以60点平均适性为基准，每高或低1点，基础系数增加或减少1/250，最终限制在0.85至1.15。','若平均适性85点，系数为1.10；平均60点，系数为1.00。'],
 '当前已垦面积':['开局已垦规模乘以实际垦田收益；行政效率越高，收益实现越充分。最终不能超过地理可垦上限，也不能超过每人6亩。','假设初始800亩、垦田收益10%、行政效率80%、人口200、可垦上限1000亩，实际已垦864亩。'],
 '有效肥力':['初始肥力乘实际水利效益和区域农业增益；普通上限1.65，部分奇观提高上限。','初始肥力1.10，水利倍率1.05、农业倍率1.10，无额外上限时结果约为1.271。'],
 '理论年粮产 Q':['每亩标准年产1.2石，以有效肥力调整。注意这里只计算土地理论总产，不是官府实收。','假设已垦10万亩、肥力1.25，则理论年粮产15万石。'],
 '基础征收能力':['基本征收能力为50%；郡丞行政每1点增加0.3个百分点，廉洁每1点增加0.2个百分点。','行政70、廉洁80：50% + 21% + 16% = 87%。'],
 '实物税效':['行政低会损失征收能力；行政100时充分发挥基础能力，行政0时只发挥65%。监察与建筑还能直接提高税效，最终至少25%、最多100%。','基础征收能力87%、行政效率80%、无监察和建筑加成：87% × 93% = 80.91%。'],
 '钱税效率':['实物税效加商路收益，减阻断损耗，最低0%、最高100%。','实物税效80.91%、商路提高5个百分点、一处闭渡扣5个百分点，钱税效率仍为80.91%。'],
 '基础效率':['主官行政贡献50%；财政健康25%；军务健康25%。取整并限制在0至100。','行政80、财政健康60、军务健康80，基础行政效率75%。'],
 '实际行政效率':['基础效率再加实际运作中的行政类建筑效益，最高100%。','基础75%，建筑提升6个百分点，实际效率81%。'],
 '民政官素质':['附属郡以郡丞行政占四分之三，所属州别驾占四分之一；独立郡不再采用州官属性。','郡丞80、州别驾60，合计素质75。'],
 '年增长率':['人口基准每年增长1%；民政素质每超过基准50一点，增0.012个百分点；再计实际建筑收益。限制为每年0.4%至2%。','素质70，无建筑加成：1% + 0.24% = 1.24%。10万人年末增加1240人。'],
 '建筑加成':['生效垦田、水利、市集效益每合计1点，提高人口年增长率0.007个百分点；本项最多0.4个百分点。','有效建筑收益合计20点，加0.14个百分点。'],
 '可解盈余':['先算年度收入扣应付和旧欠的正盈余，再算库中扣储备还能支付的款项，选择较小的一项。','收入1000贯、应付600、旧欠50、实存500、合理储备200：结余350、可支付300，实际可解盈余300贯。'],
 '实际解送':['以可解盈余乘依法通过的上解比例，取整至完整的贯或石；比例只能在0%到80%。','可解盈余300贯、上解率20%，本级实际上解60贯。'],
 '地方危机':['财政缺口达到25%才累积年度危机，风险持续增加、民心可能下降；叛乱与独立必须同时满足年数、民心和风险门槛。','连续3年财政危机、民心30、风险60时达到叛乱门槛；未达到4年及75风险则未满足财政独立条件。'],
 '战力':['兵员是基础，操练、经验、实领军饷、实领军粮各按倍率作用；哗变大幅降低，防御工事仅对驻军适用，装备按实配增益。','假设1000兵、操练60、经验0、实领饷粮100%、无装备防御和哗变：常规战备估算为740。'],
 '满饷率（预算充分时）':['20%为基本值，其余80%由军事素质和廉洁影响；在这80%中军事占40%，廉洁占60%。未足额拨款时实际领饷率还会下降。','军事80、廉洁70，满饷率79%。若只实际拨付应付的80%，实领军饷约为应付的63%。'],
 '年度操练增量':['先取训练政策对应的基础增量，再按行政效率、军事素质和实领饷粮中较低的一项折算；欠款、缺粮、休整或哗变会另扣。','常训4点、行政效率80%、军事80、实领饷粮均100%：增加约2.88点，再扣实际惩罚。'],
 '打造费用':['制品基价乘实际数量与投入档位，向上取整至完整贯数。','基价300贯、1件、精制投入倍率1.5，共450贯。'],
 '对上级的初始忠诚':['基准81，野心每点扣0.38，廉洁每点加0.13，与上级好感每高于50一点加0.15，另有确定性身份差异和特质修正。最终是0—100。','假设野心60、廉洁80、好感70、身份差异及特质均为0，初始忠诚约72。'],
 '朝廷初始忠诚':['基准81，野心每点扣0.38，廉洁每点加0.15，另计身份差异和忠诚特质；取整后限制0—100。','假设野心60、廉洁80、无身份及特质修正，则初始朝廷忠诚约70。'],
 '年能力成长概率':['基本成功概率15%；悟性每1点加0.65个百分点，再加特质与学宫增益，取整后最低5%、最高90%。','悟性80、无额外收益，年度研习成功率67%。'],
 '额外1点概率':['在年度研习成功时，悟性每点增加0.15个百分点的额外1点概率，最高100%。','悟性80，额外获得1点的概率12%。'],
 '三年特质习得概率':['每三年基础机会10%；悟性每1点加0.45个百分点，特质和学宫增益只计算一半。取整后最低5%、最高65%。','悟性80、无其它加成，三年特质习得概率46%。'],
 '总权势':['任职每年增加4点，关系网络每1点带来0.5点，加所有实职位权势、散阶、爵位、考成累计得分及本版本实际启用的实时兵权。最低0、不封顶。','假设10年资历、80关系、实职65、散阶10、爵位15、考成累计20，无其它加成：总权势190。'],
 '个人法定岁俸':['各个实职位分别计算职俸，散阶和爵禄每人只加一次。实际到账以所在地财政支付为准。','两实职法定职俸2200与1500贯、散阶1000贯、爵禄500贯，法定岁俸5200贯。'],
 '基础建造费':['以建筑基价为基础，首级100%，二级160%，三级240%，四级以后每级在前级基础上增加27%。实际工部折扣另计。','基价10万贯，1级10万、2级16万、3级24万、4级30.48万贯。'],
 '年度维护费':['首级维护为基价6%，二级10%，三级16%，此后每级在上一档基础上增加19%。','基价10万贯，3级年维护16,000贯；4级19,040贯。'],
 '正式统帅授权期限':['统帅的授权是有限任期；任期从正式批准授命开始，期满仍需重新呈请。','例：授命后每推进一季，剩余授权期限减少一季。'],
 '编制基础评分':['按各兵种人数计算攻击、防御、士气、机动平均游戏属性，四项分别占34%、30%、23%、13%，再除10形成标准倍率。','各平均属性均为10时，合成基础倍率为1。'],
 '实兵权势':['只计算当前真实有效的指挥兵员；按固定标准换算权势并舍去不足一单位的余数。','每100人为1点时，实际统帅15500人为155点；授权失效后不再计入。']
};
const plainFormula=s=>String(s).replace(/\bclamp\(/g,'限制范围（').replace(/\bmin\(/g,'取较小值（').replace(/\bmax\(/g,'取较大值（').replace(/\bround\(/g,'四舍五入（').replace(/\bfloor\(/g,'向下取整（').replace(/\bceil\(/g,'向上取整（').replace(/\//g,' ÷ ').replace(/\*/g,' × ').replace(/\bQ\b/g,'理论总产');
const F=(name,v,desc='')=>{const g=formulaGuides[name]||['按公开制度和实际生效因素计算。',''];return '<div class="r282-formula"><span>'+esc(name.replace(' Q',''))+'</span>'+P(g[0])+(g[1]?'<div class="r282-example"><b>算例（假设）</b>'+P(g[1])+'</div>':'')+(desc?P(desc):'')+'<details class="r282-math"><summary>精确算式与计算口径</summary><strong>'+esc(plainFormula(v))+'</strong></details></div>';};

const T=(head,rows)=>'<div class="r282-table"><table><thead><tr>'+head.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const L=(id,name)=>'<button class="r282-link" type="button" data-r282-link="'+esc(id)+'">'+esc(name)+' ›</button>';
const S=(title,body)=>'<section><h3>'+esc(title)+'</h3>'+body+'</section>';

 // Capture ONLY published initial aggregate geography/military numbers before any save applies.
 // The source's person IDs, officeholders, ongoing state and private accounts are never retained.
 const geographyD=window.LITE_DATA;
 const initAreas=(()=>{const out={},a=geographyD.appointments;
  for(const [id,x] of Object.entries(a.provinces||{}))out[id]={troops:Number(x.都督?.troops)||0,horses:Number(x.都督?.horses)||0};
  for(const [id,x] of Object.entries(a.staff||{}))out[id]={troops:Number(x.都尉?.troops)||0,horses:Number(x.都尉?.horses)||0};
  for(const [id,x] of Object.entries(a.posts||{}))out[id]={troops:Number(x.troops)||0,horses:Number(x.horses)||0};
  return out;
 })();
 const staticGeography={};
 const regionFields=[
  ['population','初始户籍人口','人','开局户籍设定，取 LAND_DATA 中人口；历史户口经游戏地理校准，不是实时人口。'],
  ['area','土地面积','平方公里','开局舆图区域面积估算（平方公里），不等于可耕地面积；非历史行政疆域精确复原。'],
  ['arable','可垦面积上限','亩','根据游戏历史地理及土壤条件估算的可垦上限，不等于已耕面积。'],
  ['cultivated','初始已垦面积','亩','开局已垦田地，受区域面积与地理条件校准；实际发展还受行政、人口、建筑影响。'],
  ['fertility','初始肥力','','1.00为基准田地肥力；理论年总产为已垦面积 × 有效肥力 × 1.2。'],
  ['troops','初始固定守军','人','仅开局设定的州或郡固定驻军；帝国、州条目按所含州郡守军相加，不计另设中央机动军和要津驻军。'],
  ['horses','初始守军军马','匹','仅开局固定守军马匹设定；不是库存实时值，不包含另设中央机动军、要津或民间马匹。'],
  ['counties','初始所属郡','郡','地图初始行政区划之辖郡个数；政权独立或游戏变动不反映在百科。'],
  ['provinces','初始所属州','州','地图设定州级单位数，非本局实时政权所属。']
 ];
 function regionMetricData(key,value,scope){
  const def=regionFields.find(t=>t[0]===key);if(!def||value==null)return null;
  let [,label,unit,description]=def;
  if(scope==='要津'&&key==='troops'){label='初始关渡守军';description='游戏要津初始固定驻军兵员，仅用于地理目录参考；非当前驻军。';}
  if(scope==='要津'&&key==='horses'){label='初始关渡军马';description='游戏要津初始固定驻军马匹，仅用于地理目录参考；非当前军马。';}
  return {key,label,unit,amount:key==='fertility'?Number(value).toFixed(2):fmt(value),detail:description};
 }
 function regionMetric(key,value,scope){
  const m=regionMetricData(key,value,scope);if(!m)return '';
  const area='帝国',node=document.createElement('div');
  if(typeof r16DashboardParts==='function'){
   // The formal dashboard's kpi renderer is data-only for these passed values.
   node.innerHTML=r16DashboardParts(area,{}).kpi(m.label,m.amount+(m.unit?' '+m.unit:''),'');
  }else return '';
  const el=node.firstElementChild;el.dataset.r282Metric=key;el.dataset.r282Title=m.label;el.dataset.r282Tip=m.detail;el.setAttribute('tabindex','0');el.setAttribute('role','button');return el.outerHTML;
 }
 const metricGrid=(obj,keys)=>'<div class="r27-compact-board r282-dashboard-compact"><div class="r16-overview r282-metrics">'+keys.map(k=>regionMetric(k,obj[k],obj.scope)).join('')+'</div></div>';
 function geoBadge(id,name,size=44){
  const key=id==='empire'?'帝国':id.startsWith('province-')?id.slice(9):id.startsWith('county-')?id.slice(7):name;
  if((key==='帝国'||id.startsWith('province-'))&&typeof imperialHeraldryV0281==='function')return imperialHeraldryV0281(key,{size,className:'r282-geobadge'});
  return typeof regionBadgeV0272==='function'?regionBadgeV0272(key,{name,size,className:'r282-geobadge'}):'';
 }
 const regionHero=obj=>'<div class="r282-regionhero"><div class="r282-regionseal">'+geoBadge(obj.id,obj.name,obj.id==='empire'?100:78)+'</div><div><small>开局地理典章 · 非实时</small><h3>'+esc(obj.name)+'</h3><p>'+esc(obj.description)+'</p></div></div>';
 const chips=values=>'<div class="r282-chips">'+values.filter(Boolean).map(x=>'<span>'+esc(x)+'</span>').join('')+'</div>';
 function regionLink(id,name,detail=''){
  const key=id==='empire'?'帝国':id.startsWith('province-')?id.slice(9):id.startsWith('county-')?id.slice(7):name;
  const temp=document.createElement('div');
  temp.innerHTML='<article class="r112-county-card r16-county-shortcut"><div class="r112-county-head"><div><b>'+esc(name)+'</b><small>'+esc(detail)+'</small></div><button type="button" data-role-area="'+esc(key)+'" data-role-tab="summary">概览</button></div></article>';
  const card=temp.firstElementChild;
  if(typeof r27CompactRegionRow!=='function')return '';
  // Reuse the formal row builder, then detach governance actions before any
  // element enters the encyclopedia. Its SVG comes from the official catalog.
  r27CompactRegionRow(card,'encyclopedia');
  const b=card.querySelector('button');b.removeAttribute('data-role-area');b.removeAttribute('data-role-tab');b.removeAttribute('data-r27-area');b.dataset.r282Link=id;
  card.classList.add('r282-regionlink');const peek=document.createElement('button');peek.className='r282-peek';peek.type='button';peek.dataset.r282Peek=id;peek.setAttribute('aria-label','概览 '+name);peek.textContent='ⓘ';card.append(peek);return card.outerHTML;
 }
 const regionLinks=rows=>'<div class="r27-compact-board r282-dashboard-compact"><div class="r16-county-list r282-regionlinks">'+rows.join('')+'</div></div>';
 const sum=(arr,key)=>arr.reduce((n,x)=>n+(Number(x?.[key])||0),0);
 const gridKeys=['population','area','arable','cultivated','troops','horses','counties','provinces'];


const staticTactics={},staticStatuses={};
const tacticStatusId=k=>'tactics-status-'+k;
function tacticArt(x,size=36){return typeof tacticsIconV030==='function'?tacticsIconV030(x,{size,className:'r282-skill-art'}):typeof traitBadgeV021==='function'?traitBadgeV021(x.icon)||'':'';}
function statusEffectText(key,status){
 const behavior={power:'力度改变阵势变化的虚构倍率，与对方守序净差相结合，净差限定在±30个百分点。',guard:'守序与对方力度共同改变阵势变化的虚构倍率，净差限定在±30个百分点。',pace:'节奏在游戏内影响每轮双方行动顺序；净值相同按可重演的固定事件随机判定。',active:'该方的主动战法阶段暂停；基本行动与其他未被限制的阶段仍依规则进行。',followup:'该方的追击阶段暂停；基本行动与主动阶段不因此自动暂停。'};
 return behavior[status.field]||'按实际游戏状态定义生效。';
}
function statusSummary(key){
 const s=staticStatuses[key];if(!s)return '';
 return '对'+(s.target==='self'?'本方':'方')+'施加'+s.name+'。'+statusEffectText(key,s)+'同名状态不叠加，强值替换；同值保留较长有效时间。';
}
function statusLink(k,label=''){const s=staticStatuses[k];return '<button type="button" class="r282-inline-term" data-r282-link="'+esc(tacticStatusId(k))+'">'+esc(label||s?.name||'状态')+'</button>';}
function linkedEffects(x){
 let detail=esc(x.description||'');
 for(const e of x.effects||[]){if(e.op!=='status'||!staticStatuses[e.key])continue;const name=staticStatuses[e.key].name;detail=detail.split('「'+esc(name)+'」').join('「'+statusLink(e.key,name)+'」');}
 return '<p class="r282-effect-description">'+detail+'</p>';
}
function tacticRows(rows){
 return '<div class="r282-tactic-list">'+rows.map(x=>'<button type="button" class="r282-tactic-row" data-r282-link="tactic-'+esc(x.id)+'"><span class="r282-tactic-row-icon">'+tacticArt(x,36)+'</span><span class="r282-tactic-row-main"><b>'+esc(x.name)+'</b><small>'+esc(x.person?(window.TACTICS_V030.tacticTiers?.[x.tier]||'专属')+' · '+x.person:(window.TACTICS_V030.tacticTiers?.[x.tier]||'军事研习'))+'</small></span><span class="r282-tactic-row-tags"><b>'+esc(x.chance)+'%</b><small>'+esc(window.TACTICS_V030.styles[x.style]?.name||'')+'</small></span><i>›</i></button>').join('')+'</div>';
}
function makeTacticPreview(id){
 const v=window.TACTICS_V030;if(!v)return null;
 const x=staticTactics[id],s=Object.values(staticStatuses).find(y=>tacticStatusId(y.key)===id);
 if(!x&&!s)return null;
 const node=document.createElement('div');node.className='r282-preview r282-managed v021-detail-tooltip v027-rich-tooltip v027-rich-tactics';
 if(x){
  const fields=[['来源',x.person?'专属主战法 · '+x.person:'军事研习候选'],['层级',v.tacticTiers?.[x.tier]||'原局定义'],['发动时点',v.phaseNames[x.phase]],['原始概率',x.chance+'%'],['条件',v.conditions[x.condition]]];
  node.innerHTML='<div class="v027-rich-head"><div class="v027-rich-icon">'+tacticArt(x,38)+'</div><div><h4>'+esc(x.name)+'</h4><div class="v027-rich-subtitle">'+esc(v.styles[x.style]?.name||'')+' · '+esc(v.phaseNames[x.phase])+'</div></div></div><div class="v027-rich-grid v027-rich-grid-tight">'+fields.map(([k,n])=>'<div class="v027-rich-cell"><small>'+esc(k)+'</small><b>'+esc(n)+'</b></div>').join('')+'</div><div class="v027-rich-section-title">实际效果 · 原始数值</div><div class="v027-rich-section-text">'+linkedEffects(x)+'</div><div class="v027-rich-note">系公开静态定义。可继续悬浮状态术语，查看完整生效规则。</div>';
 }else{
  node.innerHTML='<div class="v027-rich-head"><div><h4>'+esc(s.name)+'</h4><div class="v027-rich-subtitle">现行战法状态 · '+esc(s.sign<0?'负面':'增益')+'</div></div></div><div class="v027-rich-section-title">作用及限制</div><div class="v027-rich-section-text">'+P(statusSummary(s.key),'具体点数、持续回合和附加成长取来源战法实际定义；到期自动解除。')+'</div><div class="v027-rich-section-title">状态冲突与结束</div><div class="v027-rich-section-text">'+P('同名状态不叠加；较强值覆盖，否则保持原值；同强度保留较长时间。不同状态分别记录。负面状态可由实际定义的解除效果移除。')+'</div>';
 }
 return node;
}

let cache=null;
function ensureTacticsCategory(){if(typeof ledger!=='undefined'&&window.TACTICS_V030&&ledger.tacticsCatalog?.tactics&&typeof ledger.commandProgression==='function'&&!cats.some(x=>x[0]==='tactics'))cats.push(['tactics','将略战法','卷十一']);}
function entries(){ensureTacticsCategory();
 if(cache)return cache;const e=[];
 const add=(id,cat,title,tags,summary,body,links=[])=>e.push({id,cat,title,tags,summary,body,links});
 add('intro','guide','奄有天下 · 典章总览','百科 help wiki tutorial','由人物入仕、因职掌权，以季度推动政务。',S('如何阅读',P('此处为公开制度、固定目录及游戏规则，不展示人物私金、未公开案牍、他地实时财政、库存和在任名单。州郡地理条目为静态地理，初始地理禀赋不等于本局现状。公式算例均是假设。','职权以实任岗位和同属政权为准，爵位、散阶、权势并非行政权限。')+L('permission','职权与查阅')+L('clock','历法与审批'))+S('各卷索引',cats.slice(1).map(c=>'<button class="r282-link" data-r282-cat="'+c[0]+'">'+c[1]+' ›</button>').join('')));
 add('clock','guide','季度历法与审批','季度 时间 秋冬 approval 奏议 案牍','一年四季；冬末核算年度钱粮，工程按季。',S('时间推进',P('每点击一次下一季推进一季度。行政文书依层级到案，工程按季支付和推进，人口、俸禄、粮饷税解及操练在冬季结束核算。审批不是全部自动通过，玩家须依法处理自己的到案事项。'))+S('期限计算',T(['路径示例','层级','到案所需'],[['郡 → 州','地方','第1季度'],['郡 → 州 → 中央','中央','第2季度'],['郡 → 州 → 中央 → 皇帝','御前','第3季度'],['州 → 六部 → 中书令','同中央层级','第1季度']])+P('同层机关可顺次审核，不另耗一个季度；跨层推进，制度总层数上限为三。起点为郡且直接上中央的文书，中央层至少为第二季。'))+L('permission','职权范围'));
 add('permission','guide','职权、查阅与独立','权限 视野 角色 上级 appointment access','可知、可审与可发令是不同的权限。',S('职权边界',P('皇帝可阅天下政务、御批及封爵；不能代六部或州郡办理各自专责。中央机关依职掌、行政上下级和同政权过滤事务；州牧统辖实际直属郡，太守治理本郡，属官按岗位职责访问对应领域。关将、渡将处理本要津军务。切换人物只是改变扮演视角。','州郡独立后脱离朝廷之节制，异政权不再参与原朝廷权限、税解及原辖区调拨；上级关系以实际政权和隶属为准。'))+S('公开与私有',P('百科只列制度。官职、建筑规则公开并不意味着当前人物能读取另一个辖区实时状态。私库、私下往来及未公开案牍仍受原权限限制。'))+L('career','考成与权势')+L('remit','钱粮征解'));
 add('land','fiscal','土地、肥力与税基','土地面积 耕地 地力 粮产 grain land fertility','以真实可垦约束与行政、营造效益测算税基。',S('田籍',F('当前已垦面积','min(可垦上限, 人口×6, round(初始已垦×(1+垦田效益×行政效率/100)))','面积以亩表示，垦田不能凭人口无限扩张；效益采用百分比。')+F('有效肥力','min(1.65+地域肥力上限加成, 初始肥力×水利倍率×产量倍率)','水利倍率=1+水利效益×行政效率；百分比转小数。保留三位小数。')+F('理论年粮产 Q','已垦面积 × 有效肥力 × 1.2','政府不会凭空拥有全部产粮。只征钱粮与人头税；目前不模拟完整私人市场。'))+L('tax','税收效率与税项')+L('pop','人口增长'));
 add('tax','fiscal','税收效率、实物税与折钱田赋','税收效率 税率 钱粮 人头税 tax revenue','税基经过税率和征收损耗后才入官库。',S('税项',T(['税项','标准税率','基数'],[['实物粮税','4%','理论总产'],['折钱田赋','2%','理论总产'],['人头税','0.15贯/人','户籍人口']])+P('轻、中、重赋的统一税率倍率分别为 0.78、1、1.26。应征额先向下取整，再乘税效向下取整。钱收入=实征折钱田赋+实征人头税。'))+S('实际税效',F('基础征收能力','0.50 + 0.30×行政/100 + 0.20×廉洁/100')+F('实物税效','clamp(基础×(0.65+0.35×行政效率/100)+监察增益+建筑税效, 25%, 100%)','监察指定本郡时加成至多4个百分点。')+F('钱税效率','clamp(实物税效+商路收益−阻断损耗, 0, 100%)','商路收益至多15个百分点；闭渡损耗每处5个百分点、至多15个百分点。')+P('算例：假设年产120万石、标准赋税、实物税效80%，应征粮48,000石，实际入仓38,400石，损耗9,600石。'))+L('admin','行政效率')+L('land','土地与肥力'));
 add('admin','fiscal','行政效率','行政效率 主官 素质 军事 财政 administration efficiency','以地方主官行政、财政和军务状况反映治理质量。',S('计算',F('基础效率','round(clamp(0.50×主官行政 + 0.25×财政健康 + 0.25×军务健康, 0, 100))')+F('实际行政效率','min(100, 基础效率 + 生效建筑行政加成)')+P('主官：皇帝／州牧／太守；财政健康与军务健康均为0–100派生指标。财政健康=基础开支缺口每1个百分点相应减少财政健康1点；再扣钱粮欠款与必要支出之比的10倍（最多额外扣25点），四舍五入后限定0至100；军务健康是各所属军按兵员加权的55%实际领饷率+25%领粮率+20%操练度。实际行政效率会影响征解、水利垦田、工程和军队操练，不是人物能力值上限。'))+L('tax','税效')+L('army','军队战力'));
 add('pop','fiscal','人口年增长','人口 人口增长率 population growth','基准年增1%，受民政官及真实生效建筑影响。',S('计算',F('民政官素质','同一郡：郡丞行政×75% + 州别驾行政×25%','独立郡采用本郡郡丞行政。')+F('年增长率','clamp(1% + (民政官素质−50)×0.012个百分点 + 建筑加成, 0.4%, 2%)')+F('建筑加成','min(0.4个百分点, (有效垦田+水利+市集效益)×0.007个百分点)','人口于年末增加round(当期人口×年增长率)，不自动增加可垦面积。'))+L('land','土地上限'));
 add('remit','fiscal','钱粮上解、预算与财政危机','上解 解送 拨款 钱粮库 税解 remittance treasury','郡库→州库→国库；只有可支付盈余才按比例上解。',S('上解计算',F('可解盈余','min(max(0, 收入−应付支出−旧欠), max(0, 实存−储备))')+F('实际解送','floor(可解盈余 × 适用上解率)','比率0–80%。尚有本资源欠款时不得上解；独立政权不向原朝廷上解。储备包含基础开支的25%及应留子级支持。')+P('户部按帝国收支拟订州级比例报御批；州级提出辖郡比率依法报审。算法按财政承受能力分摊预期目标：单次变更最多15个百分点，权重在0.5–1.5，按1个百分点逐级计算直到目标或可负担上限；只能作预测，不能直接转账。'))+S('财政收支',P('军饷、军粮、公廨行政员额和个人俸禄、建筑维护、工程开支等逐项列明。拨款是账本转移，不重复算作国家净收入。库缺可按职权依审批呈请；长期钱粮缺口累积危机、民心下降、军心不稳并可能产生叛乱与独立。')+F('地方危机','年度缺口 ≥25% 时积累危机年数','危机≥3年、民心<35、风险≥55为叛乱；危机≥4年、民心<35、风险≥75为独立。'))+L('permission','独立政权'));
 add('army','military','军队战力、满饷率与哗变','军务 军纪 兵员 经验 操练 饷粮 military combat','守军固守驻地，机动军有独立位置；当前无实战经验来源。',S('军队战力',F('战力','兵员 × (0.35+0.65×操练度/100) × (1+0.50×经验/100) × (0.40+0.60×实领饷率/100) × (0.40+0.60×粮率/100) × 哗变倍率 × 防守倍率 × 装备倍率','哗变倍率0.15，否则1；只有驻守军享防御工事加成；装备按实际覆盖计。经验只在战争获取，现版本未实装战斗。')+F('满饷率（预算充分时）','round(clamp(20+0.8×(0.4×军事素质+0.6×廉洁), 0, 100))','实际领饷额=floor(实拨×满饷率/100)，其余为损耗；实际领饷率基于应付军费而非实拨款。')+P('实领饷率<55%连续2年发生哗变；已哗变部队需饷、粮均≥80%连续2年才恢复。'))+S('操练与军费',F('年度操练增量','基础操练 × 行政效率/100 × (0.5+0.5×军事素质/100) × min(领饷率, 粮率)/100','基础：休整0、常训4、强化10加建筑训练收益；欠饷欠粮和哗变另扣；实际操练度始终0–100。')+T(['支出','州军','其他军'],[['每兵年军饷','12贯','16贯'],['每马年支','4贯','9贯'],['每兵年粮','12石','12石'],['每马年粮','16石','20石']])+P('强化操练口粮增加10%，休整不会免除基本军饷。'))+L('armory','武库装备')+L('flags','军旗'));
 add('flags','military','机动军、军旗与要津','旗帜 羽林卫 关隘 渡口 flag map','军旗识别机动军；守军不随意离开辖地。',S('统辖',P('长安羽林卫及依法组建的机动军可接受相应军令、依路网迁移。守军固定驻守本级、关渡；相应关津管制会影响通道与商业。军旗仅实任有权统兵官可改，已哗变军队不得更定。军旗是识别配式，不直接提供战力或改变官职。'))+L('army','军队战力'));
 add('armory','military','武库、配发与个人装备','武库 军器 库存 品质 equip armory 工匠','军队装备和个人名物为不同库存，不可混用。',S('武库与战力',P('公共军器由有权军务官以本级公库订造，完工实际入库。军器发给部队或归库，各类武具、护具以现有兵员数为上限、马具以现有军马数为上限；同类不同模板共用容量。装备增益 = 把各模板实配件数占兵员数的比例乘标准收益及品质倍率，再把各项相加，总加成最多50%。马具仍受现有军马数配发限制。'))+S('个人名物',P('四槽：武具、护具、坐骑、随身。个人打造以私库支付，所属工坊级别决定可打造之物；佩戴才增加个人有效属性，印绶类名物仅象征，不等于实授官职。依法赠礼要有可接触人物关系，不凭空复制历史名物。'))+L('craft','工坊打造与品质'));
 add('craft','equipment','工坊打造与品质概率','品质 工匠 作坊打造 crafting odds quality','品质由工坊等级、运转状态和投入共同影响。',S('成本与工期',F('打造费用','ceil(单价 × 数量 × 投入倍率)')+P('私人名物每单1件；私人基础工期为1季，精制额外1季，重金额外2季。公共军器每单1–1000件，且不能超过有效产能：每季基础工程按产能/2计，向上取整再加投入额外季。工坊满、停运、无预算或级别不足则不可下单。')+T(['投入','成本倍率','额外季'],EQUIPMENT_V027.investments.map(x=>[x.name,x.multiplier,x.extraTime]))+T(['品质','属性倍率'],EQUIPMENT_V027.qualities.map(x=>[x.name,x.multiplier])))+S('示例品质概率',T(['假设工坊正常运转','粗制','良制','精作','传世'],[1,4,6,12].flatMap(n=>EQUIPMENT_V027.investments.map(x=>[n+'级 · '+x.name,...EQUIPMENT_V027.odds(n,x.id,1).map(q=>q.chance+'%')]))))+L('armory','武库与名物'));
 add('person','people','人物六维、忠诚与关系','人物 军事 行政 野心 廉洁 悟性 外交 stats loyalty favor','开局六维0–100；成长不设100上限。',S('六维属性',T(['六维','作用'],[['军事','军事素质、操练和满饷率'],['行政','税效、行政、营造与民政'],['野心','影响对上级及朝廷忠诚'],['廉洁','征收与饷银损耗、贿赂倾向'],['悟性','研习成功概率与能力成长'],['外交','交往、人情和关系']])+P('有效行政、军事、外交及廉洁 = 基础值 + 特质修正 + 已佩戴装备修正，最低0，不封顶100。现实使用制度以派生效率、概率、关系等各自区间截限。六维不是忠诚或好感度。'))+S('关系与忠诚',F('对上级的初始忠诚','81 − 0.38×野心 + 0.13×廉洁 + 0.15×(对方好感−50) + 固定身份差异 + 特质忠诚修正','最终取整并限制0–100；两人间好感有方向，不一定对称。')+F('朝廷初始忠诚','81 − 0.38×野心 + 0.15×廉洁 + 固定身份差异 + 特质忠诚修正','后续互动、政治决策可以改变关系。'))+L('learn','人物研习')+L('interact','人物互动'));
 add('learn','people','研习方向与特质习得','学习 主修 特质槽 study traits','行政、军事、外交三条研习路径，玩家和官员都可选。',S('研习机会',F('年能力成长概率','clamp(round(15 + 0.65×悟性 + 特质研习加成 + 学宫增益), 5, 90)%')+F('额外1点概率','clamp(round(0.15×悟性), 0, 100)%','每年成功增加1点，额外概率可再加1点。')+F('三年特质习得概率','clamp(round(10 + 0.45×悟性 + (特质研习加成+学宫增益)×0.5), 5, 65)%')+P('人物最多12个特质，单个特质最多三级。三年结算可习得主修领域新特质或者升级；槽满时不学新特质，只升级对应方向。开局性格与历史背景匹配，非人人五个。特质为架空数值，并非史实证明。'))+L('person','六维'));
 add('interact','people','人物互动与官员自主决策','送礼 贿赂 拉拢 诽谤 弹劾 NPC AI interaction','人物依职权、能力、特质和关系自主行动。',S('互动',P('仅可与实际可接触人物往来。送礼与贿赂支出来自个人私库，不得重复在同季赠给同一人；受礼与贿赂影响关系，廉洁、外交、特质与已有关系影响结果。拉拢同时只能进行一项；诽谤有冷却限制。弹劾须有当前角色可核实的案据和法定对象，不依赖全图隐私；吏部审核，成立后进入考成扣分。'))+S('自主决策',P('非玩家官员由职权和辖区条件决定能办事项，考虑财政能力、主修、关系、特质和实际政务数据。忠信倾向据实，徇私更偏好熟识人物。不能用高属性 bypass 审批、钱粮余额或岗位权限。'))+L('career','考成'));
 add('career','office','权势、三年考成与六年铨调','权势 考绩 考成 升迁 贬谪 铨调 career power','权势可继续积累；官爵和真实兼任均提供独立加成。',S('权势',F('总权势','max(0, round(任职年数×4 + 关系网络×0.5 + 实职权势总和 + 散阶 + 爵位 + 考成累计))','考成周期贡献=(同周期考成平均−60)×0.5；每期累加不封顶。皇帝基础实职1000；爵位不等于权柄。')+P('地方实职六年统一铨调，州牧升迁与贬谪须御批。三年考成一次，比较同组实际履职证据及实解贡献；不得年年重新考定。'))+S('考成赋分',T(['评定特质','有同组排名时建议评分'],[['忠信','证据85% + 客观百分位15%'],['普通据实','证据90% + 客观百分位10%'],['徇私','证据25% + 好感55% + 主观百分位20%']])+P('若无可比群组，单人据实。只有真实完备钱粮解送数据的同组才参与贡献比较；客观分中履职证据80%，贡献百分位均值20%。成立弹劾从最终考成扣分；资料不足不编造分数。'))+L('permission','实际职权'));
 add('salary','office','岁俸、公廨、散阶与爵禄','官俸 俸给 俸禄 薪资 salary rank noble','每实职各有公廨预算；个人俸与幕僚支出分开。',S('支出归属',P('每一个实职官员有自己的公廨。法定个人职俸按制度定额，公廨拨款其余为抽象小吏幕僚开支，不计为主官私金；预算不足优先支付公廨幕僚，再支付主官俸。')+F('个人法定岁俸','各实职位俸之和 + 本人散阶俸 + 本人爵禄','基本实职位俸逐一累加；散阶和爵位每人每年只领一次，主要实职所在地财政支付。只有实际支付的个人俸禄才入私库。'))+L('career','权势'));
 // Static catalog only. The registry builder receives no people, slots or appointments.
 const registry=registryV014({catalog:window.LITE_DATA.catalog||[],ranks:OFFICIAL_ORDER_V012.rankCatalog(),nobles:ledger.nobleCatalog||[]});
 for(const [kind,rows] of Object.entries(registry)){
  for(const [i,x] of rows.entries()){
   const eff=registryEffectsV015(x,kind,{payRule:office=>({base:OFFICIAL_ORDER_V012.officeNetSalary(office)}),powerRules:CAREER_POWER_V015});
   const labels={office:'职事官',commission:'差遣',rank:'散阶',noble:'爵位'};
   const id=kind+'-'+i;
   add(id,'office',x.name,[x.grade,x.level,x.org,labels[kind],kind,x.reserved?'预留':''].join(' '),labels[kind]+' · '+x.grade+' · '+x.level,S('制度',P(x.reserved?'预留制度，当前未接入实授，不产生俸禄、权势或实际权限。':eff.policy||'')+T(['项目','制度定额'],[['类别',labels[kind]],['品秩',x.grade],['范围',x.level],['个人年度俸禄',eff.pay?.base!=null?fmt(eff.pay.base)+' 贯':'—'],['权势',eff.power!=null?signed(eff.power):'—']]))+S('权柄与说明',P(...eff.rights))+L('salary','俸禄规则')+L('career','权势与考成'));
  }
 }
 add('build-rules','guide','营造等级、成本与运转','建筑 工程 升级 维护 奇观 construction building','建筑标准效果随等级，实际结算仍受运转及地区约束。',S('营造',F('基础建造费','基价×等级倍率；1级1，2级1.6，3级2.4，之后每级×1.27')+F('年度维护费','基价×等级倍率；1级0.06，2级0.10，3级0.16，之后每级×1.19')+P('升级报价受合法工部出资折扣等条件影响。普通建筑工期=目标等级（最多4年）年；奇观 2年加上每两级的1年（最多6年）年。工程每年四季，实际施工须有资金、工期、行政和合法职权。营造目录的效果仅指100%正常运转的标称值；锁定项目不计结算。'))+L('admin','行政效率'));
 for(const b of BUILDINGS){
  const nameBy=a=>window.LITE_DATA.commanderies[a]?.name||a;
  add('build-'+b.id,'build',b.name,[b.id,b.scope,b.category,b.description,b.region,b.legacyEffect,b.special?'奇观':'建筑'].join(' '),b.scope+' · '+b.category+' · '+b.maxLevel+'级'+(!b.enabled?' · 暂未开放':''),S('建筑说明',P(b.description,b.areas?.length?'可营址：'+b.areas.map(nameBy).join('、'):'适用于相应行政层级。',!b.enabled?'未开放：'+b.locked:''))+S('各等级标准值',T(['等级','造价（贯）','年维护（贯）','工期（季）','正常运转收益'],Array.from({length:b.maxLevel},(_,i)=>{let l=i+1;return [l,fmt(buildingCost(b,l)),fmt(buildingUpkeep(b,l)),buildingYears(b,l)*4,buildingEffectText(b,l)]})))+L('build-rules','营造计算'));
 }
 for(const t of Object.values(TRAITS_V018.catalog)){
  add('trait-'+t.id,'traits',t.name,[t.id,t.category,t.path,t.rarity,t.description,modText(t.effects)].join(' '),[t.category,t.path,t.rarity].filter(Boolean).join(' · '),S('特质作用',P(t.description)+T(['等级','属性修正'],Array.from({length:t.maxLevel},(_,i)=>[i+1,modText(Object.fromEntries(Object.entries(t.effects).map(([k,n])=>[k,n*(i+1)])))])))+L('learn','研习与特质槽'));
 }
 for(const t of Object.values(EQUIPMENT_V027.catalog)){
  const personal=t.purpose==='personal',slot=EQUIPMENT_V027.slots.find(s=>s.key===t.slot)?.label||({weapon:'武具',armor:'护具',mount:'马具'}[t.group]);
  add('gear-'+t.id,'equipment',t.name,[t.id,slot,t.description,personal?'私人 名物':'军器 武库'].join(' '),(personal?'个人名物':'公共军器')+' · '+slot+' · 工坊'+t.level+'级',S('目录定义',P(t.description)+T(['项目','要求'],[['基价',fmt(t.base)+' 贯/件'],['工坊最低等级',t.level],['分类',slot],['投入','实际报价按投入倍率及数量']]))+S('不同品质的标准效果',T(['品质','每兵一件的基准战力 / 单件属性'],EQUIPMENT_V027.qualities.map(q=>[q.name,personal?modText(Object.fromEntries(Object.entries(t.modifiers).map(([k,n])=>[k,Math.round(n*q.multiplier)]))):'战力 +'+Math.round(t.bonus*q.multiplier*100)/100+'%（实际按配给数量/兵员数计）'])))+L('craft','打造规则'));
 }


 for(const h of EQUIPMENT_V027.history||[]){
  const t=EQUIPMENT_V027.catalog[h.templateId],q=EQUIPMENT_V027.qualities.find(x=>x.id===h.quality);
  if(!t||!q)continue;
  const slot=EQUIPMENT_V027.slots.find(s=>s.key===t.slot)?.label||t.slot;
  const ico=typeof r27EquipmentIcon==='function'?r27EquipmentIcon({name:h.name,quality:h.quality,icon:t.icon,templateId:t.id}):'';
  const mods=Object.fromEntries(Object.entries(t.modifiers).map(([k,n])=>[k,Math.round(n*q.multiplier)]));
  add('history-'+h.id,'heirloom',h.name,[h.id,h.person,h.templateId,h.basis,h.note,slot,q.name,modText(mods),'历史名物 传世'].join(' '),q.name+' · '+slot+' · '+h.basis,S('历史名物图鉴','<div class="r282-heirloom"><div class="r282-heirloom-icon">'+ico+'</div><div><div class="r282-kicker">'+esc(q.name+' · '+slot)+'</div><h4>'+esc(h.name)+'</h4><p>'+esc(h.basis)+'</p></div></div>'+T(['名物档案','制度定义'],[['品质',q.name],['装备槽',slot],['开局历史设定持有者',h.person],['佩戴效果',modText(mods)],['所属普通制品',t.name]])+P('该名称对应开局唯一名物；所列持有者是游戏初始历史档案，不是当前持有人或库存。名物佩戴后才增加有效人物属性。'))+S('来源与史实边界',P(h.note,'来源：'+h.reference))+L('gear-'+t.id,'对应工坊制品')+L('armory','武库及装备制度'));
  e.at(-1).iconHtml=ico;
 }

 const D=window.LITE_DATA;
 const counties=Object.values(D.commanderies).map(c=>{
  const d=LAND_DATA[c.id]||{},province=c.id.split('/')[0],m=initAreas[c.id]||{};
  const r={id:'county-'+c.id,name:c.name,scope:'郡',description:d.terrain||c.geography,province,population:d.population,area:d.areaKm2,arable:d.arableCap,cultivated:d.cultivated,fertility:d.fertility,troops:m.troops,horses:m.horses,products:[c.product1,c.product2,c.product3].filter(Boolean),source:d.source};
  staticGeography[r.id]=r;return r;
 });
 const provinces=D.world.provinces.map(p=>{
  const children=counties.filter(c=>c.province===p.name),m=initAreas[p.name]||{};
  const r={id:'province-'+p.name,name:p.name,scope:'州',description:p.region,products:p.resources,children,counties:children.length,population:sum(children,'population'),area:sum(children,'area'),arable:sum(children,'arable'),cultivated:sum(children,'cultivated'),troops:sum(children,'troops')+(m.troops||0),horses:sum(children,'horses')+(m.horses||0)};
  staticGeography[r.id]=r;return r;
 });
 const passes={'萧关':'北通安定、陇右','大散关':'西接蜀道，南下汉中','武关':'东南出商洛，通南阳','潼关':'东出河渭，通中原'};
 const postCatalog=typeof POST_BADGES_V0274!=='undefined'?POST_BADGES_V0274:{};
 const gateRows=Object.entries(postCatalog).filter(([,p])=>p.kind==='gate').map(([name,p])=>({id:'gate-'+name,name,description:passes[name]||p.motif,scope:'要津',capitalPass:!!passes[name],...(initAreas[name]||{})}));
 const ferryRows=Object.entries(postCatalog).filter(([,p])=>p.kind==='ferry').map(([name,p])=>({id:'post-'+name,name,description:p.motif,scope:'要津',...(initAreas[name]||{})}));
 for(const r of [...gateRows,...ferryRows])staticGeography[r.id]=r;
 const empire={id:'empire',name:'中华帝国',scope:'帝国',description:'长安京畿 · 十三州郡',provinces:provinces.length,counties:counties.length,...Object.fromEntries(gridKeys.slice(0,6).map(k=>[k,sum(provinces,k)]))};
 staticGeography.empire=empire;
 add('empire','region','中华帝国','长安 帝国 十三州 empire','国政与地方层级的总览（静态设定）。',regionHero(empire,'國')+S('天下疆域 · 开局禀赋',metricGrid(empire,['provinces','counties','population','area','arable','cultivated','troops','horses'])+P('都城：'+D.world.capital+'。兵员军马为初始州郡固定守军合计，不含中央机动军与关渡守军。'))+S('十三州',regionLinks(provinces.map(x=>regionLink(x.id,x.name,x.description))))+S('全国关隘与渡津',regionLinks([...gateRows,...ferryRows].map(x=>regionLink(x.id,x.name,x.description))))+L('permission','政权边界'));
 for(const p of provinces){
  add(p.id,'region',p.name,['州',p.description,'州府',...p.products].join(' '),'州 · '+p.description,regionHero(p,'州')+S('疆域与军民',metricGrid(p,['counties','population','area','arable','cultivated','troops','horses'])+P('州守军及各郡守军为初始设定合计。土地、人口同样按初始郡数据加总。'))+S('物产与职事',chips(p.products)+P('法定州级职事分为州牧、州别驾、都督、刺史。'))+S('所属郡（地图初始区划）',regionLinks(p.children.map(c=>regionLink(c.id,c.name,c.description))))+L('empire','全国地理目录')+L('permission','实际隶属与权限'));
 }
 for(const c of counties){
  add(c.id,'region',c.name,['郡',c.province,c.description,...c.products].join(' '),c.province+' · '+c.description,regionHero(c,'郡')+S('开局历史地理禀赋（非实时）',metricGrid(c,['population','area','arable','cultivated','fertility','troops','horses']))+S('物产设定',chips(c.products))+(c.source?'<details class="r282-geosource"><summary>历史地理数据依据与口径</summary>'+P(c.source)+'</details>':'')+regionLinks([regionLink('province-'+c.province,c.province,'所属州')])+L('land','土地与肥力'));
 }
 for(const r of [...gateRows,...ferryRows]){
  add(r.id,'region',r.name,'要津 关隘 渡口 '+r.description,(r.capitalPass?'关中四塞 · ':r.id.startsWith('gate-')?'关隘 · ':'渡口 · ')+r.description,regionHero(r,r.id.startsWith('gate-')?'關':'渡')+S('开局关渡守备',metricGrid(r,['troops','horses'])+P('地图静态要津，实际通行、所在政权和驻军依本局法定权属；百科不展示实际状态。'))+L('empire','全国地理目录')+L('flags','要津军务'));
 }

 // V0.29 is visible only when related public ledger capabilities actually exist.
 const formationReady=!!window.ARMY_RULES_V029&&typeof ledger.armyFormationPlan==='function'&&typeof ledger.armyMandate==='function';
 const battleReady=formationReady&&!!window.BATTLE_V029&&typeof ledger.armyBattleReports==='function';
 const prestigeReady=formationReady&&!!window.COMMAND_PRESTIGE_V029;
 if(formationReady){
  const r=window.ARMY_RULES_V029,period=fmt(r.mandateQuarters)+'季';
  add('army-command','military','独立军、统帅授权与审批','独立军 组建 拆编 募兵 调兵 统帅 届满 续请 兵部 三省 mandate army command','独立军可获法定授权行动，驻防守军仍固定驻地。',S('兵员来源与上限',T(['事项','公开限制'],[['州属守军累计抽调',fmt(r.provinceDraftShare*100)+'%'],['单支州军',fmt(r.provinceUnitCap)+' 人'],['单支中央军',fmt(r.imperialUnitCap)+' 人'],['独立军最低编制',fmt(r.minUnitSize)+' 人']])+P('成军呈案仅本州都督或中央兵部尚书可办理；州军可从本州同政权的现有未哗变守军分出兵员，中央军只能新募，不直接抽调州郡守军。可用抽调额度为（现驻防人数与已抽调至独立军的实际人员之和）×30%，向下取整，再扣现有已抽调人数。新募同时受当地当年户口1%及总派驻军额8%的约束，扣除已募、守军和现有派驻人员；两个约束取较小且最低0。另募人员按15%估算随军军马并取整，拆编带出军马按原兵马比例向下取整。州军由本州承担，中央军归国库。'))+S('实际筹办费用',T(['项目','钱／人（贯）','粮／人（石）'],[['新募',r.recruitMoneyEach,r.recruitGrainEach],['组建',r.formationMoneyEach,r.formationGrainEach]])+P('新募与抽调的成本分别按真实人数相加。先保留本级基本财政储备；仍缺钱粮时同政权州可依法呈请中央拨款，欠缺未解决不可执行。兵员与粮饷、已配装备都只实际扣减一次。'))+S('授权与审批',F('正式统帅授权期限',period,'正式授命后期限为'+period+'。有效统帅须持正式授命。期满需要重新呈请，被替换或未续任不能继续据原授权行使军令。')+T(['事项','主管审批层级'],[['同政权州军成军及州内军令',r.provinceApproval],['跨州军令',r.crossApproval.join(' → ')+'（三省审批）'],['中央成军','户部 → 尚书令'],['地方已独立','本政权州牧'],['另请中央钱粮','追加户部；大额另经中书令、尚书令及皇帝']])+P('军职、爵位或权势本身不是独立军令。呈请不等于成军或调动；审核通过后方能生效。仅军籍本州都督或兵部尚书呈请续任、换任或归建，不是任意将领自行永久授命。开局长安羽林卫采用旧档兼容常备授权，不限期届满。申请归建后将实际幸存兵马还原军籍、实配设备归实际付款武库。'))+L('permission','职权边界')+L('armory','武库')+(battleReady?L('army-formation','兵种编成'):'')+(prestigeReady?L('command-power','统兵权势'):''));
 }
 if(battleReady){
  const b=window.BATTLE_V029;
  const gearNames={...(b.requirementLabels||{}),blades:'长兵',bows:'弓弩',armor:'甲胄',harness:'马具',horses:'现存军马',elite:'精列兵械',crossbows:'弩械',shields:'盾具',chariots:'车具',imperial:'禁军武备'};
  if(b.gameGear)for(const [template,key] of Object.entries(b.gameGear)){const name=EQUIPMENT_V027.catalog[template]?.name;if(name&&!gearNames[key])gearNames[key]=name;}
  const need=t=>Object.entries(t.requires||{}).map(([k,n])=>(gearNames[k]||k)+' ×'+n).join('、')||'无需指定配发';
  add('army-formation','military','兵种编制与武库配发','兵种 编成 formation troop army classes 武库 工坊','所有类型均为游戏抽象编制，按实际兵员、库存与军马验核。',S('兵种目录',T(['兵种','攻击点','防御点','士气点','机动点','维护系数','游戏库存要求／人'],Object.values(b.types).map(t=>[t.name,t.attack,t.defense,t.morale,t.mobility,t.maintenance,need(t)])))+S('兵种与装备联动',P('兵种编制人数之和必须等于本军实有兵员。新组建时按工坊已经交付的实际武库库存核算并配发，现有军队仅认其已配发库存，均不把尚未交付订单或个人佩戴计入；武具、护具、马具各类有各自容量。羽林精锐仅中央军可用。无实际库存则不允许虚构升级。各兵种基础攻、防、士气、机动属性以及维护系数均为抽象游戏数值，不是历史或现实装备性能。'))+L('armory','武库与发放')+L('craft','工坊打造')+L('army-command','独立军授权')+L('army-battle','游戏战斗与战报'));
  add('army-battle','military','游戏战斗结算与战报','战斗 战报 游戏战力 单位 战争经验 battle report','将兵种与军队状态合成为抽象评分，战斗、损失和经验走真实游戏记录。',S('游戏战斗评分',F('编制基础评分','(平均攻击点×0.34 + 平均防御点×0.30 + 平均士气点×0.23 + 平均机动点×0.13) / 10','各平均点数按本军实际兵种人数加权；此评分仅为虚构平衡数值。')+P('实有兵员、操练、战争经验、当前士气、统帅军事能力、实领饷率与粮率、实际装备品质、哗变均影响游戏评分。各因素均为虚构游戏倍率：训练由0.70起、每点加0.006；经验由0.85起、每点加0.003；士气由0.75起、每点加0.005；统帅由0.80起、每点加0.004；饷粮以0.70为基准，实领饷率和粮率每点分别加0.0015。品质收益按实配数量与品质倍率折算、上限20%；哗变倍率0.65。每项状态先限制0至100。结算使用确定性随机种子，同存档重演得到同一结果；这些均非现实战术或伤亡预测。'))+S('实际战报',P('战报记录双方游戏兵员、结算前后数值、损失、军马、编制与装备变化、经验增长、结果。实际结算后才更新状态；普通训练不增加战争经验。仅法定可查阅范围内的战报在军政簿籍显示。')+T(['虚构战斗结果','战争经验增量'],[['胜','+4点'],['相持','+3点'],['败','+2点']])+P('经验上限100点；根据实际战后剩余经验空间计入。永久战功和实时统兵权势分账：游戏战胜时每次5点基础加损失档位奖励、总上限30；未胜则按损失档位奖励、总上限5。战报结算一次才记功，不会重复积累。'))+L('army-formation','兵种与库存')+L('army','军队常规军纪战备')+L('army-command','统帅与命令'));
 }
 if(prestigeReady){
  const m=window.COMMAND_PRESTIGE_V029,r=m.limits;
  add('command-power','office','统兵权势与授权消长','统兵权势 兵权 将领 政治 统帅 command prestige','实掌兵权随军令授权、兵员和军纪即时变化。',S('兵权计算',F('实兵权势','floor(当前有效统率兵员总数 / '+m.unitScale+')','每'+m.unitScale+'名有效实兵带来1点权势。不设数值上限；非有效授权、哗变部队不计；同一军队不得重复计数。')+P('统兵权势是当前的权势分项：统帅期满、转授、遣散、损失或哗变时自动减去相应权势，不是永久功劳。'))+L('career','人物总权势')+L('army-command','军事授权')+L('political-rebellion','政治叛乱'));
  add('political-rebellion','office','政治叛乱与独立军势力','政治叛乱 独立 反叛 野心 忠诚 皇帝 rebellion autonomy','权势超高而低忠诚的主官和有效统帅可能政治反叛；独立于财政危机。',S('必要条件（同时满足）',T(['因素','规则'],[['个人权势','严格超过现任天子总权势 '+fmt(r.powerRatio*100)+'%'],['野心','≥ '+r.ambition],['对朝廷忠诚','≤ '+r.loyalty],['独立军统帅','须实际有效兵权']])+P('财政危机并非政治叛乱条件。评估按季度，取法定对象、实际权势与特质；忠信、谨慎倾向可降低概率，徇私、果敢倾向可增加概率。风险随超额权势、野心和低忠诚上升，季度概率上限'+fmt(r.maxChance*100)+'%。'))+S('两类政治结果',P('政治反叛的基础季度机会2.5%；权势与天子比率每多1.0额外加11个百分点，野心超过70每点加0.25个百分点，忠诚低于35每点加0.4个百分点。性情修正倍率限制0.30至1.95，最终概率最低0.5%、最高35%。地方主官可能让自己实际统辖的辖地脱离朝廷；被授正式兵权的独立军统帅若反叛，只使本人实际统辖独立军形成叛军势力，不自动攫取驻扎州郡的官职和土地。','既有地方财政危机机制仍然独立运行。政治势力信息只在对应法定视野显示；百科不列实际候选、实时风险与尚未公开事由。'))+L('command-power','实时兵权计算')+L('remit','财政危机')+L('permission','政权权限'));
 }
 // Add real crosslinks only for registered new rules, and update obsolete descriptions.
 function linkEntry(from,to,label){const x=e.find(t=>t.id===from);if(x&&e.some(t=>t.id===to))x.body+=L(to,label);}
 if(formationReady){
  for(const from of ['clock','permission','flags','armory','career'])linkEntry(from,'army-command','独立军与统帅授权');
  linkEntry('craft','army-formation','工坊与兵种配发');
  for(const x of e.filter(x=>x.cat==='office'&&['皇帝','兵部尚书','州牧','都督','太守','都尉'].includes(x.title)))linkEntry(x.id,'army-command','编制与统帅审批');
 }
 if(battleReady){
  const a=e.find(x=>x.id==='army');
  a.summary='固定守军与机动军各有真实兵员、军纪和战争经验。';
  a.body=a.body.replace('经验只在战争获取，现版本未实装战斗。','经验只在实际游戏战斗结算获取，常规操练不增长经验。');
  a.body=a.body.replace('军队战力','常规战备显示估算');
  linkEntry('army','army-battle','实际战斗结算');linkEntry('army','army-formation','兵种编成');linkEntry('armory','army-formation','兵种与武库校验');
 }
 if(prestigeReady){
  const c=e.find(x=>x.id==='career');c.body=c.body.replace('散阶 + 爵位 + 考成累计))','散阶 + 爵位 + 考成累计 + 永久战功 + 当前统兵权势))').replace('散阶 + 爵位 + 考成累计))','散阶 + 爵位 + 考成累计 + 永久战功 + 当前统兵权势))').replace('考成累计得分及本版本实际启用的实时兵权','考成累计得分、永久战功及本版本实际启用的实时兵权');
  linkEntry('career','command-power','统兵权势分项');linkEntry('career','political-rebellion','政治叛乱与独立');linkEntry('remit','political-rebellion','区别：政治叛乱');linkEntry('permission','political-rebellion','政治叛乱与政权边界');
 }


 if(formationReady&&typeof ledger.canSetMinistryMobilization==='function'&&typeof ledger.armySupplyPlan==='function'){
  add('army-supply','military','随军粮仓与军令权限','军粮 随军粮仓 补给 粮仓 皇帝 兵部 禁调 army supply','军粮随单位携带；只有实际领到的公粮才能拨付和消耗。',S('随军粮的口径',T(['项目','制度定额'],[['随军粮最大容量','每名实兵8石'],['每季自动补至','每名实兵4石（如有本地可用仓粮）'],['一次实际移驻游戏粮耗','每名实兵2石']])+P('有效统兵权、同政权驻地仓储和公粮实存均必须成立；自动补至目标并非免费产生粮食。手动补粮按同一拨付规则从当前驻地实际仓库转入随军粮仓；无合法仓粮或调令权限时拒绝。调拨只是公粮库存位置改变，帝国总储粮包含随军携粮。'))+S('移驻与归建',P('合法移驻/战斗在季度执行时先核随军粮余额，不足则仅能从当前合法驻地实存余粮补入，实际扣除当次军令粮耗。此项为虚构游戏费用，不代表现实补给规则。钱费由本军所属财政实际承担，未届审批不扣款。归建时剩余随军粮退回军籍所属财政，不凭空消失。'))+S('天子与兵部节制',P('仅皇帝可以为本政权未哗变机动军设定兵部是否可调动。皇帝直接调令不受此兵部开关限制；同政权兵部获准时可直接处理本州内调令，跨州需三省审批。若该军关闭兵部调动许可，兵部及其自主AI不得发令，已授合法将领的自身军令仍按其现行审批办理。'))+L('army-command','独立军授权与审批')+L('army','常规军务'));
  linkEntry('army-command','army-supply','随军粮与天子节制');linkEntry('army','army-supply','随军粮与调拨');
 }
 if(formationReady&&typeof window.runOfficerAI==='function'){
  add('army-ai','people','官员军务自治与工坊生产','军事AI 自主 官员 将领 生产 续任 归建 调动 army npc autonomous','自主行为使用真实职权、财政、库存、审批和游戏状态。',S('每季自主决策',P('AI根据实任官职选择合法州都督或兵部尚书，依据军事、行政、外交、野心、朝廷忠诚和特性形成意向。同一辖区有在办军案时不重复呈案；每季全图至多四宗新自主军案，优先资金充足的辖区。玩家及手工锁定的事项不由AI代办。'))+S('实际成军与授权',P('有充足储备、相应职位、适合将领和实有兵员时才提出小额成军申请，优先按实际库存可支持的游戏兵种编成；库存不足则不能虚构装备。若原统帅任期余不多、资金能承担则呈请续授，资金不足或编制失效时依法呈请归建；不会替换玩家正掌握的军队。将领仅依有效授权及合法游戏状态提出军令，不制造敌对政权。')+L('army-command','授权审批')+L('army-supply','粮仓和兵部禁调'))+S('营造和工坊',P('工坊必须真实运转，有法定军务主官且财政余款足以支持。NPC按实际装备覆盖率、兵种配发、操作者能力和特性逐步决定产量与投入；已呈案所需装备保留，不重复发放；同一辖区最多一个在造公共军械订单，不到四季不重复提交新单。工坊按实际钱粮库扣款、交付入账，不能刷出资金或库存。')+L('craft','工坊规则')));
  linkEntry('craft','army-ai','官员自主工坊');linkEntry('army-command','army-ai','官员军务自治');linkEntry('interact','army-ai','军务自主决策');
 }


 // Public V0.30 catalog: never query someone's live progression, learned slots,
 // army position, current experience, private assets, or reports here.
 const TC=typeof ledger.tacticsCatalog==='object'?ledger.tacticsCatalog:null;
 const V30=window.TACTICS_V030;
 if(TC?.tactics&&V30&&typeof ledger.commandProgression==='function'){
  const classes=V30.classes,types=window.BATTLE_V029.types;
  const styles=V30.styles,phase=V30.phaseNames;
  const phaseRows=V30.PHASES.map(k=>[phase[k],k==='preparation'?'开局第0轮发动':k==='passive'?'开局第0轮发动':k==='command'?'开局第0轮发动':k==='active'?'每轮基本行动前检查条件、原始概率；受暂歇状态限制':k==='basic'?'每轮基本行动；按虚拟游戏评分和阵势结算':'每轮基本行动后检查；受止续状态限制']);
  add('tactics-rules','tactics','八回合战法体系','八轮 八回合 游戏战法 指挥 被动 主动 追击 tactics battle rounds','以虚拟阵势而非现实战术解释游戏内战法和结算次序。',S('完整的回合顺序',P('双方起始虚拟阵势均为100点。最多8回合；若任一方阵势归零则提前终止。第0轮按整备、被动、指挥三阶段依次发动；第1到第8回合检查技能、行动及状态成长，战报记录发生的事项。')+T(['阶段','何时结算'],phaseRows))+S('阵势与效果',P('阵势是虚构战法结算资源，恢复阵势不等于增加兵员。主动和追击按各自独立原始触发条件、发动概率及限制状态进行。状态在规定回合内有效；同名状态不叠加，取强值；同值优先保留更长时间，可成长状态每轮增加指定点数至单独上限。')+T(['状态','虚拟含义'],Object.values(V30.STATUS).map(x=>[x.name,(x.target==='self'?'本方':'对方')+' · '+({power:'力度',guard:'守序',pace:'节奏',active:'主动发动限制',followup:'追击发动限制'}[x.field]||'状态')]))+P('等级提升：一般战法效果每升一级增加2.5%基础强度，特殊限制及解除效果保持原定义。力度与守序的差值影响虚拟阵势变化，差值限定在±30个百分点，避免无界叠加。'))+S('战法结算举例',P('假设一项战法写明主动60%、第4轮及以后、令对方阵势减少5点：第1至3轮不符合条件，后续每个满足条件且未受限制的回合各自判定60%的发动机会。某次成功发动是5点基础效果，实际还受双方虚拟状态修正；不产生真实兵员或装备。')+P('本系统只服务虚构游戏的点数和事件日志，不是现实战争或历史武器性能模型。最多8轮结束后，以双方剩余虚拟阵势的差决定战果：差不超过3点为和，其余点数较高的一方胜。权威军案最终按这项结果扣除实际游戏兵员并入账；损耗点数比例为3.5%基础，加每失去1点阵势的0.14个百分点，再加结果修正（胜0、和1.2个百分点、负2.5个百分点），全部限制在3.5%至22%。例如阵势剩70点且判和：3.5%＋4.2%＋1.2%＝8.9%的虚构游戏损耗。'))+L('tactics-classes','三大兵种与适性')+L('tactics-learning','将领进阶与战法研习')+L('army-battle','军务战报与结算'));
  add('tactics-learning','tactics','武将十级与军事研习','武将经验 XP 等级 主战法 解锁 州学 官学 修业 tactics leveling training','武将个人战斗经验独立于部队操练、部队战争经验和人物六维。',S('真实参战经验',P('只有权威已结算战报中实际记载参战且具有专属主战法的武将可获经验；同人同战报仅记一次。未参战、伪造训练或装备行为不能产生战法等级经验。')+T(['结果','新增武将经验（独立于部队经验）'],[['胜','32点'],['和','25点'],['负','18点']])+T(['等级','累计最低经验','可用战法栏'],V30.LEVEL_XP.map((n,i)=>[(i+1)+'级',fmt(n),V30.slotCount(i+1)+'个'])))+S('解锁与学习',P('开局1级，无战斗经验，固定主战法占第一槽。5级解锁第二槽、10级解锁第三槽；解锁不保证自动学会新战法。武将有效完成个人主修军事的研习事件，才有机会学习新战法；未解锁或已满不能抽取。同一合格研习事件不得重复抽取。')+F('年度战法学习概率','最低30%，最高80%；基础28% + 悟性×0.2个百分点 + 官学有效等级×2.8个百分点','悟性按0—100计，官学等级按0—12计。同风格的候选战法抽取权重为其它风格的3倍，随机结果依游戏事件和人物固定种子；已习得战法不会重复。')+P('算例：悟性80、官学5级，学习概率28% + 16% + 14% = 58%。他当前若未达5级或无空槽，仍不能学新战法。军事研习不直接增加战斗经验。'))+L('learn','人物三项主修')+L('tactics-rules','回合与触发'));
  add('tactics-classes','tactics','三大兵种、进阶编成与武将适性','步兵 弓兵 骑兵 适性 兵种 进阶 工坊 克制 class aptitude unit','游戏内三类循环与十种实际进阶编制共用库存和权限。',S('循环关系',T(['虚构类别','游戏循环偏向','本类进阶编制'],Object.values(classes).map(c=>[c.name,classes[c.favoredAgainst].name,Object.values(types).filter(t=>V30.typeClasses[t.id]===c.id).map(t=>t.name).join('、')]))+P('循环加成为双方三类人数占比的加权游戏差值，完全单一类别且处于有利循环端时为12%，反向为−12%，同类为0；混编按人数比例计算。此处仅是人为设置的游戏循环符号，不描述现实兵种的优劣或用法。')+P('算例：假设双方全是不同类别且恰好属于本局循环有利的一方，其游戏评分乘1.12；如果其中50%换成与另一方同类的编制，循环值相应折为6%。'))+S('武将适性',P('每名武将有步兵、弓兵、骑兵三项独立初始适性，历史人物按史传/文学主题或初始六维配置，不等于真实历史军事能力鉴定。取本军各类人数占比加权适性；无专属人物时按60。系数以60点为基准，每高或低1点变动1/250，最终限制0.85到1.15。')+F('适性游戏系数','1 +（平均适性 − 60）÷250；限制0.85至1.15','算例：人数平均适性85点，游戏评分乘1.10；平均适性60点则乘1.00。'))+S('进阶兵种与实际库存',T(['兵种','所属类别','阶级','维护系数','工坊库存要求'],Object.values(types).map(t=>[t.name,classes[V30.typeClasses[t.id]].name,V30.classTypes[t.id].tier||'—',t.maintenance,Object.entries(t.requires||{}).map(([k,n])=>(window.BATTLE_V029.requirementLabels?.[k]||k)+' ×'+n).join('、')||'基础编制'])))+P('进阶必须依真实公共武库已交付的装备及实际人员，工坊等级决定能否制造相应游戏物品。从兵种转为其它类别不凭空增减库存。')+L('army-formation','独立军编制')+L('craft','各工坊实际品级')+L('armory','实配军械'));
  for(const [key,v] of Object.entries(V30.STATUS))staticStatuses[key]={...v,key};
  for(const x of Object.values(TC.tactics)){staticTactics["tactic-"+x.id]=x;
   const main=!!x.actor,apt=x.aptitude,ico=typeof tacticsIconV030==='function'?tacticsIconV030(x,{size:72,className:'r282-skill-art'}):typeof traitBadgeV021==='function'?traitBadgeV021(x.icon)||'':'';
   const tier=V30.tacticTiers?.[x.tier]||'原局定义';const subject=main?'专属主战法 · '+x.person:'军事研习战法';
   const hero='<div class="r282-heirloom"><div class="r282-heirloom-icon">'+ico+'</div><div><div class="r282-kicker">'+esc(subject+' · '+styles[x.style]?.name)+'</div><h4>'+esc(x.name)+'</h4><p>'+esc(phase[x.phase]+' · '+x.chance+'%发动')+'</p></div></div>';
   const detail=T(['属性','游戏初始定义'],[['归类',main?'固定主战法':'军事研习候选'],['层级',tier],['游戏风格',styles[x.style]?.name],['发动阶段',phase[x.phase]],['原始发动率',x.chance+'%'],['触发条件',V30.conditions[x.condition]]]);
   const ap=apt?S('武将初始三类适性','<div class="r282-tactic-apt">'+Object.keys(classes).map(k=>'<div><small>'+esc(classes[k].name)+'</small><b>'+esc(apt.grades[k])+'</b><span>'+esc(apt.values[k])+' 点</span></div>').join('')+'</div>'+P(apt.basis)):S('习得方式',P('只有解锁空余战法槽并完成合格军事研习事件后，才可能随机习得。相同风格候选有额外权重。'));
   add('tactic-'+x.id,'tactics',x.name,[x.id,subject,tier,x.person,styles[x.style]?.name,phase[x.phase],x.basis,x.titleBasis,x.description,apt?Object.keys(classes).map(k=>classes[k].name+apt.grades[k]).join(' '):''].join(' '),subject+' · '+phase[x.phase]+' · '+x.chance+'%',hero+S('发动与效果',detail+linkedEffects(x))+ap+S('原创来源依据',P(x.basis,x.titleBasis,x.anchor||'',x.reference?'来源：'+x.reference:'')+P('这里只列战法公开初始定义，不读取本局武将已习战法、等级、战报或当前持有状态。'))+L('tactics-rules','八回合演算')+L('tactics-learning','等级与学习')+L('tactics-classes','兵种适性规则'));
   if(ico)e.at(-1).iconHtml=ico;
  }

  const phaseGroups=Object.fromEntries(V30.PHASES.filter(k=>Object.values(TC.tactics).some(t=>t.phase===k)).map(k=>[k,Object.values(TC.tactics).filter(t=>t.phase===k)]));
  for(const [k,rows] of Object.entries(phaseGroups)){
   add('tactics-phase-'+k,'tactics',phase[k]+'战法','战法分类 '+phase[k]+' phase '+k,'实际'+rows.length+'项 · '+phase[k],S('专属主战法',tacticRows(rows.filter(x=>x.actor))||P('本类暂无专属主战法。'))+S('军事研习战法',tacticRows(rows.filter(x=>!x.actor))||P('本类暂无研习战法。'))+L('tactics-rules','回合与触发')+L('tactics-statuses','完整状态词条'));
  }
  const pairs=Object.entries(V30.STATUS);
  add('tactics-statuses','tactics','战法状态总表','战法状态 状态分类 状态 触发 结束 叠加 status','实际实现的'+pairs.length+'种虚拟战法状态及限制。',S('已实现状态',P('这里只列代码已启用的状态，不另造“犹豫”“昏迷”等未实现称呼；主动限制的实际名称为暂歇，追击限制为止续。')+'<div class="r282-tactic-list">'+pairs.map(([k,v])=>'<button class="r282-tactic-row" data-r282-link="'+esc(tacticStatusId(k))+'"><span class="r282-tactic-row-main"><b>'+esc(v.name)+'</b><small>'+esc(v.sign<0?'负面限制':'本方增益')+'</small></span><span class="r282-tactic-row-tags">'+esc(({power:'力度',guard:'守序',pace:'节奏',active:'主动',followup:'追击'})[v.field])+'</span><i>›</i></button>').join('')+'</div>')+L('tactics-rules','八回合机制'));
  for(const [k,v] of pairs){
   const related=Object.values(TC.tactics).filter(t=>t.effects.some(e=>e.op==='status'&&e.key===k));
   add(tacticStatusId(k),'tactics',v.name,['战法状态','状态',v.sign<0?'负面':'增益',v.field,related.map(t=>t.name).join(' ')].join(' '),'状态 · '+(v.sign<0?'负面':'增益'),S('实际含义',P(statusEffectText(k,v),v.target==='enemy'?'目标为对方虚拟状态。':'目标为本方虚拟状态。','具体数值与回合持续期均由对应来源战法定义，不存在额外统一的固定发动概率。'))+S('触发、结束、冲突',P('在相应战法阶段通过该战法的原始触发条件及概率后施加；第0轮施加的持续N轮意味着第1至N轮有效，正式第r轮施加则到第r+N−1轮。下一轮检查到期条件后解除。','同名效果不叠加；强值优先替换，同值选择持续更长者；不同状态各自记录，力度、守序、节奏对应的正负值按真实游戏计算相减。解除效果仅清除本方一项实际可解除负面状态。','有每轮成长定义的来源才可成长，并在自己的成长上限停止；没有成长字段时不增长。'))+S('实际来源战法 · '+related.length+'项',tacticRows(related))+L('tactics-statuses','状态总表')+L('tactics-rules','回合与触发'));
  }
  const rules=e.find(t=>t.id==='tactics-rules');
  if(rules)rules.body=S('按战法类型浏览','<div class="r282-tactic-list">'+Object.entries(phaseGroups).map(([k,v])=>'<button class="r282-tactic-row" data-r282-link="tactics-phase-'+esc(k)+'"><span class="r282-tactic-row-main"><b>'+esc(phase[k])+'战法</b><small>'+v.length+'项 · 名将专属与军事研习</small></span><i>›</i></button>').join('')+ '</div>'+L('tactics-statuses','独立状态总表'))+rules.body;

  for(const from of ['army-battle','army-formation','army','learn','craft','armory','person','army-ai'])linkEntry(from,'tactics-classes','三类兵种与武将适性');
  const oldBattle=e.find(x=>x.id==='army-battle');if(oldBattle){oldBattle.summary='现行真实游戏战斗以八回合阵势结果为准，基础游戏兵种评分仍参与演算。';oldBattle.body+=S('V0.30 战法实战',P('原有基础游戏评分仍由兵种、军纪、装备和人物军事决定；再乘武将兵种适性系数和三类循环倍率进入八回合。最终胜负、兵员损耗与实际权威战报以新回合结果为准，不沿用旧版即时胜负算法。部队战争经验仍按胜4、和3、败2点；武将个人经验另计。'))+L('tactics-rules','完整回合及损耗规则');}
  linkEntry('army-battle','tactics-rules','八回合战法');linkEntry('learn','tactics-learning','武将战法研习');
 }


 if(formationReady&&typeof ledger.armyCampaignTargets==='function'&&typeof ledger.armyCampaignPlan==='function'&&typeof ledger.armyCampaigns==='function'){
  const cr=ledger.campaignRules||window.ARMY_CAMPAIGN_RULES_V030||window.ARMY_RULES_V029;
  const localCap=cr.localMaxTroops??cr.localCampaignMaxTroops??5000,miles=cr.baseGameMiles??cr.movementPerQuarter??cr.moveMilesPerQuarter??1000;
  add('army-campaign','military','平叛分级、统一军案与季度行程','平叛 统一任务 小规模 兵部 都督 集合 移驻 军案 地图节点 里程 campaign task','同一真实游戏叛乱目标只受一宗军案管理；按实际授权与地图节点逐季推进。',S('分级处理与唯一主责',T(['制度情形','受理主责'],[['单郡小规模游戏叛乱','敌对编制至多'+fmt(localCap)+'人，且本州有效合法机动军合计足以承担时，本州都督呈请兵部授权'],['超过地方能力','其余规模或不可由本州有效机动军承担，交中央统一军案']])+P('系统通过实际政权、授权、军籍兵员及天子禁调开关判定可参加游戏部队。每一真实地区目标只能有一宗激活任务，不能由多个州重复呈案；地方主责和中央主责由同一法定核心条件核验。NPC只能从核心授权候选中选择，不得自行创建敌军目标。'))+S('实际地图节点与季度行程',T(['事项','游戏规则'],[['每季度基础游戏里程',fmt(miles)+'游戏里（实际受游戏速度倍率影响）'],['一段道路的游戏里程','根据地图路段权重×10，向上取整，最少1游戏里'],['短路线','若本季里程仍有余量，可以继续经过多个真实相邻节点'],['长路线','若未走完当前段，则记载在途进度，下季继续；坐标/归属不直接跳到终点']])+P('这只是游戏地图和时间单位，不代表现实地理距离或战术。每一游戏路段的货币、粮食费用按实际已推进的比例计入；向上取整的累计差值避免同一段重复扣费。在途遇道路断开、授权失效、禁调变更或实际欠粮时，按核心结算停驻或重新合法审批。')+P('算例（纯游戏）：虚拟连续三段400、350、600游戏里，若本季实际里程预算1000；本季经过前两段并行至第三段250游戏里，第三段剩350游戏里继续下季，不得显示为已抵终点。'))+S('集合与一次真实结算',P('参加任务的真实军队各自有行程、位置和军籍；只有要求的部队按实际游戏路线集合到合法目标节点后，才执行一次八回合游戏战斗并写一份权威战报。不存在地方军各自凭空瞬移并重复击败同一个假想目标。战斗和单位损耗按真实战报和军籍回写；进度出现在军案与军务面板，百科不透露本局具体任务、参与者或位置。'))+L('army-command','角色军令权限')+L('army-supply','随军粮仓')+L('army-battle','战斗报告')+L('tactics-rules','八回合战法'));
  for(const from of ['army-command','army','army-battle','army-supply','army-ai','flags','permission'])linkEntry(from,'army-campaign','统一平叛任务与季度游戏行程');
  const ai=e.find(x=>x.id==='army-ai');if(ai)ai.body+=S('统一游戏任务自治',P('小型且本州有足够合法机动编制者由都督呈案兵部核准；超出本州能力由中央兵部提出统一任务。每季最多额外呈请一宗候选统一军案，其他独立军成军、续请、归建仍走原审批；参与统一任务的部队不另发旧式单军移驻、作战请求，不改写玩家授权。'));
 }


 if(TC?.tactics&&V30&&typeof V30.speedSummary==='function'&&typeof ledger.armyMoveSpeed==='function'){
  const sr=V30.speedRules||{militaryWeight:.7,administrationWeight:.3,baseAbility:50,baseMobility:10,abilityScale:.004,mobilityScale:.035,minFactor:.70,maxFactor:1.40,baseMiles:1000};
  const ex=V30.speedSummary({commander:{military:80,administration:60},composition:{militia:100}});
  const pc=n=>fmt(Math.round(n*10000)/100)+'%';
  add('tactics-speed','tactics','速度与行动先后','速度 行动顺序 游戏季度里程 武将军事 行政 兵种机动 speed initiative movement','同一游戏速度模型用于季度虚拟里程和回合行动先后。',S('共同速度模型',T(['因素','实际规则'],[['武将军事',pc(sr.militaryWeight)],['武将行政',pc(sr.administrationWeight)],['能力基准',sr.baseAbility+'点'],['兵种机动基准',sr.baseMobility+'点'],['官员能力倍率','1＋(综合能力−'+sr.baseAbility+')×'+sr.abilityScale],['编制机动倍率','1＋(按人数加权机动−'+sr.baseMobility+')×'+sr.mobilityScale],['最终倍率',sr.minFactor+' 至 '+sr.maxFactor],['单季基础游戏里程',fmt(sr.baseMiles)+'游戏里']])+P('官员军事与行政各按0—100的有效值计算此速度指标，六维成长本身不受此限制；所有兵种机动数据按军队实际人数加权。两个倍率分别保留两位小数，相乘后限制在上下限并保留两位小数；乘100得到基础速度评分，乘基础虚拟里程后四舍五入得到单季里程预算。'))+S('同一代码的假设算例',T(['因子','数值'],[['虚构将领军事',ex.military],['虚构将领行政',ex.administration],['综合能力',ex.ability],['100名基础编制的加权机动',ex.weightedMobility],['能力倍率',ex.abilityFactor],['机动倍率',ex.mobilityFactor],['最终倍率',ex.budgetFactor],['基础速度评分',ex.score],['季度虚拟里程',fmt(ex.quarterMiles)+'游戏里']])+P('此例直接使用与实战同一个纯计算函数，绝不读取本局任何军队数值。'))+S('八回合行动次序',P('每轮比较双方同一基础速度评分，再加有效振奋状态、减有效迟缓状态；较高者先行动。相同则以本局固定种子、回合及虚拟事件键作可重演的随机排序。速度状态不改写实际地图基础季度预算。每一回合战报记录实际行动排序。'))+L('tactics-classes','兵种机动与武将适性')+L('tactics-rules','战法触发'));
  linkEntry('tactics-classes','tactics-speed','速度统一计算');linkEntry('tactics-rules','tactics-speed','行动先后');linkEntry('army-campaign','tactics-speed','共享速度与季度游戏里程');
 }

 for(const x of e)x.search=(x.title+' '+x.tags+' '+x.summary+' '+x.body.replace(/<[^>]+>/g,' ')).toLowerCase();
 return cache=e;
}
let overlay=null, prior=null, selected='intro', category='guide', query='', oldBodyOverflow='';
const by=id=>entries().find(x=>x.id===id);

let previewAnchor=null,previewSticky=false;
function hidePreview(){if(window.V021DetailTooltip?.registerProvider&&window.V021DetailTooltip.hasOpen?.())window.V021DetailTooltip.hide();const card=overlay?.querySelector('.r282-preview');if(card)card.hidden=true;previewAnchor=null;previewSticky=false;}
function buildPreviewContent(el){let title='',content='';
 const id=el.dataset.r282Link||el.dataset.r282Peek,geo=staticGeography[id];
 if(geo){
  title=geo.name; const keys=geo.scope==='要津'?['troops','horses']:geo.scope==='郡'?['population','area','fertility','troops','horses']:['counties','population','area','troops','horses'];
  content='<small class="r282-preview-sub">'+esc(geo.description)+' · 开局设定</small><div class="r282-preview-grid">'+keys.filter(k=>geo[k]!=null).map(k=>{const [,label,unit,why]=regionFields.find(x=>x[0]===k);return '<span tabindex="0" data-v021-tip-title="'+esc(label)+'" data-v021-tip="'+esc(why)+'"><small>'+esc(label)+'</small><b>'+esc(k==='fertility'?Number(geo[k]).toFixed(2):fmt(geo[k]))+'</b><em>'+esc(unit)+'</em></span>';}).join('')+'</div>'+(geo.products?.length?'<div class="r282-preview-sub">主要物产</div>'+chips(geo.products):'')+'<p>仅公开初始禀赋，不含实时官员、财政、驻防及所属变动。</p>';
 }else if(el.hasAttribute('data-r282-metric')){
  title=el.dataset.r282Title;content='<div class="r282-preview-value">'+esc(el.querySelector('strong').textContent)+' <small>'+esc(el.querySelector(':scope > small')?.textContent||'')+'</small></div>'+P(el.dataset.r282Tip);
 }else return;
 return '<div class="r282-preview-head">'+(geo?'<span class="r282-preview-badge">'+geoBadge(geo.id,geo.name,60)+'</span>':'')+'<div><small>典章释义</small><h4>'+esc(title)+'</h4></div></div>'+content;
}
 function buildManagedPreview(el){
  const id=el.dataset.r282Link||el.dataset.r282Peek,g=staticGeography[id];const tactic=makeTacticPreview(id);if(tactic)return tactic;
  if(g&&typeof r27FillRichTooltip==='function'){
   const key=id==='empire'?'帝国':id.startsWith('province-')?id.slice(9):id.startsWith('county-')?id.slice(7):g.name;
   const m=k=>{const v=regionMetricData(k,g[k],g.scope);return v?{label:v.label,value:v.amount+(v.unit?' '+v.unit:''),detail:v.detail}:null;};
   const mk=keys=>keys.map(m).filter(Boolean);
   const sections=g.scope==='要津'?[{title:'军政守备 · 开局',items:mk(['troops','horses']),compact:true}]:[
    {title:g.scope==='郡'?'田籍与生民':'辖境与生民',items:mk(g.scope==='郡'?['population','cultivated','fertility','area']:['population','counties','cultivated','area']),compact:true},
    {title:'军政守备 · 开局',items:mk(['troops','horses']),compact:true}
   ];
   if(g.products?.length)sections.push({title:'物产设定',text:g.products.join('、')});
   const meta={kind:'region',area:key,subtitle:g.scope+' · 初始地理资料',flavor:g.description,badge:'初始公开',metrics:[],sections,note:'仅公开初始地理禀赋；非实时政务、私人信息或所属变动。'};
   const proxy=document.createElement('div');proxy.dataset.v027Card=JSON.stringify(meta);
   const node=document.createElement('div');node.className='r282-preview r282-managed v021-detail-tooltip';
   if(r27FillRichTooltip(proxy,node,g.name))return node;
  }
  const html=buildPreviewContent(el);if(!html)return null;
  const node=document.createElement('div');node.className='r282-preview r282-managed';node.innerHTML=html;
  return node;
 }
function preview(el,sticky=false){
 const card=overlay.querySelector('.r282-preview');const html=buildPreviewContent(el);if(!html)return;
 previewAnchor=el;previewSticky=sticky;card.innerHTML=html;
 card.hidden=false;const rect=el.getBoundingClientRect(),cw=card.offsetWidth,ch=card.offsetHeight,narrow=matchMedia('(max-width:700px)').matches;
 card.style.left=(narrow?Math.max(8,(innerWidth-cw)/2):Math.min(innerWidth-cw-8,Math.max(8,rect.left+Math.min(30,rect.width/4))))+'px';
 card.style.top=(narrow?Math.max(8,Math.min(innerHeight-ch-10,rect.bottom+9)):Math.max(8,Math.min(innerHeight-ch-8,(rect.bottom+ch+9<=innerHeight)?rect.bottom+9:rect.top-ch-9)))+'px';card.classList.toggle('r282-sticky',sticky);
}
function bindPreview(){if(window.V021DetailTooltip?.registerProvider){overlay.querySelector('.r282-preview')?.remove();window.V021DetailTooltip.registerProvider({selector:"#r282-encyclopedia [data-r282-metric], #r282-encyclopedia [data-r282-peek], #r282-encyclopedia [data-r282-link]",build:buildManagedPreview,id:"r282-preview",container:()=>overlay,action:el=>el.hasAttribute("data-r282-link")});return;}
 const target=ev=>ev.target.closest('[data-r282-metric],[data-r282-peek],[data-r282-link]');
 overlay.addEventListener('pointerover',ev=>{if(ev.pointerType==='touch'||previewSticky)return;const el=target(ev);if(!el||!(staticGeography[el.dataset.r282Link||el.dataset.r282Peek]||el.dataset.r282Metric)||el===previewAnchor)return;preview(el);});
 overlay.addEventListener('pointerout',ev=>{if(previewSticky||!previewAnchor)return;if(!previewAnchor.contains(ev.relatedTarget))hidePreview();});
 overlay.addEventListener('focusin',ev=>{const el=target(ev);if(el&&ev.target.matches(':focus-visible')&&(staticGeography[el.dataset.r282Link||el.dataset.r282Peek]||el.dataset.r282Metric))preview(el);});
 overlay.addEventListener('focusout',ev=>{if(!previewSticky&&previewAnchor&&!previewAnchor.contains(ev.relatedTarget))hidePreview();});

}

function renderList(){
 const q=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
 const found=q.length?entries().filter(x=>q.every(k=>x.search.includes(k))).sort((a,b)=>Number(q.every(k=>(b.title+' '+b.tags).toLowerCase().includes(k)))-Number(q.every(k=>(a.title+' '+a.tags).toLowerCase().includes(k)))):entries().filter(x=>x.cat===category);
 overlay.querySelector('.r282-count').textContent=q.length?'全库检索 · '+found.length+' 条':cats.find(x=>x[0]===category)[1]+' · '+found.length+' 条';
 overlay.querySelector('.r282-list').innerHTML=found.length?found.map(x=>{const g=staticGeography[x.id],art=g?geoBadge(g.id,g.name,36):x.iconHtml||'';return '<button class="r282-result'+(selected===x.id?' current':'')+(art?' illustrated':'')+'" data-r282-entry="'+esc(x.id)+'">'+(art?'<span class="r282-result-art">'+art+'</span>':'')+'<span class="r282-result-copy"><b>'+esc(x.title)+'</b><small>'+esc(x.summary)+'</small></span></button>';}).join(''):'<div class="r282-no-match">没有匹配条目。试试更短的关键词。</div>';
 overlay.querySelectorAll('.r282-cats [data-r282-cat]').forEach(b=>b.setAttribute('aria-pressed',String(!q.length&&category===b.dataset.r282Cat)));
}
function show(id,fromLink=false){hidePreview();
 const x=by(id);if(!x)return;selected=id;category=x.cat;
 if(fromLink){query='';overlay.querySelector('input[type=search]').value='';}
 renderList();const article=overlay.querySelector('.r282-article');
 article.innerHTML='<div class="r282-kicker">'+esc(cats.find(c=>c[0]===x.cat)[2]+' · '+cats.find(c=>c[0]===x.cat)[1])+'</div><h2>'+esc(x.title)+'</h2><p class="r282-lede">'+esc(x.summary)+'</p>'+x.body;
 article.scrollTop=0;if(matchMedia('(max-width:700px)').matches)overlay.classList.add('r282-reading');
}
function close(){
 if(!overlay)return;hidePreview();overlay.hidden=true;document.body.style.overflow=oldBodyOverflow;prior?.focus({preventScroll:true});
}
function open(){ensureTacticsCategory();
 if(overlay&&!overlay.hidden)return;
 if(!overlay){
  overlay=document.createElement('div');overlay.id='r282-encyclopedia';overlay.hidden=true;overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','典章百科');
  overlay.innerHTML='<div class="r282-book"><div class="r282-head"><div class="r282-brand"><span>典<br>章</span><div><small>奄有天下 · 典藏</small><h1>游戏百科</h1></div></div><div class="r282-search"><label for="r282-search">检索典章</label><input id="r282-search" type="search" placeholder="搜索规则、官职、地名、建筑…" autocomplete="off"></div><button class="r282-close" data-r282-close aria-label="关闭百科">×</button></div><nav class="r282-cats" aria-label="百科分类">'+cats.map(c=>'<button data-r282-cat="'+c[0]+'"><span>'+c[2]+'</span>'+c[1]+'</button>').join('')+'</nav><div class="r282-main"><div class="r282-index"><div class="r282-count"></div><div class="r282-list"></div></div><div class="r282-article" role="document" tabindex="0"></div></div><footer class="r282-foot"><button data-r282-index>‹ 返回目录</button><span>公开制度 · 数值例为规则示意，非本局实时数据</span><kbd>Esc 关闭</kbd></footer></div><div class="r282-preview" role="tooltip" hidden></div>';
  document.body.append(overlay);bindPreview();
  overlay.addEventListener('click',ev=>{
   const b=ev.target.closest('button');if(ev.target===overlay||b?.hasAttribute('data-r282-close'))return close();
   if(!b)return;if(b.hasAttribute("data-r282-dismiss")){hidePreview();return;}if(b.hasAttribute("data-r282-metric")||b.hasAttribute("data-r282-peek")){if(!window.V021DetailTooltip?.registerProvider)preview(b,true);return;}
   if(b.dataset.r282Entry)return show(b.dataset.r282Entry);
   if(b.dataset.r282Link)return show(b.dataset.r282Link,true);
   if(b.dataset.r282Cat){category=b.dataset.r282Cat;query='';overlay.querySelector('input').value='';const e=entries().find(x=>x.cat===category);if(e){show(e.id);overlay.classList.remove('r282-reading');}return;}
   if(b.hasAttribute('data-r282-index'))overlay.classList.remove('r282-reading');
  });
  overlay.querySelector('input').addEventListener('input',ev=>{query=ev.target.value;overlay.classList.remove('r282-reading');renderList();});
 }
 prior=document.activeElement;oldBodyOverflow=document.body.style.overflow;document.body.style.overflow='hidden';overlay.hidden=false;show(selected);overlay.classList.remove('r282-reading');overlay.querySelector('input').focus();
}
document.addEventListener('click',ev=>{if(ev.target.closest('#r282-encyclopedia-open'))open();});
document.addEventListener('keydown',ev=>{
 if(!overlay||overlay.hidden)return;
 if(ev.key==='Escape'){ev.preventDefault();ev.stopImmediatePropagation();if(previewAnchor||window.V021DetailTooltip?.hasOpen?.())hidePreview();else close();}
 if(ev.key==='Tab'){
  const visible=[...overlay.querySelectorAll('button,input,[tabindex="0"]')].filter(el=>el.getClientRects().length);
  if(!visible.length)return;
  const first=visible[0],last=visible.at(-1);
  if(ev.shiftKey&&(document.activeElement===first||!overlay.contains(document.activeElement))){ev.preventDefault();last.focus();}
  else if(!ev.shiftKey&&(document.activeElement===last||!overlay.contains(document.activeElement))){ev.preventDefault();first.focus();}
 }
},true);
window.ENCYCLOPEDIA_V0282={open,close,entries};
})();
