/* V0.30 original Han-style sculpted game seals. Decorative symbolism only; no external assets. */
(function(root){'use strict';
const palette=Object.freeze({offense:['#672f29','#af684b','#f4ca89'],defense:['#2d504a','#76a291','#e2d4a1'],support:['#634329','#c29556','#f3d29a'],command:['#34445c','#779eb4','#e9d8a9'],strategy:['#4d3b51','#a293b2','#e9d2b3'],follow:['#394b62','#759aab','#efd49b']});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const h=s=>{let n=2166136261;for(const c of String(s)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}n^=n>>>16;n=Math.imul(n,2246822507);n^=n>>>13;return n>>>0;};
function art(p){const [dark,accent,gold]=p;const P=(d,f=gold,s=dark,w=1.3)=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;const L=(d,s=gold,w=1.5)=>P(d,'none',s,w);const O=(x,y,r,f=gold,s=dark,w=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;const R=(x,y,w,hh,f=gold,s=dark)=>`<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="1.6" fill="${f}" stroke="${s}" stroke-width="1.2"/>`;return {
 archery:()=>P('M8 5Q36 20 8 35L15 20Z',accent)+L('M8 5L15 20 8 35',gold,1.6)+P('M4 19h27l-4-4 9 5-9 5 4-4H4Z')+L('M11 8q15 10 15 12t-15 12',dark,1.3),
 flame:()=>P('M22 3Q19 10 27 15Q34 22 26 31Q17 38 9 29Q2 20 12 12Q10 20 15 19Q19 15 22 3Z',accent)+P('M18 32Q10 26 18 18Q17 25 22 23Q27 27 22 32Z'),
 sun:()=>O(20,19,12,accent)+L('M20 3v4m0 24v5M4 19h4m24 0h4M8 7l4 4m16 16 4 4M8 31l4-4M28 11l4-4',dark,2)+O(20,19,7)+P('M20 13l2 4 5 2-5 2-2 4-2-4-5-2 5-2Z',dark,'none',0),
 thunder:()=>P('M4 25Q6 18 11 16Q9 6 20 6Q30 5 30 15Q37 15 36 24H26L20 35L18 26Z',accent)+P('M21 7l-8 16h8l-4 12 15-17h-9l4-11Z'),
 tiger:()=>P('M5 8l7 3 8-4 8 4 7-3-1 12-4 8-10 7-10-7-4-8Z',accent)+L('M14 12l6 6 6-6m-12 8 4 3m8-3-4 3M9 14l7 2m15-2-7 2',dark,2.2)+P('M15 25h10l-5 5Z')+O(13,19,1.3)+O(27,19,1.3),
 phoenix:()=>P('M20 15Q14 5 5 7L9 17 3 15Q5 25 15 24L20 31 25 24Q35 25 37 15L31 17 35 7Q26 5 20 15Z',accent)+P('M18 14Q20 6 26 9L29 13 24 15 22 24 28 32 20 36 12 32 18 24Z')+L('M7 12l9 9m17-9-9 9M16 31l4 3 4-3',dark),
 horse:()=>P('M6 34q1-11 6-17l1-9 5 3 8-6v8l7 10-5 6-9-5-4 10Z',accent)+L('M13 12q8 2 7 10m-9 3 7 5',dark,2)+O(26,18,1.45)+P('M21 7l4-4 1 9Z')+L('M19 23l9 4',gold,2),
 threecities:()=>P('M12 12h16v22H12ZM2 24h10v10H2ZM28 24h10v10H28Z',accent)+P('M10 12l10-8 10 8ZM1 24l6-6 6 6Zm26 0 6-6 6 6Z')+P('M17 34V23q3-6 6 0v11ZM5 34v-6h4v6Zm26 0v-6h4v6Z',dark)+L('M13 16h14M3 26h8m18 0h8M1 36h38',gold,1.5),
 wall:()=>P('M4 34V16h4v-5h5v5h5v-5h5v5h5v-5h5v5h3v18Z',accent)+P('M14 34V26q6-10 12 0v8Z',dark)+L('M5 21h30M5 27h9m12 0h9',gold)+L('M12 21v6m17-6v6',dark),
 shield:()=>P('M20 4Q29 10 35 9v11Q33 31 20 36 7 31 5 20V9q7 1 15-5Z',accent)+P('M20 9q6 5 10 5v6q-2 7-10 11-8-4-10-11v-6q5 0 10-5Z',dark)+P('M20 13l6 7-6 8-6-8Z')+L('M20 15v10',accent),
 mountain:()=>P('M2 31L12 14l5 9L26 4 38 31Z',accent)+P('M19 19l7-15 7 15-7-4Z')+L('M3 34h34M8 27l4-8 5 7',dark,2),
 tortoise:()=>P('M5 24q1-15 15-15t15 15l-3 7H8Z',accent)+P('M10 17l10-5 10 5-3 11H13Z')+L('M20 12v16m-10-11 17 11m3-11-17 11',dark)+P('M31 22h6l1 5-5 2Z')+P('M8 28l-3 6h6l4-5m17-1 3 6h-6l-4-5',accent),
 pillar:()=>P('M4 32h32v4H4ZM12 7h16v4H12ZM15 11h10v17h-10Z',accent)+P('M8 27h24v5H8ZM10 3h20v4H10Z')+L('M18 13v13m4-13v13',dark),
 moon:()=>P('M27 4Q8 9 12 23Q18 36 34 27Q27 37 16 35Q2 32 4 18Q6 4 27 4Z',accent)+O(27,15,4)+P('M28 6l2 4 4 2-4 2-2 4-2-4-4-2 4-2Z',gold,dark),
 lotus:()=>P('M20 6Q13 14 15 22Q9 12 3 14Q6 28 17 31L20 35 23 31Q34 28 37 14Q31 12 25 22Q27 14 20 6Z',accent)+P('M20 9q8 13 0 23-8-10 0-23Z')+L('M4 17l10 9m22-9-10 9M9 35h22',dark),
 bells:()=>P('M5 26q5-5 5-13 0-7 8-7t8 7q0 8 5 13Z',accent)+P('M5 26h26v4H5Z')+O(18,32,3)+L('M13 12q5-3 10 0m-9 11h8',dark,2)+O(18,5,2),
 hands:()=>P('M3 19l7-6 10 5 10-5 7 6-9 13H12Z',accent)+P('M9 15l9-6 10 5-6 5-5-3-5 5Z')+L('M10 24l8 5m-3-8 10 8m-3-11 9 7',dark,2),
 peach:()=>P('M20 11Q14 1 7 10Q1 17 9 27Q15 35 20 35 25 35 31 27Q39 17 33 10Q26 1 20 11Z',accent)+P('M20 11Q16 4 10 3Q8 10 20 11Z')+P('M20 11q8-9 15-8 0 8-15 8Z')+L('M20 13q-7 8 0 20',dark),
 jars:()=>P('M3 14h13l-2 5q6 8 0 15H5q-6-7 0-15ZM23 14h13l-2 5q6 8 0 15H25q-6-7 0-15Z',accent)+P('M2 9h15v5H2Zm20 0h16v5H22Z')+L('M6 23h8m12 0h8',gold,2),
 knot:()=>P('M20 8Q8 0 6 10q-2 7 9 10Q3 21 6 30q4 8 14 0 10 8 14 0 3-9-9-10 11-3 9-10-2-10-14-2Z',accent)+L('M20 8Q8 4 10 12q2 4 10 8-8 3-10 8-2 8 10 2 12 6 10-2-2-5-10-8 8-4 10-8 2-8-10-4Z',gold,2)+O(20,20,3),
 banner:()=>P('M8 4h4v32H8Z')+P('M12 6h24l-5 8 4 7H12Z',accent)+P('M19 9l5 4 7-2-4 6-7 1Z')+L('M12 26h8m-8 4h5',gold),
 seal:()=>P('M12 8q8-10 16 0l-2 9 7 5v11H7V22l7-5Z',accent)+P('M7 26h26v7H7Z')+L('M14 12h12M20 10v5m-8 9h16',gold,2),
 scale:()=>P('M17 5h6v24h-6Z')+P('M4 29h32v6H4Z',accent)+L('M5 13h30M10 13l-6 12h12ZM30 13l-6 12h12Z',dark,2)+P('M4 24h12q-6 10-12 0Zm20 0h12q-6 10-12 0Z',accent)+O(20,9,2),
 drum:()=>P('M8 8Q20 4 32 8L28 32Q20 36 12 32Z',accent)+P('M8 8Q20 4 32 8L30 15H10Z')+L('M10 21h20m-19 6h18',dark,1.8)+O(16,18,1.3)+O(24,18,1.3)+L('M4 4l8 7m24-7-8 7',gold,2),
 crown:()=>P('M4 12l9 4 7-11 7 11 9-4-4 21H8Z',accent)+P('M8 27h24v6H8Z')+P('M20 12l4 8-4 5-4-5Z')+O(10,22,2)+O(30,22,2),
 compass:()=>O(20,20,16,accent)+O(20,20,12,dark)+P('M20 6l5 10 10 4-10 4-5 10-5-10-10-4 10-4Z')+O(20,20,3,accent),
 scroll:()=>P('M8 5h24v28H8Z',accent)+P('M10 8h20v22H10Z')+L('M14 11v15m6-15v15m6-15v15',dark,1.7)+L('M6 5h28M6 33h28',dark,3),
 fan:()=>P('M20 30 3 16Q6 7 14 8L20 3 26 8Q34 7 37 16Z',accent)+L('M20 29L7 15m13 14L14 9m6 20V5m0 24 6-20m-6 20 13-14',gold,1.7)+P('M18 27h4v10h-4Z'),
 mirror:()=>O(20,17,14,accent)+O(20,17,11)+O(20,17,7,dark)+P('M20 11l6 6-6 6-6-6Z',accent)+P('M17 29h6v7h-6Z')+L('M7 14l3-5m20 18 3-5',gold),
 stars:()=>P('M20 3l3 10 10-3-6 9 9 7-11 1-5 11-5-11-11-1 9-7-6-9 10 3Z',accent)+O(20,20,6)+O(20,20,2,dark),
 lamp:()=>P('M20 4q-9 8-3 15 8 5 11-2-7 1-8-13Z')+P('M5 20h30q-1 8-9 10H14q-8-2-9-10Z',accent)+P('M17 29h6v5h-6ZM9 34h22v3H9Z')+L('M8 24h24',dark),
 strings:()=>P('M9 3l23 5-2 26-23-5Z',accent)+L('M11 7l-1 19m6-18-1 19m6-18-1 19m6-17-1 19',gold,1.3)+L('M8 15l23 5m-24 2 23 5',dark,2),
 wave:()=>P('M3 22Q12 5 20 19Q27 8 37 16L36 24Q27 17 20 27Q12 14 4 30Z',accent)+L('M4 25q8-13 16-3 8-9 16-3M4 33q8-10 16-3 7-7 16-4',gold,2),
 wings:()=>P('M20 20Q10 3 2 8L5 20 12 28 20 32 28 28 35 20 38 8Q30 3 20 20Z',accent)+L('M6 13l10 10M7 20l10 8m17-15-10 10m9-3-10 8',gold,2)+P('M20 16l6 9-6 10-6-10Z'),
 clouds:()=>P('M4 19q-3-10 9-12 7-8 16 1 10 0 8 11l-5 5H8Z',accent)+L('M8 14q9-6 13 2 3 7-6 6m10-11q7-4 9 5',gold,2)+P('M12 25h24v4H12Zm-7 7h24v3H5Z'),
 comet:()=>P('M4 30L26 5l10 2 1 11L12 35l5-11Z',accent)+P('M28 5l3 6 6 3-6 3-3 6-3-6-6-3 6-3Z')+L('M10 29l12-12',gold,2),
 sail:()=>P('M4 25h32l-7 9H12Z',accent)+P('M19 4h3v21h-3Z')+P('M22 6q10 5 12 17H22ZM17 9q-8 5-11 14h11Z',accent)+L('M7 36q7-3 14 0 7-3 14 0',gold,1.8),
 feather:()=>P('M7 34Q4 11 28 4l8 1-2 14Q23 34 7 34Z',accent)+L('M7 34L32 8M15 26l-3-8m10 1 7-2m-4-2 1-7',gold,1.7)+L('M5 36l6-6',dark,2),
 geese:()=>P('M2 12q9-5 18 5 9-10 18-5-4 13-18 16Q6 25 2 12Z',accent)+L('M8 15l12 8 12-8',gold,2)+P('M8 6q6-3 12 3 6-6 12-3L20 16Z'),
 };}
const groups={offense:['flame','sun','thunder','tiger','phoenix','horse','comet'],defense:['wall','shield','mountain','tortoise','pillar','moon','tiger'],support:['lotus','bells','hands','peach','jars','knot','wave'],command:['banner','seal','scale','drum','crown','compass','pillar'],strategy:['scroll','fan','mirror','stars','lamp','strings','compass'],follow:['wave','wings','clouds','comet','sail','feather','geese']};
const curated={P0003:'hands',P0005:'scroll',P0050:'wave',P0079:'lamp',P0167:'peach',P0186:'threecities',P0228:'seal',P0249:'sun',P0261:'banner',P0262:'tiger',P0269:'horse',P0270:'horse',P0271:'mountain',P0272:'scroll',P0273:'shield',P0287:'wall',P0292:'compass',P0296:'scroll',P0375:'knot',P0485:'crown',P0499:'flame',P0509:'thunder',P0517:'comet',P0522:'mountain',P0523:'banner',P0525:'sail',P0526:'drum',P0532:'banner',P0534:'strings',P0535:'seal',P0540:'phoenix'};
const ornaments=[
 'M2 13Q1 4 13 2M27 38Q39 37 38 27','M4 10l5-6h5M26 36h5l5-6','M2 21q0-9 8-13M30 32q8-4 8-13','M2 6l4-4m28 36 4-4','M6 3h7M3 6v7m24 24h7m3-10v7','M4 23l-2-3 2-3m32 0 2 3-2 3','M4 5l2 4-2 4-2-4zm32 22 2 4-2 4-2-4z','M10 3q-5 0-7 6m34 22q-2 6-7 6'];
const curls=['M3 30l4 4M33 6l4 4','M4 32q3-3 7 0M29 8q4 3 7 0','M5 29l2 2-2 2m30-26-2 2 2 2','M3 27v5l5 3m29-22V8l-5-3','M4 31h5m22-22h5','M7 34l2-2m22-24 2-2','M4 33q2-4 6-4m20-18q4 0 6-4','M4 28l4 6m24-28 4 6'];
function svg(mark,style,n){const p=palette[style],sh=art(p)[mark]||art(p).scroll;return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><g transform="translate(20 20) scale(.90) translate(-20 -20)">${sh()}</g><path d="${ornaments[(n>>>5)%8]}" fill="none" stroke="${p[0]}" stroke-width="1.05" opacity=".72" stroke-linecap="round" stroke-linejoin="round"/><path d="${curls[(n>>>13)%8]}" fill="none" stroke="${p[1]}" stroke-width="1.1" opacity=".82" stroke-linecap="round" stroke-linejoin="round"/></svg>`;}
function styleFor(skill){if(Object.prototype.hasOwnProperty.call(groups,skill?.style))return skill.style;const st=Object.entries(root.TACTICS_V030?.styles||{}).find(([,v])=>v.icon===skill?.icon)?.[0];return st&&groups[st]?st:'strategy';}
function wrap(svg,kind,motif,opts){const size=typeof opts?.size==='number'&&Number.isFinite(opts.size)?Math.min(128,Math.max(12,opts.size)):36;const cls=String(opts?.className||'').split(/\s+/).filter(c=>/^[A-Za-z_][\w-]*$/.test(c)&&!/^on/i.test(c)).join(' ');return `<span class="t30-badge${cls?' '+esc(cls):''}" data-t30-style="${kind}" data-t30-motif="${motif}" style="--t30-size:${size}px" aria-hidden="true">${svg}</span>`;}
function tacticsIconV030(skill,opts={}){if(typeof skill==='string')skill={id:skill};const st=styleFor(skill),key=skill?.id||skill?.actor||skill?.name||'fallback',n=h(key),motif=curated[skill?.actor]||curated[String(key).replace(/^main:/,'')]||groups[st][n%groups[st].length];return wrap(svg(motif,st,n),st,motif,opts);}
const classMarks={infantry:['shield','defense'],ranged:['archery','strategy'],cavalry:['horse','offense']};
function tacticsClassIconV030(key,opts={}){const [mark,st]=classMarks[typeof key==='object'?key?.id:key]||['compass','command'];return wrap(svg(mark,st,0),st,mark,opts);}
root.tacticsIconV030=tacticsIconV030;root.tacticsClassIconV030=tacticsClassIconV030;if(typeof module!=='undefined')module.exports={tacticsIconV030,tacticsClassIconV030};
})(typeof globalThis==='undefined'?this:globalThis);
