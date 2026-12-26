const assert = require("node:assert/strict");
const A = require("./game/engine.js");
const ids = Object.keys(A.bots);
let tested = 0;
for (let seed=0;seed<50;seed++) {
 for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
  const d=A.simulate(seed,ids[i],ids[j]);assert.equal(d.log.length,60);assert.deepEqual(d,A.simulate(seed,ids[i],ids[j]));
  assert.equal(d.hash,A.hash(Object.fromEntries(Object.entries(d).filter(([k])=>k!=="hash"))));
  let totalA=0,totalB=0;
  for(let leg=0;leg<2;leg++){
   let capA=24,capB=24,scA=0,scB=0;const L=d.log.slice(leg*30,leg*30+30);
   for(let index=0;index<30;index++){
    const r=L[index];assert.equal(r.order,index+1);assert.equal(r.leg,leg+1);
    assert.ok(r.size>=1&&r.size<=5&&r.ceiling>=8&&r.ceiling<=28);
    assert.equal(r.size,d.log[index].size);assert.equal(r.ceiling,d.log[index].ceiling);
    assert.equal(r.seatA,leg?d.b:d.a);assert.equal(r.seatB,leg?d.a:d.b);
    if(r.bidA!==null)assert.ok(A.valid(r.bidA,r.size,r.ceiling,capA));
    if(r.bidB!==null)assert.ok(A.valid(r.bidB,r.size,r.ceiling,capB));
    const expected=r.bidA===null?(r.bidB===null?null:"B"):(r.bidB===null||r.bidA<=r.bidB?"A":"B");
    assert.equal(r.winner,expected);
    if(r.winner==="A"){capA-=r.size;scA+=r.profit;assert.equal(r.profit,r.bidA-3*r.size);if(leg)totalB+=r.profit;else totalA+=r.profit;}
    if(r.winner==="B"){capB-=r.size;scB+=r.profit;assert.equal(r.profit,r.bidB-3*r.size);if(leg)totalA+=r.profit;else totalB+=r.profit;}
    if(!r.winner)assert.equal(r.profit,0);
    assert.equal(r.capA,capA);assert.equal(r.capB,capB);assert.equal(r.scoreA,scA);assert.equal(r.scoreB,scB);
    assert.ok(capA>=0&&capB>=0);assert.equal(r.totalA,totalA);assert.equal(r.totalB,totalB);
   }
  }
  assert.equal(d.scoreA,totalA);assert.equal(d.scoreB,totalB);assert.equal(d.result,totalA===totalB?"draw":totalA>totalB?"A":"B");
  assert.deepEqual(A.verifyImport(JSON.parse(JSON.stringify(d))),d);
  assert.throws(()=>A.verifyImport({...d,scoreA:d.scoreA+1}));
  tested++;
 }
}
const l=A.leaderboard("VALLEY-42");assert.equal(l.played.length,10);assert.equal(l.rank.length,5);assert.ok(l.rank.every(x=>x.played===4&&x.w+x.d+x.l===4&&x.points===x.w*3+x.d));
const c=A.compare("taktik","taktik2","VALLEY-42");assert.equal(c.summary.length,3);assert.equal(c.delta,c.scoreY-c.scoreX);assert.ok(c.changes.length>0);
console.log(`PASS: ${tested} duels / ${tested*60} orders; determinism, seat swap, validity, capacity/profit, integrity, league and version comparison.`);
