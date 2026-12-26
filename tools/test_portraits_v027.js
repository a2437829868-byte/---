'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
global.window=global;require('../ui/map-data.js');require('../ui/people-v04.js').apply(LITE_DATA);
const {PORTRAITS_V013:manifest,portraitV013}=require('../ui/portraits-v013.js');
const by=Object.fromEntries(LITE_DATA.people.map(p=>[p.id,p]));
const entries=Object.entries(manifest), expected=[["P0005","张良"],["P0392","陆逊"],["P0499","祝融"],["P0509","张飞"],["P0517","霍去病"],["P0523","杨业"],["P0525","甘宁"],["P0526","戚继光"],["P0531","徐晃"],["P0532","关羽"],["P0533","韩世忠"],["P0534","周瑜"],["P0535","韩信"],["P0540","岳飞"],["P0518","吴玠"],["P0519","白起"],["P0520","王翦"],["P0521","姜维"],["P0522","李牧"],["P0524","窦固"],["P0529","鲁肃"],["P0530","虞允文"],["P0012","郭嵩焘"],["P0154","墨翟"],["P0212","韩琦"],["P0145","贺知章"],["P0326","范晔"],["P0342","贾思勰"],["P0370","周舍"],["P0389","徐盛"],["P0409","种世衡"],["P0425","董一元"],["P0443","毕再遇"],["P0469","多尔衮"],["P0497","关索"],["P0277","王贲"],["P0285","赵奢"],["P0300","李嗣源"],["P0312","邓子龙"],["P0325","罗泽南"],["P0341","裴果"],["P0369","臧霸"],["P0391","潘璋"],["P0412","王溥"],["P0428","许远"],["P0446","黄庭坚"],["P0472","董诰"],["P0500","文天祥"],["P0242","刘向"],["P0134","孟轲"],["P0172","王曾"],["P0088","萧瑀"],["P0328","陈寿"],["P0344","赵复"],["P0372","元晖"],["P0394","管宁"],["P0411","靳歙"],["P0427","卞喜"],["P0445","潘凤"],["P0471","郭登"],["P0502","宋慈"],["P0278","阿史那社尔"],["P0286","司马穰苴"],["P0301","刘知远"],["P0313","王弼"],["P0327","铁铉"],["P0343","萧摩诃"],["P0371","公孙续"],["P0393","施绩"],["P0414","王磐"],["P0430","张巡"],["P0448","黄宗羲"],["P0474","王直"],["P0501","刘辟"],["P0239","司马迁"],["P0122","韩非"],["P0066","文彦博"],["P0029","苗晋卿"],["P0330","耶律楚材"],["P0346","陆九渊"],["P0374","庞参"],["P0396","张悌"],["P0413","郭侃"],["P0429","海龄"],["P0447","邓茂"],["P0473","羊侃"],["P0504","刘克庄"],["P0279","蒙骜"],["P0287","蒙恬"],["P0302","王彦章"],["P0314","邓廷桢"],["P0329","陈化成"],["P0345","韦孝宽"],["P0373","淳于琼"],["P0395","韩当"],["P0416","荀勖"],["P0432","令狐德棻"],["P0450","湛若水"],["P0476","陈康伯"],["P0503","陈式"]];
assert.equal(entries.length,377);assert.deepEqual(entries.slice(277),expected);
assert.equal(new Set(entries.map(([id])=>id)).size,377);
const prior=new Set(entries.slice(0,277).map(([id])=>id));
const ownerRows=[...fs.readFileSync(path.join(__dirname,'../ui/equipment-v027.js'),'utf8').matchAll(/\['(P\d{4})','([^']+)','[^']+','p_[^']+'/g)].map(m=>[m[1],m[2]]);
assert(ownerRows.length>=24);for(const [id,name] of ownerRows){assert.equal(manifest[id],name);}
const hashes=new Set();
for(const [id,name] of entries){const p=by[id];assert(p);assert.equal(p.name,name);assert.equal(portraitV013(p),'portraits-v013/'+id+'.webp');assert.equal(portraitV013({...p,name:p.name+'改'}),null);assert.equal(portraitV013({...p,office:'异动',area:'其他'}),portraitV013(p));
const buf=fs.readFileSync(path.join(__dirname,'../ui',portraitV013(p)));assert.equal(buf.subarray(0,4).toString(),'RIFF');assert.equal(buf.subarray(8,12).toString(),'WEBP');hashes.add(crypto.createHash('sha256').update(buf).digest('hex'));}
assert.equal(hashes.size,377);
assert.equal(fs.readdirSync(path.join(__dirname,'../ui/portraits-v013')).filter(f=>f.endsWith('.webp')).length,377);
assert(expected.every(([id])=>!prior.has(id)));
console.log('V0.27 portraits: exact 100 new ordered historical identity bindings, all historic equipment owners covered, 377 distinct WebP, role/name isolation PASS');
