/* V0.2 Han-inspired scenario design. All costs are integer guan; locked projects disclose their future effects. */
const BUILDINGS=[
 ['imperial_granary','帝国','民政','长安太仓',18,[20,40,70],'国粮容量 +20/40/70 万石；救济年额度 5/10/20 万石',true],
 ['imperial_transport','帝国','民政','均输大仓',12,[8,16,28],'全国调拨年容量 +8/16/28 万石',true],
 ['imperial_works','帝国','民政','上林尚方',14,[2,3,5],'中央工程槽位 +2/3/5；新批工部工程造价 −4/7/10%',true],
 ['imperial_camp','帝国','军事','北军大营',20,[5000,10000,16000],'中央军训练容量 +5,000/10,000/16,000；战备 +3/5/7点',false,'待中央军编制'],
 ['imperial_armory','帝国','军事','京师武库',16,[4000,8000,14000],'中央军整备上限 4/8/14千人；战备 +2/4/6点',false,'待中央军编制'],
 ['imperial_horses','帝国','军事','太仆牧苑',12,[300,600,1000],'年增马300/600/1,000匹；年耗粮0.8/1.6/2.6万石',false,'待军马库存'],
 ['imperial_road','帝国','基础','京畿驰道',10,[12,20,28],'连续3/5/8段官道通行成本 −12/20/28%',true],
 ['imperial_post','帝国','基础','京师置传',8,[4,8,12],'中央每年额外受理4/8/12件紧急奏报',false,'待奏报容量'],
 ['province_granary','州','民政','常平大仓',5,[6,12,20],'州仓容量 +6/12/20 万石；年救济额度1/2/4万石',true],
 ['province_market','州','民政','均输大市',6,[5,9,12],'相通且有大廛的3/5/8郡市税基 +5/9/12%',true],
 ['province_works','州','民政','州工官苑',4,[1,2,3],'州级同时营造 +1/2/3 项',true],
 ['province_camp','州','军事','中军大营',7,[2000,4000,6000],'州军训练容量 +2/4/6千人；战备 +3/5/7点/年',true],
 ['province_armory','州','军事','州武库',5,[2000,4000,7000],'州军整备上限2/4/7千人；战备 +2/4/6点',false,'待独立装备库存'],
 ['province_farm','州','军事','军屯苑',3,[500,1000,1800],'投入500/1,000/1,800名州兵屯田，每兵年产9/10/11石',true],
 ['province_water','州','基础','都水大陂',5,[15,25,35],'指定2/4/6个可灌溉郡灾害损失 −15/25/35%',false,'待灾害系统'],
 ['province_transport','州','基础','州转输漕仓',4,[2,4,7],'年转运容量+2/4/7万石；损耗率 −1/2/3个百分点',false,'待细化运损'],
 ['county_farm','郡','民政','广田苑',1.8,[6,12,18],'农赋钱粮税基 +6/12/18%；须有可垦农地',true],
 ['county_market','郡','民政','诸市大廛',1.4,[12,22,30],'市税基 +12/22/30%；道路阻断时停效',true],
 ['county_workshop','郡','民政','百工院',1.3,[18,32,45],'工税基 +18/32/45%；须匹配地方资源',false,'待工商业细分'],
 ['county_granary','郡','民政','郡廪仓',.9,[1,2,3.5],'储粮容量 +1/2/3.5万石；自然粮损 −1/2/3个百分点',true],
 ['county_water','郡','基础','官渠陂堰',2,[8,14,20],'农赋钱粮基 +8/14/20%；灾害损失 −10/20/30%（待灾害模块）',true],
 ['county_road','郡','基础','郡官道',1.3,[10,18,25],'关联路段成本 −10/18/25%；市税基 +3/5/8%',true],
 ['county_post','郡','基础','邮亭传舍',.7,[1,2,3],'增加1/2/3件紧急奏报容量',false,'待奏报容量'],
 ['county_ferry','郡','基础','津渡亭舍',1.5,[1,2,3.5],'指定现有渡口年运量 +1/2/3.5万石',false,'待渡口运量'],
 ['county_camp','郡','军事','都尉营垒',1.6,[300,600,1200],'训练容纳 +300/600/1,200 人；不增兵',false,'待独立训练设施'],
 ['county_drill','郡','军事','都试校场',1,[3,5,7],'操练及容量覆盖内战备 +3/5/7点/年',true],
 ['county_armory','郡','军事','郡守备武库',1.2,[300,600,1000],'整备300/600/1,000人；战备 +2/4/6点',false,'待独立装备库存'],
 ['county_tuntian','郡','军事','兵屯田营',1.2,[200,400,800],'分派200/400/800名实兵屯田，年每人产9/10/11石',false,'待郡兵屯田分配'],
 ['county_wall','郡','军事','郡城垣',2.4,[4,7,10],'守备整备 +4/7/10点，损耗率 −2/4/6pp',false,'待守备细化']
].map(([id,scope,category,name,c,values,effect,enabled,locked])=>({id,scope,category,name,base:Math.round(c*10000),values,effect,enabled,locked:locked||''}));
const BUILDING_BY=Object.fromEntries(BUILDINGS.map(b=>[b.id,b]));
function buildingCost(b,level){return Math.round(b.base*[0,1,1.6,2.4][level]);}
function buildingUpkeep(b,level){return Math.round(b.base*[0,.06,.10,.16][level]);}
if(typeof module!=='undefined')module.exports={BUILDINGS,BUILDING_BY,buildingCost,buildingUpkeep};
