(function(root,factory){const value=factory();if(typeof module==="object"&&module.exports)module.exports=value;else root.Arena=value;})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const CAP=24,N=30,COST=3;
function seed32(s){let h=2166136261;for(const ch of String(s)){h=Math.imul(h^ch.charCodeAt(0),16777619);}return h>>>0;}
function rng(seed){let a=seed32(seed);return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
function orders(seed){const r=rng(seed);return Array.from({length:N},(_,i)=>({id:i+1,size:1+Math.floor(r()*5),ceiling:8+Math.floor(r()*21)}));}
const bots={
sprint:{name:"Sprint",short:"VOLUME",color:"#55c6fa",description:"Lowest viable bid. Fast, relentless, and capacity-hungry.",bid:s=>s.cost+1},
marge:{name:"Marge",short:"MARGIN",color:"#ffb36b",description:"Aim for premium margins; skip low-value deliveries.",bid:s=>s.ceiling-s.cost>=5?s.ceiling-1:null},
taktik:{name:"Taktik",short:"ADAPTIVE",color:"#b2a1ff",description:"Adjust price to remaining capacity and orders left.",bid:s=>{const pressure=s.remaining/Math.max(1,s.ordersLeft);if(pressure<0.55&&s.ceiling-s.cost<s.size*2+2)return null;return s.cost+Math.max(1,Math.ceil((s.ceiling-s.cost)*(pressure<.5?.66:pressure<1.1?.45:.25)));}},
zufall:{name:"Zufall",short:"SEEDED",color:"#6ce3bb",description:"Reproducible exploratory bidding with seeded random decisions.",bid:s=>s.random()<.22?null:s.cost+1+Math.floor(s.random()*Math.max(1,s.ceiling-s.cost))},
taktik2:{name:"Taktik v2",short:"SELECTIVE",color:"#e9d675",description:"Reserve scarce cargo for unusually profitable orders.",bid:s=>{const margin=s.ceiling-s.cost, urgency=s.remaining/Math.max(1,s.ordersLeft);if(urgency<.8&&margin/s.size<4)return null;return s.cost+Math.max(1,Math.floor(margin*(urgency<.5?.70:urgency<1?.40:.22)));}}
};
function valid(b,size,ceiling,remaining){return Number.isInteger(b)&&remaining>=size&&b>size*COST&&b<=ceiling;}
function offer(bot,order,remaining,seed,leg){
 if(remaining<order.size)return {bid:null,reason:"Not enough capacity"};
 const cost=order.size*COST;
 if(order.ceiling<=cost)return {bid:null,reason:"Ceiling cannot cover cost"};
 const state=Object.freeze({size:order.size,ceiling:order.ceiling,cost,remaining,orderIndex:order.id,ordersLeft:N-order.id+1,random:rng(seed+"|"+bot+"|"+order.id)});
 const b=bots[bot].bid(state);
 if(b===null||b===undefined)return {bid:null,reason:"Strategy passed"};
 if(!valid(b,order.size,order.ceiling,remaining))return {bid:null,reason:"Invalid offer"};
 return {bid:b,reason:"Valid offer"};
}
function simulate(seed,a,b){
 if(!bots[a]||!bots[b]||a===b)throw new Error("Select two different built-in bots.");
 seed=String(seed).trim();if(!seed||seed.length>80)throw new Error("Seed must be 1–80 characters.");
 const list=orders(seed),log=[],total={A:0,B:0};
 for(let leg=0;leg<2;leg++){
  let ra=CAP,rb=CAP,sa=0,sb=0;const seatA=leg===0?a:b,seatB=leg===0?b:a;
  for(const order of list){
   const oa=offer(seatA,order,ra,seed,leg),ob=offer(seatB,order,rb,seed,leg),ba=oa.bid,bb=ob.bid;
   let winner=ba===null?(bb===null?null:"B"):(bb===null||ba<=bb?"A":"B");
   const profit=winner?(winner==="A"?ba:bb)-order.size*COST:0;
   if(winner==="A"){ra-=order.size;sa+=profit;total[leg===0?"A":"B"]+=profit;}
   if(winner==="B"){rb-=order.size;sb+=profit;total[leg===0?"B":"A"]+=profit;}
   const why=!winner?"Both bots passed.":ba!==null&&bb!==null?(ba===bb?"Equal bids: fixed Seat A priority.":"Lower valid bid wins."):"Only one valid bid.";
   log.push({leg:leg+1,order:order.id,size:order.size,ceiling:order.ceiling,cost:order.size*COST,seatA,seatB,bidA:ba,bidB:bb,reasonA:oa.reason,reasonB:ob.reason,winner,profit,capA:ra,capB:rb,scoreA:sa,scoreB:sb,totalA:total.A,totalB:total.B,why});
  }
 }
 const result=total.A===total.B?"draw":total.A>total.B?"A":"B";
 const body={schema:"botarena/duel-v1",seed,a,b,capacity:CAP,orders:N,log,scoreA:total.A,scoreB:total.B,result};
 return {...body,hash:hash(body)};
}
function hash(x){return seed32(JSON.stringify(x)).toString(16).padStart(8,"0").toUpperCase();}
function verifyImport(raw){if(!raw||raw.schema!=="botarena/duel-v1")throw new Error("Unsupported duel log format.");const fresh=simulate(raw.seed,raw.a,raw.b);if(JSON.stringify(raw)!==JSON.stringify(fresh))throw new Error("Duel log does not match its deterministic replay.");return fresh;}
function leaderboard(seed,ids=Object.keys(bots)){
 const rank=ids.map(id=>({id,w:0,d:0,l:0,points:0,score:0,played:0})),look=Object.fromEntries(rank.map(x=>[x.id,x])),played=[];
 for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
 const duel=simulate(seed,ids[i],ids[j]);let a=look[duel.a],b=look[duel.b];a.played++;b.played++;a.score+=duel.scoreA;b.score+=duel.scoreB;
 if(duel.result==="draw"){a.d++;b.d++;a.points++;b.points++;}else{const win=duel.result==="A"?a:b,loss=duel.result==="A"?b:a;win.w++;loss.l++;win.points+=3;}played.push(duel);
 }
 rank.forEach(x=>x.avg=x.played?x.score/x.played:0);
 rank.sort((a,b)=>b.points-a.points||b.avg-a.avg||a.id.localeCompare(b.id));
 return {rank,played,seed:String(seed)};
}
function compare(x,y,seed){
 if(x===y)throw new Error("Choose different versions.");
 const opp=Object.keys(bots).filter(k=>k!==x&&k!==y).slice(0,3),summary=[],changes=[];let sx=0,sy=0;
 for(const rival of opp){const dx=simulate(seed,x,rival),dy=simulate(seed,y,rival);sx+=dx.scoreA;sy+=dy.scoreA;
  summary.push({rival,x:dx.scoreA,y:dy.scoreA,delta:dy.scoreA-dx.scoreA,opponentX:dx.scoreB,opponentY:dy.scoreB,resultX:dx.result,resultY:dy.result});
  dx.log.forEach((r,i)=>{const t=dy.log[i],wx=r.winner===null?"pass":((r.leg===1&&r.winner==="A")||(r.leg===2&&r.winner==="B")?"candidate":"rival"),wy=t.winner===null?"pass":((t.leg===1&&t.winner==="A")||(t.leg===2&&t.winner==="B")?"candidate":"rival");
   if(wx!==wy||r.profit!==t.profit||r.bidA!==t.bidA||r.bidB!==t.bidB)changes.push({rival,leg:r.leg,order:r.order,size:r.size,ceiling:r.ceiling,winX:wx,winY:wy,bidX:r.leg===1?r.bidA:r.bidB,bidY:t.leg===1?t.bidA:t.bidB,profitX:wx==="candidate"?r.profit:0,profitY:wy==="candidate"?t.profit:0});});
 }
 return {x,y,seed:String(seed),opponents:opp,summary,changes,scoreX:sx,scoreY:sy,delta:sy-sx};
}
return {CAP,N,COST,bots,orders,valid,simulate,hash,verifyImport,leaderboard,compare};
});
