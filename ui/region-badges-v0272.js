/* V0.27.2 十三州风物：十三州原创地域圆徽与郡治朱底白文古印。
 * 统一铜缘漆色、独立山河风物，不借用现成建筑图标或外部图片。
 * 面向地图和官署界面重复渲染，无 SVG ID/外部资源；印文逐字转义。 */
(function(root){
'use strict';
const palette={
 capital:{bg:'#783d30',shade:'#492a24',gold:'#efcf8e',accent:'#d68c59',light:'#f7deb1',dark:'#513324',green:'#7da08a',blue:'#779d9d'},
 central:{bg:'#476b46',shade:'#2c4938',gold:'#d7be78',accent:'#9da968',light:'#f1d795',dark:'#3c4930',green:'#9dba78',blue:'#79a4a3'},
 river:{bg:'#36596a',shade:'#203b50',gold:'#d7b77d',accent:'#829d90',light:'#e9d5ad',dark:'#263c45',green:'#94b096',blue:'#8fc2c5'},
 west:{bg:'#915e38',shade:'#593b29',gold:'#e6c383',accent:'#c08a57',light:'#f5dfa7',dark:'#553c2b',green:'#8ca478',blue:'#88a9a6'},
 desert:{bg:'#795c3a',shade:'#4c3927',gold:'#e7bb73',accent:'#ba8050',light:'#f4d69a',dark:'#483524',green:'#a4ad77',blue:'#8ea6a2'},
 northplain:{bg:'#4d6050',shade:'#2f433d',gold:'#d5bf84',accent:'#a4a99a',light:'#f0d9a4',dark:'#33443a',green:'#8aa786',blue:'#82b5af'},
 coast:{bg:'#305f76',shade:'#1f4358',gold:'#d8c18e',accent:'#9fc4bf',light:'#f6dfa7',dark:'#224251',green:'#7aa79c',blue:'#87beca'},
 marsh:{bg:'#5a7364',shade:'#384e48',gold:'#ddd093',accent:'#8ab19f',light:'#f2e3b2',dark:'#344f49',green:'#9ac497',blue:'#8abcc5'},
 gorge:{bg:'#59674e',shade:'#394936',gold:'#e2c38c',accent:'#b1b58b',light:'#f1d9a5',dark:'#3a4431',green:'#8ba679',blue:'#86b4b6'},
 frontier:{bg:'#3c5060',shade:'#263747',gold:'#dbb67b',accent:'#b2c6c3',light:'#f5e2b4',dark:'#263744',green:'#8baca2',blue:'#8ab0c2'},
 lake:{bg:'#38746f',shade:'#234f4d',gold:'#d5ba7c',accent:'#d5a39a',light:'#f4ddad',dark:'#244b44',green:'#9fbd89',blue:'#80bdc0'},
 trade:{bg:'#386879',shade:'#254c5b',gold:'#e5c383',accent:'#b98a56',light:'#f5d9a0',dark:'#2e4851',green:'#84aba0',blue:'#87c0c4'},
 shu:{bg:'#3a725f',shade:'#285345',gold:'#d6bd8b',accent:'#a1be91',light:'#f1dfae',dark:'#26493e',green:'#a4c299',blue:'#80bbc5'},
 empire:{bg:'#8b3b31',shade:'#53261f',gold:'#f3cc79',accent:'#e0a657',light:'#ffe5ac',dark:'#53281e',green:'#8eb097',blue:'#729eae'}
};
const store=Object.create(null);
let C=palette.capital;
const color=k=>Object.hasOwn(C,k)?C[k]:k;
const P=(d,f='none',s='dark',w=1.3,extra='')=>'<path d="'+d+'" fill="'+color(f)+'" stroke="'+color(s)+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" '+extra+'/>';
const L=(d,s='gold',w=1.3)=>P(d,'none',s,w);
const O=(x,y,r,f='none',s='dark',w=1.2)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color(f)+'" stroke="'+color(s)+'" stroke-width="'+w+'"/>';
const R=(x,y,w,h,f='none',s='dark',r=0,sw=1.3)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+color(f)+'" stroke="'+color(s)+'" stroke-width="'+sw+'"/>';
const G=(x,y,s,art)=>'<g transform="translate('+x+' '+y+') scale('+s+')">'+art+'</g>';
function roof(x,y,w,h){
 const m=x+w/2,right=x+w,t=y-h;
 return P('M'+x+' '+y+'Q'+(x+8)+' '+(y-1)+' '+(m-7)+' '+(t+2)+'Q'+m+' '+(t-1)+' '+(m+7)+' '+(t+2)+'Q'+(right-8)+' '+(y-1)+' '+right+' '+y+'L'+(right-2)+' '+(y+3)+'H'+(x+2)+'Z','gold')+L('M'+(x+5)+' '+(y+1)+'H'+(right-5),'light',1.1)+L('M'+(m-5)+' '+(t+2)+'L'+(m-10)+' '+y+'M'+(m+5)+' '+(t+2)+'L'+(m+10)+' '+y,'accent',1);
}
function gate(x,y,w,h){
 const m=x+w/2,d=y+h;
 return R(x+3,y,w-6,h,'accent')+R(m-5,y+5,10,h-5,'dark','gold',.5,1)+
 L('M'+(x+8)+' '+(y+2)+'V'+d+'M'+(x+w-8)+' '+(y+2)+'V'+d,'gold',2)+roof(x,y,w,Math.max(7,w*.25))+
 P('M'+x+' '+d+'H'+(x+w)+'L'+(x+w+1)+' '+(d+4)+'H'+(x-1)+'Z','light');
}
function grain(x,y,angle=0,s=1){
 return '<g transform="translate('+x+' '+y+') rotate('+angle+') scale('+s+')">'+
 L('M0 16Q2 4 0 -12','light',1.8)+P('M0 -12Q-6 -9 0 -5Q6 -9 0 -12Z','gold')+
 P('M1 0Q-6 -7 -7 -2Q-5 2 1 3Q7 0 7 -4Q3 -4 1 0Z','light')+
 P('M1 8Q-6 1 -7 5Q-5 10 1 11Q7 8 7 3Q3 4 1 8Z','gold')+'</g>';
}
function add(key,p,motif,draw){
 C=palette[p];
 const body=O(32,32,30,'shade','gold',1.65)+O(32,32,27.1,'bg','dark',1.05)+
 L('M9 20A26 26 0 0 1 46 9','light',.9)+L('M55 44A26 26 0 0 1 20 55','dark',1)+
 '<g transform="translate(32 32) scale(.89) translate(-32 -32)">'+draw()+'</g>';
 store[key]=Object.freeze({motif,body});
}
// 直隶：长安京畿、渭中平畴。
add('直隶','capital','长安宫阙 · 京畿',()=>O(32,13,6,'gold','dark')+
 R(13,29,38,18,'accent')+R(18,33,5,13,'gold')+R(41,33,5,13,'gold')+
 P('M26 46V37Q32 32 38 37V46Z','dark','gold',1.3)+roof(8,29,48,12)+
 R(20,18,24,8,'accent')+roof(16,18,32,8)+
 P('M10 47H54L58 52H6Z','light')+L('M16 49H48M23 53H41','gold',1.4));
// 豫州：颍汝淮北平原、麦粟丰饶。
add('豫州','central','中原麦粟 · 百亩膏壤',()=>P('M8 42Q32 32 56 42L52 53H12Z','green')+
 L('M11 46Q32 37 53 46M13 51Q32 43 51 51','dark',1.6)+
 grain(19,30,-24,1.08)+grain(32,24,0,1.26)+grain(45,30,24,1.08)+
 L('M17 52H47','gold',1.15));
// 兖州：济水、濮水与泰山。
add('兖州','river','泰岳济水 · 岱宗',()=>P('M7 42L22 25 32 9 42 27 57 42Z','green')+
 P('M13 41L32 9 30 29 35 34 26 42Z','accent')+L('M25 21L32 9 38 21','light',1.6)+
 P('M6 43Q19 37 28 44T47 44L57 41V51Q43 58 31 52T7 52Z','blue','dark')+
 L('M9 47Q19 42 29 47T47 47L55 45','light',1.8)+
 O(45,15,4.2,'gold','dark',1));
// 雍州：陇山、渭河上游和牧马。
add('雍州','west','陇山牧马 · 关西',()=>P('M7 39L16 18 25 29 35 12 55 39Z','green')+
 P('M34 14L44 29 38 26 33 30 28 28Z','light')+
 P('M12 48L17 32 25 24 34 25 38 19 40 29 51 33 53 40 46 44 37 41 31 49 36 55H14Z','gold','dark',1.7)+
 P('M17 32Q20 23 30 24L32 28 25 31 22 42 17 45Z','shade','dark')+
 O(43,32,1.5,'dark','light',.6)+L('M48 39H51M27 47L32 44','dark',1.3));
// 凉州：河西走廊、驼队、烽燧。
add('凉州','desert','河西驼铃 · 沙海烽燧',()=>O(43,15,7,'gold','dark')+
 P('M5 42Q18 28 32 39Q45 26 58 41L55 51H9Z','accent')+
 L('M7 44Q21 34 33 44Q43 37 56 44M11 50Q24 43 40 50','gold',1.2)+
 P('M7 36L12 32 15 34 20 28 26 32 31 27 35 33 39 34 37 40H32L34 52H30L27 42H21L19 52H15L17 40 10 43 6 41Z','light','dark',1.5)+
 P('M38 33L41 26 40 22 45 20 49 24 46 28 45 36 39 40Z','light','dark')+
 O(46,24,1,'dark','none')+L('M24 33L26 39M32 33L30 39','accent',1.2)+
 P('M48 42H55V33H53V29H51V33H48Z','gold','dark',1.05));
// 冀州：太行山矿脉、河北平原。
add('冀州','northplain','太行铁山 · 沃野',()=>P('M6 41L20 11 31 27 40 15 58 41Z','green')+
 P('M6 41L20 11 22 24 17 28 22 39Z','accent')+L('M15 21L20 11 25 21','light',1.2)+
 P('M7 43Q31 38 57 43L55 52H9Z','gold')+L('M13 47H49M18 51H44','dark',1.15)+
 P('M15 35L28 30 39 35 34 43H18Z','accent','dark')+
 P('M29 42L43 37 52 42 48 50H33Z','light','dark')+
 L('M17 36H36M31 43H49','dark',1.2));
// 青州：胶东海波、鱼盐之利。
add('青州','coast','东海渔盐 · 海岱',()=>O(42,16,7,'gold','dark')+
 P('M5 34Q16 29 27 34T48 34L59 31V50Q46 57 34 51T7 52Z','blue','dark')+
 L('M7 39Q18 34 29 39T51 39M9 48Q20 43 31 48T53 48','light',1.55)+
 P('M8 28L17 30Q30 19 45 27L54 20 52 36 44 32Q29 43 17 33Z','gold','dark',1.5)+
 O(20,30,1.6,'dark')+L('M30 26Q28 30 31 34M34 26L39 30 34 32','dark',1.15));
// 徐州：泗水与淮水，水陆相济、稻麦丰茂。
add('徐州','marsh','泗淮交汇 · 水陌',()=>P('M6 31L21 21 42 18 57 31V51H7Z','green')+
 P('M14 17L25 27 25 39 10 51 5 48 18 36 18 30 8 23ZM37 15L46 25 44 38 59 46 55 52 36 42 38 27 31 20Z','blue','dark')+
 L('M14 22L22 29V37L9 48M37 20L42 27 40 40 55 49','light',1.45)+
 P('M10 35Q32 19 54 35L51 40Q32 27 13 40Z','gold','dark',1.65)+
 L('M15 35Q32 26 49 35','light',1.35)+grain(32,19,0,.48));
// 并州：汾河峡谷、雁门关。
add('并州','gorge','雁门雄关 · 汾谷',()=>P('M5 46L16 10 29 29 34 34 45 9 59 46Z','green')+
 P('M5 46L16 10 19 28 14 44ZM37 44L45 9 49 28 45 44Z','accent')+
 P('M9 46L18 31 31 39 46 28 55 43 48 47 44 37 31 48 19 40 14 51Z','gold','dark')+
 G(16,14,.75,gate(0,22,43,21))+
 L('M8 54H56','light',1.5));
// 幽州：北境燕山、烽燧与塞外鸿雁。
add('幽州','frontier','燕山烽堠 · 北境',()=>P('M5 43L17 18 29 30 43 11 58 43Z','green')+
 P('M12 28L17 18 23 29M35 22L43 11 49 25','light','dark')+
 P('M19 48L23 31H41L45 48Z','accent')+P('M21 26H25V20H29V26H35V20H39V26H43V33H21Z','gold','dark')+
 R(29,35,6,9,'dark')+L('M24 40H40M22 45H42','gold',1.25)+
 P('M11 17Q15 13 20 17Q25 13 29 17Q23 15 20 22Q17 15 11 17ZM36 9Q40 5 44 9Q48 5 52 9Q47 8 44 14Q41 8 36 9Z','light','dark',.9)+
 L('M14 52H50','gold',1.5));
// 荆州：江汉水乡、洞庭莲荷。
add('荆州','lake','洞庭莲荷 · 江汉水乡',()=>P('M5 42Q16 36 29 42T52 42L58 40V52H7Z','blue','dark')+
 L('M8 48Q19 43 30 48T54 48','light',1.55)+
 P('M8 37Q13 19 25 33L31 42Q18 41 8 37Z','green')+
 P('M56 37Q51 19 39 33L33 42Q46 41 56 37Z','green')+
 P('M16 32Q15 17 27 23L32 9 37 23Q49 17 48 32Q45 41 32 43Q19 41 16 32Z','accent','dark',1.4)+
 P('M25 31Q24 18 32 13Q40 18 39 31L32 40Z','light','dark',1.25)+
 L('M17 32L32 40 47 32M32 20V38','gold',1.1));
// 扬州：江东漕运、楼船帆影。
add('扬州','trade','江东漕舟 · 江淮吴越',()=>P('M6 43Q17 39 28 43T50 43L58 40V53H8Z','blue','dark')+
 L('M8 49Q18 44 29 49T52 49','light',1.5)+
 P('M9 39H55L47 49H19Z','accent','dark',1.5)+L('M12 41H52','gold',1.5)+
 L('M31 10V39','gold',2.4)+P('M32 12L49 34H32Z','light','dark',1.3)+P('M29 15L15 34H29Z','gold','dark',1.3)+
 L('M34 19L41 30M26 21L20 30','accent',1.1)+
 P('M32 9L42 11 32 15Z','gold','dark',.9));
// 益州：巴蜀山水、岷江分流与天府之地。
add('益州','shu','蜀山岷水 · 都江堰',()=>P('M5 41L18 12 29 28 38 9 58 42Z','green')+
 P('M17 12L23 24 18 21 13 26ZM38 9L47 24 39 19 34 22Z','light','dark')+
 P('M7 42Q19 35 29 36L52 22 56 28 36 43 31 52 14 55 7 52Z','blue','dark',1.45)+
 P('M33 42L48 44 57 43 56 51 41 53 29 49Z','blue','dark',1.25)+
 P('M24 49L31 40 43 33 34 46 44 49 31 49 23 54Z','gold','dark')+
 L('M10 48Q21 40 31 40L51 27M40 48L54 47','light',1.5)+
 L('M17 35L20 29M14 36L16 30','gold',1.2));
// 帝国：原创盘龙，环绕日轮，非州级地理纹样。
add('帝国','empire','金龙抱日 · 帝国玺纹',()=>O(32,32,8,'gold','dark',1.15)+
 O(32,32,4,'accent','dark',.9)+
 P('M16 15L22 11 28 17 35 11 41 15 36 21 32 22Q44 20 49 29Q56 45 42 51Q29 58 18 48L11 40 16 31 24 34 20 42Q28 51 40 44Q47 39 43 32Q39 27 30 29L24 27 19 29 15 24 20 21Z','gold','dark',1.6)+
 P('M22 13L19 7 25 10 30 7 28 14ZM38 17L45 15 47 19 41 22ZM14 35L8 31 9 39 14 41ZM44 50L50 54 48 47Z','accent','dark',1)+
 L('M24 19L25 21 28 19M28 49L33 52M37 47L42 47M48 37L51 33M17 45L14 45','dark',1.2)+O(26,20,1,'dark','light',.6));
// V0.27.4 十八要津：铜缘关城纹与青漆舟渡纹。仅为地域辨识用途，非复刻史迹。
const posts=Object.create(null);
function postAdd(name,kind,p,motif,draw){
 C=palette[p];
 const edge=kind==='gate'?'M18 3H46L61 18V46L46 61H18L3 46V18Z':'M32 2Q52 2 61 19V45Q52 62 32 62Q12 62 3 45V19Q12 2 32 2Z';
 const inset=kind==='gate'?'M19 7H45L57 19V45L45 57H19L7 45V19Z':'M32 6Q49 6 57 20V44Q49 58 32 58Q15 58 7 44V20Q15 6 32 6Z';
 posts[name]=Object.freeze({kind,motif,body:P(edge,'shade','gold',1.65)+P(inset,'bg','dark',1.0)+'<g transform="translate(32 32) scale(.89) translate(-32 -32)">'+draw()+'</g>'});
}
const riverPost=(y=42)=>P('M6 '+y+'Q19 '+(y-5)+' 31 '+y+'T56 '+y+'L59 '+(y-2)+'V55H5Z','blue')+L('M8 '+(y+6)+'Q19 '+(y+1)+' 31 '+(y+6)+'T56 '+(y+6),'light',1.5);
const guard=(x,y,w=30,h=20)=>G(x,y,w/40,gate(0,19,40,h*40/w));
const flagPost=(x,y)=>L('M'+x+' '+y+'v17','gold',1.6)+P('M'+x+' '+y+'l11 3 -11 5Z','accent','dark',1);
const ferryBoat=(mode='sail')=>P('M8 39H56L48 48Q32 52 16 48Z','accent','dark',1.65)+L('M12 42H52','gold',1.5)+
 (mode==='sail'?L('M31 13V39','gold',2)+P('M32 15L47 36H32Z','light')+P('M29 20L19 36H29Z','gold')+L('M34 22L41 32','accent',1.1):
 mode==='canopy'?P('M17 39V33Q29 20 42 33V39Z','light')+L('M21 33Q31 24 39 33M30 28V39','accent',1.3)+L('M12 35L7 30M47 41L54 31','gold',1.7):
 mode==='raft'?R(12,33,40,6,'gold')+L('M18 33V39M24 33V39M30 33V39M36 33V39M42 33V39M48 33V39','dark',.8)+L('M28 33V18L37 20','gold',1.5)+P('M29 18L38 21 29 25Z','accent'):
 P('M18 39H44V30H18Z','gold')+roof(15,30,32,9)+L('M24 32V39M38 32V39','accent',1.3));
postAdd('萧关','gate','west','陇右关城 · 朔风',()=>P('M5 49V22L15 10 23 15 22 42 16 53Z','accent')+P('M59 49V19L49 12 40 23 42 43 49 53Z','green')+guard(14,8,36,22)+flagPost(47,10)+L('M13 54H51','gold',1.5));
postAdd('大散关','gate','gorge','蜀道关门 · 林岭',()=>P('M5 50L12 18 19 10 30 31 41 15 47 9 59 50Z','green')+P('M12 48L19 10 24 26 20 39Z','accent')+guard(13,12,38,21)+P('M7 41L12 26 17 41ZM49 40L53 25 58 40Z','dark','gold',.9)+L('M12 54H52','light',1.1));
postAdd('武关','gate','capital','商洛关道 · 朱城',()=>P('M7 43L17 14 27 27 42 12 57 43Z','green')+P('M7 43L16 25 30 42 48 24 57 44Z','accent')+guard(10,9,44,23)+P('M27 50L37 50 41 57H23Z','light')+L('M27 53H37','accent'));
postAdd('潼关','gate','river','河渭会口 · 雄关',()=>P('M6 43L19 10 30 28 44 11 58 42Z','green')+riverPost(44)+guard(13,5,38,22)+P('M8 44L19 39 28 43 18 47Z','gold')+L('M8 50Q21 45 34 50T56 50','light',1.2));
postAdd('剑门关','gate','shu','蜀道天险 · 剑门',()=>P('M5 53V13L11 7 17 16 21 5 26 14 24 40 19 52Z','green')+P('M59 53V12L53 6 48 14 44 5 39 13 40 39 45 52Z','accent')+guard(17,15,30,20)+L('M10 18L14 36M49 18L46 34','light',1.4));
postAdd('井陉关','gate','northplain','太行陉道 · 石门',()=>P('M6 52V14L14 8 24 14 24 27 17 43 21 52Z','accent')+P('M58 52V15L50 8 42 14 40 27 47 43 44 52Z','green')+P('M25 56L33 42 29 35 35 25 31 13H37L42 26 35 36 39 43 33 56Z','gold')+guard(18,16,28,17)+L('M26 54L34 43','light',1.2));
postAdd('雁门关','gate','frontier','雁塞北道 · 双峰',()=>P('M6 47L17 10 30 32 44 11 58 47Z','green')+guard(12,12,40,22)+P('M12 11Q17 7 21 11Q26 7 30 11Q25 10 21 16Q17 10 12 11ZM40 8Q44 5 47 8Q51 5 55 8Q50 7 47 12Q44 7 40 8Z','light','dark',.9)+L('M8 53H56','gold',1.3));
postAdd('玉门关','gate','desert','河西西口 · 沙月',()=>O(46,13,7,'light','dark')+P('M5 40Q16 25 30 37Q45 25 59 41L54 53H10Z','accent')+P('M10 49L14 30H50L54 49Z','gold')+P('M13 29H19V23H25V29H30V23H35V29H41V23H47V29H51V34H13Z','light')+P('M26 49V40Q32 34 38 40V49Z','dark')+L('M16 39H24M40 39H49M12 45H24M40 45H52','accent',1.5)+L('M12 54Q33 50 52 54','light',1.2));
postAdd('夔门','gate','lake','巴蜀东口 · 江峡',()=>P('M5 51V13L14 7 21 16 23 29 17 43 19 52Z','green')+P('M59 50V14L50 7 43 18 41 29 48 43 45 52Z','accent')+P('M21 27L37 27 42 37 50 54H12L19 42Z','blue')+L('M26 28Q23 39 29 44T39 55','light',1.9)+guard(17,9,30,17)+L('M7 22L14 14M49 16L56 24','gold',1.2));
postAdd('榆关','gate','coast','辽西走廊 · 海墙',()=>P('M6 40L19 13 35 31 47 16 58 40Z','green')+riverPost(44)+P('M7 42L18 32 36 35 47 29 57 35V40L47 34 36 41 19 38Z','gold')+guard(14,5,36,21)+L('M10 50Q22 46 33 50T56 50','light',1.2));
postAdd('城陵矶渡','ferry','lake','江湖交汇 · 湖津',()=>P('M5 35L15 14 28 26 39 11 58 35Z','green')+riverPost(36)+G(8,4,.76,ferryBoat('canopy'))+L('M8 53Q20 49 31 53T56 53','light',1.2));
postAdd('采石渡','ferry','trade','江岸采石 · 帆渡',()=>P('M5 42V12L16 8 25 17 23 30 29 42Z','green')+riverPost(38)+G(2,1,1,ferryBoat('sail'))+L('M8 16L15 11M10 23L20 20','light',1.1));
postAdd('风陵渡','ferry','river','大河风陵 · 山河渡',()=>P('M5 35L15 9 27 27 37 16 58 36Z','green')+riverPost(38)+G(5,7,.86,ferryBoat('raft'))+P('M51 20L57 27H48Z','gold')+L('M53 27V34','gold',1.5));
postAdd('白马津','ferry','northplain','济濮水道 · 津舟',()=>P('M5 41L7 28 21 21 43 27 58 40Z','green')+riverPost(41)+L('M12 39V17Q18 12 21 18M12 21Q5 15 8 12M12 25Q18 17 22 21','gold',1.7)+G(7,5,.88,ferryBoat('canopy'))+L('M16 13Q20 16 18 23','light',1.1));
postAdd('瓜洲渡','ferry','lake','江北瓜洲 · 漕舟',()=>P('M5 41L19 26 44 28 58 41Z','green')+riverPost(41)+G(39,4,.42,gate(0,20,40,20))+G(2,0,.96,ferryBoat('sail'))+L('M47 37V42M54 37V42','gold',1.4));
postAdd('沙市渡','ferry','marsh','江汉沙市 · 市津',()=>P('M5 40L14 28 49 28 59 40Z','green')+riverPost(40)+G(15,-1,.63,gate(0,20,40,21))+G(3,10,.9,ferryBoat('house'))+L('M50 27V38M55 27V38','gold',1.3));
postAdd('蒲津渡','ferry','west','河渭津口 · 横舟',()=>P('M5 39L17 18 29 27 45 18 59 39Z','green')+riverPost(39)+G(2,5,.98,ferryBoat('raft'))+L('M9 34L5 26M9 34L12 24M54 34L58 25M54 34L52 24','gold',1.6));
postAdd('孟津渡','ferry','central','大河孟津 · 中原渡',()=>P('M5 40Q20 23 30 28Q45 23 59 40Z','green')+riverPost(40)+G(3,3,.96,ferryBoat('canopy'))+P('M43 27H57V32H43Z','gold')+P('M46 32H57V36H46Z','light')+L('M51 27V19','accent',1.7));
const POST_BADGES_V0274=Object.freeze(posts);

// V0.28.1: use the new unified court heraldry only for empire/provinces.
const courtHeraldry=typeof root?.imperialHeraldryV0281==='function'?{imperialHeraldryV0281:root.imperialHeraldryV0281,IMPERIAL_HERALDRY_V0281:root.IMPERIAL_HERALDRY_V0281}:typeof module!=='undefined'&&module.exports?require('./imperial-heraldry-v0281.js'):null;
const REGION_BADGES_V0272=courtHeraldry?.IMPERIAL_HERALDRY_V0281||Object.freeze(store);
const escapeMarkup=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function knownCounty(area){
 if(typeof area!=='string'||!area.includes('/'))return '';
 const cm=typeof CM!=='undefined'?CM:root?.LITE_DATA?.commanderies;
 return cm&&Object.hasOwn(cm,area)&&typeof cm[area]?.name==='string'?cm[area].name:'';
}
function seal(name){
 // 郡徽采用地方简称：仅剥去末尾“郡”，不添加任何其他字。
 const shortName=name.endsWith('郡')&&name.length>1?name.slice(0,-1):name;
 const chars=Array.from(shortName).slice(0,8),n=chars.length;
 const size=n===1?31:n===2?25:n===3?18.5:Math.max(8,Math.floor(52/n));
 // 方正舒体是真实的本机行草风书法字体；仅按名称使用，不复制字体。
 // 横向朱红匾额的外形仍适配既有64×64徽记容器。
 return '<path d="M7 12H57L62 17V47L57 52H7L2 47V17Z" fill="#783528" stroke="#e0b77c" stroke-width="1.5" stroke-linejoin="round"/>'+
 '<path d="M8 16H56L58 19V45L56 48H8L6 45V19Z" fill="#a14735" stroke="#f0ca91" stroke-width="1.1" stroke-linejoin="round"/>'+
 '<path d="M9 18H20M44 46H55" stroke="#f5d5a3" stroke-width=".8" stroke-linecap="round"/>'+
 '<text class="r272-seal-char" x="32" y="32" text-anchor="middle" dominant-baseline="central" style="font-family:FZShuTi,方正舒体,STXingkai,华文行楷,KaiTi,SimSun,serif;font-size:'+size+'px;font-weight:400;fill:#ffe6b5;stroke:none;paint-order:normal;letter-spacing:0;pointer-events:none">'+escapeMarkup(chars.join(''))+'</text>';
}

function regionBadgeV0272(area,options={}){
 const o=options&&typeof options==='object'?options:{},key=typeof area==='string'?area:'';
 const numeric=Number(o.size),size=Number.isFinite(numeric)&&numeric>0?Math.max(16,Math.min(128,Math.round(numeric))):44;
 const css=typeof o.className==='string'?o.className.trim().split(/\s+/).filter(t=>/^[A-Za-z0-9_-]+$/.test(t)).slice(0,5).join(' '):'';
 const cls='r272-region-badge'+(css?' '+css:'');
 const province=Object.hasOwn(store,key)?store[key]:null,post=Object.hasOwn(posts,key)?posts[key]:null;
 if(province&&courtHeraldry)return courtHeraldry.imperialHeraldryV0281(key,{size,className:css});
 const name=knownCounty(key)||(typeof o.name==='string'&&o.name.trim()?o.name.trim():key.split('/').at(-1)||'郡');
 const safeName=Array.from(name).slice(0,16).join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" class="'+cls+'" viewBox="0 0 64 64" width="'+size+'" height="'+size+'" aria-hidden="true" focusable="false" data-r272-region-kind="'+(province?'province':post?post.kind:'seal')+'"><title>'+escapeMarkup(province?key+' · '+province.motif:post?key:safeName)+'</title>'+(province?province.body:post?post.body:seal(safeName))+'</svg>';
}
if(typeof module!=='undefined'&&module.exports)module.exports={regionBadgeV0272,REGION_BADGES_V0272,POST_BADGES_V0274};
if(root){root.regionBadgeV0272=regionBadgeV0272;root.REGION_BADGES_V0272=REGION_BADGES_V0272;root.POST_BADGES_V0274=POST_BADGES_V0274;}
})(typeof globalThis!=='undefined'?globalThis:this);
