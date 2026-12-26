/* V0.21 原创小徽：五十种人物特质的雕金/漆器风矢量纹章。
 * All paths are authored originals, no external imagery, fonts, or scripts. */
(function(root){
'use strict';
const palettes={
 character:{bg:'#213c3a',rim:'#b89963',shade:'#102a2a',ink:'#19312e',g:'#e6c98c',h:'#fff0bf',a:'#81b8a7',d:'#9eb7a0'},
 vice:{bg:'#572d36',rim:'#b98b62',shade:'#311d29',ink:'#44242c',g:'#e7c08c',h:'#ffe6be',a:'#d88976',d:'#c69984'},
 administration:{bg:'#244744',rim:'#b99b66',shade:'#102e2c',ink:'#173733',g:'#e4c48a',h:'#ffedb4',a:'#81baa6',d:'#a5c5a6'},
 military:{bg:'#513b2c',rim:'#b9955c',shade:'#2d241d',ink:'#3b2920',g:'#e4c18a',h:'#fff0b8',a:'#c48466',d:'#bca78d'},
 diplomacy:{bg:'#343951',rim:'#b79b70',shade:'#1c2338',ink:'#292c45',g:'#e6c9a0',h:'#fff1c9',a:'#8ca9cb',d:'#a9c1ce'}
};
const icons={};let C=palettes.character;
const color=k=>k==='none'?'none':C[k]||k;
const P=(d,f='none',s='g',w=1.35)=>'<path d="'+d+'" fill="'+color(f)+'" stroke="'+color(s)+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>';
const R=(x,y,w,h,f='none',s='g',r=0,sw=1.3)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+color(f)+'" stroke="'+color(s)+'" stroke-width="'+sw+'"/>';
const O=(x,y,r,f='none',s='g',w=1.2)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color(f)+'" stroke="'+color(s)+'" stroke-width="'+w+'"/>';
const E=(x,y,rx,ry,f='none',s='g',w=1.2)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+color(f)+'" stroke="'+color(s)+'" stroke-width="'+w+'"/>';
const L=(d,s='h',w=1.1)=>P(d,'none',s,w);
const D=(x,y,r=1.1,f='h')=>O(x,y,r,f,'none',0);
function add(id,pal,draw){
 C=palettes[pal];
 const frame=P('M20 2.1 32.6 6 37 15 35.3 27.6 28 34.5 20 38 12 34.5 4.7 27.6 3 15 7.4 6Z','shade','rim',1.25)+
 P('M20 4.3 31 7.7 34.7 15.4 33.1 26.5 26.8 32.7 20 35.6 13.2 32.7 6.9 26.5 5.3 15.4 9 7.7Z','bg','none',0)+
 P('M9 12 11 9.5 15 8.2M25 8.2 29 9.5 31 12M9 27.5 12.7 30.5 16 32M24 32 27.3 30.5 31 27.5','none','rim',.65)+D(20,5.8,.7,'rim')+D(20,34.2,.7,'rim');
 const svg='<svg xmlns="http://www.w3.org/2000/svg" class="r21-trait-badge-svg" width="100%" height="100%" viewBox="0 0 40 40" aria-hidden="true" focusable="false">'+frame+draw()+'</svg>';
 icons[id]=svg;
}
// 性格：器物、动物、动作和天然物作为各不相同的纹章。
add('faithful','character',()=>P('M13 11H27V28L24 26 20 29 16 26 13 28Z','g','h')+L('M16 15H24M16 18H24M16 21H21','ink')+O(26,23,4.1,'a','h')+P('M24 23 25.5 24.6 28.1 21.6','none','ink',1.5)+L('M11 12V26','g'));
add('ambitious','vice',()=>P('M10 12 15 11 20 17 25 11 30 12 26 20 30 28 24 30 20 24 16 30 10 28 14 20Z','a','g')+O(20,20,4.3,'shade','h')+L('M17 20H23M20 17V23','h')+D(12,12,1.3)+D(28,28,1.3));
add('upright','character',()=>L('M20 9V28M13 29H27M11 14H29','h',1.8)+P('M11 14 7.5 23H14.5Z','a','g')+P('M29 14 25.5 23H32.5Z','a','g')+L('M9 23Q11 27 13 23M27 23Q29 27 31 23','h')+O(20,12,2,'g','ink'));
add('greedy','vice',()=>O(20,21,9.4,'g','h')+O(20,21,6.2,'a','ink')+R(17.8,18.8,4.4,4.4,'shade','h',.3,1)+P('M10 12 14 8 18 12 15 15 10 15Z','g','h')+P('M23 29 27 24 32 25 30 30Z','g','h')+L('M12 20Q10 23 13 27','h'));
add('diligent','character',()=>P('M9 15Q14 13 20 17Q26 13 31 15V28Q25 26 20 29Q15 26 9 28Z','g','h')+L('M20 17V28M12 19 17 21M12 23 17 24M24 21 28 19M24 24 28 23','ink')+P('M26 8 29 11 21 18 17 19 18 15Z','a','h')+L('M21 13 24 16','ink'));
add('idle','vice',()=>P('M25 9Q15 11 15 20Q15 29 26 29Q15 34 10 23Q7 13 17 9Z','g','h')+P('M25 13Q30 12 31 16Q30 20 26 18','none','a',1.7)+L('M27 10 30 8M26 24 31 26','g')+D(25,22,.9)+D(31,21,.9));
add('bold','character',()=>P('M20 8 24 15 31 17 27 23 28 30 20 27 12 30 13 23 9 17 16 15Z','a','h')+P('M20 11 23 19 20 26 17 19Z','g','h')+L('M20 12V25M11 18 16 19M29 18 24 19','ink'));
add('circumspect','character',()=>P('M20 9 29 13V21Q28 29 20 32Q12 29 11 21V13Z','a','h')+P('M20 13 25 15V21Q24 26 20 28Q16 26 15 21V15Z','shade','g')+O(20,20,3.5,'g','h')+D(20,20,1.2,'ink')+L('M20 9V12','h'));
add('sociable','character',()=>P('M8 14Q8 10 14 10H19Q22 11 22 16Q22 20 17 20H14L10 23V19Q8 18 8 14Z','a','h')+P('M19 19Q19 15 25 15H30Q33 17 32 22Q31 26 27 26H25L29 30 23 27Q19 27 19 22Z','g','h')+D(13,15,1,'ink')+D(17,15,1,'ink')+D(24,21,1,'ink')+D(28,21,1,'ink'));
add('reserved','character',()=>P('M20 9Q23 14 21 20L19 31 17 31 18 20 18 10Z','a','h')+P('M20 15Q28 9 30 13Q26 17 20 17Z','g','h')+P('M18 21Q10 15 9 19Q12 24 18 23Z','g','h')+P('M20 24Q27 20 30 23Q24 27 20 26Z','a','h')+L('M16 31H23','g'));
add('patient','character',()=>P('M14 29 19 10 26 12 31 29Z','a','g')+P('M9 29 16 18 21 29Z','g','h')+P('M22 29 28 20 32 29Z','shade','g')+L('M19 10 17 19 21 19M9 29H32','h',1.3)+D(28,11,1.2));
add('impulsive','vice',()=>P('M21 8 16 18H23L18 30 31 15H23L26 8Z','g','h')+P('M13 14 10 9 16 11M28 24 32 29 25 28','a','g')+L('M8 22 12 18M28 12 32 9','h')+D(11,28,1.1));
add('frugal','character',()=>P('M12 17 28 17 29 28Q20 31 11 28Z','a','h')+P('M13 17 15 12 25 12 27 17Z','g','h')+L('M14 20H26M16 25H24','ink')+P('M20 11V8M17 9H23','none','g',1.7)+L('M12 27H28','h'));
add('lavish','vice',()=>P('M12 13 16 9H24L28 13 26 25 20 31 14 25Z','a','g')+P('M16 13H24L27 20 20 27 13 20Z','g','h')+P('M16 13 20 27 24 13M13 20H27','none','ink',1.15)+D(10,12,1.3)+D(30,12,1.3)+D(20,7,1));
add('benevolent','character',()=>P('M20 28Q8 20 11 14Q15 10 20 16Q25 10 29 14Q32 20 20 28Z','a','h')+P('M8 25 13 29 20 31 27 29 32 25','none','g',2)+L('M20 16V24M16 23 20 26 24 23','h')+D(20,11,1.3));
add('stern','character',()=>P('M13 10 27 10 29 15 26 20H14L11 15Z','g','h')+P('M18 20H22V31H18Z','a','h')+L('M14 14H26M16 17H24','ink',1.6)+P('M11 30H29L27 32H13Z','g','h')+D(20,9,.8));
add('curious','character',()=>P('M9 17Q17 13 22 18V29Q15 25 9 28Z','g','h')+L('M12 20 18 22M12 24 18 25','ink')+O(25,16,6.4,'a','h',1.6)+O(25,16,3.8,'shade','g')+P('M29 21 33 27 30.5 29 27 23Z','g','h')+D(24,15,1.1));
add('rigid','vice',()=>P('M10 15 15 10H25L30 15V25L25 30H15L10 25Z','a','g')+R(14,14,12,12,'shade','h',1)+R(17,17,6,6,'g','ink',.5)+L('M10 20H14M26 20H30M20 10V14M20 26V30','h')+D(20,20,1,'ink'));
add('modest','character',()=>P('M10 26Q20 20 30 26L27 30H13Z','a','h')+P('M11 22Q20 25 29 22V26Q20 30 11 26Z','g','h')+P('M20 11Q24 11 25 16Q24 20 20 21Q16 20 15 16Q16 11 20 11Z','g','h')+L('M16 17Q20 19 24 17','ink')+L('M10 23 14 22M30 23 26 22','h'));
add('assertive','character',()=>P('M11 29 20 10 29 29Z','a','g')+P('M17 22 20 15 23 22 28 19 26 28H14L12 19Z','g','h')+O(20,10,2,'g','h')+L('M15 25H25','ink')+D(10,15,.9)+D(30,15,.9));
// 行政：官署器具与治理的具体象征。
add('study:行政:core','administration',()=>R(12,13,16,16,'g','h',2)+R(16,8,8,7,'a','h',1)+L('M16 18H24M16 22H24M16 26H24','ink',1.5)+R(18,10,4,2,'shade','none',.5)+D(13,12,1));
add('study:行政:tax','administration',()=>E(17,26,7,3,'g','h')+R(10,20,14,6,'g','h',1)+E(17,20,7,3,'a','h')+E(23,16,7,3,'g','h')+R(16,10,14,6,'g','h',1)+E(23,10,7,3,'a','h')+L('M13 23H21M19 13H27','ink')+D(23,10,1,'ink'));
add('study:行政:granary','administration',()=>P('M8 15 20 8 32 15 29 18H11Z','g','h')+P('M12 18H28V30H12Z','a','h')+R(17,21,6,9,'shade','g',.6)+L('M9 17H31M12 30H28M14 20V28M26 20V28','h')+D(20,13,1.1,'ink'));
add('study:行政:works','administration',()=>P('M10 28H30V31H10Z','g','h')+P('M12 24V11H24V14H15V24Z','a','h')+P('M11 24H21V28H11Z','g','h')+P('M23 8 31 14 28 18 20 12Z','g','h')+P('M22 16 25 19 18 27 15 24Z','a','h')+L('M13 14V20M16 12H21','ink')+D(27,13,.9,'ink'));
add('study:行政:law','administration',()=>P('M12 10H27V28L23 31H12Z','g','h')+L('M16 15H23M16 18H23','ink')+P('M19 23 26 16 28 18 21 25 17 26Z','a','h')+O(15,26,3,'shade','g')+L('M14 26 15 27 17 24','h'));
add('study:行政:audit','administration',()=>P('M10 11H24V29H10Z','g','h')+L('M13 15H20M13 18H18M13 22H20M13 25H18','ink')+O(25,22,6.4,'a','h')+O(25,22,3.8,'shade','g')+P('M29 27 32 31 30 33 27 28Z','g','h')+D(24,21,1));
add('study:行政:records','administration',()=>P('M9 13H25V27H11Q9 25 9 22Z','a','h')+P('M15 10H29V30H15Z','g','h')+L('M18 14H26M18 18H26M18 22H26M18 26H23','ink')+L('M11 17H13M11 21H13M11 25H13','h')+O(26,26,2.2,'a','ink'));
add('study:行政:relief','administration',()=>P('M9 23Q20 18 31 23L28 28Q20 32 12 28Z','g','h')+P('M13 22Q20 12 27 22','a','h')+P('M17 17 15 12 19 15 20 10 22 16 26 12 24 18','none','g',1.6)+L('M14 26Q20 28 26 26','ink')+D(20,23,1.1));
add('study:行政:policy','administration',()=>P('M20 8 31 16 29 30H11L9 16Z','a','h')+P('M20 12 26 17 20 23 14 17Z','g','h')+L('M20 23V29M14 17H9M26 17H31','h')+O(20,17,2,'shade','ink')+L('M14 26H17M23 26H26','g'));
add('study:行政:govern','administration',()=>P('M11 27 11 16 20 9 29 16V27Z','a','h')+P('M16 17H24V29H16Z','g','h')+L('M20 19V28M12 27H28','ink')+P('M22 11 27 8 30 12 26 15Z','g','h')+L('M9 30H31','g',1.8)+D(20,13,1));
// 军事：盾甲、战旗、车马、营阵、军械。图标并非武器操作图。
add('study:军事:core','military',()=>P('M20 9 30 13V21Q29 28 20 32Q11 28 10 21V13Z','g','h')+P('M20 14 25 16 24 24 20 27 16 24 15 16Z','a','ink')+P('M20 16 22 21 20 25 18 21Z','h','ink')+L('M12 14 16 14M24 14H28','ink'));
add('study:军事:drill','military',()=>P('M11 10 15 12V30H11Z','g','h')+P('M18 8 22 10V30H18Z','a','h')+P('M25 10 29 12V30H25Z','g','h')+L('M8 22H32M8 26H32','h',1.6)+D(13,16,1.1,'ink')+D(20,15,1.1,'ink')+D(27,16,1.1,'ink'));
add('study:军事:logistics','military',()=>P('M8 17H27V25H8Z','a','h')+P('M11 13H23L27 17H8Z','g','h')+O(13,27,4,'g','ink')+O(24,27,4,'g','ink')+D(13,27,1.3,'ink')+D(24,27,1.3,'ink')+L('M27 22 32 20 34 22','h',1.6)+L('M14 17V24M21 17V24','ink'));
add('study:军事:discipline','military',()=>P('M20 8 29 13V23L20 31 11 23V13Z','a','h')+P('M14 20 18 24 26 15','none','g',3)+L('M14 13 20 11 26 13M14 27 20 30 26 27','h')+D(20,9,.9));
add('study:军事:fortification','military',()=>P('M8 14H12V18H17V14H22V18H27V14H32V30H8Z','g','h')+P('M16 30V24Q20 19 24 24V30Z','shade','ink')+L('M8 21H32M8 25H15M25 25H32M13 21V25M28 21V25','ink',1.4)+P('M18 11 20 8 22 11','a','h'));
add('study:军事:strategy','military',()=>P('M10 13 15 10 20 13 25 10 30 13V28L25 31 20 28 15 31 10 28Z','g','h')+L('M15 10V31M20 13V28M25 10V31','ink',1.1)+P('M13 25 26 15 26 20M26 15 21 15','none','a',2.5)+O(13,25,1.5,'shade','h')+D(27,23,1.2,'ink'));
add('study:军事:recon','military',()=>P('M8 20Q20 8 32 20Q20 32 8 20Z','a','h')+O(20,20,5.5,'g','h')+O(20,20,2.8,'shade','ink')+D(21,18,.9)+L('M12 20H15M25 20H28M20 11V14M20 26V29','h')+L('M10 13 13 15M30 13 27 15','g'));
add('study:军事:command','military',()=>P('M12 9H15V31H12Z','g','h')+P('M15 10H31L28 17 31 23H15Z','a','h')+P('M20 13 25 16 20 20 17 16Z','g','h')+L('M13 30H21M15 10V23','ink')+O(13.5,9,1.7,'g','h'));
add('study:军事:morale','military',()=>P('M9 20Q13 12 20 14Q27 12 31 20L28 28H12Z','a','h')+P('M14 24Q20 18 26 24L24 29H16Z','g','h')+O(14,16,3,'g','h')+O(26,16,3,'g','h')+O(20,12,3.2,'g','h')+L('M16 28H24','ink'));
add('study:军事:campaign','military',()=>P('M9 28 14 18 21 16 24 10 30 13 31 21 27 23 23 18 19 24 21 30H15L14 25 10 31Z','a','h')+P('M24 10 26 7 29 10 30 15 26 13Z','g','h')+L('M19 18 22 22M25 12 28 16M27 18H30','ink')+D(28,15,.85,'h')+L('M9 31H31','g'));
// 外交：信使、礼器、对话及互信关系。
add('study:外交:core','diplomacy',()=>P('M9 11H25L29 16V25H18L13 29V25H9Z','a','h')+P('M21 15H31V28H28L24 32V28H20Z','g','h')+L('M13 16H23M13 20H20M24 20H28M24 24H28','ink')+D(11,13,.9));
add('study:外交:negotiation','diplomacy',()=>P('M9 13 16 10 23 17 19 22 14 20 11 23 8 19Z','a','h')+P('M31 13 24 10 17 17 21 22 26 20 29 23 32 19Z','g','h')+P('M15 19 20 23 25 19 28 22 26 25 23 24 20 27 17 24 14 25 12 22Z','g','h')+L('M18 23 20 25M23 22 25 24','ink'));
add('study:外交:etiquette','diplomacy',()=>P('M13 10H27L29 15 25 18H15L11 15Z','g','h')+P('M17 18H23V26L27 29H13L17 26Z','a','h')+E(20,13,5,2.5,'shade','ink')+L('M13 29H27M18 19V25M22 19V25','h')+D(10,19,1.1)+D(30,19,1.1));
add('study:外交:mediation','diplomacy',()=>P('M9 14H18V26H9Z','a','h')+P('M22 14H31V26H22Z','g','h')+P('M16 17 24 20 16 23Z','shade','h')+L('M12 17 16 20 12 23M28 17 24 20 28 23','ink')+O(20,20,2,'g','h')+L('M12 29H28','g'));
add('study:外交:networks','diplomacy',()=>L('M20 10 11 17 14 28 26 28 29 17 20 10M11 17 26 28M29 17 14 28M20 10V21M14 28 20 21 26 28','h',1.4)+O(20,10,3.1,'g','h')+O(11,17,3,'a','h')+O(29,17,3,'a','h')+O(14,28,3,'g','h')+O(26,28,3,'g','h')+O(20,21,2.8,'shade','h'));
add('study:外交:counsel','diplomacy',()=>P('M10 12H27V29H10Z','g','h')+L('M13 16H23M13 20H22M13 24H19','ink')+P('M23 23 28 15 31 12 31 17 28 22 24 26 21 28Z','a','h')+L('M23 25 28 19','ink')+D(29,10,1.2));
add('study:外交:debate','diplomacy',()=>P('M9 11Q16 9 18 15L17 20 20 23H15V29H9Z','a','h')+P('M31 11Q24 9 22 15L23 20 20 23H25V29H31Z','g','h')+D(15,16,1,'ink')+D(25,16,1,'ink')+L('M18 11 22 8M18 27 22 30','h',1.6)+L('M18 20H22','g',1.3));
add('study:外交:coalition','diplomacy',()=>P('M9 11H14V30H9Z','g','h')+P('M26 11H31V30H26Z','g','h')+P('M14 12H21L25 17 20 20H14Z','a','h')+P('M26 12H19L15 17 20 20H26Z','g','h')+P('M20 20 24 24 20 28 16 24Z','shade','h')+L('M8 31H32','g'));
add('study:外交:confidence','diplomacy',()=>O(16,20,7.2,'none','g',3.3)+O(24,20,7.2,'none','a',3.3)+O(16,20,7.2,'none','h',.9)+P('M19 13Q24 10 28 14M21 27Q16 30 12 26','none','g',1.8)+D(20,20,1.7,'h')+D(13,10,.9)+D(27,30,.9));
add('study:外交:statescraft','diplomacy',()=>O(20,20,10,'a','h')+P('M20 10Q15 14 15 20Q15 26 20 30M20 10Q25 14 25 20Q25 26 20 30','none','ink',1.4)+L('M10 20H30M12 15H28M12 25H28','ink')+P('M20 8 22 17 31 20 22 23 20 32 18 23 9 20 18 17Z','g','h')+O(20,20,2,'shade','ink'));
const TRAIT_BADGES_V021=Object.freeze(icons);
const traitBadgeV021=id=>Object.hasOwn(TRAIT_BADGES_V021,id)?TRAIT_BADGES_V021[id]:null;
root.TRAIT_BADGES_V021=TRAIT_BADGES_V021;root.traitBadgeV021=traitBadgeV021;
if(typeof module!=='undefined')module.exports={TRAIT_BADGES_V021,traitBadgeV021};
})(typeof globalThis==='undefined'?this:globalThis);
