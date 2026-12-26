/* V0.23: one scoped person-preview surface for every existing data-person link. */
(function(root){
 'use strict';
 if(!root||typeof document==='undefined'||root.V023PersonPreview)return;
 const selector='[data-person]', tooltipId='v023-person-preview';
 function viewModel(id){
  if(typeof roleAccess==='undefined'||typeof BY==='undefined'||typeof ledger==='undefined'||!roleAccess.canSeePerson(id))return null;
  const person=BY[id],seat=roleAccess.visibleSeat(id);if(!person||!seat)return null;
  const current=roleAccess.get(),self=current.actor===id,emperor=roleAccess.isEmpire(current);
  const full=self||emperor||(typeof r11VisibleSeats==='function'&&r11VisibleSeats(id,self).length===(ledger.officeSeats?.(id)||[]).length);
  const d=ledger.developmentProfile?.(id),mods=d?.modifiers||{};
  const stats=Object.entries(PEOPLE_V04.effectiveStats(person,mods));
  const title=full&&typeof ledger.conclusion==='function'?ledger.conclusion(id):typeof r11SeatTitle==='function'?r11SeatTitle(seat):seat.office;
  const where=seat.area==='全国'||seat.area==='帝国'?'长安朝廷':seat.area?(typeof nameOf==='function'?nameOf(seat.area):seat.area):'暂无实任';
  // The exact same complete-power rule as the full dossier; no private treasury or pay data.
  const powerProfile=full?ledger.career?.profile?.(id):null,power=powerProfile?.power??null;
  const favor=!self&&ledger.interactionReachable?.(id)?ledger.relationships?.favor?.(id,current.actor):null;
  const traits=Array.isArray(d?.traits)?d.traits:[];
  return {person,title:title||seat.office||'未任',where,stats,base:PEOPLE_V04.stats(person),mods,power,powerProfile,favor,traits,self,portrait:typeof portraitV013==='function'?portraitV013(person):null};
 }
 function node(tag,cls,content){const e=document.createElement(tag);if(cls)e.className=cls;if(content!==undefined&&content!==null)e.textContent=String(content);return e;}
 function compose(m){
  const box=node('div','v023-preview'),header=node('div','v023-preview-header'),portrait=node('div','v023-preview-portrait'),p=m.person;
  const surname=node('span','v023-preview-monogram',(p.name||'？').slice(0,1));portrait.append(surname);
  if(m.portrait){
   const img=node('img','');img.src=m.portrait;img.alt='';img.width=72;img.height=72;
   img.addEventListener('error',()=>img.remove(),{once:true});portrait.append(img);
  }
  const details=node('div','v023-preview-headtext');
  details.append(node('small','v023-preview-kicker',(m.self?'当前扮演 · ':'人物略传 · ')+(m.person.identity||m.person.era||'群英会')));
  details.append(node('h3','',p.name||'未名'));
  details.append(node('div','v023-preview-office',m.title));
  details.append(node('small','v023-preview-meta',[p.age!=null?p.age+' 岁':'',p.sex,p.era,m.where].filter(Boolean).join(' · ')));
  header.append(portrait,details);box.append(header);
  const stats=node('div','v023-preview-stats');stats.setAttribute('aria-label','人物六维能力（含特质修正；100点为条形参考，成长无上限）');
  for(const [label,value] of m.stats){
   const stat=node('div','v023-preview-stat'+(value>100?' r24-stat-over':'')), bar=node('span','v023-preview-bar');
      bar.style.setProperty('--v023-progress',Math.min(100,value)+'%');stat.append(node('small','',label),node('b','',value),bar);
   const attrNames={军事:'military',行政:'administration',外交:'diplomacy',廉洁:'integrity'},key=attrNames[label],base=m.base?.[label]??value,trait=key?(m.mods?.[key]||0):0,gear=key?(m.person.equipmentModifiers?.[key]||0):0;
   stat.dataset.v021TipTitle=label;stat.dataset.v021Tip=['基础值：'+base,'特质修正：'+(trait>=0?'+':'')+trait,'随身装备修正：'+(gear>=0?'+':'')+gear,'有效值：'+value,'能力成长不封顶；条形仅以100点为参考。'].join('\n');stats.append(stat);
  }
  box.append(stats);
  const metrics=node('div','v023-preview-metrics');
    if(Number.isFinite(m.power)){const item=node('div','');item.append(node('small','','累积权势'),node('b','',typeof fmt==='function'?fmt(m.power):m.power));
   if(typeof r22PowerDetail==='function'&&m.powerProfile){item.dataset.v021TipTitle='累积权势';item.dataset.v021Tip=r22PowerDetail(m.powerProfile,typeof r11VisibleSeats==='function'?r11VisibleSeats(p.id,m.self):[]);}metrics.append(item);}
  if(Number.isFinite(m.favor)){const item=node('div','');item.append(node('small','','对我的好感'),node('b','',m.favor));item.dataset.v021TipTitle='对我的好感';item.dataset.v021Tip='当前好感：'+m.favor+'\n这是此人物对当前扮演者的单向实际好感；双方好感独立记录。';metrics.append(item);}
  if(metrics.childElementCount)box.append(metrics);
  if(m.traits.length){
   const traits=node('div','v023-preview-traits');traits.append(node('small','','特质'));
   const list=node('div','v023-preview-traitlist');   for(const trait of m.traits.slice(0,4)){const chip=node('span','',trait.name||trait.id||'未名');chip.dataset.v021TipTitle=trait.name||trait.id||'人物特质';chip.dataset.v021Tip=[trait.category,trait.rarity,'等级 '+(trait.level||1)+' / '+(trait.maxLevel||1),trait.description||''].filter(Boolean).join('\n');list.append(chip);}
   if(m.traits.length>4)list.append(node('span','v023-preview-more','另 '+(m.traits.length-4)+' 项'));traits.append(list);box.append(traits);
  }
    const footer=node('div','v023-preview-foot'),word=node('small','','条形以100点为基准'),open=node('button','v023-preview-open','查阅完整人物 ›');open.type='button';open.onclick=()=>{if(typeof roleAccess!=='undefined'&&roleAccess.canSeePerson(p.id)&&typeof roleShowPerson==='function'){root.V021DetailTooltip?.hide();roleShowPerson(p.id);}};footer.append(word,open);box.append(footer);
  return box;
 }
 function build(el){
  const id=el.dataset.person;
  const vm=typeof roleAccess!=='undefined'&&typeof roleAccess.withSnapshot==='function'?roleAccess.withSnapshot(()=>viewModel(id)):viewModel(id);
  if(!vm)return null;const card=compose(vm);card.dataset.actor=id;return card;
 }
 root.V023PersonPreview=Object.freeze({hide:()=>root.V021DetailTooltip?.hide()});
 root.V021DetailTooltip?.registerProvider({selector,id:tooltipId,build,action:()=>true});
})(typeof window==='undefined'?null:window);