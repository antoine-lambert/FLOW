// Moving through stacked floors: what lies ahead, and which move answers it.
import {topOf,airs} from './niveau.js';
import {flight,gravity,hops} from './motion.js';
import {objects,inside,ray,plan,daring,reachOf,climbReach,clamp,limit,tallest,top as pace0} from './arena.js';
const supports=objects.filter(o=>o.kind==='tower'),sides=objects.filter(o=>o.kind==='side').sort((a,b)=>a.x-b.x),ledges=objects.filter(o=>o.kind==='ledge');
// Height of the floor under a point, for someone standing at height f.
export function surface(x,s,f,up=.35){
 let y=0;
 for(const o of supports)if(inside(x,s,o)){const t=topOf(o,x);if(t<=f+up&&t>y)y=t}
 return y;
}
const blocks=(o,x,f)=>topOf(o,x)>f+.35&&o.y<f+1.9;
export const solid=(x,s,f,r=0)=>objects.find(o=>inside(x,s,o,r)&&blocks(o,x,f));
// How deep a point sits in the walls around it, with the runner's width.
function depth(x,s,f){
 let most=0;
 for(const o of objects)if(inside(x,s,o,.3)&&blocks(o,x,f))most=Math.max(most,Math.min(o.w/2+.3-Math.abs(x-o.x),o.d/2+.3-Math.abs(s-o.s)));
 return most;
}
export function walk(p,dx,ds){
 const now=depth(p.x,p.s,p.floor);
 for(const [a,b] of [[dx,ds],[dx,0],[0,ds]]){
  const x=clamp(p.x+a,-limit,limit),s=clamp(p.s+b,-limit,limit);if(x===p.x&&s===p.s)continue;
  const f=surface(x,s,p.floor);
  if(f<p.floor-.35||depth(x,s,f)>Math.max(0,now)+1e-6)continue;
  p.x=x;p.s=s;p.floor=f;return;
 }
 p.v*=.9;
}
// Follow the floor ahead until something stops it: an obstacle, a wall or an edge.
// "far" also tells what waits at the foot of a slope.
export function scan(p,dx,ds,range=4.6){
 const at=(d,k)=>k?p.s+ds*d:p.x+dx*d,out=d=>Math.max(Math.abs(at(d)),Math.abs(at(d,1)))>limit;
 let f=p.floor;
 for(let d=.06;d<range;d+=.08){
  const x=at(d),s=at(d,1);if(out(d))return null;
  const o=solid(x,s,f);
  if(o)return {...meet(p,dx,ds,o,f,d),floor:f};
  const h=surface(x,s,f);
  if(h<f-.35)return p.far||Math.abs(f-p.floor)<.2?{...edge(p,at,out,dx,ds,d,f),floor:f}:null;
  f=h;
 }
 return null;
}
// A raised deck ahead, which a jump can catch from below.
export function above(p,range=9.5){
 const dx=Math.sin(p.yaw),ds=Math.cos(p.yaw);let best=null;
 for(const o of supports){
  // Seen from afar, what counts is the floor under the deck, not the one the runner is on.
  const f=p.far?surface(o.x-o.w/2-1.2,p.s,p.floor):p.floor,rise=o.y+o.h-f;if(o.foot!==undefined||rise<1.7||rise>2.75||o.y<f+1.9)continue;
  const hit=ray(p.x,p.s,dx,ds,o);if(!hit||hit.a<.6||hit.a>range||best&&hit.a>best.a)continue;
  best={...hit,b:{...o,h:rise},floor:f,trigger:climbReach(p.v),quick:true};
 }
 return best;
}
export const roofed=(x,s,f)=>supports.some(o=>o.y>=f+1.9&&o.y<f+3.2&&inside(x,s,o,.6));
function meet(p,dx,ds,o,f,d){
 const hit=ray(p.x,p.s,dx,ds,o)??{a:d,end:d,axis:'x'},top=o.y+o.h-f;
 const block={...hit,b:o,block:true,trigger:-1};
 if(!p.far&&Math.abs(f-p.floor)>.2||o.kind==='post')return block;
 if(o.kind==='tower'){
  if(top<=1)return {...hit,b:o,leap:true,land:o.y+o.h,far:d+.95,trigger:1.3};
  const edge=top>2.75&&ledges.find(l=>Math.abs(l.x+l.w/2-(o.x-o.w/2))<.3),b={...o,h:top,hold:edge?edge.y+edge.h-f:0};return {...hit,b,trigger:climbReach(p.v),block:top<1.7||top>(edge?4.6:tallest),wall:o.y<f+.1&&top>1.4};
 }
 if(Math.abs(o.y-f)>.2)return block;
 return {...hit,b:o,trigger:reachOf(o,p)};
}
function edge(p,at,out,dx,ds,d,f){
 const from=supports.find(o=>inside(at(d-.12),at(d-.12,1),o)&&Math.abs(topOf(o,at(d-.12))-f)<.1)??objects[0];
 const off=p.v>4.2?.95:.5,base={a:d,end:d,lip:d,axis:'x',b:from,trigger:off};
 const spring=airs.find(([x])=>Math.abs(x-at(d))<.6);if(spring)return {...base,air:true,lift:spring[1],trigger:.35};
 const beside=beyond(at,d,f);if(beside)return {...base,...beside};
 // Another roof within reach (always for a tired runner too: nobody stays stuck at an edge), or a wall to catch across the gap.
 if(!p.low)for(let L=d+.3;L<d+Math.min(p.boost>0?6.9:5,.7*(Math.max(5.3,p.v))+.3);L+=.08){
  if(out(L+.5))break;
  const o=solid(at(L),at(L,1),f+.72);
  // A deck overhead is a ceiling, not a wall to catch.
  if(o&&o.y<f+1.9){
   const top=o.y+o.h-f,hit=ray(p.x,p.s,dx,ds,o);
   if(hit&&o.kind==='tower'&&top>1.7&&top<2.75&&L-d<2.75&&p.v>3.4)return {...hit,b:{...o,h:top},lip:d,trigger:hit.a-d+off,arm:true};
   break;
  }
  const h=surface(at(L),at(L,1),f,.72);
  if(h>f-1.25&&Math.abs(surface(at(L+.55),at(L+.55,1),f,.72)-h)<.05&&!solid(at(L+.55),at(L+.55,1),h,.25))return {...base,leap:true,land:h,far:L+.5};
 }
 // Otherwise go down, landing as far as this speed allows.
 // A surge carries further and allows falls that are refused otherwise.
 const surge=p.boost>0&&p.v>6.2,most=surge?10.5:5.6;
 // First look for a landing with room to run on, then for any landing.
 for(const room of [1.7,.35])for(let r=most;r>1;r-=.15){
  const x=at(d+r),s=at(d+r,1);if(out(d+r+room))continue;
  const h=surface(x,s,f-.4,0),fall=f-h;
  // A small step down gives little time to travel.
  if(fall>(surge?4.95:3.3)||r>(2.6+fall*1.4)*(surge?1.35:1)||solid(x,s,h,.35)||Math.abs(surface(at(d+r+room),at(d+r+room,1),f-.4,0)-h)>.05||solid(at(d+r+room),at(d+r+room,1),h))continue;
  let clear=true;
  for(let q=.3;q<r&&clear;q+=.2)clear=surface(at(d+q),at(d+q,1),f-.4,0)<=h+(r-q)*1.2+.05&&!(q>r*.6&&solid(at(d+q),at(d+q,1),h));
  if(clear)return {...base,down:true,land:h,fall,far:d+r};
 }
 return {...base,block:true};
}
// Walls beside the gap: where the feet go on them, and the roof that waits behind.
function beyond(at,d,f){
 const x0=at(d),list=[];let end=x0;
 for(const o of sides){const a=o.x-o.w/2,b=o.x+o.w/2;if(b>x0+.8&&a<end+(list.length?3.6:4.2)&&o.y<f+(list.length?1.6:.6)&&o.y+o.h>f+1.4){list.push(o);end=b}}
 if(!list.length)return null;
 for(let L=d+.5;L<d+12;L+=.08){
  const h=surface(at(L),at(L,1),f,2.6);if(h<=f-1.25||Math.abs(surface(at(L+.6),at(L+.6,1),h,.1)-h)>.05||solid(at(L+.6),at(L+.6,1),h))continue;
  const edge=at(L),on=list.filter(o=>o.x-o.w/2<edge-.8);if(!on.length)return null;const feet=on.flatMap(o=>{
   if(o.w<=3)return [o.x];
   const a=Math.max(o.x-o.w/2+.4,x0+.85),b=Math.min(o.x+o.w/2-.4,edge-1.15),n=Math.max(1,Math.round((b-a)/1.6));
   return Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);
  });
  return {beside:feet,b:on[0],name:on[0].w>3?'wallrun':feet.length>1?'double':'tictac',land:h,far:L+.55};
 }
 return null;
}
// A jump or a slide on open ground. It ends before whatever comes next: a jump made too early does not go over.
export function free(p,kind,dx,ds){
 const low=kind==='duck',v=p.v,f=p.floor,hit=scan({...p,far:true},dx,ds,8);if(v<3)return null;
 const L=Math.min(v*(low?.62:.6)*.98,hit?(hit.lip??hit.a-(hit.b.kind==='tower'?.75:.4))-.18:9),x=p.x+dx*L,s=p.s+ds*L;
 let land=f;for(let d=.2;d<=L+.1;d+=.2)land=surface(p.x+dx*Math.min(d,L),p.s+ds*Math.min(d,L),land);
 if(L<1.2||low&&Math.abs(land-f)>.15)return null;
 const duration=L/v/.98,under=[0,.5,1].some(k=>roofed(p.x+dx*L*k,p.s,f)),lift=under?.2:Math.max(.42,.72*(duration/.6)**2);
 return {type:low?'slide':'leap',name:kind,judged:true,target:{id:-1,kind:'none',x,s,w:1,d:1,h:0},entry:v,exit:v*.96,pace:clamp(v/pace0,0,1),x:p.x,s:p.s,dx,ds,yaw:p.yaw,from:p.yaw,side:Math.floor(p.x)%2?1:-1,tx:x,ts:s,length:L,duration,t:0,land,fall:land-f,lift,b:{y:f,h:0,s:L/2,type:low?'slide':'leap'}};
}
// No jump at all in front of a gap: the runner falls short and catches the other edge with the hands.
export function hang(p,hit,dx,ds){
 const o=supports.find(o=>inside(p.x+dx*hit.far,p.s+ds*hit.far,o)&&Math.abs(topOf(o,p.x+dx*hit.far)-hit.land)<.1),face=o&&ray(p.x,p.s,dx,ds,o);
 if(!face||face.a<1.2)return null;
 const h=2.6,length=face.a+1.1,duration=1.75+Math.max(0,face.a-4.6)*.24;
 return {type:'climb',name:'catch',target:{...o,h},sag:p.floor-hit.land+h,entry:p.v,exit:2.4,pace:clamp(p.v/pace0,0,1),x:p.x,s:p.s,dx,ds,yaw:p.yaw,from:p.yaw,side:1,tx:p.x+dx*length,ts:p.s+ds*length,length,duration,t:0,land:hit.land,b:{y:hit.land-h,h,s:face.a,type:'climb'}};
}
// Longest landing, up to "most", on the same floor with nothing in the way.
function runway(p,dx,ds,least,most,land,room){
 const free=L=>{const x=p.x+dx*L,s=p.s+ds*L;return Math.abs(surface(x,s,land,.2)-land)<.05&&!solid(x,s,land,.3)};
 let L=least;while(L+.1<=most&&free(L+.1)&&free(L+.1+room))L+=.1;return L;
}
// Turn what was found into an action, or null when there is no safe landing.
export function choose(p,hit,dx,ds){
 const f=p.floor,v=p.v,pace=clamp(v/pace0,0,1);
 if(hit.air){
  // A thrown body: the springboard sets the height, the run sets the distance, the first roof met is the landing.
  const lift=hit.lift+(p.boost>0?1:0),far=clamp(v,6.8,9.6),a={type:'air',lift};let t=.4,land=0;
  for(;t<3;t+=.005){const y=f+flight(a,t);if(gravity*t<lift)continue;land=surface(p.x+dx*far*t,p.s+ds*far*t,y,.1);if(land>0&&y<=land)break}
  const length=far*t;
  return {...a,target:hit.b,entry:v,exit:far*.97,pace,x:p.x,s:p.s,dx,ds,yaw:p.yaw,from:p.yaw,side:hit.b.id%2?1:-1,down:true,tx:p.x+dx*length,ts:p.s+ds*length,length,duration:t,t:0,land,
   turn:0,rate:0,tuck:0,held:0,judged:true,vrille:!!(airs.findIndex(([x])=>Math.abs(x-p.x)<2)%2),b:{y:f,h:f-land,s:hit.a,type:'air',down:true}};
 }
 if(hit.beside){
  // One step after the other on a wall beside the gap. Too slow for that, the runner only reaches the other edge with the hands.
  if(v<4.2)return hang(p,hit,dx,ds);
  const length=hit.far,exit=v*.96,a={type:'across',name:hit.name,figure:hit.name,target:hit.b,entry:v,exit,pace,x:p.x,s:p.s,dx,ds,yaw:p.yaw,from:p.yaw,side:1,tx:p.x+dx*length,ts:p.s+ds*length,length,duration:length/v/.98,t:0,land:hit.land,fall:hit.land-f,b:{y:f,h:0,s:length/2,type:'across'}};
  a.steps=hit.beside.map(x=>(x-p.x)/length);return Object.assign(a,hops(a));
 }
 if(hit.leap||hit.down){
  const length=hit.far,common={target:hit.b,entry:v,pace,x:p.x,s:p.s,dx,ds,yaw:p.yaw,from:p.yaw,side:hit.b.id%2?1:-1,down:!!hit.down,
   tx:p.x+dx*length,ts:p.s+ds*length,length,t:0,land:hit.land};
  if(v>=4.2){
   // The run goes on through the air: distance and time follow from speed and height, with one gravity for all.
   const fall=hit.leap?f-hit.land:hit.fall,bold=p.bold&&daring(p,hit),low=fall>1.5;
   let type=bold?low?'dropflip':'flip':'leap',time=type==='dropflip'?.84*Math.sqrt(fall/2.08):bold?.77:low?.25+.4*Math.sqrt(fall):.65,keep=bold?.95:.97;
   if(low&&!bold){const far=v*.92*1.2;if(runway(p,dx,ds,length,far,hit.land,1.6)>far-.2){type='drop';time=1.34;keep=.84}}
   const mean=v*(1+keep)/2,L=runway(p,dx,ds,length,mean*time,hit.land,.75),duration=Math.max(L/mean,time*.8);
   const a={...common,length:L,tx:p.x+dx*L,ts:p.s+ds*L,type,exit:v*keep,duration};
   if(type==='drop'||type==='dropflip')return {...a,name:type==='dropflip'&&hit.b.id%2?'droptwist':undefined,vrille:type==='dropflip'&&!!(hit.b.id%2),duration:type==='drop'?duration/1.24:duration,b:{y:f,h:fall,s:hit.a,type,down:true}};
   return {...a,down:false,name:bold?'leapflip':undefined,fall:-fall,lift:Math.max(.42,duration*duration*1.72),b:{y:f,h:0,s:L/2,type:'leap'}};
  }
  if(hit.leap){
   const rise=hit.land-f,duration=clamp(length/Math.max(v,3.6),.5,.85);
   if(p.bold&&daring(p,hit))return {...common,type:'flip',name:'leapflip',exit:Math.max(1.7,v*.95),duration:clamp(length/v,.68,.85),fall:rise,b:{y:f,h:0,s:length/2,type:'leap'}};
   return {...common,type:'leap',exit:Math.max(1.7,v*.97),duration,fall:rise,lift:Math.max(.42,duration*duration*1.32)+Math.max(0,rise)*.45,b:{y:f,h:0,s:length/2,type:'leap'}};
  }
  const r=length-hit.a,h=hit.fall,usual=v<4.2||h<1.9||r<2.4?'soft':h>3.3||r>3.6&&hit.b.id%2?'drop':'dropflip',bold=p.bold&&daring(p,hit);
  const type=bold?'dropflip':usual,vrille=bold&&usual==='dropflip';
  const duration={soft:.72*Math.sqrt((h+.2)/2.28),dropflip:.83*Math.sqrt(h/2.08),drop:1.14*(.46+.54*Math.sqrt(h/2.45))}[type];
  return {...common,type,vrille,name:vrille?'droptwist':undefined,duration,exit:Math.max(1.7,v*{soft:.55,dropflip:.9,drop:.8}[type]),b:{y:f,h,s:hit.a,type,down:true}};
 }
 if(hit.block&&!hit.wall)return null;
 const a=plan(p,hit);if(hit.arm)a.name='arm';
 if(a.type==='climb'){
  a.land=f+hit.b.h;if(hit.b.h>2.75)a.name=a.figure=hit.b.hold?'dyno':'runup';
  return hit.block||solid(a.tx,a.ts,a.land,.27)?null:a;
 }
 if(hit.block)return null;
 // Land on a floor that exists, shortening the flight when needed.
 const past=Math.max(hit.a,hit.end)+.62;
 for(let L=a.length;L>=past;L-=.12){
  const x=a.x+a.dx*L,s=a.s+a.ds*L,h=surface(x,s,f,.1);
  if(h<f-1.25||surface(x+a.dx*.2,s+a.ds*.2,f,.1)<h-.3||solid(x,s,h,.27)||Math.max(Math.abs(x),Math.abs(s))>limit)continue;
  if(L<a.length)a.duration=Math.max(a.duration*.82,a.duration*L/a.length);
  a.length=L;a.tx=x;a.ts=s;a.land=h;a.fall=h-f;return a;
 }
 return null;
}
