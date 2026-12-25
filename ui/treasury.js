/* One independent annual budget per province. Stock and deltas use whole coins and shi. */
function makeTreasury(world, counties, seats, officers, closedFerries){
 const books={}, plans={};
 const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
 for(const p of world.provinces){
  const keys=Object.keys(counties).filter(k=>k.startsWith(p.name+'/'));
  plans[p.name]={keys,year:1,audit:'',report:''};
  for(const k of keys){
   const pop=+counties[k].population;
   books[k]={money:Math.round(pop*.055),grain:Math.round(pop*.04),support:70,readiness:65,tax:1,army:1};
  }
 }
 function forecast(key){
  const name=key.split('/')[0],plan=plans[name],state=books[key],r=counties[key];
  const staff=seats.staff[key],gov=seats.provinces[name],chief=seats.commanderies[key];
  const pop=+r.population,share=pop/gov.population;
  const {troops,horses}=staff.郡尉;
  const levy=[.78,1,1.26][state.tax], drill=[.7,1,1.45][state.army];
  const skill=officers[staff.郡尉.actor].dims.意志;
  const inspector=officers[gov.州监察使.actor].dims.洞察;
  const stateAudit=plan.audit==="州府";
  const risk=clamp(Math.round(34-(chief.admin+staff.郡丞.admin+gov.州长史.admin)/9+state.tax*3),4,32);
  const relief=plan.audit===key?Math.min(risk,Math.round(inspector/6)):0;
  const collected=levy*(1-(risk-relief)/100)*(.68+state.support/200);
  const harvest=[1,2,3].reduce((n,i)=>n+(['稻','麦','粟','黍','豆'].includes(r['product'+i])?+r['annual'+i]:0),0);
  const affected=closedFerries(key);
  const gross=Math.round(pop*.143*collected*(.83+staff.郡丞.admin/380));
  const tradeLoss=Math.round(gross*Math.min(.3,affected.length*.15));
  const revenue=gross-tradeLoss;
  const food=Math.round((pop*.045+harvest*.19)*collected*(.87+gov.州录事参军.admin/450));
  const farm=state.army===0?troops*8:0;
  const civil=Math.round(pop*(.082-gov.州牧.admin/4000));
  const pay=Math.round((troops*22+horses*12)*drill);
  const supply=Math.round((troops*16+horses*24)*drill);
  const savings=stateAudit?Math.round(share*gov.州司马.troops*18*inspector/700):0;
  const provincePay=Math.round(share*gov.州司马.troops*18)-savings;
  const provinceGrain=Math.round(share*(gov.州司马.troops*15+gov.州司马.horses*20)*(stateAudit?1-inspector/700:1));
  const expense=civil+pay+provincePay, use=supply+provinceGrain+Math.round(pop*.025);
  const cash=revenue-expense, grain=food+farm-use;
  const unpaid=state.money+cash<0, hungry=state.grain+grain<0;
  const support=clamp(state.support+[8,1,-10][state.tax]+Math.floor((chief.admin-60)/12)-(hungry?15:0)-(unpaid?6:0),10,100);
  const readiness=clamp(state.readiness+[-10,0,10][state.army]+Math.round((skill+gov.州司马.admin-140)/22)-(hungry?18:0)-(unpaid?18:0),10,100);
  return {key,pop,affected,tradeLoss,savings,treasury:state.money,store:state.grain,troops,horses,revenue,food,farm,expense,use,cash,grain,
   civil,pay,provincePay,supply,provinceGrain,risk,relief,support,readiness,unpaid,hungry};
 }
 function total(name){
  const rows=plans[name].keys.map(forecast),sum={rows};
  for(const col of ['tradeLoss','savings','pop','treasury','store','troops','horses','revenue','food','farm','expense','use','cash','grain','civil','pay','provincePay','supply','provinceGrain'])
   sum[col]=rows.reduce((n,r)=>n+r[col],0);
  const army=seats.provinces[name].州司马;
  sum.troops+=army.troops;sum.horses+=army.horses;
  return sum;
 }
 function settle(name){
  const plan=plans[name],{rows}=total(name);
  for(const r of rows){
   const b=books[r.key];
   b.money=Math.max(0,b.money+r.cash);b.grain=Math.max(0,b.grain+r.grain);
   b.support=r.support;b.readiness=r.readiness;
  }
  const shortages=rows.filter(r=>r.unpaid||r.hungry).map(r=>counties[r.key].name);
  plan.report='第 '+plan.year+' 年已结算 · '+(shortages.length?'钱粮未足，民心与战备受损　'+shortages.join('、'):'各郡钱粮足额拨付');
  plan.year++;plan.audit='';
 }
 return {plans,books,forecast,total,settle};
}
