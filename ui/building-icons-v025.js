/* V0.25 营造图鉴：原创古风小徽。以青瓦、朱柱、赭土、铜金和青绿山水构成，
 * 不使用外部图像、字体、背景框或 SVG ID，适合在紧凑列表和深色悬窗中重复渲染。 */
(function(root){
'use strict';
const C=Object.freeze({ink:'#3c382c',deep:'#233d39',tile:'#49776d',shade:'#254d49',jade:'#87ab8a',
 gold:'#d8b16c',light:'#f1d9a3',ochre:'#ae7b47',wood:'#8d563d',red:'#a75843',darkred:'#653f35',
 cream:'#e8d5a9',stone:'#b5aa88',blue:'#6da5ad',water:'#3f788c',darkwater:'#355b71',
 leaf:'#678365',mountain:'#9cba9c',field:'#b2b174',soil:'#aa8559',none:'none'});
const c=k=>Object.hasOwn(C,k)?C[k]:k;
const P=(d,f='none',s='ink',w=1.3)=>'<path d="'+d+'" fill="'+c(f)+'" stroke="'+c(s)+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>';
const L=(d,s='ink',w=1.3)=>P(d,'none',s,w);
const R=(x,y,w,h,f='none',s='ink',r=0,sw=1.3)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c(f)+'" stroke="'+c(s)+'" stroke-width="'+sw+'"/>';
const O=(x,y,r,f='none',s='ink',w=1.3)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c(f)+'" stroke="'+c(s)+'" stroke-width="'+w+'"/>';
const E=(x,y,rx,ry,f='none',s='ink',w=1.2)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+c(f)+'" stroke="'+c(s)+'" stroke-width="'+w+'"/>';
const G=(x,y,scale,body)=>'<g transform="translate('+x+' '+y+') scale('+scale+')">'+body+'</g>';
const base=(x,y,w)=>P('M'+x+' '+y+'h'+w+'l3 4h-'+(w+6)+'Z','stone')+L('M'+(x+4)+' '+(y+2)+'h'+(w-8),'light',1.1);
const roof=(x,y,w,h=13,f='tile')=>{
 const l=x,r=x+w,m=x+w/2,t=y-h;
 return P('M'+l+' '+(y-1)+'Q'+(l+7)+' '+y+' '+(m-7)+' '+(t+2)+'Q'+m+' '+(t-1)+' '+(m+7)+' '+(t+2)+'Q'+(r-7)+' '+y+' '+r+' '+(y-1)+'L'+(r-1)+' '+(y+3)+'H'+(l+1)+'Z',f)+
  L('M'+(l+8)+' '+(y-1)+'Q'+(m-4)+' '+(y-5)+' '+(m-4)+' '+(t+2)+'M'+(l+15)+' '+y+'L'+(m-1)+' '+(t+2)+'M'+(r-15)+' '+y+'L'+(m+1)+' '+(t+2)+'M'+(r-8)+' '+(y-1)+'Q'+(m+4)+' '+(y-5)+' '+(m+4)+' '+(t+2),'shade',.85)+
  L('M'+(l+2)+' '+(y+1)+'H'+(r-2),'gold',1.3)+L('M'+(m-8)+' '+(t+2)+'Q'+m+' '+(t-3)+' '+(m+8)+' '+(t+2),'light',1.45);
};
const hall=(x,y,w,h=18,style='tile')=>{
 const d=y+h;
 return R(x+3,y+1,w-6,h-1,'cream')+R(x+5,y+4,3,h-4,'wood')+R(x+w-8,y+4,3,h-4,'wood')+
 R(x+w/2-5,y+5,10,h-5,'deep')+L('M'+(x+w/2)+' '+(y+6)+'V'+(d-1),'gold',1)+
 L('M'+(x+9)+' '+(y+7)+'h6v6h-6ZM'+(x+w-15)+' '+(y+7)+'h6v6h-6Z','wood',1)+roof(x,y,w,Math.max(8,w*.29),style)+base(x+1,d,w-2);
};
const grain=(x,y,s=1,rotate=0)=>'<g transform="translate('+x+' '+y+') rotate('+rotate+') scale('+s+')">'+
 L('M0 15Q2 3 0 -10','wood',1.5)+P('M0 -10Q-6 -7 0 -3Q6 -7 0 -10Z','gold')+
 P('M1 1Q-7 -5 -7 0Q-5 4 1 4Q7 1 7 -3Q2 -3 1 1Z','light')+
 P('M1 8Q-6 2 -7 6Q-5 10 1 10Q7 7 7 3Q3 3 1 8Z','gold')+'</g>';
const waves=(d)=>L(d,'darkwater',4)+L(d,'blue',2.25);
const tower=(x,y)=>G(x,y,1,R(1,12,16,21,'stone')+P('M-1 10H3V5H7V10H11V5H15V10H19V15H-1Z','cream')+
 R(7,17,5,8,'deep')+L('M2 24H17M2 29H17M5 25V29M13 29V33','ochre',.9));
const pennant=(x,y,f='red')=>R(x,y,2,31,'ochre')+O(x+1,y,2,'gold')+
 P('M'+(x+2)+' '+(y+2)+'Q'+(x+9)+' '+(y+4)+' '+(x+19)+' '+(y+1)+'L'+(x+15)+' '+(y+9)+'L'+(x+19)+' '+(y+15)+'Q'+(x+8)+' '+(y+17)+' '+(x+2)+' '+(y+13)+'Z',f)+
 L('M'+(x+5)+' '+(y+5)+'L'+(x+13)+' '+(y+7)+'L'+(x+6)+' '+(y+10),'light',1.5);
const crate=(x,y,w=15,h=13)=>P('M'+x+' '+y+'l'+(w*.72)+' -4l'+(w*.28)+' 4v'+h+'l-'+(w*.72)+' 4l-'+(w*.28)+' -4Z','ochre')+
 R(x,y,w*.72,h,'gold')+L('M'+(x+2)+' '+(y+3)+'H'+(x+w*.72-2)+'M'+(x+2)+' '+(y+h-3)+'H'+(x+w*.72-2),'wood',1.1);
const scroll=(x,y,w=19,h=20)=>R(x,y,w,h,'cream','wood',1)+R(x-2,y-2,w+4,4,'gold','wood',1)+R(x-2,y+h-2,w+4,4,'gold','wood',1)+
 L('M'+(x+4)+' '+(y+6)+'h'+(w-8)+'M'+(x+4)+' '+(y+10)+'h'+(w-8)+'M'+(x+4)+' '+(y+14)+'h'+(w-8),'ink',1.1);
const icons=Object.create(null);
function add(name,body){
 icons[name]='<svg xmlns="http://www.w3.org/2000/svg" class="building-icon-v025" viewBox="0 0 64 64" width="44" height="44" aria-hidden="true" focusable="false">'+body+'</svg>';
}
// 国家与地方官府：区分储粮、执政、教育、簿籍、教阅。
add('granary',
 P('M7 34H57L53 53H11Z','soil')+
 hall(12,22,40,30,'tile')+
 P('M22 27H42V51H22Z','wood')+
 L('M25 29V50M29 29V50M35 29V50M39 29V50','gold',1.3)+
 P('M8 48Q3 51 9 55H20Q23 51 18 48L16 44H10Z','cream')+
 L('M10 46H17','wood',1.4)+grain(50,43,.62,25)+grain(55,44,.6,-9));
add('office',
 P('M10 46H54V52H10Z','stone')+hall(7,30,50,18,'tile')+
 R(16,15,32,15,'cream')+R(20,20,3,10,'red')+R(30,20,4,10,'deep')+R(41,20,3,10,'red')+
 roof(12,15,40,10,'tile')+R(27,31,10,6,'deep','gold',1)+L('M29 34H35','light',1.3)+
 P('M24 51H40L45 58H19Z','stone')+L('M22 54H42','light',1.3));
add('academy',
 hall(9,25,46,19,'tile')+P('M7 47Q20 43 32 48Q45 43 57 47V57Q44 53 32 59Q20 53 7 57Z','cream','wood',1.5)+
 L('M32 48V58M12 49L25 52M12 53L24 55M39 51L52 48M39 55L52 52','wood',1.1)+
 P('M24 19H40V23H24Z','deep','gold')+L('M27 21H37','light'));
add('seed',
 P('M8 39Q32 22 56 39L52 56 12 56Z','soil')+
 L('M11 47Q33 33 54 47M12 54Q33 42 53 54','light',1.6)+
 grain(18,28,1.2,-21)+grain(33,24,1.35,0)+grain(49,28,1.15,22)+
 P('M6 40Q12 37 20 40M45 41Q52 37 58 39','none','leaf',2));
add('register',
 scroll(12,13,32,35)+P('M35 30H50L54 34V50H35Z','cream','wood')+
 L('M39 36H50M39 40H49M39 44H46','wood',1.05)+
 R(16,39,13,12,'red','darkred',.8)+R(19,42,7,6,'none','light',.3)+L('M20 45H25','light',1.2)+
 P('M51 15L56 19 38 35 32 38 35 31Z','gold','wood')+L('M50 18L54 22','wood'));
add('instructors',
 hall(5,29,40,20,'tile')+pennant(46,13,'red')+
 P('M25 45L31 28 38 45 31 56Z','gold','wood')+P('M18 52H45V57H18Z','deep','gold')+
 L('M31 33V50M12 37H20','cream',1.6));
add('transport',
 P('M7 46H49L57 29H19Z','wood')+P('M10 45H47L51 36 20 36Z','gold')+
 crate(23,20,16,14)+crate(39,18,15,14)+crate(12,24,14,12)+
 L('M6 51H50M4 56Q10 53 16 56T28 56T40 56T52 56T60 56','darkwater',2)+
 L('M48 40L59 35','gold',2)+R(11,42,5,3,'cream'));
add('works',
 P('M9 51H55V57H9Z','stone')+R(12,18,8,33,'wood')+R(13,12,40,9,'ochre')+
 P('M48 13L53 21 20 50 14 42Z','wood')+
 L('M18 20V50M21 16H48','light',1.3)+
 P('M29 30L38 20 47 29 42 35 36 29 29 37Z','gold')+
 P('M19 48L33 34 37 38 23 52Z','ochre')+
 R(42,41,13,10,'cream','wood',1)+L('M46 44V48M50 44V48','wood'));
add('camp',
 P('M6 48L22 25 36 48Z','cream','wood')+P('M22 25L26 48H36Z','ochre','wood')+
 P('M18 48L22 39 26 48Z','darkred')+P('M26 51L43 27 57 51Z','cream','wood')+
 P('M43 27L48 51H57Z','ochre','wood')+P('M39 51L43 41 47 51Z','darkred')+
 pennant(30,7)+L('M8 54H55','wood',1.6)+L('M22 25V20M43 27V22','wood',1.6));
add('armory',
 hall(8,24,48,24,'tile')+P('M23 32L42 32V48Q36 57 32 59Q25 54 23 48Z','gold','wood',1.5)+
 P('M26 36L39 36V46Q36 52 32 54Q27 50 26 46Z','deep')+
 L('M32 38V49M28 44H36','gold',1.7)+
 P('M8 47L15 45 15 54 8 56Z','red')+P('M48 45L55 47V56L48 54Z','red')+
 L('M12 35V52M52 35V52','gold',2));
add('horses',
 P('M8 17Q16 7 25 8L32 15 38 12 37 22 48 28 52 35 48 40 38 38 34 31 28 47 31 55H11L15 36Q11 30 8 17Z','ochre','wood',1.7)+
 P('M10 15Q20 7 26 13L29 19Q18 19 16 33L18 42 12 48 10 38Z','darkred')+
 P('M28 20L37 25 33 33 29 29Q27 36 22 38','cream','wood')+O(37,26,1.8,'ink','light',.6)+
 L('M46 34L49 34M35 32L47 38M20 46L25 43M7 56H35','wood',1.4)+
 P('M50 14L59 17 55 23 49 21Z','red','gold')+L('M50 14V32','wood',1.7));
add('road',
 P('M5 55L22 27 31 24 43 7H54L40 25 36 34 60 55Z','field')+
 P('M12 55L27 30 34 27 46 7H52L41 27 38 34 52 55Z','stone')+
 L('M18 55L32 31 37 28 48 9','cream',2)+L('M29 49L35 41M38 31L42 25','ochre',1.4)+
 P('M8 27L12 12H16L20 27Z','leaf')+L('M14 26V40','wood',1.4)+
 P('M48 31L53 18H57L61 31Z','leaf')+L('M55 31V44','wood',1.4)+
 R(22,20,5,15,'stone')+L('M21 25H28','ochre',1.6));
add('post',
 hall(6,24,40,23,'tile')+
 P('M37 37H55V52H37Z','gold','wood')+P('M37 37L46 45 55 37Z','light','wood')+L('M37 52L44 45M55 52L48 45','wood',1.3)+
 O(47,47,2,'red','darkred')+R(49,15,8,17,'red','gold',1)+L('M53 18V29','cream',1.2)+L('M53 11V35','wood',1.4));
add('market',
 P('M4 24L11 17H53L60 24 55 35H9Z','cream','wood')+
 P('M11 17H20L16 35H9L4 24Z','red')+P('M29 17H38L41 35H32Z','red')+P('M47 17H53L60 24 55 35H49Z','red')+
 L('M4 24H60M9 35Q12 38 16 35Q20 38 24 35Q28 38 32 35Q36 38 41 35Q45 38 49 35Q52 38 55 35','wood',1.6)+
 R(10,37,3,16,'wood')+R(51,37,3,16,'wood')+R(8,50,48,6,'ochre')+crate(15,40,14,10)+
 E(39,46,8,5,'gold','wood')+E(39,43,8,4,'gold','wood')+R(37,41,4,4,'wood','light',.4)+O(52,13,5,'gold','wood')+R(50.5,11.5,3,3,'deep','none'));
add('farm',
 P('M5 44L25 24 57 29 60 50 31 59 5 53Z','field','wood')+
 P('M5 44L31 49 57 30M10 39L34 43 51 28M16 33L38 37 44 26M11 53L31 57 59 48','none','soil',2.3)+
 P('M29 26L61 31 59 38 32 34Z','jade')+grain(18,23,.9,-15)+grain(30,20,.85,7)+
 G(43,7,.38,hall(0,23,43,24,'tile')));
add('water',
 P('M4 48L24 27 43 33 58 15 60 51 39 58 4 56Z','field','wood')+
 P('M3 51Q17 48 24 43L41 28Q49 24 57 12L61 22Q51 38 43 40L27 52Q15 59 3 58Z','water','darkwater')+
 L('M7 55Q18 51 28 47L43 34Q53 29 57 19','blue',2.5)+
 L('M20 42L11 32M34 36L25 24M44 29L38 17M36 47L46 53','darkwater',3.8)+
 L('M20 42L11 32M34 36L25 24M44 29L38 17M36 47L46 53','blue',2.1)+
 L('M3 42L13 46M6 37L16 41M48 44L55 47M42 50L50 54','wood',1.15)+
 G(37,4,.43,hall(0,25,43,20,'tile')));
add('workshop',
 hall(6,25,40,24,'tile')+R(35,18,8,18,'stone')+
 P('M35 15Q32 11 36 7Q41 4 40 10Q46 11 43 15Z','stone','ochre')+
 P('M38 35H55L60 40 55 44H49V49H54V54H34V50H40V44L32 41Z','deep','gold',1.6)+
 P('M23 39Q18 33 17 43Q10 45 17 52Q22 56 26 50Q29 44 23 39Z','red','wood')+
 P('M22 42Q22 46 19 47Q17 51 22 52Q26 50 24 47Z','gold','none'));
add('ferry',
 P('M3 46Q14 43 25 46T47 46T62 46V56Q49 53 36 56T13 56T3 56Z','water','darkwater')+
 L('M6 50Q13 47 20 50T34 50T48 50T60 50','blue',1.8)+
 P('M7 41H57L48 51H17Z','wood')+L('M10 43H54','gold',1.4)+
 P('M20 41L22 32H43L46 41Z','ochre')+P('M21 32Q32 18 44 32Z','cream','wood')+
 L('M32 26V41M12 38L7 34M52 38L59 33','wood',1.5)+
 P('M48 14L56 11 62 19H46Z','tile')+R(50,19,3,15,'wood')+R(57,19,3,15,'wood')+
 L('M46 34H62','gold',1.8));
add('drill',
 pennant(7,11)+pennant(27,7,'tile')+pennant(45,14)+
 P('M6 44H20L23 48 20 52H6L3 48Z','gold')+P('M25 46H39L42 50 39 54H25L22 50Z','gold')+
 P('M44 44H58L61 48 58 52H44L41 48Z','gold')+
 L('M7 48H18M26 50H37M45 48H56','darkred',1.6)+L('M4 58H60','wood',1.5));
add('tuntian',
 P('M4 47L22 34 59 42 58 56H7Z','field','wood')+L('M8 51L22 43 58 50M11 55L29 48 59 55','soil',2)+
 G(2,8,.65,hall(0,24,40,22,'tile'))+pennant(41,11)+
 grain(27,38,.8,-17)+grain(39,39,.7,18)+L('M7 58H59','gold',1.3));
add('wall',
 P('M5 22H11V13H18V22H26V13H33V22H41V13H48V22H57V53H5Z','stone')+
 P('M10 27H54V51H10Z','cream','ochre')+P('M23 53V40Q32 28 41 40V53Z','deep','wood',1.8)+
 L('M5 33H22M42 33H57M5 41H20M44 41H57M5 48H20M44 48H57M13 27V33M16 34V41M49 33V41M51 42V48','ochre',1.15)+
 L('M5 25H57','gold',1.7)+P('M26 53V42Q32 35 38 42V53Z','darkred')+L('M32 38V54','gold',1.65)+base(5,53,52));
// 地域奇观，独立故事性轮廓：山水、鱼嘴、郑国渠、秦长城、漕运。
add('dujiangyan',
 P('M3 38L17 8 26 25 34 15 48 38Z','mountain','deep')+P('M3 38L17 8 20 22 11 38Z','leaf')+
 P('M29 38L43 9 61 39Z','mountain','deep')+L('M36 26L43 9 47 25','cream',1.4)+
 P('M3 47Q21 35 31 36L59 21 60 34 36 45Q26 51 21 59H3Z','water','darkwater')+
 P('M32 43L46 47 61 47V57L40 57 25 53Z','water','darkwater')+
 P('M28 44L45 35L33 49 43 53 29 51 21 56Z','stone','ink')+
 L('M7 51Q23 40 31 40L55 29M39 49L58 52','blue',2.4)+
 G(43,4,.35,hall(0,24,43,23,'red')));
add('zhengguo',
 P('M3 24L13 9 22 20 31 11 44 27 60 25V54L3 54Z','field','wood')+
 P('M3 24L13 9 17 23 22 20 26 25Z','mountain','deep')+
 P('M4 29L60 30 61 37 5 36Z','water','darkwater')+
 L('M5 33L59 34','blue',2)+L('M11 36L10 54M26 37L25 54M40 37L39 54M54 37L53 54','darkwater',3.7)+
 L('M11 36L10 54M26 37L25 54M40 37L39 54M54 37L53 54','blue',1.9)+
 L('M4 42H9M13 42H23M29 42H37M43 42H51M4 49H8M13 49H23M29 49H36M43 49H51','soil',1.5)+
 G(39,5,.36,hall(0,23,44,22,'tile'))+grain(12,20,.55,-8));
add('greatwall',
 P('M3 38L15 11 29 26 41 8 60 38 60 57 3 57Z','mountain','deep')+
 P('M3 38L15 11 21 29 12 46Z','leaf')+
 P('M33 34L41 8 50 30 46 42Z','leaf')+
 P('M5 48L13 29 23 31 31 42 42 22 55 27 58 36 45 33 32 53 19 40 12 55Z','stone','ink',1.5)+
 L('M10 47L17 33 31 46 44 27 55 30','cream',2)+
 G(8,19,.68,tower(0,0))+G(39,10,.78,tower(0,0))+L('M5 57H60','leaf',1.4));
add('canal',
 P('M3 50L17 35 32 39 45 13 60 12V57H3Z','field','wood')+
 P('M4 57Q24 48 31 37L44 13 53 7 60 16 52 24 39 44Q29 57 19 61H4Z','water','darkwater')+
 L('M8 57Q29 48 36 37L48 16 55 12','blue',2.2)+
 G(4,10,.43,hall(0,24,44,24,'tile'))+G(38,27,.46,hall(0,22,43,23,'tile'))+
 P('M19 47L35 35 30 49 23 51Z','wood','gold')+P('M22 45L27 38 32 36 31 42Z','cream','wood')+
 L('M23 45L30 39','gold',1.1)+L('M39 17Q47 13 50 9','cream',1.2));

const BUILDING_ICONS_V025=Object.freeze(icons);
const aliases=Object.freeze({seeds:'seed',irrigation:'water',zhengzhou:'zhengguo',grandcanal:'canal',great_wall:'greatwall',fort:'wall'});
const bySuffix=Object.freeze({academy:'academy',seeds:'seed',seed:'seed',register:'register',instructors:'instructors',granary:'granary',transport:'transport',works:'works',camp:'camp',armory:'armory',horses:'horses',road:'road',post:'post',market:'market',farm:'farm',water:'water',workshop:'workshop',ferry:'ferry',drill:'drill',tuntian:'tuntian',wall:'wall',office:'office',dujiangyan:'dujiangyan',zhengguo:'zhengguo',zhengzhou:'zhengguo',greatwall:'greatwall',canal:'canal',grandcanal:'canal'});
function buildingIconV025(b){
 const id=typeof b==='string'?b:String(b&&b.id||'');
 const key=typeof b==='object'&&b?String(b.icon||''):'';
 const suffix=id.replace(/^(imperial|province|county|specialty|wonder|regional)_/,'');
 const family=Object.hasOwn(icons,key)?key:Object.hasOwn(aliases,key)?aliases[key]:
 id==='province_farm'?'tuntian':Object.hasOwn(bySuffix,suffix)?bySuffix[suffix]:'works';
 return icons[family];
}
if(typeof module!=='undefined'&&module.exports)module.exports={BUILDING_ICONS_V025,buildingIconV025};
if(root){root.BUILDING_ICONS_V025=BUILDING_ICONS_V025;root.buildingIconV025=buildingIconV025;}
})(typeof globalThis!=='undefined'?globalThis:this);
