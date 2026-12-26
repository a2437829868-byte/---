/* Public rules only: never reads a player, office incumbent, ledger balance, save or dossier. */
(function(){
'use strict';
const cats=[['guide','总纲','卷一'],['region','山河州郡','卷二'],['office','官秩典章','卷三'],['fiscal','钱粮民政','卷四'],['military','军政武备','卷五'],['build','营造工程','卷六'],['people','人物修业','卷七'],['traits','人物特质','卷八'],['equipment','工坊名物','卷九']];
const fmt=n=>typeof n==='number'?n.toLocaleString('zh-CN'):String(n??'');
const esc=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const statNames={administration:'行政',military:'军事',diplomacy:'外交',integrity:'廉洁',loyalty:'忠诚',studyChance:'研习概率'};
const modText=m=>Object.entries(m||{}).map(([k,n])=>(statNames[k]||k)+' '+(n>=0?'+':'')+n+(k==='studyChance'?'个百分点':'')).join(' · ')||'无';
const signed=n=>(n>=0?'+':'')+n;
const P=(...ps)=>ps.map(p=>'<p>'+esc(p)+'</p>').join('');
const F=(name,v,desc='')=>'<div class="r282-formula"><span>'+esc(name)+'</span><strong>'+esc(v)+'</strong>'+P(desc)+'</div>';
const T=(head,rows)=>'<div class="r282-table"><table><thead><tr>'+head.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const L=(id,name)=>'<button class="r282-link" type="button" data-r282-link="'+esc(id)+'">'+esc(name)+' ›</button>';
const S=(title,body)=>'<section><h3>'+esc(title)+'</h3>'+body+'</section>';
let cache=null;
function entries(){
 if(cache)return cache;const e=[];
 const add=(id,cat,title,tags,summary,body,links=[])=>e.push({id,cat,title,tags,summary,body,links});
 add('intro','guide','奄有天下 · 典章总览','百科 help wiki tutorial','由人物入仕、因职掌权，以季度推动政务。',S('如何阅读',P('此处为公开制度、固定目录及游戏规则，不展示人物私金、未公开案牍、他地实时财政、库存和在任名单。州郡地理条目为静态地理，初始地理禀赋不等于本局现状。公式算例均是假设。','职权以实任岗位和同属政权为准，爵位、散阶、权势并非行政权限。')+L('permission','职权与查阅')+L('clock','历法与审批'))+S('各卷索引',cats.slice(1).map(c=>'<button class="r282-link" data-r282-cat="'+c[0]+'">'+c[1]+' ›</button>').join('')));
 add('clock','guide','季度历法与审批','季度 时间 秋冬 approval 奏议 案牍','一年四季；冬末核算年度钱粮，工程按季。',S('时间推进',P('每点击一次下一季推进一季度。行政文书依层级到案，工程按季支付和推进，人口、俸禄、粮饷税解及操练在冬季结束核算。审批不是全部自动通过，玩家须依法处理自己的到案事项。'))+S('期限计算',T(['路径示例','层级','到案所需'],[['郡 → 州','地方','第1季度'],['郡 → 州 → 中央','中央','第2季度'],['郡 → 州 → 中央 → 皇帝','御前','第3季度'],['州 → 六部 → 中书令','同中央层级','第1季度']])+P('同层机关可顺次审核，不另耗一个季度；跨层推进，制度总层数上限为三。起点为郡且直接上中央的文书，中央层至少为第二季。'))+L('permission','职权范围'));
 add('permission','guide','职权、查阅与独立','权限 视野 角色 上级 appointment access','可知、可审与可发令是不同的权限。',S('职权边界',P('皇帝可阅天下政务、御批及封爵；不能代六部或州郡办理各自专责。中央机关依职掌、行政上下级和同政权过滤事务；州牧统辖实际直属郡，太守治理本郡，属官按岗位职责访问对应领域。关将、渡将处理本要津军务。切换人物只是改变扮演视角。','州郡独立后脱离朝廷之节制，异政权不再参与原朝廷权限、税解及原辖区调拨；上级关系以实际政权和隶属为准。'))+S('公开与私有',P('百科只列制度。官职、建筑规则公开并不意味着当前人物能读取另一个辖区实时状态。私库、私下往来及未公开案牍仍受原权限限制。'))+L('career','考成与权势')+L('remit','钱粮征解'));
 add('land','fiscal','土地、肥力与税基','土地面积 耕地 地力 粮产 grain land fertility','以真实可垦约束与行政、营造效益测算税基。',S('田籍',F('当前已垦面积','min(可垦上限, 人口×6, round(初始已垦×(1+垦田效益×行政效率/100)))','面积以亩表示，垦田不能凭人口无限扩张；效益采用百分比。')+F('有效肥力','min(1.65+地域肥力上限加成, 初始肥力×水利倍率×产量倍率)','水利倍率=1+水利效益×行政效率；百分比转小数。保留三位小数。')+F('理论年粮产 Q','已垦面积 × 有效肥力 × 1.2','政府不会凭空拥有全部产粮。只征钱粮与人头税；目前不模拟完整私人市场。'))+L('tax','税收效率与税项')+L('pop','人口增长'));
 add('tax','fiscal','税收效率、实物税与折钱田赋','税收效率 税率 钱粮 人头税 tax revenue','税基经过税率和征收损耗后才入官库。',S('税项',T(['税项','标准税率','基数'],[['实物粮税','4%','理论总产 Q'],['折钱田赋','2%','理论总产 Q'],['人头税','0.15贯/人','户籍人口']])+P('轻、中、重赋的统一税率倍率分别为 0.78、1、1.26。应征额先向下取整，再乘税效向下取整。钱收入=实征折钱田赋+实征人头税。'))+S('实际税效',F('基础征收能力','0.50 + 0.30×行政/100 + 0.20×廉洁/100')+F('实物税效','clamp(基础×(0.65+0.35×行政效率/100)+监察增益+建筑税效, 25%, 100%)','监察指定本郡时加成至多4个百分点。')+F('钱税效率','clamp(实物税效+商路收益−阻断损耗, 0, 100%)','商路收益至多15个百分点；闭渡损耗每处5个百分点、至多15个百分点。')+P('算例：假设年产120万石、标准赋税、实物税效80%，应征粮48,000石，实际入仓38,400石，损耗9,600石。'))+L('admin','行政效率')+L('land','土地与肥力'));
 add('admin','fiscal','行政效率','行政效率 主官 素质 军事 财政 administration efficiency','以地方主官行政、财政和军务状况反映治理质量。',S('计算',F('基础效率','round(clamp(0.50×主官行政 + 0.25×财政健康 + 0.25×军务健康, 0, 100))')+F('实际行政效率','min(100, 基础效率 + 生效建筑行政加成)')+P('主官：皇帝／州牧／太守；财政健康与军务健康均为0–100派生指标。财政健康=clamp(round(100×(1−基础开支缺口比例)−min(25, (钱欠款/必要钱支出+粮欠款/必要粮支出)×10)),0,100)；军务健康是各所属军按兵员加权的55%实际领饷率+25%领粮率+20%操练度。实际行政效率会影响征解、水利垦田、工程和军队操练，不是人物能力值上限。'))+L('tax','税效')+L('army','军队战力'));
 add('pop','fiscal','人口年增长','人口 人口增长率 population growth','基准年增1%，受民政官及真实生效建筑影响。',S('计算',F('民政官素质','同一郡：郡丞行政×75% + 州别驾行政×25%','独立郡采用本郡郡丞行政。')+F('年增长率','clamp(1% + (民政官素质−50)×0.012个百分点 + 建筑加成, 0.4%, 2%)')+F('建筑加成','min(0.4个百分点, (有效垦田+水利+市集效益)×0.007个百分点)','人口于年末增加round(当期人口×年增长率)，不自动增加可垦面积。'))+L('land','土地上限'));
 add('remit','fiscal','钱粮上解、预算与财政危机','上解 解送 拨款 钱粮库 税解 remittance treasury','郡库→州库→国库；只有可支付盈余才按比例上解。',S('上解计算',F('可解盈余','min(max(0, 收入−应付支出−旧欠), max(0, 实存−储备))')+F('实际解送','floor(可解盈余 × 适用上解率)','比率0–80%。尚有本资源欠款时不得上解；独立政权不向原朝廷上解。储备包含基础开支的25%及应留子级支持。')+P('户部按帝国收支拟订州级比例报御批；州级提出辖郡比率依法报审。算法按财政承受能力分摊预期目标：单次变更最多15个百分点，权重在0.5–1.5，按1个百分点逐级计算直到目标或可负担上限；只能作预测，不能直接转账。'))+S('财政收支',P('军饷、军粮、公廨行政员额和个人俸禄、建筑维护、工程开支等逐项列明。拨款是账本转移，不重复算作国家净收入。库缺可按职权依审批呈请；长期钱粮缺口累积危机、民心下降、军心不稳并可能产生叛乱与独立。')+F('地方危机','年度缺口 ≥25% 时积累危机年数','危机≥3年、民心<35、风险≥55为叛乱；危机≥4年、民心<35、风险≥75为独立。'))+L('permission','独立政权'));
 add('army','military','军队战力、满饷率与哗变','军务 军纪 兵员 经验 操练 饷粮 military combat','守军固守驻地，机动军有独立位置；当前无实战经验来源。',S('军队战力',F('战力','兵员 × (0.35+0.65×操练度/100) × (1+0.50×经验/100) × (0.40+0.60×实领饷率/100) × (0.40+0.60×粮率/100) × 哗变倍率 × 防守倍率 × 装备倍率','哗变倍率0.15，否则1；只有驻守军享防御工事加成；装备按实际覆盖计。经验只在战争获取，现版本未实装战斗。')+F('满饷率（预算充分时）','round(clamp(20+0.8×(0.4×军事素质+0.6×廉洁), 0, 100))','实际领饷额=floor(实拨×满饷率/100)，其余为损耗；实际领饷率基于应付军费而非实拨款。')+P('实领饷率<55%连续2年发生哗变；已哗变部队需饷、粮均≥80%连续2年才恢复。'))+S('操练与军费',F('年度操练增量','基础操练 × 行政效率/100 × (0.5+0.5×军事素质/100) × min(领饷率, 粮率)/100','基础：休整0、常训4、强化10加建筑训练收益；欠饷欠粮和哗变另扣；实际操练度始终0–100。')+T(['支出','州军','其他军'],[['每兵年军饷','12贯','16贯'],['每马年支','4贯','9贯'],['每兵年粮','12石','12石'],['每马年粮','16石','20石']])+P('强化操练口粮增加10%，休整不会免除基本军饷。'))+L('armory','武库装备')+L('flags','军旗'));
 add('flags','military','机动军、军旗与要津','旗帜 羽林卫 关隘 渡口 flag map','军旗识别机动军；守军不随意离开辖地。',S('统辖',P('长安羽林卫及依法组建的机动军可接受相应军令、依路网迁移。守军固定驻守本级、关渡；相应关津管制会影响通道与商业。军旗仅实任有权统兵官可改，已哗变军队不得更定。军旗是识别配式，不直接提供战力或改变官职。'))+L('army','军队战力'));
 add('armory','military','武库、配发与个人装备','武库 军器 库存 品质 equip armory 工匠','军队装备和个人名物为不同库存，不可混用。',S('武库与战力',P('公共军器由有权军务官以本级公库订造，完工实际入库。军器发给部队或归库，各类武具、护具以现有兵员数为上限、马具以现有军马数为上限；同类不同模板共用容量。装备增益 = Σ(各模板实配件数/实际兵员数×标准收益×品质倍率)，总加成最多50%。马具仍受现有军马数配发限制。'))+S('个人名物',P('四槽：武具、护具、坐骑、随身。个人打造以私库支付，所属工坊级别决定可打造之物；佩戴才增加个人有效属性，印绶类名物仅象征，不等于实授官职。依法赠礼要有可接触人物关系，不凭空复制历史名物。'))+L('craft','工坊打造与品质'));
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
 add('build-rules','guide','营造等级、成本与运转','建筑 工程 升级 维护 奇观 construction building','建筑标准效果随等级，实际结算仍受运转及地区约束。',S('营造',F('基础建造费','基价×等级倍率；1级1，2级1.6，3级2.4，之后每级×1.27')+F('年度维护费','基价×等级倍率；1级0.06，2级0.10，3级0.16，之后每级×1.19')+P('升级报价受合法工部出资折扣等条件影响。普通建筑工期=min(4,目标等级)年；奇观 min(6,2+floor((等级−1)/2))年。工程每年四季，实际施工须有资金、工期、行政和合法职权。营造目录的效果仅指100%正常运转的标称值；锁定项目不计结算。'))+L('admin','行政效率'));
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
 const D=window.LITE_DATA;
 add('empire','region','中华帝国','长安 帝国 十三州 empire','国政与地方层级的总览（静态设定）。',S('辖域',P('都城：'+D.world.capital+'；版图设'+D.world.provinces.length+'州。游戏是架空历代人物共同入仕的政治模拟，不是单一朝代疆域复原。')+D.world.provinces.map(x=>L('province-'+x.name,x.name)).join(''))+L('permission','政权边界'));
 for(const p of D.world.provinces){
  const children=Object.values(D.commanderies).filter(x=>x.id.startsWith(p.name+'/'));
  add('province-'+p.name,'region',p.name,['州',p.region,'州府',...p.resources].join(' '),'州 · '+p.region,S('地理档案',P(p.region,'物产设定：'+p.resources.join('、'),'法定州级职事分为州牧、州别驾、都督、刺史。')+T(['静态行政区划','数量'],[['郡',children.length]]))+S('所属郡（地图初始区划）',children.map(x=>L('county-'+x.id,x.name)).join(''))+L('permission','实际隶属与权限'));
 }
 for(const c of Object.values(D.commanderies)){
  const d=LAND_DATA[c.id],province=c.id.split('/')[0];
  add('county-'+c.id,'region',c.name,['郡',province,c.geography,c.product1,c.product2,c.product3].join(' '),province+' · '+c.geography,S('地理资料',P(d?.terrain||c.geography,'设定物产：'+[c.product1,c.product2,c.product3].filter(Boolean).join('、'))+(d?T(['开局历史地理禀赋（非实时）','设定值'],[['土地面积',fmt(d.areaKm2)+' 平方公里'],['可垦上限',fmt(d.arableCap)+' 亩'],['初始已垦',fmt(d.cultivated)+' 亩'],['初始肥力',d.fertility]])+P(d.source):'')+L('province-'+province,'所属州 · '+province))+L('land','土地与肥力'));
 }
 for(const x of [['萧关','北通安定、陇右'],['大散关','西接蜀道，南下汉中'],['武关','东南出商洛，通南阳'],['潼关','东出河渭，通中原']])add('gate-'+x[0],'region',x[0],'关隘 关中四塞 '+x[1],'关中四塞 · '+x[1],S('要津',P(x[1],'地图静态关隘。实际通行管制和驻军不在百科显示。'))+L('flags','要津军务'));
 for(const x of window.ROUTES.posts||[])add('post-'+x[0],'region',x[0],'渡口 关隘 '+x[3]+' '+x[4],x[3]+' · '+x[4],S('要津',P('地图静态要津。驻军、通行管制和实际所属依本局法定权属；封闭要津可阻断相关路网。百科不展示开放状态、驻军或财务。'))+L('flags','要津军务'));
 for(const x of e)x.search=(x.title+' '+x.tags+' '+x.summary+' '+x.body.replace(/<[^>]+>/g,' ')).toLowerCase();
 return cache=e;
}
let overlay=null, prior=null, selected='intro', category='guide', query='', oldBodyOverflow='';
const by=id=>entries().find(x=>x.id===id);
function renderList(){
 const q=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
 const found=q.length?entries().filter(x=>q.every(k=>x.search.includes(k))).sort((a,b)=>Number(q.every(k=>(b.title+' '+b.tags).toLowerCase().includes(k)))-Number(q.every(k=>(a.title+' '+a.tags).toLowerCase().includes(k)))):entries().filter(x=>x.cat===category);
 overlay.querySelector('.r282-count').textContent=q.length?'全库检索 · '+found.length+' 条':cats.find(x=>x[0]===category)[1]+' · '+found.length+' 条';
 overlay.querySelector('.r282-list').innerHTML=found.length?found.map(x=>'<button class="r282-result'+(selected===x.id?' current':'')+'" data-r282-entry="'+esc(x.id)+'"><b>'+esc(x.title)+'</b><small>'+esc(x.summary)+'</small></button>').join(''):'<div class="r282-no-match">没有匹配条目。试试更短的关键词。</div>';
 overlay.querySelectorAll('.r282-cats [data-r282-cat]').forEach(b=>b.setAttribute('aria-pressed',String(!q.length&&category===b.dataset.r282Cat)));
}
function show(id,fromLink=false){
 const x=by(id);if(!x)return;selected=id;category=x.cat;
 if(fromLink){query='';overlay.querySelector('input[type=search]').value='';}
 renderList();const article=overlay.querySelector('.r282-article');
 article.innerHTML='<div class="r282-kicker">'+esc(cats.find(c=>c[0]===x.cat)[2]+' · '+cats.find(c=>c[0]===x.cat)[1])+'</div><h2>'+esc(x.title)+'</h2><p class="r282-lede">'+esc(x.summary)+'</p>'+x.body;
 article.scrollTop=0;if(matchMedia('(max-width:700px)').matches)overlay.classList.add('r282-reading');
}
function close(){
 if(!overlay)return;overlay.hidden=true;document.body.style.overflow=oldBodyOverflow;prior?.focus({preventScroll:true});
}
function open(){
 if(overlay&&!overlay.hidden)return;
 if(!overlay){
  overlay=document.createElement('div');overlay.id='r282-encyclopedia';overlay.hidden=true;overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','典章百科');
  overlay.innerHTML='<div class="r282-book"><div class="r282-head"><div class="r282-brand"><span>典<br>章</span><div><small>奄有天下 · 九卷</small><h1>游戏百科</h1></div></div><div class="r282-search"><label for="r282-search">检索典章</label><input id="r282-search" type="search" placeholder="搜索规则、官职、地名、建筑…" autocomplete="off"></div><button class="r282-close" data-r282-close aria-label="关闭百科">×</button></div><nav class="r282-cats" aria-label="百科分类">'+cats.map(c=>'<button data-r282-cat="'+c[0]+'"><span>'+c[2]+'</span>'+c[1]+'</button>').join('')+'</nav><div class="r282-main"><div class="r282-index"><div class="r282-count"></div><div class="r282-list"></div></div><div class="r282-article" role="document" tabindex="0"></div></div><footer class="r282-foot"><button data-r282-index>‹ 返回目录</button><span>公开制度 · 数值例为规则示意，非本局实时数据</span><kbd>Esc 关闭</kbd></footer></div>';
  document.body.append(overlay);
  overlay.addEventListener('click',ev=>{
   const b=ev.target.closest('button');if(ev.target===overlay||b?.hasAttribute('data-r282-close'))return close();
   if(!b)return;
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
 if(ev.key==='Escape'){ev.preventDefault();ev.stopImmediatePropagation();close();}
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
