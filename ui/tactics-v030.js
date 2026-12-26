/* V0.30 original fictional encounter cards and general progression.
 * Game statistics only. No real-world military instructions or simulation model.
 * Does not own treasury, approval, unit state, or progression authority.
 */
(function(root){
'use strict';
const B=root.BATTLE_V029||(typeof require==='function'?require('./battle-v029.js').BATTLE_V029:null);
const P=root.PEOPLE_V04||(typeof require==='function'?require('./people-v04.js'):null);
const historical=root.HISTORICAL_TRAITS_V020||(typeof require==='function'?require('./historical-traits-v020.js').HISTORICAL_TRAITS_V020:{});
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k),clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),finite=(n,d=0)=>Number.isFinite(n)?n:d,round=n=>Math.round(n*100)/100;
const clone=x=>JSON.parse(JSON.stringify(x)),fail=message=>({ok:false,message});
const LEVEL_XP=Object.freeze([0,45,100,165,240,325,420,525,640,765]);
const PHASES=Object.freeze(['preparation','passive','command','active','basic','followup']);
const phaseNames=Object.freeze({preparation:'整备',passive:'被动',command:'指挥',active:'主动',basic:'基本行动',followup:'追击'});
const STATUS=Object.freeze({power_up:{name:'昂扬',target:'self',field:'power',sign:1},power_down:{name:'迟钝',target:'enemy',field:'power',sign:-1},guard_up:{name:'持正',target:'self',field:'guard',sign:1},guard_down:{name:'松弛',target:'enemy',field:'guard',sign:-1},pace_up:{name:'振奋',target:'self',field:'pace',sign:1},pace_down:{name:'迟缓',target:'enemy',field:'pace',sign:-1},active_lock:{name:'暂歇',target:'enemy',field:'active',sign:-1},follow_lock:{name:'止续',target:'enemy',field:'followup',sign:-1}});
const conditions=Object.freeze({always:'无额外条件',high:'本方虚拟阵势至少65点',low:'本方虚拟阵势不超过55点',opponentHigh:'对方虚拟阵势至少70点',opponentLow:'对方虚拟阵势不超过55点',odd:'奇数轮',even:'偶数轮',early:'第1至3轮',late:'第4轮及以后',after2:'第2轮及以后',after3:'第3轮及以后',guardBroken:'对方无有效守势加成',ownGuard:'本方有有效守势加成'});
const militaryOffices=new Set(['兵部尚书','都督','都尉','关将','渡将','渡尉']);
function hash(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}h^=h>>>16;h=Math.imul(h,2246822507);h^=h>>>13;return(h>>>0)/4294967296;}
const pick=(text,n)=>Math.floor(hash(text)*n);
const eStatus=(key,v,d=2,growth=0,cap=v)=>({op:'status',key,target:STATUS[key].target,value:v,duration:d,...(growth?{growth,cap}: {})});
const ePressure=value=>({op:'pressure',target:'enemy',value});
const eRestore=value=>({op:'restore',target:'self',value});
const eCleanse=()=>({op:'cleanse',target:'self',value:1});
const styles=Object.freeze({
 offense:{name:'攻势',icon:'bold',suffix:['雄志','腾辉','扬旌','昭勇','奋仪','锐意','振声','曜威']},
 defense:{name:'守序',icon:'study:军事:fortification',suffix:['持节','安序','守仪','镇志','明守','肃章','凝心','定度']},
 support:{name:'军心',icon:'study:军事:logistics',suffix:['齐心','协志','共勉','和章','敦信','合仪','抚序','成志']},
 command:{name:'统筹',icon:'study:军事:command',suffix:['定纲','执衡','承令','明纪','齐章','序众','整仪','定声']},
 strategy:{name:'谋略',icon:'study:军事:strategy',suffix:['衡策','参度','藏锋','知机','明虑','静识','观衡','照微']},
 follow:{name:'余势',icon:'study:军事:campaign',suffix:['承势','续章','叠声','扬续','回响','振纪','接辉','乘意']}
});
/*
 * Original title/skill pairs for separately considered historical figures.
 * Each uses a named literary motif; mechanics describe abstract game counters.
 * Parameter order: id, name, title, historical motif, style, phase, trigger,
 * chance (%), first effect, optional second effect.
 */
const specific=[
 ['P0003','谢玄','北府同心','北府统军意象','support','command','always',100,eStatus('guard_up',7,3),eRestore(3)],
 ['P0005','张良','圯上玄章','佐汉谋臣与圯上受书传说意象','strategy','preparation','always',100,eStatus('pace_up',7,2),eStatus('power_up',4,3)],
 ['P0006','谢尚','镇泽清声','东晋镇守、军政意象','support','passive','always',100,eStatus('guard_up',5,4),eRestore(2)],
 ['P0007','陆抗','荆楚信约','吴晋边镇互信的史传主题','defense','command','always',100,eStatus('guard_up',9,3),eStatus('power_down',3,2)],
 ['P0008','顾承','吴庭持序','东吴武职与统军原型','command','preparation','always',100,eStatus('power_up',5,3),eStatus('guard_up',3,2)],
 ['P0024','张浚','淮甸经衡','南宋军政主持意象','command','active','early',64,eStatus('power_up',8,2),eRestore(2)],
 ['P0025','曾国藩','笃日成章','自省与军务训练的史传主题','defense','passive','always',100,eStatus('guard_up',3,8,2,11)],
 ['P0032','陈登','广陵安众','地方治理与守御意象','support','active','low',74,eRestore(5),eStatus('guard_up',5,2)],
 ['P0034','张轨','河西安纪','经营凉州与保境意象','defense','command','always',100,eStatus('guard_up',8,4)],
 ['P0042','郗鉴','江左调衡','东晋军政调和意象','support','active','after2',65,eCleanse(),eRestore(4)],
 ['P0048','颜真卿','鲁公坚节','直节与军政史传意象','defense','passive','always',100,eStatus('guard_up',11,2)],
 ['P0050','马援','伏波毅志','伏波将军事迹意象','offense','active','late',60,ePressure(6),eStatus('power_up',4,2)],
 ['P0055','刘仁轨','沧澜绥序','百济军政与安抚意象','support','command','always',100,eStatus('power_up',4,3),eStatus('guard_up',6,2)],
 ['P0057','温峤','江左协辰','东晋军政协调意象','support','active','even',72,eRestore(4),eStatus('pace_up',5,1)],
 ['P0063','王恭','北府明仪','东晋军政名录意象，不评价品性','command','preparation','always',100,eStatus('guard_up',4,3),eStatus('pace_up',4,2)],
 ['P0076','李大亮','陇右肃章','唐初统军镇守意象','defense','active','ownGuard',72,eStatus('guard_up',8,2),ePressure(3)],
 ['P0079','辛弃疾','挑灯问志','词作意象与抗金志业','offense','active','late',67,ePressure(5),eStatus('power_up',6,1)],
 ['P0086','李纲','守阙清议','南宋守御及议政意象','defense','passive','always',100,eStatus('guard_up',10,3),eStatus('pace_down',2,1)],
 ['P0091','皇甫规','清纪明衡','史传军费与廉政论议意象','support','active','even',70,eCleanse(),eStatus('guard_up',5,2)],
 ['P0093','陈宫','东郡析微','谋议与幕僚史传主题','strategy','active','opponentHigh',61,eStatus('power_down',8,2),ePressure(3)],
 ['P0094','蒯良','襄楚观衡','荆州谋议意象','strategy','preparation','always',100,eStatus('pace_down',5,2),eStatus('power_up',3,2)],
 ['P0104','王朴','中州定衡','政务筹划与著述意象','strategy','command','always',100,eStatus('power_up',8,2),eStatus('pace_up',3,2)],
 ['P0162','田丰','直谏辨机','河北谋议直谏意象','strategy','active','after2',64,eStatus('active_lock',1,1),eStatus('power_down',4,2)],
 ['P0167','刘备','桃源聚志','演义结义与史传聚众意象','support','active','low',75,eRestore(7),eStatus('guard_up',4,1)],
 ['P0170','程昱','兖原静筹','曹魏谋议与胆略意象','strategy','active','opponentHigh',66,eStatus('guard_down',7,2),ePressure(3)],
 ['P0186','荀彧','计守三城','采用玩家提出的原创题名；取荀彧史传谋略、荐才及持重的游戏意象，不将此名称或效果当作历史原文','strategy','command','always',100,eStatus('guard_up',14,4),eStatus('active_lock',1,2)],
 ['P0190','法正','蜀策明微','蜀汉谋议史传意象','strategy','active','guardBroken',62,ePressure(5),eStatus('pace_down',4,2)],
 ['P0214','郭子仪','汾阳定心','汾阳王名号与军政协调意象','support','command','always',100,eStatus('guard_up',9,5),eStatus('power_up',7,4)],
 ['P0218','沮授','河北正声','河北军政及谏议意象','command','active','odd',65,eStatus('power_up',7,2),eStatus('pace_down',3,1)],
 ['P0226','段会宗','西陲和章','西域奉使与交流意象','support','active','after3',73,eRestore(5),eCleanse()],
 ['P0228','曹操','魏略持纲','史传治军与政务整顿意象','command','command','always',100,eStatus('power_up',5,8,1,10),eStatus('pace_up',4,2)],
 ['P0246','裴度','中兴平章','平淮西与军政意象','command','active','low',71,eStatus('guard_up',8,2),eRestore(3)],
 ['P0249','祖逖','闻鸡励志','闻鸡起舞文化典故与北伐志业','offense','passive','always',100,eStatus('power_up',4,8,1,9)],
 ['P0254','郭嘉','颍川析象','曹魏谋议意象','strategy','active','opponentLow',64,eStatus('active_lock',1,1),ePressure(5)],
 ['P0261','卫青','长平持旌','长平侯名号意象','command','command','always',100,eStatus('guard_up',5,2),eStatus('power_up',10,3)],
 ['P0262','许褚','虎士守信','虎痴与护卫史传意象','defense','active','low',78,eStatus('guard_up',12,1),eRestore(3)],
 ['P0263','夏侯惇','淳毅守常','耕战与勤事意象','defense','passive','always',100,eStatus('guard_up',7,5)],
 ['P0264','皇甫嵩','灵台定序','东汉统军名录意象','command','active','early',65,eStatus('power_up',9,2),ePressure(2)],
 ['P0265','班超','西域通衡','经营西域与邦交意象','support','active','after2',68,eRestore(3),eStatus('pace_up',8,2)],
 ['P0266','张郃','河朔察微','军势判断的史传主题','strategy','active','guardBroken',75,eStatus('guard_down',6,2),eStatus('power_up',4,1)],
 ['P0267','太史慈','东莱践诺','史传履约意象','follow','followup','even',65,ePressure(4),eStatus('power_up',3,2)],
 ['P0269','吕布','并州飞影','汉末勇武文学意象','offense','active','early',73,ePressure(11),eStatus('guard_down',4,1)],
 ['P0270','公孙瓒','白马昭仪','汉末武职文学意象','follow','followup','early',57,ePressure(4),eStatus('pace_up',4,2)],
 ['P0271','黄忠','定山老志','定军山史传与老将意象','follow','followup','late',65,ePressure(7)],
 ['P0272','吕蒙','吴下新识','史传研学与成长意象','strategy','passive','always',100,eStatus('power_up',2,8,2,10)],
 ['P0273','赵云','常山护旌','稳健勇武的史传演义主题','defense','command','always',100,eStatus('guard_up',16,3),eStatus('pace_up',4,3)],
 ['P0274','张仁愿','朔原明纪','名录西北武职原型，题名为游戏意象','defense','preparation','always',100,eStatus('guard_up',6,4),eStatus('power_down',2,2)],
 ['P0275','程知节','贞观勋声','唐初名录意象','offense','active','odd',59,ePressure(6),eStatus('pace_up',4,1)],
 ['P0277','王贲','通武定衡','通武侯名号意象','command','command','always',100,eStatus('power_up',9,2),eStatus('guard_up',5,2)],
 ['P0286','司马穰苴','穰苴守纪','名字与古代军政著述意象','defense','passive','always',100,eStatus('guard_up',9,4),eStatus('pace_up',2,1)],
 ['P0287','蒙恬','朔垣常仪','北疆守御史传主题','defense','command','always',100,eStatus('guard_up',12,3)],
 ['P0288','吴起','吴令肃纪','军纪与变法的史传主题','command','passive','always',100,eStatus('power_up',3,8,1,10),eStatus('guard_up',4,2)],
 ['P0292','孙膑','齐庭洞识','兵法著述文化意象','strategy','active','even',69,eStatus('active_lock',1,1),eStatus('guard_down',5,1)],
 ['P0295','田单','即墨同心','即墨史传意象；无现实战法描述','support','active','low',80,eRestore(6),eStatus('power_up',8,1)],
 ['P0296','孙武','吴廷玄衡','兵法著述文化意象','strategy','command','always',100,eStatus('power_up',6,5),eStatus('pace_down',5,3)],
 ['P0317','聂士成','士节肃章','名讳与晚清军务史传主题','command','passive','always',100,eStatus('guard_up',3,6,1,8),eStatus('power_up',3,2)],
 ['P0349','木华黎','木华凝众','名讳与蒙古早期军政史传主题','command','command','always',100,eStatus('power_up',7,4),eStatus('pace_up',4,3)],
 ['P0375','廉颇','赵庭负荆','负荆请罪文化典故','defense','active','ownGuard',76,eRestore(3),eStatus('guard_up',10,2)],
 ['P0392','陆逊','夷陵持衡','史传持重意象','strategy','active','late',66,eStatus('power_down',9,2),ePressure(4)],
 ['P0410','羊祜','襄水怀信','边镇互信史传主题','support','passive','always',100,eStatus('guard_up',6,6),eRestore(1)],
 ['P0415','狄青','涅面昭志','北宋名将文学形象','offense','active','after2',68,ePressure(6),eStatus('power_up',5,1)],
 ['P0428','许远','睢阳共志','睢阳守守御历史意象','defense','active','low',81,eStatus('guard_up',10,2)],
 ['P0430','张巡','睢阳孤忠','睢阳史传意象','defense','passive','always',100,eStatus('guard_up',8,8)],
 ['P0465','陶侃','运甓成志','运甓自励文化意象','command','passive','always',100,eStatus('pace_up',2,8,1,8),eRestore(2)],
 ['P0479','檀道济','九序持衡','南朝军务名录，题名为原创意象','strategy','active','odd',63,eStatus('power_down',7,1),eRestore(3)],
 ['P0485','高长恭','兰陵昭仪','兰陵王名号及文学意象','offense','active','early',70,ePressure(5),eStatus('power_up',7,1)],
 ['P0499','祝融','南庭焕影','三国演义人物形象；不作史实判断','offense','followup','high',64,ePressure(5),eStatus('pace_down',3,2)],
 ['P0509','张飞','燕颔震声','三国演义勇武文学意象','offense','active','opponentHigh',68,ePressure(7),eStatus('power_down',4,1)],
 ['P0517','霍去病','冠军昭曜','冠军侯名号意象','follow','followup','early',80,ePressure(8),eStatus('pace_up',9,2)],
 ['P0519','白起','武安持律','武安君名号与统军史传意象','offense','active','opponentLow',63,ePressure(8),eStatus('guard_down',4,1)],
 ['P0520','王翦','秦庭沉衡','史传持重意象','defense','command','always',100,eStatus('guard_up',10,5),eStatus('power_up',2,3)],
 ['P0521','姜维','天水续志','天水名录与蜀汉晚期文学意象','follow','followup','late',70,ePressure(5),eStatus('power_up',5,1)],
 ['P0522','李牧','雁门凝志','赵国边防史传主题','defense','passive','always',100,eStatus('guard_up',4,8,2,12)],
 ['P0523','杨业','雁塞丹心','北宋边地名将史传意象','defense','active','low',77,eStatus('guard_up',11,2),eRestore(2)],
 ['P0525','甘宁','锦帆朗影','锦帆文学意象','follow','followup','odd',68,ePressure(5),eStatus('pace_up',5,1)],
 ['P0526','戚继光','戚门肃章','训练著述与军务严整意象','command','passive','always',100,eStatus('guard_up',4,8,1,10),eStatus('power_up',5,3)],
 ['P0529','鲁肃','江东同议','联盟议论与军政协调史传意象','support','command','always',100,eStatus('guard_up',6,4),eRestore(4)],
 ['P0530','虞允文','采石凝心','南宋军政协力史传意象','support','active','late',76,eRestore(6),eStatus('guard_up',5,1)],
 ['P0531','徐晃','长平整令','武职名录与整令游戏意象','command','active','even',67,eStatus('power_up',8,1),eStatus('guard_up',4,2)],
 ['P0532','关羽','义旌昭志','史传演义忠义勇武主题','offense','active','high',75,ePressure(9),eStatus('power_up',7,2)],
 ['P0533','韩世忠','中兴坚志','南宋名将史传意象','defense','active','after3',72,eStatus('guard_up',9,2),ePressure(3)],
 ['P0534','周瑜','江左弦歌','江东军政与音乐文化意象','strategy','active','after2',72,eStatus('guard_down',10,2),ePressure(6)],
 ['P0535','韩信','国士无双','《史记》萧何荐韩信的国士文化意象','command','command','always',100,eStatus('power_up',3,8,3,9),eStatus('pace_up',6,2)],
 ['P0540','岳飞','鹏羽严约','岳飞字鹏举与军纪史传意象','defense','passive','always',100,eStatus('guard_up',6,8,1,12),eStatus('power_up',4,2)]
];
const customBy=Object.fromEntries(specific.map(row=>[row[0],row]));
const signatureNames=new Set(['P0005','P0186','P0214','P0228','P0254','P0261','P0269','P0273','P0288','P0292','P0296','P0392','P0509','P0517','P0519','P0520','P0522','P0526','P0532','P0534','P0535','P0540']);
const tacticTiers=Object.freeze({signature:'名将/名臣专擅',personal:'人物专属',standard:'常备原局战法',study:'研习战法'});
const studyRows=[
 ['经纬初章','command','preparation',100,'always',[eStatus('power_up',3,3)]],
 ['秉鉴明仪','strategy','preparation',100,'always',[eStatus('pace_up',5,2)]],
 ['安节持常','defense','passive',100,'always',[eStatus('guard_up',5,3)]],
 ['承声聚志','support','command',100,'always',[eStatus('guard_up',3,2),eRestore(2)]],
 ['循衡布序','command','command',100,'always',[eStatus('power_up',5,2)]],
 ['昭气腾云','offense','active',58,'early',[ePressure(4)]],
 ['秩然明志','defense','active',66,'low',[eStatus('guard_up',6,2)]],
 ['同袍相励','support','active',67,'low',[eRestore(5)]],
 ['析微知机','strategy','active',59,'even',[eStatus('power_down',5,2)]],
 ['静察守真','strategy','active',52,'opponentHigh',[eStatus('follow_lock',1,1)]],
 ['明辨归序','support','active',65,'after2',[eCleanse()]],
 ['承辉余韵','follow','followup',55,'odd',[ePressure(3)]],
 ['续章振声','follow','followup',60,'late',[eStatus('pace_up',4,2),ePressure(2)]],
 ['清心凝意','defense','passive',100,'always',[eStatus('guard_up',2,8,1,7)]],
 ['问道观象','strategy','command',100,'always',[eStatus('pace_down',4,2)]],
 ['旌影余光','follow','followup',52,'opponentLow',[ePressure(4)]]
];
const studyIds=Object.freeze(studyRows.map((_,i)=>'study:v030:'+String(i+1).padStart(2,'0')));
function describe(phase,chance,condition,effects){
 const bits=effects.map(e=>e.op==='status'?((e.target==='self'?'本方':'对方')+'获得「'+STATUS[e.key].name+'」'+(STATUS[e.key].field==='active'?'：限制主动发动':STATUS[e.key].field==='followup'?'：限制追击发动':'：虚拟'+({power:'力度',guard:'守序',pace:'节奏'}[STATUS[e.key].field]||'状态')+(STATUS[e.key].sign>0?' +':' −')+e.value+'点')+'，持续'+e.duration+'轮'+(e.growth?'，后续每轮增长'+e.growth+'点、最多'+e.cap+'点':'')):e.op==='pressure'?'对方阵势减少'+e.value+'点':e.op==='restore'?'本方阵势恢复'+e.value+'点（不增兵）':'清除本方一项可解除的负面状态');
 return phaseNames[phase]+'阶段，'+conditions[condition]+'，'+chance+'%发动；'+bits.join('；')+'。同名状态不相加，取较强值；同值保留较长持续时间。均为架空游戏平衡点。';
}
function frozenSkill(data){data.effects=Object.freeze(data.effects.map(e=>Object.freeze({...e})));return Object.freeze({...data,icon:styles[data.style].icon,description:describe(data.phase,data.chance,data.condition,data.effects)});}
function militaryPerson(p,h){return !!p&&(p.id==='P0186'&&p.name==='荀彧'||p.kind==='武'||militaryOffices.has(p.office)||h?.traits?.some(t=>t.startsWith('study:军事:')));}
function historicalMatch(p,anchors){const h=anchors[p.id];return h?.name===p.name?h:null;}
function baseline(p){const h=P?.HISTORICAL?.[p.id];return h?.name===p.name?(h.stats||p.stats||{}):(p.stats||{});}
function styleFor(p,h,s){
 const t=h?.traits||[];
 if(t.some(x=>x.includes(':strategy')||x.includes(':recon')))return 'strategy';
 if(t.some(x=>x.includes(':fortification')||x.includes(':discipline')))return 'defense';
 if(t.some(x=>x.includes(':logistics')))return 'support';
 if(t.includes('bold')&&!t.includes('circumspect'))return 'offense';
 if(t.some(x=>x.includes(':command')||x.includes(':drill')))return 'command';
 if(t.some(x=>x.includes(':campaign')))return 'follow';
 const dims={offense:finite(s.军事,50)+.34*finite(s.野心,50),defense:finite(s.廉洁,50)+.34*finite(s.行政,50),support:finite(s.外交,50)+.34*finite(s.廉洁,50),command:.7*finite(s.军事,50)+.7*finite(s.行政,50),strategy:finite(s.悟性,50)+.25*finite(s.军事,50),follow:.75*finite(s.军事,50)+.52*finite(s.悟性,50)};
 return Object.keys(dims).sort((a,b)=>dims[b]-dims[a]||a.localeCompare(b,'en'))[0];
}
function genericEffects(p,s,style){
 const seed=p.id+'|'+p.name+'|'+style,v=(key,d=50)=>clamp(finite(s[key],d),0,100);
 const phaseIndex=pick(seed+'phase',3),intensity=round(1.7+(v('军事')*.72+v('悟性')*.28)/20+v('外交')/400+v('野心')/700),duration=1+Math.floor(v('廉洁')/42),chance=clamp(39+Math.round(v('悟性')*.24)+Math.round(v('军事')*.06)+pick(seed+'chance',7),42,78);
 const trigger=Object.keys(conditions).filter(k=>!['always','ownGuard'].includes(k))[pick(seed+'trigger',Object.keys(conditions).length-2)];
 if(style==='offense')return {phase:'active',chance,condition:trigger,effects:[ePressure(intensity),...(phaseIndex===0?[eStatus('power_up',2+Math.floor(v('野心')/25),duration)]:[])]};
 if(style==='defense')return phaseIndex===0?{phase:'passive',chance:100,condition:'always',effects:[eStatus('guard_up',intensity,duration+2)]}:{phase:'active',chance:chance+2,condition:phaseIndex===1?'low':'ownGuard',effects:[eStatus('guard_up',intensity,duration),...(phaseIndex===1?[eRestore(1+Math.floor(v('廉洁')/30))]:[])]};
 if(style==='support')return {phase:phaseIndex===0?'command':'active',chance:phaseIndex===0?100:chance+3,condition:phaseIndex===0?'always':phaseIndex===1?'low':'after2',effects:[eRestore(1+Math.floor(v('外交')/22)),eStatus('guard_up',Math.max(2,intensity-2),duration)]};
 if(style==='command')return {phase:phaseIndex===0?'preparation':'command',chance:100,condition:'always',effects:[eStatus('power_up',intensity,duration+1),...(phaseIndex===2?[eStatus('pace_up',1+Math.floor(v('行政')/26),2)]:[])]};
 if(style==='strategy')return {phase:'active',chance,condition:trigger,effects:[eStatus(phaseIndex===0?'power_down':phaseIndex===1?'guard_down':'pace_down',intensity,duration),...(v('悟性')>=80?[ePressure(2)]:[])]};
 return {phase:'followup',chance:chance-4,condition:trigger,effects:[ePressure(Math.max(2,intensity-1)),...(v('军事')>=80?[eStatus('pace_up',3,1)]:[])]};
}
/* V0.30 original game balance cycle, not a statement about real warfare. */
const classes=Object.freeze({
 infantry:Object.freeze({id:'infantry',name:'步兵',favoredAgainst:'cavalry',description:'游戏循环符号甲；含轻卒、甲士、长戟、盾卫和重步精锐。'}),
 ranged:Object.freeze({id:'ranged',name:'弓兵',favoredAgainst:'infantry',description:'游戏循环符号乙；含弓手和弩士。'}),
 cavalry:Object.freeze({id:'cavalry',name:'骑兵',favoredAgainst:'ranged',description:'游戏循环符号丙；含骑卒、车士和虎贲羽林。'})
});
const typeClasses=Object.freeze({militia:'infantry',armored:'infantry',spear:'infantry',shield:'infantry',bow:'ranged',crossbow:'ranged',cavalry:'cavalry',chariot:'cavalry',elite:'infantry',imperial:'cavalry'});
const classTypes=Object.freeze(Object.fromEntries(Object.entries(typeClasses).map(([id,group])=>[id,Object.freeze({id,group,tier:id==='militia'?1:['armored','spear','shield','bow','cavalry'].includes(id)?2:['crossbow','chariot','elite'].includes(id)?3:4,maintenance:B?.types?.[id]?.maintenance??0,requires:B?.types?.[id]?.requires||{}})])));
// Selected names draw on existing biographical / literary anchors, for an
// original game preference only; unspecified people use initial six attributes.
const preferredBy=Object.freeze({
 P0003:'infantry',P0005:'ranged',P0006:'infantry',P0007:'infantry',P0008:'infantry',P0024:'infantry',P0025:'infantry',P0032:'infantry',P0034:'infantry',
 P0042:'infantry',P0048:'infantry',P0050:'cavalry',P0055:'ranged',P0057:'infantry',P0063:'infantry',P0076:'infantry',P0079:'cavalry',P0086:'infantry',P0091:'infantry',P0093:'ranged',P0094:'ranged',P0104:'ranged',
 P0162:'ranged',P0167:'infantry',P0170:'ranged',P0186:'ranged',P0190:'ranged',P0214:'infantry',P0218:'ranged',P0226:'cavalry',P0228:'cavalry',P0246:'infantry',P0249:'infantry',P0254:'ranged',
 P0261:'cavalry',P0262:'infantry',P0263:'infantry',P0264:'infantry',P0265:'cavalry',P0266:'cavalry',P0267:'ranged',P0269:'cavalry',P0270:'cavalry',P0271:'ranged',P0272:'infantry',P0273:'cavalry',P0274:'infantry',P0275:'infantry',P0277:'infantry',
 P0317:'infantry',P0349:'cavalry',P0286:'infantry',P0287:'infantry',P0288:'infantry',P0292:'ranged',P0295:'infantry',P0296:'infantry',P0375:'infantry',P0392:'ranged',P0410:'infantry',P0415:'cavalry',P0428:'infantry',P0430:'infantry',P0465:'infantry',P0479:'infantry',P0485:'cavalry',P0499:'ranged',P0509:'infantry',
 P0517:'cavalry',P0519:'infantry',P0520:'infantry',P0521:'infantry',P0522:'infantry',P0523:'cavalry',P0525:'ranged',P0526:'infantry',P0529:'ranged',P0530:'ranged',P0531:'infantry',P0532:'infantry',P0533:'ranged',P0534:'ranged',P0535:'infantry',P0540:'cavalry'
});
function inferAptitude(p,h,s,manual){
 const v=(k)=>clamp(finite(s[k],50),0,100),raw={infantry:.44*v('廉洁')+.32*v('行政')+.24*v('军事'),ranged:.55*v('悟性')+.25*v('外交')+.20*v('军事'),cavalry:.6*v('军事')+.25*v('野心')+.15*v('悟性')};
 const hinted=manual?preferredBy[p.id]:null;
 const ordering=Object.keys(raw).sort((a,b)=>raw[b]-raw[a]||a.localeCompare(b,'en'));
 if(hinted){ordering.splice(ordering.indexOf(hinted),1);ordering.unshift(hinted);}
 const values={};
 ordering.forEach((key,i)=>{values[key]=Math.round([74,54,34][i]+.20*raw[key]);});
 const grade=n=>n>=90?'S':n>=74?'A':n>=54?'B':'C',ordered={infantry:values.infantry,ranged:values.ranged,cavalry:values.cavalry};
 return Object.freeze({preferred:ordering[0],values:Object.freeze(ordered),grades:Object.freeze(Object.fromEntries(Object.entries(ordered).map(([k,n])=>[k,grade(n)]))),basis:hinted?'参考本局史传/文学意象，适性数值为虚构游戏抽象，并非历史兵种技能证据。':'依据本局初始六维及军务原型推导，非史实适性鉴定。'});
}
function aptitudeFor(catalog,person){return mainFor(catalog,person)?.aptitude||null;}
function classSummary(composition={},catalog=null,person=null){
 if(!composition||typeof composition!=='object'||Array.isArray(composition))return fail('无效的游戏兵种编成');
 const counts={infantry:0,ranged:0,cavalry:0};
 for(const [id,n] of Object.entries(composition)){if(!own(typeClasses,id)||!Number.isSafeInteger(n)||n<0)return fail('未知进阶兵种或无效人数');counts[typeClasses[id]]+=n;}
 const total=Object.values(counts).reduce((a,b)=>a+b,0), shares=Object.fromEntries(Object.entries(counts).map(([k,n])=>[k,total?n/total:0])),aptitude=aptitudeFor(catalog,person);
 const mean=total?Object.keys(counts).reduce((z,k)=>z+shares[k]*(aptitude?.values?.[k]??60),0):60;
 return {ok:true,counts,total,shares,aptitude,mean:round(mean),factor:round(clamp(1+(mean-60)/250,.85,1.15))};
}
function classCounter(a,b){
 if(!a?.ok||!b?.ok)return 0;
 let n=0;for(const x of Object.keys(classes))for(const y of Object.keys(classes))n+=(classes[x].favoredAgainst===y?1:classes[y].favoredAgainst===x?-1:0)*(a.shares[x]||0)*(b.shares[y]||0);
 return round(clamp(n*.12,-.12,.12));
}
function buildCatalog(people=[],anchors=historical){
 const list=Array.isArray(people)?people:Object.entries(people||{}).map(([id,p])=>({id,...p}));
 const roster=list.filter(p=>p?.id&&p?.name&&militaryPerson(p,historicalMatch(p,anchors))).slice().sort((a,b)=>a.id.localeCompare(b.id,'en'));
 const mainByActor={},tactics={},used=new Set(specific.map(row=>row[2]));
 for(const p of roster){
  if(own(mainByActor,p.id))continue;const h=historicalMatch(p,anchors),s=baseline(p),manual=customBy[p.id]?.[1]===p.name?customBy[p.id]:null;
  let name,style,phase,chance,condition,effects,titleBasis;
  if(manual){[, ,name,titleBasis,style,phase,condition,chance,...effects]=manual;}
  else{
   style=styleFor(p,h,s);({phase,chance,condition,effects}=genericEffects(p,s,style));
   const suffix=styles[style].suffix,head=p.name.length>2?p.name[0]+p.name.at(-1):p.name;
   let offset=pick(p.id+'|title',suffix.length);
   for(let i=0;i<suffix.length;i++){const c=head+suffix[(offset+i)%suffix.length];if(!used.has(c)){name=c;break;}}
   if(!name)name=p.name+suffix[offset]+p.id.slice(-2);
   used.add(name);
   titleBasis='名讳取意、原局'+styles[style].name+'风格及六维：军事'+finite(s.军事,50)+'、行政'+finite(s.行政,50)+'、悟性'+finite(s.悟性,50)+'、廉洁'+finite(s.廉洁,50)+'、外交'+finite(s.外交,50)+'、野心'+finite(s.野心,50)+'，不是历史战法或实绩。';
  }
  const basis=p.identity==='演义人物'?'演义人物·架空玩法':h?.basis==='史传/演义事迹锚点'?'史传/演义意象·架空玩法':'原局军务名录和六维·架空推导';
  const entry=frozenSkill({id:'main:'+p.id,actor:p.id,person:p.name,name,style,phase,chance,condition,effects,curated:!!manual,tier:manual?(signatureNames.has(p.id)?'signature':'personal'):'standard',basis,titleBasis,aptitude:inferAptitude(p,h,s,manual),reference:h?.source||p.reference||'',anchor:h?.note||p.profile||'原局名录身份'});
  mainByActor[p.id]=entry;tactics[entry.id]=entry;
 }
 for(const [i,[name,style,phase,chance,condition,effects]] of studyRows.entries()){const id=studyIds[i];tactics[id]=frozenSkill({id,name,style,phase,chance,condition,effects,curated:false,tier:'study',basis:'原创研习战法',titleBasis:'架空官学与自修主题'});}
 return Object.freeze({mainByActor:Object.freeze(mainByActor),tactics:Object.freeze(tactics),studyIds,count:Object.keys(mainByActor).length});
}
function mainFor(catalog,person){const t=catalog?.mainByActor?.[person?.id];return t?.person===person?.name?t:null;}
function levelOf(xp){let lv=1;for(let i=0;i<LEVEL_XP.length;i++)if(xp>=LEVEL_XP[i])lv=i+1;return lv;}
function slotCount(level){return level>=10?3:level>=5?2:1;}
function makeProgression({catalog,people,lookupBattle,lookupStudy,seed='dynasty-v030'}={}){
 const by=Object.fromEntries((people||[]).map(p=>[p.id,p])),state=Object.create(null);
 const initial=()=>({xp:0,learned:[],battles:[],studies:[],history:[]});
 const rec=id=>state[id]||initial();
 function profile(id){const main=mainFor(catalog,by[id]);if(!main)return null;const r=rec(id),level=levelOf(r.xp);return {actor:id,xp:r.xp,level,unlockedSlots:slotCount(level),slots:[main.id,...r.learned],main:main.id,style:main.style,nextLevelXP:LEVEL_XP[level]??null};}
 function recordBattle(id,eventId){
  if(!profile(id)||typeof lookupBattle!=='function'||typeof eventId!=='string'||!eventId)return fail('须由权威游戏战报结算武将经验');
  const r=rec(id),b=lookupBattle(eventId);
  if(r.battles.includes(eventId))return fail('战报已记入经验');
  // Only the host ledger can supply a settled record, not a player action payload.
  if(!b||String(b.id)!==eventId||b.settled!==true||!['attacker','defender','draw'].includes(b.winner))return fail('未核验已结算游戏战报');
  const participates=x=>x?.commander===id&&Number.isSafeInteger(x?.before)&&x.before>0&&Number.isSafeInteger(x?.after)&&x.after>=0&&x.after<=x.before; const side=['attacker','defender'].find(k=>participates(b[k])||(Array.isArray(b[k]?.members)&&b[k].members.some(participates)));
  if(!side)return fail('战报未记录该人物实际参战');
  const gain=b.winner===side?32:b.winner==='draw'?25:18,old=r.xp;
  state[id]={...r,xp:Math.min(LEVEL_XP[9],old+gain),battles:[...r.battles,eventId],history:[...r.history,{kind:"battle",id:eventId}]};
  return {ok:true,gain:state[id].xp-old,profile:profile(id)};
 }
 function recordStudy(id,eventId){
  const p=profile(id);if(!p||typeof lookupStudy!=='function'||typeof eventId!=='string'||!eventId)return fail('须由真实研习事件学习战法');
  const r=rec(id),event=lookupStudy(eventId);
  if(r.studies.includes(eventId))return fail('同一研习事件不可重复抽取');
  if(!event||String(event.id)!==eventId||event.actor!==id||event.completed!==true||event.path!=='军事')return fail('未完成军务研习');
  const consumed={...r,studies:[...r.studies,eventId],history:[...r.history,{kind:'study',id:eventId}]};
  if(p.slots.length>=p.unlockedSlots){state[id]=consumed;return fail('研习已记入，但尚未解锁新的战法槽或已满');}
  const person=by[id],insight=clamp(finite(event.insight,finite(baseline(person).悟性,50)),0,100),school=clamp(finite(event.schoolLevel,0),0,12),chance=clamp(.28+.002*insight+.028*school,.30,.80);
  const next=consumed,roll=hash(seed+'|'+id+'|'+eventId+'|learn');let learned=null;
  if(roll<chance){const options=catalog.studyIds.filter(k=>!r.learned.includes(k)),weights=options.map(k=>catalog.tactics[k].style===p.style?3:1),sum=weights.reduce((a,b)=>a+b,0);
   let z=hash(seed+'|'+id+'|'+eventId+'|choice')*sum;for(let i=0;i<options.length;i++){z-=weights[i];if(z<0){learned=options[i];break;}}
   if(learned)next.learned=[...r.learned,learned];
  }
  state[id]=next;return {ok:true,learned,chance:round(chance*100),profile:profile(id)};
 }
 function load(data){
  if(!data||typeof data!=='object'||Array.isArray(data))return false;
  const replay=makeProgression({catalog,people,lookupBattle,lookupStudy,seed});
  for(const [id,r] of Object.entries(data)){
   if(!profile(id)||!r||!Number.isInteger(r.xp)||r.xp<0||r.xp>LEVEL_XP[9]||!Array.isArray(r.learned)||!Array.isArray(r.battles)||!Array.isArray(r.studies)||!Array.isArray(r.history))return false;
   // Replay only genuine host events in their saved causal order. The host also
   // supplies authoritative ticks, where available, to prevent retroactive rerolls.
   const seen=new Set();let priorTick=-1;
   for(const event of r.history){
    if(!event||!['battle','study'].includes(event.kind)||typeof event.id!=='string'||!event.id||seen.has(event.kind+'|'+event.id))return false;
    seen.add(event.kind+'|'+event.id);
    const original=event.kind==='battle'?lookupBattle?.(event.id):lookupStudy?.(event.id);
    if(!original)return false;
    if(Number.isInteger(original.tick)){if(original.tick<priorTick)return false;priorTick=original.tick;}
    const result=event.kind==='battle'?replay.recordBattle(id,event.id):replay.recordStudy(id,event.id);
    if(event.kind==='battle'&&!result.ok)return false;
   }
   const checked=replay.save()[id];
   if(!checked||JSON.stringify(checked)!==JSON.stringify({xp:r.xp,learned:r.learned,battles:r.battles,studies:r.studies,history:r.history}))return false;
  }
  const clean=replay.save();for(const k of Object.keys(state))delete state[k];Object.assign(state,clean);return true;
 }
 return Object.freeze({profile,recordBattle,recordStudy,save:()=>clone(state),load});
}
function legalSlots(catalog,person,profile){
 const main=mainFor(catalog,person);
 if(!main)return profile?.slots?.length?null:{level:1,skills:[]};
 const level=profile?.level??1,ids=profile?.slots??[main.id];
 if(!Number.isInteger(level)||level<1||level>10||!Array.isArray(ids)||ids[0]!==main.id||ids.length>slotCount(level)||new Set(ids).size!==ids.length||ids.slice(1).some(k=>!catalog.studyIds.includes(k)))return null;
 return {level,skills:ids.map(k=>catalog.tactics[k])};
}
/* Shared abstract GAME speed. Values are game points, not physical measurements. */
function speedSummary({commander,composition,unit,person}={}){
 const value=(key,zh,defaultValue)=>clamp(finite(commander?.[key],finite(commander?.[zh],finite(commander?.stats?.[zh],finite(person?.[key],finite(person?.stats?.[zh],defaultValue))))),0,100);
 const military=typeof commander==='number'?clamp(finite(commander,50),0,100):value('military','军事',finite(unit?.militaryQuality,50)),administration=value('administration','行政',50);
 const ability=round(military*.7+administration*.3),counts=Object.entries(composition||unit?.composition||{militia:unit?.troops||1}).filter(([id,n])=>own(B.types,id)&&Number.isFinite(n)&&n>0);
 const total=counts.reduce((sum,[,n])=>sum+n,0),weightedMobility=round(total?counts.reduce((sum,[id,n])=>sum+B.types[id].mobility*n,0)/total:10);
 const abilityFactor=round(1+(ability-50)*.004),mobilityFactor=round(1+(weightedMobility-10)*.035),budgetFactor=round(clamp(abilityFactor*mobilityFactor,.70,1.40));
 const score=round(100*budgetFactor),quarterMiles=Math.round(1000*budgetFactor);
 return {military,administration,ability,weightedMobility,abilityFactor,mobilityFactor,budgetFactor,score,quarterMiles,quarterBudget:quarterMiles};
}
function simulate({attacker,defender,seed='0',terrain='plain',maxRounds=8,catalog}={}){
 if(!catalog||!B||!attacker?.unit||!defender?.unit||!Number.isInteger(maxRounds)||maxRounds<1||maxRounds>8||!own(B.terrains,terrain))return fail('虚构演算参数无效（最多八轮）');
 const specs={attacker,defender},sides={};
 for(const key of Object.keys(specs)){const x=specs[key],sum=B.summarize(x.unit,x),set=legalSlots(catalog,x.person,x.profile);
  if(!sum.ok||!sum.troops||!set)return fail(sum.message||'战法槽未解锁或主战法身份不匹配');
  sides[key]={key,summary:sum,speed:speedSummary({...x,composition:sum.composition}),classes:classSummary(sum.composition,catalog,x.person),balance:100,statuses:{},level:set.level,skills:set.skills};
 }
 for(const key of Object.keys(sides)){const side=sides[key],op=sides[key==='attacker'?'defender':'attacker'];side.counter=classCounter(side.classes,op.classes);side.rating=round(side.summary.rating*side.classes.factor*(1+side.counter));}
 const events=[],rounds=[],other=k=>k==='attacker'?'defender':'attacker';
 const roll=(roundNo,phase,key,id,suffix='')=>hash(seed+'|'+terrain+'|'+roundNo+'|'+phase+'|'+key+'|'+id+'|'+suffix);
 const event=(roundNo,phase,side,type,fields={})=>events.push({round:roundNo,phase,side,type,...fields});
 const effectValue=(e,lv)=>e.op==='status'&&['active_lock','follow_lock'].includes(e.key)?1:e.op==='cleanse'?1:round(e.value*(1+(lv-1)*.025));
 const activeStatus=(s,k)=>s.statuses[k];
 const condition=(id,s,t,r)=>({always:true,high:s.balance>=65,low:s.balance<=55,opponentHigh:t.balance>=70,opponentLow:t.balance<=55,odd:r%2===1,even:r%2===0,early:r<=3,late:r>=4,after2:r>=2,after3:r>=3,guardBroken:!activeStatus(t,'guard_up'),ownGuard:!!activeStatus(s,'guard_up')}[id]===true);
 function pressure(s,t,amount,roundNo,phase){
  const guard=(activeStatus(t,'guard_up')?.value||0)-(activeStatus(t,'guard_down')?.value||0);
  const power=(activeStatus(s,'power_up')?.value||0)-(activeStatus(s,'power_down')?.value||0);
  const value=round(clamp(amount*(1+clamp(power-guard,-30,30)/100),0,t.balance));t.balance=round(t.balance-value);
  event(roundNo,phase,s.key,'pressure',{target:t.key,value,balance:t.balance});
 }
 function cast(s,t,skill,r,phase){
  if(!condition(skill.condition,s,t,r)||roll(r,phase,s.key,skill.id)>=skill.chance/100)return;
  event(r,phase,s.key,'trigger',{tactic:skill.id,name:skill.name});
  for(const e of skill.effects){
   const target=e.target==='self'?s:t,v=effectValue(e,s.level);
   if(e.op==='pressure')pressure(s,t,v,r,phase);
   else if(e.op==='restore'){const value=Math.min(v,100-s.balance);s.balance=round(s.balance+value);event(r,phase,s.key,'restore',{value:round(value),balance:s.balance});}
   else if(e.op==='cleanse'){const neg=Object.keys(s.statuses).sort().find(k=>STATUS[k].sign<0);if(neg)delete s.statuses[neg];event(r,phase,s.key,'cleanse',{removed:neg||null});}
   else if(e.op==='status'){
    const expires=(r===0?e.duration:r+e.duration-1),old=target.statuses[e.key],accept=!old||v>old.value||v===old.value&&expires>old.expires;
    if(accept)target.statuses[e.key]={value:v,expires,source:skill.id,growth:e.growth||0,cap:e.cap||v};
    event(r,phase,s.key,'status',{target:target.key,key:e.key,value:v,expires,accepted:accept});
   }
  }
 }
 const order=r=>Object.values(sides).sort((a,b)=>{const score=x=>x.speed.score+(activeStatus(x,'pace_up')?.value||0)-(activeStatus(x,'pace_down')?.value||0);return score(b)-score(a)||roll(r,'order',b.key,'initiative')-roll(r,'order',a.key,'initiative');});
 const phaseFire=(s,phase,r)=>{const t=sides[other(s.key)];for(const skill of s.skills.filter(k=>k.phase===phase)){if(s.balance<=0||t.balance<=0)break;cast(s,t,skill,r,phase);}};
 for(const phase of ['preparation','passive','command'])for(const s of order(0))phaseFire(s,phase,0);
 for(let r=1;r<=maxRounds&&Object.values(sides).every(s=>s.balance>0);r++){
  const from=events.length;
  for(const s of Object.values(sides))for(const [k,z] of Object.entries(s.statuses)){if(z.expires<r){delete s.statuses[k];event(r,'preparation',s.key,'expiry',{key:k});}else if(z.growth&&z.value<z.cap){z.value=round(Math.min(z.cap,z.value+z.growth));event(r,'command',s.key,'growth',{key:k,value:z.value,cap:z.cap});}}
  const initiative=order(r); for(const s of initiative){
   const t=sides[other(s.key)];if(!s.balance||!t.balance)break;
   if(!activeStatus(s,'active_lock'))phaseFire(s,'active',r);else event(r,'active',s.key,'blocked',{key:'active_lock'});
   if(!t.balance||!s.balance)continue;
   const ratio=s.rating/Math.max(1,s.rating+t.rating),variance=B.terrains[terrain].variance||.12;
   const basic=clamp((3+10*ratio)*(s.balance/100*.35+.65)*(1-variance/2+variance*roll(r,'basic',s.key,'base')),1,14);
   pressure(s,t,basic,r,'basic');
   if(t.balance&&!activeStatus(s,'follow_lock'))phaseFire(s,'followup',r);
   else if(activeStatus(s,'follow_lock'))event(r,'followup',s.key,'blocked',{key:'follow_lock'});
  }
  rounds.push({round:r,initiative:initiative.map(s=>s.key),attackerBalance:sides.attacker.balance,defenderBalance:sides.defender.balance,events:clone(events.slice(from))});
 }
 const a=sides.attacker,b=sides.defender,difference=a.balance-b.balance,winner=Math.abs(difference)<=3?'draw':difference>0?'attacker':'defender';
 const output=s=>({balance:s.balance,rating:s.rating,speed:clone(s.speed),classes:clone(s.classes),classCounter:s.counter,level:s.level,statuses:clone(s.statuses),tactics:s.skills.map(k=>k.id)});
 return {ok:true,winner,seed:String(seed),terrain,rounds,events,attacker:output(a),defender:output(b),message:'虚拟阵势演算完成；不自动改变兵员、库存或武将经验。'};
}
/* Model adapter: use the virtual result to determine the real GAME ledger fields.
 * Does not mutate armies; the authoritative core validates and applies both sides once.
 */
function fitComposition(comp,after){
 const before=Object.values(comp).reduce((a,n)=>a+n,0),rows=Object.entries(comp).map(([id,n])=>{const exact=before?n*after/before:0;return {id,count:Math.floor(exact),fraction:exact-Math.floor(exact)};});
 rows.sort((a,b)=>b.fraction-a.fraction||a.id.localeCompare(b.id,'en'));
 let spare=after-rows.reduce((a,r)=>a+r.count,0);
 for(const r of rows)if(spare>0){r.count++;spare--;}
 return Object.fromEntries(rows.filter(r=>r.count>0).map(r=>[r.id,r.count]));
}
function fitEquipment(summary,comp,after,horses){
 const req={},kept={},caps={weapon:after,armor:after,mount:horses};
 for(const [id,n] of Object.entries(comp))for(const [k,q] of Object.entries(B.types[id].requires))req[k]=(req[k]||0)+q*n;
 const quality=Object.fromEntries((root.EQUIPMENT_V027?.qualities||(typeof require==='function'?require('./equipment-v027.js').EQUIPMENT_V027.qualities:[])).map(q=>[q.id,q.multiplier]));
 const rows=summary.equipment.map(r=>({...r})).sort((a,b)=>(quality[b.quality]||1)-(quality[a.quality]||1)||a.templateId.localeCompare(b.templateId,'en'));
 const keep=(r,n)=>{if(n<=0)return;const k=r.templateId+'|'+r.quality,g=B.catalog[r.templateId].group;kept[k]=(kept[k]||0)+n;r.quantity-=n;caps[g]-=n;};
 // Required abstract allocations are retained first, then retain other legal equipment.
 for(const r of rows){const k=B.gameGear[r.templateId],n=Math.min(req[k]||0,r.quantity,caps[B.catalog[r.templateId].group]);keep(r,n);req[k]=(req[k]||0)-n;}
 for(const r of rows)keep(r,Math.min(r.quantity,caps[B.catalog[r.templateId].group]));
 return Object.entries(kept).map(([k,quantity])=>{const [templateId,quality]=k.split('|');return {templateId,quality,quantity};}).sort((a,b)=>(a.templateId+'|'+a.quality).localeCompare(b.templateId+'|'+b.quality,'en'));
}
function resolve(input={}){
 const tactics=simulate(input);if(!tactics.ok)return tactics;
 const sides={};
 for(const key of ['attacker','defender']){
  const spec=input[key],summary=B.summarize(spec.unit,spec),state=tactics[key],before=summary.troops;
  // Abstract strategy-game attrition is tied to accumulated virtual balance.
  const outcome=tactics.winner===key?'win':tactics.winner==='draw'?'draw':'loss',gameRate=clamp(.035+(100-state.balance)*.0014+({win:0,draw:.012,loss:.025}[outcome]),.035,.22);
  const losses=Math.min(before,Math.round(before*gameRate)),after=before-losses,composition=fitComposition(summary.composition,after),horsesBefore=summary.horses;
  const horsesNeed=Object.entries(composition).reduce((n,[id,q])=>n+(B.types[id].requires.horses||0)*q,0);
  const horsesAfter=Math.min(horsesBefore,after,Math.max(horsesNeed,Math.round(horsesBefore*after/before)));
  const equipment=fitEquipment(summary,composition,after,horsesAfter);
  if(!B.formation({troops:after,horses:horsesAfter},composition,equipment).ok)return fail('战法结算后的虚构装备名额核验失败');
  const exp=({win:4,draw:3,loss:2}[outcome]),experience=round(Math.min(100,summary.experience+exp));
  sides[key]={before,after,losses,experienceGain:round(experience-summary.experience),experience,horsesBefore,horsesAfter,composition,equipment,score:state.rating,summary};
 }
 return {ok:true,winner:tactics.winner,seed:tactics.seed,terrain:tactics.terrain,terrainName:B.terrains[tactics.terrain].name,message:'原创新战法八轮虚构游戏演算完成',...sides,tactics};
}
const TACTICS_V030=Object.freeze({LEVEL_XP,PHASES,phaseNames,STATUS,conditions,styles,tacticTiers,classes,typeClasses,classTypes,aptitudeFor,classSummary,classCounter,speedSummary,buildCatalog,mainFor,levelOf,slotCount,makeProgression,simulate,resolve});
root.TACTICS_V030=TACTICS_V030;if(typeof module!=='undefined')module.exports={TACTICS_V030};
})(typeof globalThis==='undefined'?this:globalThis);
