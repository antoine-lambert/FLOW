// Moving through stacked floors: what lies ahead, and which move answers it.
import {objects,inside,ray,plan,daring,reachOf,climbReach,line,clamp,limit} from './arena.js';
const supports=objects.filter(o=>o.kind==='tower'||o.kind==='stairs');
const topAt=(o,s)=>o.y+(o.kind==='stairs'?o.h*clamp((s-o.s)/o.d+.5,0,1):o.h);
// Height of the floor under a point, for someone standing at height f.
export function surface(x,s,f,up=.35){
 let y=0;
 for(const o of supports)if(inside(x,s,o)){const t=topAt(o,s);if(t<=f+up&&t>y)y=t}
 return y;
}
const blocks=(o,s,f)=>topAt(o,s)>f+.35&&o.y<f+1.9;
export const solid=(x,s,f,r=0)=>objects.find(o=>inside(x,s,o,r)&&blocks(o,s,f));
// How deep a point sits in the walls around it, with the runner's width.
function depth(x,s,f){
 let most=0;
 for(const o of objects)if(inside(x,s,o,.3)&&blocks(o,s,f))most=Math.max(most,Math.min(o.w/2+.3-Math.abs(x-o.x),o.d/2+.3-Math.abs(s-o.s)));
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
export function scan(p,dx,ds,range=4.6){
 const at=(d,k)=>k?p.s+ds*d:p.x+dx*d,out=d=>Math.max(Math.abs(at(d)),Math.abs(at(d,1)))>limit;
 let f=p.floor;
 for(let d=.06;d<range;d+=.08){
  const x=at(d),s=at(d,1);if(out(d))return null;
  const o=solid(x,s,f);
  if(o)return meet(p,dx,ds,o,f,d);
  const h=surface(x,s,f);
  if(h<f-.35)return Math.abs(f-p.floor)<.2?edge(p,at,out,dx,ds,d,f):null;
  f=h;
 }
 return null;
}
// A raised deck ahead, which a jump can catch from below.
export function above(p,range=9.5){
 const dx=Math.sin(p.yaw),ds=Math.cos(p.yaw);let best=null;
 for(const o of supports){
  const rise=o.y+o.h-p.floor;if(rise<1.7||rise>2.75||o.y<p.floor+1.9)continue;
  const hit=ray(p.x,p.s,dx,ds,o);if(!hit||hit.a<.6||hit.a>range||best&&hit.a>best.a)continue;
  best={...hit,b:{...o,h:rise},trigger:climbReach(p.v)};
 }
 return best;
}
export const roofed=(x,s,f)=>supports.some(o=>o.y>=f+1.9&&o.y<f+3.2&&inside(x,s,o,.6));
function meet(p,dx,ds,o,f,d){
 const hit=ray(p.x,p.s,dx,ds,o)??{a:d,end:d,axis:'x'},top=o.y+o.h-f;
 const block={...hit,b:o,block:true,trigger:-1};
 if(Math.abs(f-p.floor)>.2||o.kind==='post'||o.kind==='stairs')return block;
 if(o.kind==='tower'){
  if(top<=1)return {...hit,b:o,leap:true,land:o.y+o.h,far:d+.95,trigger:1.3};
  const b={...o,h:top};return {...hit,b,trigger:line?climbReach(p.v):1.84,block:top<1.7||top>2.75,wall:o.y<f+.1&&top>1.4};
 }
 if(Math.abs(o.y-f)>.2)return block;
 return {...hit,b:o,trigger:reachOf(o,p,dx,ds)};
}
function edge(p,at,out,dx,ds,d,f){
 const from=supports.find(o=>inside(at(d-.12),at(d-.12,1),o)&&Math.abs(topAt(o,at(d-.12,1))-f)<.1)??objects[0];
 const base={a:d,end:d,axis:'x',b:from,trigger:.5};
 // Another roof within reach (on the line, always for a tired runner too: nobody stays stuck at an edge), or a wall to catch across the gap.
 if(!p.low)for(let L=d+.3;L<d+Math.min(p.boost>0?6.9:5,.62*(line?Math.max(6,p.v):p.v)+.3);L+=.08){
  if(out(L+.5))break;
  const o=solid(at(L),at(L,1),f+.72);
  if(o){
   const top=o.y+o.h-f,hit=ray(p.x,p.s,dx,ds,o);
   if(hit&&o.kind==='tower'&&top>1.7&&top<2.75&&L-d<2.75&&p.v>3.4)return {...hit,b:{...o,h:top},trigger:hit.a-d+.42,arm:true};
   break;
  }
  const h=surface(at(L),at(L,1),f,.72);
  if(h>f-1.25&&Math.abs(surface(at(L+.55),at(L+.55,1),f,.72)-h)<.05&&!solid(at(L+.55),at(L+.55,1),h,.25))return {...base,leap:true,land:h,far:L+.5};
 }
 // Otherwise go down, landing as far as this speed allows.
 // A surge carries further and allows falls that are refused otherwise.
 const surge=p.boost>0&&p.v>7,most=p.v<4.2&&!line?Math.max(1.1,.55*p.v-.3):surge?10.5:5.6;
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
// Longest landing, up to "most", on the same floor with nothing in the way.
function runway(p,dx,ds,least,most,land,room){
 const free=L=>{const x=p.x+dx*L,s=p.s+ds*L;return Math.abs(surface(x,s,land,.2)-land)<.05&&!solid(x,s,land,.3)};
 let L=least;while(L+.1<=most&&free(L+.1)&&free(L+.1+room))L+=.1;return L;
}
// Turn what was found into an action, or null when there is no safe landing.
export function choose(p,hit,dx,ds){
 const f=p.floor,v=p.v,pace=clamp(v/7.95,0,1);
 if(hit.leap||hit.down){
  const length=hit.far,common={target:hit.b,entry:v,pace,x:p.x,s:p.s,dx,ds,yaw:p.yaw,from:p.yaw,side:hit.b.id%2?1:-1,wall:null,down:!!hit.down,
   tx:p.x+dx*length,ts:p.s+ds*length,length,t:0,modern:true,land:hit.land};
  if(line&&v>=4.2){
   // The run goes on through the air: distance and time follow from speed and height, with one gravity for all.
   const fall=hit.leap?f-hit.land:hit.fall,bold=p.bold&&daring(p,hit),low=fall>1.5;
   let type=bold?low?'dropflip':'flip':'leap',time=type==='dropflip'?.78*Math.sqrt(fall/2.08):bold?.7:low?.22+.36*Math.sqrt(fall):.56,keep=bold?.95:.97;
   if(low&&!bold){const far=v*.92*1.2;if(runway(p,dx,ds,length,far,hit.land,1.6)>far-.2){type='drop';time=1.2;keep=.84}}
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
  a.land=f+hit.b.h;
  return hit.block||solid(a.tx,a.ts,a.land,.27)?null:a;
 }
 if(a.type!=='tictac'&&hit.block)return null;
 // Land on a floor that exists, shortening the flight when needed.
 const past=a.type==='tictac'?1.6:Math.max(hit.a,hit.end)+.62;
 for(let L=a.length;L>=past;L-=.12){
  const x=a.x+a.dx*L,s=a.s+a.ds*L,h=surface(x,s,f,.1);
  if(h<f-1.25||surface(x+a.dx*.2,s+a.ds*.2,f,.1)<h-.3||solid(x,s,h,.27)||Math.max(Math.abs(x),Math.abs(s))>limit)continue;
  if(line&&L<a.length)a.duration=Math.max(a.duration*.82,a.duration*L/a.length);
  a.length=L;a.tx=x;a.ts=s;a.land=h;a.fall=h-f;return a;
 }
 return null;
}
// How far the camera can go from the runner's head before a building gets in the way (0 to 1).
export function sight(x,s,y,cx,cs,cy){
 let k=1;
 for(const o of supports){
  if(o.kind==='stairs'){
   for(let u=.04;u<k;u+=.04){const q=s+(cs-s)*u;if(inside(x+(cx-x)*u,q,o,.2)&&y+(cy-y)*u<topAt(o,q)+.2)k=u}
   continue;
  }
  // Keep clear of awnings, unless the runner is already against the wall.
  const r=Math.max(.28,Math.min(.55,Math.max(Math.abs(x-o.x)-o.w/2,Math.abs(s-o.s)-o.d/2)-.02));let a=0,b=1;
  for(const [p,q,lo,hi] of [[x,cx,o.x-o.w/2-r,o.x+o.w/2+r],[s,cs,o.s-o.d/2-r,o.s+o.d/2+r],[y,cy,o.y-r,o.y+o.h+r]]){
   const d=q-p;
   if(Math.abs(d)<1e-6){if(p<lo||p>hi)b=-1;continue}
   const u=(lo-p)/d,v=(hi-p)/d;a=Math.max(a,Math.min(u,v));b=Math.min(b,Math.max(u,v));
  }
  if(a<b&&a<k)k=a;
 }
 return k;
}
