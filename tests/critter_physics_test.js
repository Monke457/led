const assert=require('node:assert/strict'), p=require('../web/static/critter/physics.js');
let small=p.fruit(70,100,0,100,0),big=p.fruit(100,100,5);
p.pair(small,big);
assert.ok((70-small.x)>20*(big.x-100),'small fruit must move much more than big');
assert.ok(big.vx<5,'small impact must not launch large fruit');
let fs=[p.fruit(120,100,0),p.fruit(120,119,0)],merges=0;
for(let i=0;i<240;i++)p.step(fs,240,260,()=>merges++);
assert.equal(merges,1);assert.equal(fs[0].i,1);
fs=[p.fruit(45,200,4),p.fruit(115,210,5),p.fruit(165,190,3),p.fruit(90,70,0)];
for(let i=0;i<1200;i++)p.step(fs,240,260,()=>{});
for(const f of fs){assert.ok(Number.isFinite(f.x+f.y+f.vx+f.vy));assert.ok(f.x-f.r>=7.99&&f.x+f.r<=232.01&&f.y+f.r<=252.01)}
console.log('Mochi physics checks passed');
