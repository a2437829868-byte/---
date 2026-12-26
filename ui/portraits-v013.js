/* V0.20 original art: 23 initial and 54 additional historical roster characters. Tied to person ID and name, never the office. */
const PORTRAITS_V013=Object.freeze({"P0001":"刘秀","P0178":"张居正","P0163":"魏征","P0031":"房玄龄","P0105":"萧何","P0002":"桑弘羊","P0205":"欧阳修","P0214":"郭子仪","P0112":"包拯","P0144":"李冰","P0028":"刘秉忠","P0186":"荀彧","P0228":"曹操","P0050":"马援","P0034":"张轨","P0084":"袁绍","P0019":"孔融","P0179":"陶谦","P0133":"王浑","P0253":"刘虞","P0123":"刘表","P0153":"孙权","P0167":"刘备","P0246":"裴度","P0261":"卫青","P0189":"汲黯","P0254":"郭嘉","P0262":"许褚","P0197":"许劭","P0170":"程昱","P0263":"夏侯惇","P0093":"陈宫","P0091":"皇甫规","P0264":"皇甫嵩","P0041":"苏则","P0038":"盖勋","P0265":"班超","P0226":"段会宗","P0218":"沮授","P0266":"张郃","P0162":"田丰","P0147":"王修","P0267":"太史慈","P0071":"邴原","P0032":"陈登","P0268":"曹豹","P0206":"糜竺","P0176":"王允","P0269":"吕布","P0164":"孙资","P0157":"简雍","P0270":"公孙瓒","P0135":"卢植","P0094":"蒯良","P0271":"黄忠","P0053":"伊籍","P0248":"张昭","P0272":"吕蒙","P0198":"顾雍","P0190":"法正","P0273":"赵云","P0171":"蒋琬","P0058":"陈献章","P0110":"高士奇","P0199":"胡濙","P0051":"王韬","P0087":"阮元","P0114":"郭守敬","P0132":"马祖常","P0169":"柳贯","P0204":"王锡爵","P0210":"薛居正","P0233":"李光地","P0064":"李时珍","P0104":"王朴","P0149":"徐铉","P0203":"桑维翰"});
function portraitV013(p){
 if(!p||PORTRAITS_V013[p.id]!==p.name)return null;
 return 'portraits-v013/'+p.id+'.webp';
}
function r13PortraitMini(p,cssClass,fallback){
 const src=portraitV013(p);
 return src?'<span class="'+cssClass+' r13-portrait-mini"><img src="'+esc(src)+'" alt="'+esc(p.name)+'" width="48" height="48" loading="lazy"></span>':'<span class="'+cssClass+'">'+esc(fallback||'—')+'</span>';
}
function r13PortraitArt(p,s){
 const src=portraitV013(p);
 if(!src)return '<div class="r10-art-frame"><div class="r10-monogram">'+esc(p.name.slice(0,1))+'</div><small>'+esc(s.office||'候任')+'</small></div><span class="r10-art-caption">人物印记 · 暂无专属立绘</span>';
 return '<div class="r10-art-frame r13-has-portrait"><img class="r13-portrait" data-portrait-id="'+esc(p.id)+'" src="'+esc(src)+'" alt="'+esc(p.name)+'的原创历史人物立绘" width="512" height="512"></div><span class="r10-art-caption">原创立绘 · '+esc(s.office||'候任')+'</span>';
}
if(typeof module!=='undefined')module.exports={PORTRAITS_V013,portraitV013};
