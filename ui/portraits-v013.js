/* V0.13 original art for the initial historical roster. Tied to person ID and name, never the office. */
const PORTRAITS_V013=Object.freeze({"P0001":"刘秀","P0178":"张居正","P0163":"魏征","P0031":"房玄龄","P0105":"萧何","P0002":"桑弘羊","P0205":"欧阳修","P0214":"郭子仪","P0112":"包拯","P0144":"李冰","P0028":"刘秉忠","P0186":"荀彧","P0228":"曹操","P0050":"马援","P0034":"张轨","P0084":"袁绍","P0019":"孔融","P0179":"陶谦","P0133":"王浑","P0253":"刘虞","P0123":"刘表","P0153":"孙权","P0167":"刘备"});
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
