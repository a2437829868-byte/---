/* V0.2 Han-inspired scenario design. All costs are integer guan; locked projects disclose their future effects. */
const BUILDING_EXTENT={
 imperial_academy:12,province_academy:12,county_academy:12,
 imperial_seeds:10,province_seeds:10,county_seeds:8,
 imperial_register:10,province_register:10,county_register:10,
 imperial_instructors:12,province_instructors:12,county_instructors:10,
 imperial_granary:15,province_granary:12,county_granary:12,
 imperial_transport:10,imperial_works:8,imperial_workshop:12,imperial_camp:12,imperial_armory:12,imperial_horses:8,imperial_road:8,imperial_post:6,
 province_market:10,province_works:8,province_workshop:10,province_camp:12,province_armory:10,province_farm:8,province_water:12,province_transport:8,
 county_farm:12,county_market:10,county_workshop:8,county_water:12,county_road:8,county_post:6,county_ferry:6,
 county_camp:10,county_drill:12,county_armory:10,county_tuntian:8,county_wall:10
};
const BUILDING_NAMES={
 imperial_seeds:'司农试田',imperial_register:'治粟计府',imperial_transport:'均输漕仓',imperial_works:'将作大监',
 imperial_instructors:'太武学宫',province_works:'州营造监',province_register:'州计曹',province_water:'都水渠堰',county_register:'版籍曹',
 county_water:'陂塘官渠',county_farm:'广田垦苑',county_camp:'都尉戍营',county_wall:'金汤城垣'
};
const BUILDING_ICONS={academy:'academy',seeds:'seeds',register:'register',instructors:'instructors',granary:'granary',transport:'transport',works:'works',camp:'camp',armory:'armory',horses:'horses',road:'road',post:'post',market:'market',farm:'farm',water:'irrigation',workshop:'workshop',ferry:'ferry',drill:'drill',tuntian:'tuntian',wall:'wall',office:'office'};
const BUILDING_DESCRIPTIONS={
 academy:'立学宫、延经师，以诗书经义养成士人。学政惠及所属辖区人物的三项主修。',
 seeds:'遴种、试艺，广传农法，改善所属田地的有效肥力。',
 office:'拓建公廨、增置幕僚小吏与案牍。新设员额不会增加实职官的固定法定俸给。',
 register:'清理田簿户籍，督责征解，减少钱粮征收损耗。',
 instructors:'延聘教官，研习军纪、号令与阵列。操练仍取决于实领军饷、军粮及行政。',
 granary:'扩建仓廪，遇荒济民；实储受仓容与当年钱粮约束。',
 transport:'疏通仓场转输，以提升官府调拨实粮的年度额度，不凭空产生粮食。',
 works:'集聚工匠、筹措器材，容纳更多并行营造工程。',
 camp:'整饬戍营和校阅设施，提升强化操练基础增量，不增加兵额或战争经验。',
 armory:'修整军械与库房，加强实兵操练，不凭空增兵或增加战争经验。',
 horses:'牧马设施；待军马独立库存与繁育机制开放。',
 road:'勘定既有官道路段，改善通行和征解；道路阻断时停止相关收益。',
 post:'驿亭传舍；待独立奏报容量机制开放。',
 market:'整顿官市与行商秩序，借畅通商道减少钱税征解损耗。',
 farm:'开垦农田或官营军屯；不得突破辖地耕地、人口及实际兵员上限。',
 water:'疏渠筑堰，引水入田；唯可耕、有水源的辖郡享受州级渠堰增益。',
 workshop:'聚工匠、备工料，依等级开放游戏军器与个人名物的打造；实付钱粮、分季交付，成果入实际库存。',
 ferry:'修整渡口亭舍；待渡口运量机制开放。',
 drill:'校阅实兵，改善强化操练，不增加战争经验。',
 tuntian:'官兵屯田，休整状态下从实际未垦土地及实兵中生产官粮。',
 wall:'增修城防工事，强化驻地守军的防守战力；野战部队不享受此加成。'
};
function extendBuildingValues(values,max){
 const out=values.slice();const stride=Math.max(.01,values.at(-1)-values.at(-2));
 while(out.length<max)out.push(Math.round((out.at(-1)+Math.max(stride*.4,stride*Math.pow(.88,out.length-3)))*100)/100);
 return out;
}
function defineBuilding(row){
 const {id,scope,category,name,c,values,effect,enabled,locked,buff,maxLevel,icon,special,areas,region,description,wonderPrimary,wonderExtras,benefitRules,benefitLabel}=row;
 const kind=id.split('_').at(-1);
 return {id,scope,category,name,base:Math.round(c*10000),values:extendBuildingValues(values,maxLevel),legacyEffect:effect,
  enabled,locked:locked||'',buff,maxLevel,icon:icon||(id==='province_farm'?'tuntian':BUILDING_ICONS[kind])||'works',special:!!special,areas:areas||null,region:region||'',
  description:description||BUILDING_DESCRIPTIONS[kind]||'',wonderPrimary:wonderPrimary||null,wonderExtras:wonderExtras||null,
  benefitRules:benefitRules||null,beneficiaries:benefitRules?Object.keys(benefitRules):[],
  benefitLabel:benefitLabel||region||'',funding:special?(scope==='帝国'?'central':'local'):null,
  payer:special?(scope==='帝国'?'国库专款':'郡库（可依法请拨上级）'):null};
}
const unlockedBuildingStats={
 imperial_camp:[3,5,7],imperial_armory:[2,4,6],province_armory:[2,4,6],county_camp:[1,2,3],county_armory:[2,4,6],
 province_water:[5,9,13],province_transport:[2,4,7],county_wall:[4,7,10]
};
function buildingAvailable(b,area){
 if(!b||typeof area!=='string')return false;
 const scope=area==='帝国'?'帝国':area.includes('/')?'郡':'州';
 return scope===b.scope&&(!b.areas||b.areas.includes(area));
}
function buildingValue(b,l){return Number.isInteger(l)&&l>=1&&l<=b.maxLevel?b.values[l-1]:0;}
function buildingExtra(b,key,l){
 if(!Number.isInteger(l)||l<1||l>b.maxLevel)return 0;
 const id=b.id,k=id.split('_').at(-1);
 if(k==='academy'&&key==='study')return l*3;
 if(k==='office'&&key==='payroll')return l*5;
 if(k==='office'&&key==='tax')return l*1.25;
 if(k==='granary'&&key==='storage')return Math.min(55,l*5);
 if(k==='granary'&&key==='relief')return b.scope==='帝国'?([0,5,10,20][l]??(20+7*(l-3))):b.scope==='州'?([0,1,2,4][l]??(4+1.5*(l-3))):0;
 if(id==='county_granary'&&key==='spoil')return Math.min(3,l);
 if(id==='imperial_works'&&key==='discount')return Math.min(30,[0,4,7,10][l]??10+2.5*(l-3));
 if(id==='province_market'&&key==='targets')return [0,3,5,8][l]??8+2*(l-3);
 if(id==='county_road'&&key==='market')return Math.min(15,[0,3,5,8][l]??8+1.5*(l-3));
 if(id==='specialty_canal'&&key==='tax')return Math.min(15,l*2);
 if(id==='specialty_dujiangyan'&&key==='storage')return l*3;
 if((id==='specialty_dujiangyan'||id==='specialty_zhengguo')&&key==='fertilityCap')return l*.07;
 return 0;
}
function buildingWonderValue(b,key,l){
 if(!b?.wonderPrimary||!Number.isInteger(l)||l<1||l>b.maxLevel)return 0;
 return key===b.wonderPrimary?buildingValue(b,l):Math.round((b.wonderExtras?.[key]||0)*l*10000)/10000;
}
function buildingWonderWeight(b,target,l){
 const rule=b?.benefitRules?.[target];return rule&&l>=rule.phase?rule.weight:0;
}
const WONDER_EFFECT_NAMES={yield:'土地肥力',fertilityCap:'肥力上限',storage:'仓容',tax:'钱粮税效',study:'年度研习概率',admin:'行政效率',defense:'守军驻防战力',drill:'强化操练'};
function buildingRoadLimit(b,l){return b?.id==='county_road'?1:b?.id==='imperial_road'&&l>=1?([0,3,5,8][l]??8+2*(l-3)):0;}
function buildingEffectText(b,l,scale=1){
 if(!b||!l)return '尚未营造，暂无收益。';
 if(!b.enabled)return '未开放：'+b.legacyEffect+'（当前不计入结算）';
 const id=b.id,k=id.split('_').at(-1),n=Math.round(buildingValue(b,l)*scale*100)/100,x=key=>Math.round(buildingExtra(b,key,l)*scale*100)/100;
 const reach=b.scope==='帝国'?'全国':b.scope==='州'?'全州':'本郡';
 const pct=v=>v.toLocaleString('zh-CN',{maximumFractionDigits:2});
 if(b.wonderPrimary){
  const keys=[b.wonderPrimary,...Object.keys(b.wonderExtras||{})];
  const text=keys.map(key=>WONDER_EFFECT_NAMES[key]+' +'+pct(buildingWonderValue(b,key,l)*scale)+(['yield','storage','defense'].includes(key)?'%':key==='fertilityCap'?'':'点')).join('；');
  const tip=keys.includes('study')?'；特质习得概率另增年度研习增量的一半（两项概率均有上限）':'';
  return '工程本址标准：'+text+tip+'；其余受益郡按分期和权度折算，同政权且工程运转时有效。';
 }
 if(k==='academy')return reach+'行政效率 +'+pct(n)+'点；年研习成功率 +'+pct(x('study'))+'点，特质习得概率 +'+pct(x('study')/2)+'点（概率有上限）';
 if(k==='office')return reach+'行政效率 +'+pct(n)+'点、钱粮税效 +'+pct(x('tax'))+'点；本级各公廨行政员额俸粮开支 +'+pct(x('payroll'))+'%';
 if(k==='seeds')return reach+'肥力 +'+pct(n)+'%（一般肥力上限1.65，地域水利奇观可提高）';
 if(k==='register')return reach+'钱粮税效 +'+pct(n)+'个百分点（上限100%）';
 if(k==='instructors'||k==='drill'||k==='armory'||k==='camp')return (k==='instructors'?reach:'本级所属军队')+'强化操练基础 +'+pct(id==='province_camp'?n/1000:n)+'点；不增加兵额、战争经验';
 if(k==='granary')return '本级扩容 +'+pct(n)+'万石；'+reach+'仓容 +'+pct(x('storage'))+'%'+(b.scope!=='郡'?'；年调粮额度 +'+pct(x('relief'))+'万石':'；本郡仓损 −'+pct(x('spoil'))+'点');
 if(k==='transport')return '本级官仓年调粮额度 +'+pct(n)+'万石';
 if(k==='works')return '本级同时营造 +'+Math.floor(n)+'项'+(b.scope==='帝国'?'；工部出资新工程造价 −'+pct(x('discount'))+'%':'');
 if(k==='road')return '既有道路通行成本 −'+pct(n)+'%'+(id==='imperial_road'?'；至多连续 '+buildingRoadLimit(b,l)+' 段':'；商路畅通时钱税效率 +'+pct(x('market'))+'点');
 if(k==='market')return id==='province_market'?'连通并设官市的至多 '+buildingExtra(b,'targets',l)+' 郡钱税效率 +'+pct(n)+'点（与本郡商业收益合计上限15点）':'商路畅通时钱税效率基础 +'+pct(n)+'点（实际合计上限15点）';
 if(k==='farm'&&b.scope==='郡')return '本郡已垦面积基准 +'+pct(n)+'%，受行政效率、人口及地理上限约束';
 if(k==='farm'||k==='tuntian')return '守军休整时至多 '+Math.floor(n).toLocaleString('zh-CN')+' 名实兵在本地未垦地屯田，每兵至多6亩';
 if(k==='water')return (b.scope==='州'?'辖内可灌溉郡':'本郡')+'有效肥力 +'+pct(n)+'%'+(b.scope==='郡'?'（受行政效率及当地肥力上限约束）':'（一般肥力上限1.65，地域水利奇观可提高）');
 if(k==='wall')return '本郡驻防守军战力 +'+pct(n)+'%（非行军野战）';
 if(k==='workshop'){const per=b.scope==='帝国'?200:b.scope==='州'?150:100,cap=Math.min(1000,Math.floor(l*scale*per)),slots=cap?Math.max(1,Math.floor((1+Math.floor((l-1)/2))*scale)):0;return '工坊 '+l+'级；同时打造 '+slots+' 项；单批军器产能 '+cap+' 件。按等级解锁兵械、护甲、坐骑与文物，实际付费、按季交付，不模拟真实工艺。';}
 if(id==='specialty_greatwall')return '朝廷辖雍、凉、并、幽四州及其郡驻防守军战力 +'+pct(n)+'%（非行军野战）';
 if(id==='specialty_canal')return '中央调粮额度 +'+pct(n)+'万石；沿线兖、冀、徐、扬、豫州属郡钱粮税效 +'+pct(x('tax'))+'点（上限100%）';
 return b.legacyEffect||b.description;
}
function buildingCost(b,l){if(!b||!Number.isInteger(l)||l<0||l>b.maxLevel)return 0;return Math.round(b.base*([0,1,1.6,2.4][l]??(2.4*Math.pow(1.27,l-3))));}
function buildingUpkeep(b,l){if(!b||!Number.isInteger(l)||l<0||l>b.maxLevel)return 0;return Math.round(b.base*([0,.06,.10,.16][l]??(.16*Math.pow(1.19,l-3))));}
function buildingYears(b,l){return b.special?Math.min(6,2+Math.floor((l-1)/2)):Math.min(4,l);}

const BUILDINGS=[
 ['imperial_academy','帝国','民政','太学',10,[2, 4, 6],'全国行政效率 +2/4/6点',true,'','admin'],
 ['imperial_seeds','帝国','基础','司农试田',12,[4, 8, 12],'全国耕地肥力 +4/8/12%，作用于辖郡，肥力上限 1.65',true,'','yield'],
 ['imperial_register','帝国','民政','度支院',9,[2, 4, 6],'全国钱粮征收效率 +2/4/6点，辖郡税收效率上限 100%',true,'','tax'],
 ['imperial_instructors','帝国','军事','武学馆',9,[1, 2, 3],'全国强化操练基础增量 +1/2/3点，受实领与行政效率影响',true,'','drill'],
 ['province_academy','州','民政','州学',3,[2, 4, 6],'全州行政效率 +2/4/6点',true,'','admin'],
 ['province_seeds','州','基础','劝农署',4,[4, 8, 12],'全州耕地肥力 +4/8/12%，作用于辖郡，肥力上限 1.65',true,'','yield'],
 ['province_register','州','民政','计簿曹',3,[2, 4, 6],'全州钱粮征收效率 +2/4/6点，辖郡税收效率上限 100%',true,'','tax'],
 ['province_instructors','州','军事','教阅司',3,[1, 2, 3],'全州强化操练基础增量 +1/2/3点，受实领与行政效率影响',true,'','drill'],
 ['county_academy','郡','民政','郡学',0.9,[2, 4, 6],'本郡行政效率 +2/4/6点',true,'','admin'],
 ['county_seeds','郡','基础','良种圃',1.5,[4, 8, 12],'本郡耕地肥力 +4/8/12%，作用于辖郡，肥力上限 1.65',true,'','yield'],
 ['county_register','郡','民政','户籍所',1,[2, 4, 6],'本郡钱粮征收效率 +2/4/6点，辖郡税收效率上限 100%',true,'','tax'],
 ['county_instructors','郡','军事','乡兵教场',1.2,[1, 2, 3],'本郡强化操练基础增量 +1/2/3点，受实领与行政效率影响',true,'','drill'],
 ['imperial_granary','帝国','民政','长安太仓',18,[50,100,180],'国粮容量 +50/100/180 万石，全国仓容 +5/10/15%；救济年额度 5/10/20 万石',true],
 ['imperial_transport','帝国','民政','均输大仓',12,[8,16,28],'全国调拨年容量 +8/16/28 万石',true],
 ['imperial_workshop','帝国','军事','军器监',12,[1,2,3],'军器与个人名物打造',true],
 ['imperial_works','帝国','民政','上林尚方',14,[2,3,5],'中央工程槽位 +2/3/5；新批工部工程造价 −4/7/10%',true],
 ['imperial_camp','帝国','军事','北军大营',20,[5000,10000,16000],'中央军训练容量 +5,000/10,000/16,000；战备 +3/5/7点',false,'待中央军编制'],
 ['imperial_armory','帝国','军事','京师武库',16,[4000,8000,14000],'中央军整备上限 4/8/14千人；战备 +2/4/6点',false,'待中央军编制'],
 ['imperial_horses','帝国','军事','太仆牧苑',12,[300,600,1000],'年增马300/600/1,000匹；年耗粮0.8/1.6/2.6万石',false,'待军马库存'],
 ['imperial_road','帝国','基础','京畿驰道',10,[12,20,28],'连续3/5/8段官道通行成本 −12/20/28%',true],
 ['imperial_post','帝国','基础','京师置传',8,[4,8,12],'中央每年额外受理4/8/12件紧急奏报',false,'待奏报容量'],
 ['province_granary','州','民政','常平大仓',5,[15,30,50],'州仓容量 +15/30/50 万石，全州仓容 +5/10/15%；年救济额度1/2/4万石',true],
 ['province_market','州','民政','均输大市',6,[5,9,12],'相通且有大廛的3/5/8郡钱税征收效率 +5/9/12个百分点',true],
 ['province_workshop','州','军事','州兵作坊',4,[1,2,3],'军器与个人名物打造',true],
 ['province_works','州','民政','州工官苑',4,[1,2,3],'州级同时营造 +1/2/3 项',true],
 ['province_camp','州','军事','中军大营',7,[2000,4000,6000],'州军训练容量 +2/4/6千人；操练度加成，受行政效率和领饷率限制',true],
 ['province_armory','州','军事','州武库',5,[2000,4000,7000],'州军整备上限2/4/7千人；战备 +2/4/6点',false,'待独立装备库存'],
 ['province_farm','州','军事','军屯苑',3,[500,1000,1800],'最多投入500/1,000/1,800名州兵，使用实际未垦地，每兵最多6亩',true],
 ['province_water','州','基础','都水大陂',5,[15,25,35],'指定2/4/6个可灌溉郡灾害损失 −15/25/35%',false,'待灾害系统'],
 ['province_transport','州','基础','州转输漕仓',4,[2,4,7],'年转运容量+2/4/7万石；损耗率 −1/2/3个百分点',false,'待细化运损'],
 ['county_farm','郡','民政','广田苑',1.8,[6,12,18],'已垦地 +6/12/18%；不得超过地理/人口上限',true],
 ['county_market','郡','民政','诸市大廛',1.4,[12,22,30],'改善钱税征收效率，最高共增加15个百分点；道路阻断时停效',true],
 ['county_workshop','郡','军事','郡百工坊',1.3,[1,2,3],'工坊营造与军器打造',true],
 ['county_granary','郡','民政','郡廪仓',.9,[3,6,10],'储粮容量 +3/6/10万石，本郡仓容 +5/10/15%；自然粮损 −1/2/3个百分点',true],
 ['county_water','郡','基础','官渠陂堰',2,[8,14,20],'有效土地肥力 +8/14/20%；灾害损失 −10/20/30%（待灾害模块）',true],
 ['county_road','郡','基础','郡官道',1.3,[10,18,25],'关联路段成本 −10/18/25%；改善钱税征收效率 +3/5/8个百分点',true],
 ['county_post','郡','基础','邮亭传舍',.7,[1,2,3],'增加1/2/3件紧急奏报容量',false,'待奏报容量'],
 ['county_ferry','郡','基础','津渡亭舍',1.5,[1,2,3.5],'指定现有渡口年运量 +1/2/3.5万石',false,'待渡口运量'],
 ['county_camp','郡','军事','都尉营垒',1.6,[300,600,1200],'训练容纳 +300/600/1,200 人；不增兵',false,'待独立训练设施'],
 ['county_drill','郡','军事','都试校场',1,[3,5,7],'操练及容量覆盖内操练度加成，受行政效率和领饷率限制',true],
 ['county_armory','郡','军事','郡守备武库',1.2,[300,600,1000],'整备300/600/1,000人；战备 +2/4/6点',false,'待独立装备库存'],
 ['county_tuntian','郡','军事','兵屯田营',1.2,[200,400,800],'分派200/400/800名实兵屯田，年每人产9/10/11石',false,'待郡兵屯田分配'],
 ['county_wall','郡','军事','郡城垣',2.4,[4,7,10],'守备整备 +4/7/10点，损耗率 −2/4/6pp',false,'待守备细化']
].map(([id,scope,category,name,c,values,effect,enabled,locked,buff])=>defineBuilding({id,scope,category,name:BUILDING_NAMES[id]||name,c,values:unlockedBuildingStats[id]||values,effect,enabled:enabled||!!unlockedBuildingStats[id],locked:unlockedBuildingStats[id]?'':locked,buff,maxLevel:BUILDING_EXTENT[id]}));
for(const [prefix,scope,name,c] of [['imperial','帝国','百官台省',13],['province','州','州府公廨',5],['county','郡','郡府公廨',2]])BUILDINGS.push(defineBuilding({id:prefix+'_office',scope,category:'民政',name,c,values:[1.5,3,4.5],enabled:true,buff:'admin',maxLevel:12}));
/* Regional names draw on real sites across several dynasties. Exact engineering phases,
 * financial yields and the fictional commandery map boundaries are game abstractions. */
function regionalWonder(id,site,name,category,c,maxLevel,icon,primary,values,extras,neighbors,description){
 const rules={[site]:{phase:1,weight:1}},labels=[];
 const areaName=key=>typeof LITE_DATA!=='undefined'?LITE_DATA.commanderies[key]?.name||key:key;
 labels.push(areaName(site)+'（首期·100%）');
 for(const [key,phase,weight] of neighbors){rules[key]={phase,weight};labels.push(areaName(key)+'（'+phase+'期·'+Math.round(weight*100)+'%）');}
 return defineBuilding({id:'specialty_'+id,scope:'郡',category,name,c,values,maxLevel,icon:icon||id,areas:[site],region:site.split('/')[0]+'·'+areaName(site),description,
  special:true,enabled:true,wonderPrimary:primary,wonderExtras:extras,benefitRules:rules,benefitLabel:labels.join('、')});
}
for(const row of [
 ['dujiangyan','益州/1','都江堰','基础',14,8,'dujiangyan','yield',[18,30,42],{storage:3,fertilityCap:.07},[['益州/2',1,.5],['益州/3',3,.35],['益州/6',5,.3],['益州/9',6,.25]],'分水治岷，沃野千里。以鱼嘴、飞沙堰、宝瓶口为历史原型，依岷、沱、涪流域设计架空的分期延伸灌区；非指秦代即覆盖后世全部灌区。'],
 ['zhengguo','直隶/4','郑国渠','基础',13,8,'zhengzhou','yield',[20,32,44],{fertilityCap:.07},[['直隶/7',3,.4],['直隶/2',5,.3]],'引泾注洛，溉泽关中。以秦郑国渠为原型，分期缮治渠系、扩大灌区。'],
 ['hengqu','直隶/3','横渠讲院','民政',5.5,7,null,'study',[4,7,10],{admin:.8},[['直隶/6',3,.4]],'名贤张载于横渠讲学。以宋代关学书院为原型，增拓藏书、讲席和生员舍。'],
 ['songyang','豫州/1','嵩阳书院','民政',7,8,null,'study',[5,9,13],{admin:.85},[['豫州/8',3,.45],['豫州/12',4,.3]],'嵩山讲学之地；游戏将周边学术影响折算为颍川及邻近州县的教育成效。'],
 ['honggou','豫州/3','鸿沟','基础',11,8,null,'tax',[4,7,10],{storage:2.5,yield:2.7,fertilityCap:.025},[['豫州/4',2,.55],['豫州/7',4,.3]],'古鸿沟沟通中原水系；架空分期疏浚颍汝与淮上漕路，改善粮仓、征解和沿岸水利。'],
 ['daimiao','兖州/5','岱庙','民政',6,7,null,'study',[4,7,10],{admin:1},[['兖州/10',3,.45]],'泰山封禅礼制所系，增葺典籍、礼乐讲席与文教设施。'],
 ['dingtao','兖州/12','定陶商埠','民政',6.5,7,null,'tax',[5,8,11],{storage:2.5},[['兖州/3',3,.45],['兖州/11',4,.3]],'定陶自古为商贸都会；以市廛、粮行和漕仓风貌设计，抽象为真实钱粮征解和储藏收益。'],
 ['maijishan','雍州/1','麦积山石窟','民政',6.5,7,null,'study',[4,7,10],{admin:.8},[['雍州/2',3,.35]],'陇右石窟群汇聚手艺与典籍；分期修治题刻、文书收藏与研习场所。'],
 ['xiaoguan','雍州/9','萧关','军事',7,7,null,'defense',[8,13,18],{drill:1},[['雍州/3',3,.45],['雍州/4',4,.3]],'陇北古关隘，以戍守及关塞文化为原型，提升游戏内守军驻防指数。'],
 ['mogao','凉州/4','莫高窟','民政',7,8,null,'study',[4,7,10],{admin:.85},[['凉州/3',4,.35]],'敦煌藏经与壁画传承；模拟文书、工艺与学术交流带给当地士人的研习机会。'],
 ['heihe','凉州/2','黑河渠','基础',8.5,8,null,'yield',[16,28,40],{fertilityCap:.06,storage:1.5},[['凉州/7',4,.25]],'河西走廊汉代以来引黑河灌田，以张掖灌区为核心，分期改善绿洲农田。'],
 ['santai','冀州/1','邺城三台','民政',8,8,null,'admin',[2,4,6],{study:3},[['冀州/10',3,.4],['冀州/8',5,.25]],'邺城铜雀、金虎、冰井三台及文人荟萃之历史风貌，作为架空的区域文政中心。'],
 ['jingxing','冀州/14','井陉古道','军事',6.5,7,null,'defense',[7,12,17],{tax:1},[['冀州/3',3,.45]],'太行古陉与关城；以通道沿线储运及驻守为灵感，改善游戏内守军和钱粮征收。'],
 ['jixia','青州/1','稷下学宫','民政',9,8,null,'study',[6,10,14],{admin:1},[['青州/2',2,.5],['青州/6',4,.35]],'战国齐都临淄稷下学术重镇；分期延聘诸子、增设典籍与讲席。'],
 ['langya','青州/10','琅琊台','民政',5.5,7,null,'study',[4,7,10],{admin:.8},[['青州/9',3,.35]],'秦汉海滨巡狩与刻石遗址，借学术、礼制和地方文献建设改善区域研习。'],
 ['ximata','徐州/1','戏马台','军事',5.5,7,null,'drill',[3,5,7],{defense:1.5},[['徐州/6',4,.3]],'彭城戏马台的古代校阅意象；不模拟具体战争，仅提升游戏内操练及驻防指标。'],
 ['hangou','徐州/4','邗沟','基础',8.5,8,null,'tax',[4,7,10],{storage:2.5,yield:2.2,fertilityCap:.02},[['徐州/7',2,.5],['徐州/8',4,.3]],'广陵至淮水的古运河段；与中央贯通全国的南北大运河是不同建设范围。'],
 ['yanmen','并州/3','雁门关','军事',8.5,8,null,'defense',[8,13,18],{drill:1},[['并州/6',3,.35]],'雁门古关文化与戍城遗址，模拟地方驻防建设及操练条件改善。'],
 ['jinci','并州/1','晋祠水利','基础',7.5,8,null,'yield',[15,25,35],{fertilityCap:.06,storage:1.5},[['并州/4',4,.3]],'晋水与祠泉灌溉历史，分期疏泉通渠、整理粮仓。'],
 ['juyong','幽州/3','居庸关','军事',8,8,null,'defense',[8,13,18],{drill:1},[['幽州/1',3,.4]],'燕山关城遗址，以地方军务、驻防抽象增益表现。'],
 ['xiangping','幽州/7','襄平古城','军事',7,7,null,'defense',[7,12,17],{tax:1.2,storage:1},[['幽州/8',3,.4]],'辽东襄平旧城，分期修整地方城郭与仓廪。'],
 ['longzhong','荆州/8','古隆中','民政',5.5,7,null,'study',[5,8,11],{admin:.8},[['荆州/1',4,.3]],'诸葛亮躬耕与著述的文化意象；以士人研习和田籍治学交流呈现。'],
 ['jinancheng','荆州/2','纪南城','军事',8,7,null,'defense',[7,12,17],{storage:2},[['荆州/12',3,.35]],'楚故都江陵纪南城遗址，分期修葺并营建地方仓储，模拟驻防与粮储。'],
 ['jianhu','扬州/2','鉴湖','基础',9,8,null,'yield',[16,28,40],{fertilityCap:.065,storage:2},[['扬州/13',4,.3]],'东汉会稽鉴湖蓄水灌田工程的历史原型，分期整治湖渠与附近农田。'],
 ['shaopi','扬州/4','芍陂','基础',9,8,null,'yield',[16,27,39],{fertilityCap:.065,storage:2},[['扬州/5',4,.35]],'淮南寿春的古灌溉工程，又称安丰塘；以架空郡界折算受益范围。'],
 ['jianmen','益州/6','剑门关','军事',8.5,8,null,'defense',[8,13,18],{drill:1},[['益州/5',3,.35],['益州/7',5,.3]],'蜀道剑阁关隘历史风貌；以梓潼及相邻区域驻军游戏指标体现。']
])BUILDINGS.push(regionalWonder(...row));
for(const row of [
 {id:'specialty_greatwall',scope:'帝国',category:'军事',name:'万里长城',c:65,values:[6,11,15],maxLevel:10,icon:'greatwall',region:'雍、凉、并、幽边塞',benefitLabel:'朝廷辖雍、凉、并、幽各州及所属守军',description:'沿北疆修整关塞、城垣和烽燧。按帝国层级建设、国库专款，不从州郡财政另行征收。收益只传至朝廷实际控制的北部驻守军。'},
 {id:'specialty_canal',scope:'帝国',category:'基础',name:'南北大运河',c:70,values:[22,40,65],maxLevel:10,icon:'grandcanal',region:'兖、冀、徐、扬、豫漕路',benefitLabel:'朝廷辖兖、冀、徐、扬、豫所属郡与中央调粮',description:'沟通南北漕路，以各地历史运河为灵感，分期营建。国库专款，不摊派州郡费用。为跨时代架空帝国设施，不复刻单一朝代。'}
])BUILDINGS.push(defineBuilding({...row,special:true,enabled:true}));
for(const b of BUILDINGS)b.effect=buildingEffectText(b,1);
const BUILDING_BY=Object.fromEntries(BUILDINGS.map(b=>[b.id,b]));
if(typeof module!=='undefined')module.exports={BUILDINGS,BUILDING_BY,buildingAvailable,buildingCost,buildingUpkeep,buildingYears,buildingValue,buildingExtra,buildingWonderValue,buildingWonderWeight,buildingRoadLimit,buildingEffectText};