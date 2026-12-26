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

// V0.26 十三州名胜：每座名胜有独立轮廓和可辨识的风物。
add('hengqu',
 P('M6 49H58L54 56H10Z','stone')+
 G(6,6,.76,hall(0,25,48,21,'tile'))+
 R(40,36,15,15,'wood','gold',1)+scroll(41,31,13,15)+
 P('M9 53Q18 45 27 51Q34 46 40 50V59Q32 55 26 59Q17 55 9 58Z','cream','wood')+
 L('M26 51V58M13 52L22 54M30 53L36 51','wood',1.1)+
 R(49,9,7,21,'red','gold',1)+L('M52 13V26','light',1.4));
add('songyang',
 P('M3 54H61V59H3Z','stone')+
 G(13,15,.82,hall(0,23,47,22,'tile'))+
 P('M6 52L11 27 7 14 12 9 17 23 15 35 18 51Z','wood')+
 P('M3 24Q-1 16 7 14Q3 8 13 5Q24 7 18 16Q24 22 15 27Z','leaf','deep')+
 P('M48 52L52 24 58 11 57 34 60 50Z','wood')+
 P('M49 25Q44 18 50 13Q48 8 56 6Q63 7 62 16Q66 22 60 25Z','leaf','deep')+
 R(28,32,10,5,'deep','gold',1)+L('M30 34H36','light',1.2));
add('honggou',
 P('M3 16H60V54H3Z','field','wood')+
 P('M4 21L21 21 34 38 60 38V46H31L18 29H4Z','water','darkwater')+
 P('M27 29L39 9H47L33 34Z','water','darkwater')+
 L('M5 25H20L33 42H59M31 31L43 11','blue',2)+
 L('M9 34L9 49M15 35L15 50M23 39L23 51M40 14V28M48 17V31M54 17V32','soil',1.6)+
 G(4,1,.36,hall(0,23,43,17,'tile'))+
 P('M35 42L49 42 45 46H39Z','wood','light')+L('M39 40L45 40','gold',1.4));
add('daimiao',
 P('M5 49H59L55 56H9Z','stone')+
 R(10,29,44,21,'red','wood')+R(15,34,8,15,'deep')+R(41,34,8,15,'deep')+
 P('M27 48V38Q32 33 37 38V48Z','deep','gold')+
 L('M12 31H52M25 31V49M39 31V49','gold',1.35)+
 roof(5,29,54,13,'tile')+R(20,16,24,10,'cream','wood')+
 roof(15,16,34,9,'tile')+R(26,29,12,6,'deep','gold')+L('M28 32H36','light')+
 P('M19 52H45L49 59H15Z','stone')+L('M17 55H47','light'));
add('dingtao',
 P('M4 46H58V56H4Z','soil')+
 G(3,8,.65,hall(0,22,38,21,'tile'))+G(29,4,.69,hall(0,22,43,21,'red'))+
 P('M5 37H33V43H5Z','cream','wood')+P('M8 37H15V43H8ZM22 37H29V43H22Z','red','none')+
 crate(7,44,15,10)+crate(24,40,13,11)+
 O(47,51,8,'gold','wood',1.4)+O(47,51,5,'ochre','light',1)+R(44.5,48.5,5,5,'deep','wood',.2)+
 O(55,46,5.5,'gold','wood')+R(53.5,44.5,3,3,'deep','wood'));
add('maijishan',
 P('M3 57L7 36 15 23 21 8 35 4 45 10 51 29 58 43 61 57Z','ochre','ink')+
 P('M8 53L15 30 24 13 28 7 22 34 27 57Z','soil','wood')+
 L('M42 12L46 28 53 43M15 35L20 30M29 12L34 10','light',1.4)+
 P('M27 29V23Q32 16 37 23V29ZM39 33V27Q44 20 49 27V33ZM20 41V35Q25 28 30 35V41ZM34 46V39Q39 31 44 39V46Z','deep','wood',1)+
 G(27,24,.35,hall(0,21,40,20,'red'))+
 L('M14 34H40V37H51M18 43H34V47H56M15 34V41M37 37V46M48 38V46M24 44V52','wood',2)+L('M15 34H40M18 43H34M34 47H56','gold',1.15));
add('xiaoguan',
 P('M3 57V27L9 10 22 5 27 23 22 46 18 57Z','ochre')+
 P('M61 57V29L54 9 42 7 37 29 43 45 47 57Z','soil')+
 P('M12 56L19 28H45L53 56Z','stone','wood')+
 P('M19 27H45V38H19Z','cream','wood')+P('M15 24H49L46 29H18Z','tile')+
 P('M26 56V43Q32 34 38 43V56Z','deep')+
 L('M14 52H23M42 52H51M17 47H24M40 47H48','ochre',1.2)+pennant(33,9,'red'));
add('mogao',
 P('M4 56L9 29 25 13 39 14 58 30 60 56Z','ochre','wood')+
 P('M6 55L13 37 20 33 23 55Z','soil')+
 P('M40 36V31Q45 23 50 31V36ZM42 49V43Q47 36 52 43V49ZM11 45V39Q15 33 19 39V45Z','deep','wood')+
 R(25,29,12,23,'red','wood')+roof(21,28,20,7,'tile')+
 R(27,20,8,9,'red','wood')+roof(23,20,16,6,'tile')+
 R(29,12,4,8,'red','wood')+roof(26,12,10,5,'tile')+
 R(29,35,4,14,'deep','gold')+L('M6 57Q20 53 34 57T61 57','cream',2));
add('heihe',
 P('M2 38L17 7 28 23 40 4 62 40Z','mountain','deep')+
 P('M11 19L17 7 24 18 20 16 17 20ZM31 16L40 4 48 17 40 14 37 19Z','cream','none')+
 P('M2 41L20 30 39 35 61 26V58H2Z','field','wood')+
 P('M38 18L29 30 37 36 20 47 18 58H7L12 44 27 35 21 29 32 18Z','water','darkwater')+
 L('M34 19L25 29 32 35 16 45 12 57','blue',2)+
 L('M36 37L56 37V58M25 45H45V57','darkwater',4)+
 L('M36 37H56V58M25 45H45V57','blue',2)+
 L('M31 48H40M31 52H40M48 43H53M48 48H53','wood',1.4));
add('santai',
 P('M5 51H59V58H5Z','stone')+
 R(5,35,16,16,'ochre')+base(5,51,16)+
 R(43,32,16,19,'ochre')+base(43,51,16)+
 R(22,26,20,25,'ochre')+base(22,51,20)+
 G(3,17,.45,hall(0,23,43,15,'red'))+
 G(41,14,.45,hall(0,23,43,15,'red'))+
 G(20,4,.55,hall(0,21,43,16,'tile'))+
 L('M28 50V35H36V50M25 48H39M26 43H38M28 38H36','cream',1.45));
add('jingxing',
 P('M3 57V12L14 5 23 8 27 19 17 40 19 57Z','mountain','deep')+
 P('M3 57V20L14 13 17 24 12 42 16 57Z','leaf','deep')+
 P('M61 57V12L53 6 43 14 38 29 47 46 45 57Z','mountain','deep')+
 P('M61 57V17L51 14 47 29 54 48 51 57Z','leaf','deep')+
 P('M21 57L29 43 25 35 34 22 31 13H36L39 23 32 35 37 44 32 57Z','stone','wood')+
 L('M27 57L33 43 29 35 36 23 34 14','cream',2)+
 G(23,21,.39,hall(0,23,43,18,'tile'))+
 L('M13 8L19 19M48 12L44 26','cream',1.3));
add('jixia',
 P('M3 50H61V57H3Z','stone')+
 G(4,8,.7,hall(0,23,43,22,'red'))+G(31,8,.7,hall(0,23,43,22,'tile'))+
 P('M10 43L31 46 32 60 10 56Z','cream','wood')+
 P('M32 46L54 43 54 56 32 60Z','cream','wood')+
 L('M14 47L27 50M14 51L27 54M38 50L50 47M38 54L50 51','wood',1.1)+
 P('M29 28L35 31 25 44 20 46 23 40Z','gold','wood')+
 P('M29 29V18L35 18 35 28Z','deep','gold'));
add('langya',
 P('M3 42Q25 36 42 42T62 43V59H3Z','water','darkwater')+
 L('M5 53Q12 50 19 53T33 53T47 53T61 53','blue',1.8)+
 P('M7 50L15 31 28 21 45 30 55 50 37 59 18 57Z','leaf','deep')+
 P('M10 49L25 29 43 31 49 47Z','mountain','deep')+
 R(18,25,29,8,'stone','wood')+base(16,32,33)+
 G(17,4,.73,hall(0,23,40,18,'tile'))+
 L('M21 39L43 39M18 43H46M15 47H49','cream',1.3));
add('ximata',
 P('M4 48H60L56 56H8Z','stone')+
 P('M10 39H54V48H10Z','ochre')+L('M12 43H52','gold',1.1)+
 P('M18 37L20 19 30 13 39 15 43 21 55 23 57 28 47 34 39 30 33 38H25Z','ochre','wood')+
 P('M21 19Q24 11 32 12L37 15 29 20 26 31 22 36 18 33Z','darkred')+
 P('M39 18L39 10 45 14 44 20Z','ochre','wood')+O(45,23,1.2,'deep','light',.5)+
 L('M49 27L54 28','wood',1.1)+pennant(7,7,'red')+
 L('M16 51H48','cream',1.4));
add('hangou',
 P('M3 20L61 19V57H3Z','field','wood')+
 P('M8 58V39L30 39 30 22 48 22 48 7H57V30H39V47H17V58Z','water','darkwater')+
 L('M12 57V43H34V26H52V10','blue',2.1)+
 G(4,1,.43,hall(0,23,43,17,'tile'))+
 P('M23 39H36L33 45H26Z','wood','light')+P('M26 39L28 33H33L35 39Z','cream','wood')+
 L('M5 48L8 44M5 44L5 39M20 51L20 56M24 51L24 56M43 35V43M48 35V43','leaf',1.7));
add('yanmen',
 P('M3 57L4 32 12 7 25 25 30 47 34 40 45 4 61 32 61 57Z','mountain','deep')+
 P('M4 34L12 7 19 27 14 43Z','leaf')+P('M34 40L45 4 51 27 46 44Z','leaf')+
 P('M8 50L19 35 28 39 43 28 56 39 53 46 43 36 29 48 20 43Z','stone')+
 R(21,31,22,23,'cream','wood')+P('M27 54V44Q32 35 37 44V54Z','deep')+
 roof(17,30,30,9,'tile')+
 L('M24 36H40M21 49H25M39 49H43','ochre',1.5)+R(27,32,10,4,'deep','gold')+L('M29 34H35','light'));
add('jinci',
 P('M4 38L17 12 28 21 45 8 59 34V58H4Z','mountain','deep')+
 G(7,6,1.02,hall(0,23,46,19,'tile'))+
 P('M6 42Q20 37 32 42Q45 36 58 43L53 57Q32 62 10 57Z','stone','ink')+
 P('M11 45Q21 41 32 46Q43 41 53 45L49 54Q32 59 15 54Z','water','darkwater')+
 L('M18 50Q25 47 32 50T46 50','blue',1.9)+
 R(28,39,8,5,'gold','wood')+L('M32 44V50','blue',2.1));
add('juyong',
 P('M3 58L4 25 16 8 29 28 41 5 60 29 61 58Z','mountain','deep')+
 P('M4 36L16 8 21 29 13 47Z','leaf')+
 P('M29 28L41 5 47 24 39 42Z','leaf')+
 P('M5 48L15 41 24 28 31 35 42 24 51 31 58 24V34L51 40 42 34 31 44 24 38 16 50 5 57Z','stone','ink')+
 G(12,27,.63,tower(0,0))+G(45,14,.65,tower(0,0))+
 R(27,37,15,17,'cream','wood')+P('M31 54V46Q34.5 40 38 46V54Z','deep')+
 roof(24,37,21,7,'tile')+L('M29 39H40','gold',1.2));
add('xiangping',
 P('M5 18L33 7 59 19 56 47 31 58 6 46Z','soil','wood')+
 P('M5 18L31 31 59 19V42L31 55 5 42Z','stone','ink')+
 P('M5 18L33 7 59 19 31 31Z','cream','wood')+
 P('M13 19L33 12 50 19 31 27Z','deep')+
 G(25,1,.4,hall(0,22,43,19,'tile'))+
 P('M23 51V43Q31 37 39 43V51L31 55Z','deep','wood')+
 L('M5 28L31 41 59 28M6 35L22 43M40 42L56 35','ochre',1.3)+
 G(3,12,.55,tower(0,0))+G(49,12,.55,tower(0,0)));
add('longzhong',
 P('M3 50L14 23 28 6 42 26 49 15 61 47V57H3Z','mountain','deep')+
 P('M5 50L14 23 20 34 16 48Z','leaf')+
 P('M11 37Q23 23 36 37H43L40 42H7Z','gold','wood')+
 R(12,41,24,13,'cream','wood')+R(21,44,7,10,'deep')+
 L('M14 42V54M34 42V54M9 43L39 43','wood',1.1)+
 P('M38 54Q34 35 52 30Q62 46 47 55L43 61Z','cream','wood',1.3)+
 L('M43 57L43 44 49 36M44 52L53 42M44 49L39 43M46 55L57 49','ochre',1.2));
add('jinancheng',
 P('M3 46L16 26 47 26 61 46 47 57 14 57Z','field','wood')+
 P('M8 28L32 14 57 28 53 50 32 59 10 49Z','soil','wood')+
 P('M8 28L32 14 57 28 32 41Z','ochre','wood')+
 P('M15 28L32 19 49 28 32 36Z','field','wood')+
 R(26,21,12,10,'cream','wood')+roof(24,21,16,5,'red')+
 P('M8 28V45L26 54V44L32 41 38 44V54L56 44V28L32 41Z','ochre','ink')+
 L('M10 38L24 45M40 45L54 38M17 32L17 45M46 34V43','cream',1.35)+
 P('M28 45L32 43 36 45V56L32 59 28 56Z','deep'));
add('jianhu',
 P('M2 40L14 15 24 23 35 11 49 26 60 19V56H2Z','mountain','deep')+
 P('M4 36Q16 32 27 37Q41 32 61 35V58H3Z','water','darkwater')+
 L('M6 49Q15 46 24 49T42 49T60 49M8 55Q16 52 24 55T40 55','blue',1.8)+
 P('M3 39Q31 16 60 39L57 44Q31 26 6 44Z','stone','wood')+
 P('M19 38Q31 27 43 38L39 42Q31 35 23 42Z','water','darkwater')+
 G(5,3,.38,hall(0,23,43,19,'tile'))+G(42,6,.35,hall(0,23,43,19,'tile'))+
 P('M45 51H58L54 55H49Z','wood','light'));
add('shaopi',
 P('M3 26L20 12 40 15 61 30V58H3Z','field','wood')+
 P('M6 24Q32 13 57 25Q60 39 46 43L34 48 15 43Q6 36 6 24Z','water','darkwater')+
 P('M3 26Q6 42 15 47L34 52 48 47 61 36V44L49 52 34 57 13 52 3 43Z','stone','wood')+
 L('M4 28Q7 42 15 48L34 54 48 49 59 40','cream',1.6)+
 L('M12 30Q20 27 28 30T43 30T55 30M18 36Q25 33 32 36T47 36','blue',1.7)+
 L('M31 54L25 59M42 52L40 59M17 49L12 57','darkwater',3)+
 grain(12,19,.52,-10)+grain(50,20,.55,13)+G(28,0,.35,hall(0,23,43,19,'tile')));
add('jianmen',
 P('M3 57V14L7 5 13 12 17 4 23 12 28 8 28 30 21 45 23 57Z','mountain','deep')+
 P('M61 57V12L56 5 50 13 45 4 39 13 35 8 35 32 43 46 41 57Z','mountain','deep')+
 P('M7 7L10 42 16 49 13 15Z','leaf')+
 P('M48 10L44 42 51 49 53 12Z','leaf')+
 P('M19 57L24 45H40L46 57Z','stone','wood')+
 R(24,36,16,16,'cream','wood')+P('M28 52V45Q32 40 36 45V52Z','deep')+
 roof(20,36,24,8,'tile')+R(28,38,8,4,'deep','gold')+L('M30 40H34','light')+
 L('M5 41L14 46M50 42L59 36M16 7L18 31M45 7L42 29','cream',1.1));


const BUILDING_ICONS_V025=Object.freeze(icons);
const aliases=Object.freeze({seeds:'seed',irrigation:'water',zhengzhou:'zhengguo',grandcanal:'canal',great_wall:'greatwall',fort:'wall'});
const bySuffix=Object.freeze({academy:'academy',seeds:'seed',seed:'seed',register:'register',instructors:'instructors',granary:'granary',transport:'transport',works:'works',camp:'camp',armory:'armory',horses:'horses',road:'road',post:'post',market:'market',farm:'farm',water:'water',workshop:'workshop',ferry:'ferry',drill:'drill',tuntian:'tuntian',wall:'wall',office:'office',dujiangyan:'dujiangyan',zhengguo:'zhengguo',zhengzhou:'zhengguo',greatwall:'greatwall',canal:'canal',grandcanal:'canal'});
function buildingIconV025(b){
 const id=typeof b==='string'?b:String(b&&b.id||'');
 const key=typeof b==='object'&&b?String(b.icon||''):'';
 const suffix=id.replace(/^(imperial|province|county|specialty|wonder|regional)_/,'');
 const family=Object.hasOwn(icons,key)?key:Object.hasOwn(aliases,key)?aliases[key]:
 id==='province_farm'?'tuntian':Object.hasOwn(icons,suffix)?suffix:Object.hasOwn(bySuffix,suffix)?bySuffix[suffix]:'works';
 return icons[family];
}
if(typeof module!=='undefined'&&module.exports)module.exports={BUILDING_ICONS_V025,buildingIconV025};
if(root){root.BUILDING_ICONS_V025=BUILDING_ICONS_V025;root.buildingIconV025=buildingIconV025;}
})(typeof globalThis!=='undefined'?globalThis:this);
