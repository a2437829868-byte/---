'use strict';
const assert=require('node:assert/strict');
const {TRAITS_V018:T}=require('../ui/traits-v018.js');
const {TRAIT_BADGES_V021:B,traitBadgeV021:badge}=require('../ui/trait-badges-v021.js');
assert.deepEqual(Object.keys(B).sort(),Object.keys(T.catalog).sort());
assert.equal(new Set(Object.values(B)).size,50);
for(const [id,svg] of Object.entries(B)){
 assert.equal(badge(id),svg);
 assert.match(svg,/^<svg /);assert.match(svg,/<\/svg>$/);
 assert.match(svg,/viewBox="0 0 40 40"/);assert.match(svg,/aria-hidden="true"/);
 assert.ok((svg.match(/<(?:path|circle|rect|ellipse|line|polygon) /g)||[]).length>=2,id+' overly simple');
 assert.match(svg,/<g transform=/);assert.doesNotMatch(svg,/M20 2\.1 32\.6 6|M20 4\.3 31 7\.7/);
 assert.ok(!/<(?:script|foreignObject|image|use|text)\b|(?:href|on\w+)\s*=|url\s*\(/i.test(svg));
}
assert.equal(badge('not-a-real-id'),null);
console.log('50 distinct safe V0.21 trait SVG badges passed');
