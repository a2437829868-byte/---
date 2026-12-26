'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(__dirname+'/../ui/'+p,'utf8');
const html=read('map.html'),ctx=vm.createContext({console,assert,structuredClone});
const run=source=>vm.runInContext(source,ctx);
run('window=globalThis');
for(const [,file] of html.matchAll(/<script src="([^"]+)"/g))run(read(file));
const inline=html.split('<script>').pop().split('</script>')[0];
new vm.Script(inline);
run('const blocked=new Set();'+inline.slice(0,inline.indexOf('function renderStats')).replace('restoreGame();',''));
run(`
const points=Object.keys(CM).map(key=>({key,dot:{style:{},querySelector(){return this}}}));
const control={},keyBox={},$=id=>id==='localLens'?control:keyBox;
assert.equal(points.length,143);
const before=JSON.stringify(ledger.saveState());
for(const a of [...Object.keys(A.provinces),...Object.keys(CM)]){
 const out=hero(a,nameOf(a),'')+tabs(a,'summary')+summary(a);
 assert(!/undefined|NaN|null/.test(out),a+' invalid output');
 assert(out.includes('data-person='));
 assert(out.includes('data-roster')===!CM[a]);
 assert(out.includes('data-view="summary"'));
 assert(localTabs(a,'land').includes('data-tab="land"'));
 assert(localTabs(a,'orders').includes('data-tab="orders"'));
}
for(const mode of ['cash','grain','support','troops','pop','admin','']){
 control.value=mode;paintLocalLens();
 assert(points.every(p=>!p.dot.textContent.includes('NaN')&&!!p.dot.style.fill===!!mode));
}
const a='直隶',rows=ledger.total(a).rows.map(localRow),s=listState(a);
s.sort='pop';s.dir=-1;
assert(localTable(a,rows).includes('aria-sort="descending"'));
const zero={...rows[0],unpaid:false,hungry:false,cash:-1000};
assert.equal(localRow(zero).risk,0);
const alert=localRow({...zero,hungry:true});
assert(localIssues([alert]).includes('data-view="aid"'));
s.only=true;
assert(localTable(a,[zero,alert]).includes('1 / 2'));

const content={scrollTop:271},scroll={scrollLeft:88},roster={querySelector:()=>scroll};
const jump={dataset:{local:zero.key,view:'aid'}}, back={dataset:{local:a,view:'summary'}};
let opened;
renderGov=(area,tab)=>{opened=[area,tab];content.scrollTop=0;scroll.scrollLeft=0;};
const root={querySelector:q=>q==='.gov-content'?content:q==='.ld-scroll'?scroll:roster,querySelectorAll:()=>[jump,back]};
bindLocalDesk(root,a);
jump.onclick();
assert.equal(opened[0],zero.key);
assert.equal(opened[1],'fiscal');
assert.equal(v06FinanceView(zero.key),'aid');
assert(fiscalPanel(zero.key).includes('data-v06-aid-submit'));
root.querySelector=q=>q==='[data-roster]'?null:q==='.gov-content'?content:scroll;
bindLocalDesk(root,zero.key);
back.onclick();
assert.equal(content.scrollTop,271);
assert.equal(scroll.scrollLeft,88);
assert.equal(JSON.stringify(ledger.saveState()),before);
ledger.books[zero.key].status='独立';
assert(!localIssues([alert]).includes('data-view="aid"'));
assert(!ledger.total(a).rows.some(r=>r.key===zero.key));
assert(localSummary(a).includes('已脱离辖区'));
console.log('Local desk: 13 provinces, 143 commanderies, 6 lenses, treasury unchanged');
`);
