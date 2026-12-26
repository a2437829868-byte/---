/* V0.28.1 汉廷礼制纹章：十三州按统一朝廷铸章规制，主纹取各自风物，
 * 帝国为更高一等金龙日月玺章。原创矢量，不取现成国徽、欧洲盾牌或现代政府标识。
 * 无外部图、SVG ID、字体依赖；所有装饰为固有路径，重复使用安全。 */
(function(root){
'use strict';
const P=(d,f,s='#36271a',w=1.15,extra='')=>'<path d="'+d+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round" '+extra+'/>';
const O=(x,y,r,f,s='#36271a',w=1.1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'"/>';
const R=(x,y,w,h,f,s='#36271a',r=0,sw=1.15)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+sw+'"/>';
const L=(d,s='#e9c785',w=1.2)=>P(d,'none',s,w);
const G=(x,y,scale,art)=>'<g transform="translate('+x+' '+y+') scale('+scale+')">'+art+'</g>';
const gold='#d9b476',bright='#f5d69a',aged='#a97540',deep='#382a1d',darkGold='#8f6138';
const ground={
 '直隶':'#762e25','豫州':'#304c3b','兖州':'#244c50','雍州':'#5b3c2d',
 '凉州':'#65412c','冀州':'#3b4d41','青州':'#25435a','徐州':'#385347',
 '并州':'#3d4c36','幽州':'#293a4c','荆州':'#28554a','扬州':'#26535c','益州':'#2b503f'
};
const glyph=(d,f=gold,s=deep,w=1.25)=>P(d,f,s,w);
const hi=d=>L(d,bright,1.15),etch=d=>L(d,darkGold,1.15),ink=d=>L(d,deep,1.2);
const stem=(x,y,angle=0,scale=1)=>'<g transform="translate('+x+' '+y+') rotate('+angle+') scale('+scale+')">'+
 L('M0 13Q1 2 0 -12',bright,1.65)+glyph('M0 -14Q-5 -10 0 -6Q5 -10 0 -14Z',bright)+
 glyph('M1 -1Q-7 -7 -7 -3Q-5 2 1 3Q7 0 7 -5Q3 -4 1 -1Z',gold)+
 glyph('M1 7Q-6 1 -7 5Q-5 9 1 10Q7 6 7 2Q3 3 1 7Z',gold)+'</g>';
function hanRoof(x,y,w,h){
 const m=x+w/2,r=x+w,t=y-h;
 return glyph('M'+x+' '+y+'Q'+(x+5)+' '+(y-1)+' '+(m-6)+' '+(t+2)+'Q'+m+' '+(t-1)+' '+(m+6)+' '+(t+2)+'Q'+(r-5)+' '+(y-1)+' '+r+' '+y+'L'+(r-2)+' '+(y+3)+'H'+(x+2)+'Z',gold)+
 hi('M'+(x+4)+' '+(y+1)+'H'+(r-4))+etch('M'+(m-4)+' '+(t+2)+'L'+(m-9)+' '+y+'M'+(m+4)+' '+(t+2)+'L'+(m+9)+' '+y);
}
function wave(d){return L(d,gold,3)+L(d,bright,.8);}
const emblem=Object.create(null);
function province(key,motif,art){
 // A single court-issued chassis: eight-lobed bronze mirror, fine gold
 // rim, four directional studs and the same red/gold seal detail at base.
 const color=ground[key];
 const outer='M32 2L41 4 46 8 54 11 58 19 61 26 62 32 60 41 56 46 53 54 45 58 38 61 32 62 23 60 18 56 10 53 6 45 3 38 2 32 4 23 8 18 11 10 19 6 26 3Z';
 const ring=P(outer,'#7d4d29','#f0cc87',1.65)+O(32,32,27.8,'#b28652',deep,1.2)+
 O(32,32,25.7,color,'#f3d192',1.1)+O(32,32,23.7,'none','#977246',.8)+
 // Four brief court cloud/lei engravings, no modern or foreign heraldry.
 glyph('M28 6H36L32 10Z',bright,deep,.7)+glyph('M28 58H36L32 54Z',bright,deep,.7)+
 glyph('M6 28V36L10 32Z',bright,deep,.7)+glyph('M58 28V36L54 32Z',bright,deep,.7)+
 L('M12 16L16 12M48 12L52 16M12 48L16 52M48 52L52 48','#f1cd8b',1.25)+
 L('M10 20A25 25 0 0 1 23 9','#fff1c7',.65)+
 L('M41 55A25 25 0 0 0 55 41','#87603a',.9);
 const body=ring+'<g transform="translate(32 32) scale(.94) translate(-32 -32)">'+art+'</g>';
 emblem[key]=Object.freeze({motif,body});
}
province('直隶','京阙受命 · 长安宫城',
 glyph('M15 43H49V47H15Z',aged)+glyph('M13 47H51L54 51H10Z',gold)+
 R(17,31,30,13,gold,deep)+R(21,32,4,12,bright,deep,.5,1)+R(39,32,4,12,bright,deep,.5,1)+
 glyph('M27 43V36Q32 32 37 36V43Z','#762e25',deep,1.1)+
 hanRoof(12,29,40,12)+R(23,18,18,10,aged,deep)+hanRoof(20,18,24,7)+
 R(29,29,6,4,bright,deep,0,1)+hi('M16 48H48M26 26H38'));
province('豫州','中原嘉禾 · 田畴丰穰',
 stem(19,30,-24,.96)+stem(32,26,0,1.18)+stem(45,30,24,.96)+
 glyph('M14 47Q32 38 50 47L46 51Q32 47 18 51Z',aged)+
 hi('M17 47Q32 42 47 47')+glyph('M26 42L32 39 38 42 36 47 28 47Z',bright)+
 etch('M30 44H34'));
province('兖州','岱宗济水 · 五岳礼山',
 glyph('M10 41L21 26 31 10 43 29 54 41Z',gold)+
 glyph('M21 41L31 10 31 28 37 33 30 41Z',aged)+
 hi('M24 22L31 10 38 22')+ink('M18 34L24 36 20 41M40 32L46 36')+
 wave('M11 44Q18 40 25 44T39 44T53 44')+
 wave('M16 49Q23 45 30 49T44 49')+O(45,16,3.6,bright,deep,.9));
province('雍州','陇右神骏 · 牧野',
 glyph('M15 49L18 35Q13 27 17 17L26 11 36 16 40 11 41 21 50 29 52 35 47 41 39 40 34 35 29 45 33 51H16Z',gold,deep,1.5)+
 glyph('M17 17Q23 10 28 13L34 18 27 20 23 31 25 39 18 43 15 36Z',aged,deep)+
 hi('M22 16L29 14M30 44L27 47M38 28L44 31')+
 O(42,28,1.55,deep,bright,.55)+ink('M47 35H50M34 35L39 39'));
province('凉州','河西驼铃 · 西陲',
 glyph('M10 35L15 30 20 31 25 22 31 29 37 24 42 32 45 30 46 23 45 17 49 14 53 18 51 22 50 34 46 39 42 39 44 50H40L36 41H29L27 50H23L23 41H18L16 50H12L13 40 10 40Z',gold,deep,1.35)+
 ink('M25 29L28 36M35 32L34 36')+hi('M17 34H39M47 20L49 17')+
 O(48.5,18.4,1,deep,'none')+O(18,16,6,bright,deep,.9)+
 glyph('M18 10Q12 18 22 21Q10 24 10 16Q10 10 18 10Z',aged,deep,.7)+L('M11 52H53',gold,1.4));
province('冀州','太行铁山 · 平野冶赋',
 glyph('M10 37L24 12 33 27 41 16 54 37Z',gold)+glyph('M13 36L24 12 26 26 22 32 25 37Z',aged)+hi('M20 19L24 12 29 21M37 23L41 16 45 23')+
 glyph('M13 40L25 34 38 39 35 45 18 46Z',aged)+glyph('M20 43L26 40 32 42 29 45H23Z',bright,deep,.85)+
 glyph('M27 45L41 37 52 43 48 50H31Z',gold)+hi('M31 45L42 40 49 43')+
 L('M14 51H49',bright,1.3));
province('青州','海岱鱼盐 · 东海',
 // Two mirrored but independent fish, crossed in the old bronze motif manner.
 glyph('M12 26L19 28Q31 14 44 24L52 18 51 32 44 29Q31 40 19 31Z',gold,deep,1.4)+
 O(22,28,1.55,deep,bright,.6)+ink('M31 23Q28 27 31 31M36 23L41 27 36 30')+
 glyph('M52 39L45 37Q33 51 20 41L12 47 13 33 20 36Q33 25 45 34Z',aged,deep,1.3)+
 O(42,37,1.5,deep,bright,.5)+hi('M26 42L22 39M38 36Q40 39 38 42')+
 O(43,13,4,bright,deep,.8)+wave('M17 51Q24 48 31 51T45 51'));
province('徐州','泗淮交会 · 稻田水陌',
 // Interlaced water courses in heraldic bands with a raised rice ear.
 glyph('M15 12H22L31 22 30 31 14 45 9 40 24 27V23Z',aged,deep,1.2)+
 glyph('M41 12H48L40 23V27L55 40 50 45 34 31 33 22Z',gold,deep,1.2)+
 hi('M18 15L28 25 27 30 13 43M45 15L36 25 37 30 51 43')+
 glyph('M11 46Q31 37 53 46L50 50Q32 46 14 50Z',bright)+
 stem(32,25,0,.7)+wave('M19 53Q32 49 45 53'));
province('并州','雁门关戍 · 北岳雄关',
 glyph('M9 36L18 13 29 29 35 29 46 13 55 36Z',aged)+
 hi('M15 22L18 13 23 23M41 23L46 13 50 22')+
 glyph('M12 31H17V25H22V31H28V25H36V31H42V25H47V31H52V50H12Z',gold,deep,1.4)+
 glyph('M25 50V40Q32 32 39 40V50Z','#3d4c36',deep,1.45)+
 ink('M13 36H51M13 43H24M40 43H51M18 36V42M46 36V42M19 43V50M45 43V50')+
 hi('M13 34H51M27 41Q32 36 37 41'));
province('幽州','燕山烽燧 · 北境',
 glyph('M17 48L23 27H41L47 48Z',gold,deep,1.4)+glyph('M20 23H25V18H29V23H35V18H39V23H44V30H20Z',bright)+
 glyph('M28 35H36V44H28Z','#293a4c',deep,1.2)+
 ink('M23 34H41M21 43H26M38 43H43')+hi('M20 48H44M22 27H42')+
 glyph('M27 17Q22 12 29 8Q26 15 33 13L36 8Q41 12 38 17Z',aged,deep,.9)+
 glyph('M10 17Q15 12 20 17Q25 12 30 17Q22 16 20 22Q16 16 10 17ZM40 13Q44 9 47 13Q51 9 55 13Q49 12 47 18Q44 12 40 13Z',gold,deep,.85));
province('荆州','江汉莲荷 · 洞庭',
 glyph('M11 33Q15 20 26 31L32 43Q19 43 11 33Z',aged)+
 glyph('M53 33Q49 20 38 31L32 43Q45 43 53 33Z',aged)+
 glyph('M16 29Q13 19 24 21L32 10 40 21Q51 19 48 29Q44 42 32 44Q20 42 16 29Z',gold,deep,1.4)+
 glyph('M24 29Q23 18 32 12Q41 18 40 29L32 42Z',bright)+
 etch('M32 18V39M17 28L30 42M47 28L34 42')+
 wave('M11 48Q18 44 25 48T39 48T53 48')+L('M23 53H41',bright,1.3));
province('扬州','江东漕帆 · 吴越',
 glyph('M10 39H54L47 49Q32 54 17 49Z',aged,deep,1.5)+
 hi('M13 42H51')+L('M31 10V39',gold,2.7)+
 glyph('M32 14L49 35H32Z',bright)+glyph('M29 20L16 35H29Z',gold)+
 etch('M35 19L43 31M25 25L20 32')+glyph('M32 10L42 12 32 16Z',aged)+
 wave('M13 53Q21 49 29 53T45 53'));
province('益州','蜀山岷水 · 鱼嘴分流',
 glyph('M8 36L18 12 27 24 37 9 55 36Z',aged)+
 glyph('M12 35L18 12 22 24 17 28 20 35Z',gold)+
 hi('M15 20L18 12 23 20M31 18L37 9 43 20')+
 // Golden stylized channel bifurcates around the fish-mouth splitter.
 glyph('M48 24Q35 31 27 35Q16 41 9 46L15 52Q25 45 34 41Q42 35 53 29Z',bright,deep,1.15)+
 glyph('M31 40Q41 40 54 44L52 51Q38 47 26 46Z',gold,deep,1.1)+
 glyph('M25 47L31 38 42 33 35 43 42 46 30 46Z',aged,deep,1)+
 hi('M15 48Q26 40 33 38M39 44L50 47'));
// Imperial degree: more gold, a distinct crown-shaped outer disc, ritual
// jade ring, flying clouds, a coiled horned dragon and paired celestial signs.
const imperialRim=
 P('M32 1L38 5 44 3 48 8 54 8 56 14 61 18 59 25 63 32 59 39 61 46 55 49 54 56 47 56 43 61 36 59 32 63 27 59 20 61 16 56 10 56 8 49 3 46 5 39 1 32 5 25 3 18 8 14 10 8 16 8 20 3 26 5Z','#9f642c','#ffdfa0',1.65)+
 O(32,32,28.4,'#e7b865','#74451f',1.4)+O(32,32,25.7,'#702b24','#fff0b0',1.4)+O(32,32,23.8,'none','#d4a257',1.0)+
 // Twin bands of repetitive cloud-scroll relief evoke a Han gilt mirror.
 glyph('M11 19Q8 14 13 12Q16 12 17 15L19 11 22 13 19 18 16 18 14 15Z',bright,deep,.7)+
 glyph('M53 19Q56 14 51 12Q48 12 47 15L45 11 42 13 45 18 48 18 50 15Z',bright,deep,.7)+
 glyph('M11 45Q8 50 13 52Q16 52 17 49L19 53 22 51 19 46 16 46 14 49Z',bright,deep,.7)+
 glyph('M53 45Q56 50 51 52Q48 52 47 49L45 53 42 51 45 46 48 46 50 49Z',bright,deep,.7)+
 O(7,32,2.2,bright,deep,.8)+O(57,32,2.2,bright,deep,.8)+O(32,6.4,2.2,bright,deep,.8)+O(32,57.5,2.2,bright,deep,.8);
const dragon=
 O(33,31,7.8,'#f8d47e','#67321d',1.2)+O(33,31,4.5,'#d99743','#ffecb1',.9)+
 glyph('M15 22L18 17 22 19 25 14 29 15 31 19 27 22 23 23Q33 17 43 24Q54 32 45 42Q37 51 25 46L18 42 14 36 19 30 26 33 22 37 24 41Q33 47 41 39Q47 34 40 28Q34 25 28 29L22 30 18 26 13 27 10 23Z',gold,deep,1.7)+
 glyph('M20 17L17 11 23 13 25 9 29 12 27 17Z',bright,deep,1)+
 glyph('M27 21L34 16 36 20 30 24Z',aged,deep,.9)+
 glyph('M30 43L26 49 20 48 16 53 14 49 18 44Z',bright,deep,.9)+
 glyph('M43 43L49 46 48 50 43 49 39 46Z',aged,deep,.85)+
 glyph('M45 25L51 22 53 26 50 30 46 28Z',bright,deep,.9)+
 O(22,21,1.5,deep,bright,.55)+ink('M16 24L20 25M27 28L31 25M39 43L44 39M26 44L31 46M46 33L47 36')+
 hi('M31 21Q40 20 46 28M44 36Q41 43 34 44M16 35L20 32')+
 glyph('M41 12Q47 8 51 13Q47 11 46 16Q42 17 41 12Z',bright,deep,.8);
const crown=
 P('M18 7H46V11L43 13H21L18 11Z','#f2c77a',deep,1.2)+
 L('M20 9H44','#fff0c3',.95)+R(25,3.7,14,3.7,'#e2b166',deep,.8,.9)+
 L('M22 13V17M27 13V16M37 13V16M42 13V17','#f7d995',1.35)+
 O(22,17,1.2,bright,deep,.6)+O(42,17,1.2,bright,deep,.6);
const ritualBase=
 glyph('M23 51H41L44 54H20Z',aged,deep,1.0)+L('M24 52H40',bright,1.1)+
 L('M11 40Q8 42 11 46L15 44M53 40Q56 42 53 46L49 44','#f3cc80',1.55);
emblem['帝国']=Object.freeze({motif:'金龙抱日 · 汉廷礼制大徽',body:imperialRim+dragon+crown+ritualBase});
const IMPERIAL_HERALDRY_V0281=Object.freeze(emblem);
function imperialHeraldryV0281(area,options={}){
 if(typeof area!=='string'||!Object.hasOwn(emblem,area))return '';
 const o=options&&typeof options==='object'?options:{};
 const numeric=typeof o.size==='number'||typeof o.size==='string'?Number(o.size):NaN,size=Number.isFinite(numeric)&&numeric>0?Math.max(16,Math.min(160,Math.round(numeric))):44;
 const css=typeof o.className==='string'?o.className.trim().split(/\s+/).filter(x=>/^[A-Za-z0-9_-]+$/.test(x)).slice(0,5).join(' '):'';
 const cls='r272-region-badge'+(css?' '+css:'');
 return '<svg xmlns="http://www.w3.org/2000/svg" class="'+cls+'" viewBox="0 0 64 64" width="'+size+'" height="'+size+'" aria-hidden="true" focusable="false" data-r272-region-kind="province" data-r281-heraldry="'+(area==='帝国'?'empire':'province')+'"><title>'+area+' · '+emblem[area].motif+'</title>'+emblem[area].body+'</svg>';
}
const GAME_TITLE_V0281='奄有天下';
if(typeof module!=='undefined'&&module.exports)module.exports={imperialHeraldryV0281,IMPERIAL_HERALDRY_V0281,GAME_TITLE_V0281};
if(root){root.imperialHeraldryV0281=imperialHeraldryV0281;root.IMPERIAL_HERALDRY_V0281=IMPERIAL_HERALDRY_V0281;}
if(typeof document!=='undefined'){
 const mountBrand=()=>{
  const brand=document.querySelector('#masthead .v05-brand');if(!brand)return;
  const seal=brand.querySelector('.seal');
  if(seal){
   const mark=document.createElement('span');mark.className='r281-brand-mark';mark.setAttribute('role','img');mark.setAttribute('aria-label','中华帝国金龙纹章');
   mark.innerHTML=imperialHeraldryV0281('帝国',{size:40});seal.replaceWith(mark);
  }
  // Keep exact selectable/accessibility text, use the locally installed
  // Fangzheng ShuTi running-calligraphy face without redistributing it.
  const title=brand.querySelector('h1');if(!title)return;
  title.classList.add('r281-wordmark');title.setAttribute('aria-label',GAME_TITLE_V0281);
  title.replaceChildren(...Array.from(GAME_TITLE_V0281).map(char=>{
   const letter=document.createElement('span');letter.className='r281-wordmark-glyph';letter.textContent=char;return letter;
  }));
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountBrand,{once:true});else mountBrand();
}
})(typeof globalThis!=='undefined'?globalThis:this);
