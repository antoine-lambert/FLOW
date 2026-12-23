import {footfall,takeOff,airborne,fallSpeed,rollExit} from './motion.js';
import {tour} from './quartier.js';
import {scan,choose,walk,above} from './city.js';
import {city,line,wrap,clamp,findObstacle,advance,plan,limit,objects,inside} from './arena.js';
const stops=[[0,25],[20,25],[20,-25],[-20,-25],[-20,25],[0,25],[0,-25],[10,-25],[10,25],[-10,25],[-10,-25],[0,-25]];
const ease=x=>1-Math.exp(-x);
export const spawn=(modern=true)=>({modern,x:0,s:line?0:-26.7,v:0,vx:0,stride:1.55,push:0,yaw:line?Math.PI/2:0,turn:0,phase:0,prepare:0,land:0,action:null,floor:line?4.2:0,top:null,started:false,way:0,dist:0,stall:0});
export function travel(p,dt,drive,angle,auto){
 const oldX=p.x,oldS=p.s,oldYaw=p.yaw,oldV=p.v;
 p.land=Math.max(0,p.land-dt*4.8);
 if(p.fall)p.since+=dt;
 if(p.crouch){p.up+=dt;p.crouch=rollExit*(1+22*p.up)*Math.exp(-22*p.up)}
 let begin,end,approach,over=0;
 if(p.action){
  const a=p.action;
  if(advance(p,dt)>=1){
   over=a.exit*(a.t-a.duration);p.fall=p.modern?fallSpeed(a):0;p.since=a.t-a.duration;
   p.crouch=p.modern&&a.type==='drop'?rollExit:0;p.up=0;
   if(p.modern){p.phase=a.phase1;p.pins=a.arrival;p.impact=Math.min(1,.38+a.pace*.4+(['flip','sideflip','twist','gainer','dropflip'].includes(a.type)?.22:a.type==='climb'?-.45:0))}
   p.land=['drop','slide'].includes(a.type)?0:1;end=a.name??a.type;
  }
 }else{
  if(auto){
   const path=city?tour:stops;let [x,s,y=p.floor]=path[p.way];
   if(Math.hypot(x-p.x,s-p.s)<(city?1.1:1.9)&&Math.abs(y-p.floor)<.5||p.stall>1){
    p.way=(p.way+1)%path.length;[x,s]=path[p.way];p.stall=0;
   }
   angle=Math.atan2(x-p.x,s-p.s);drive=1;
  }
  const diff=wrap(angle-p.yaw);
  if(drive>.01)p.yaw+=clamp(diff*ease(13*dt),-dt*7.7,dt*7.7);
  const desired=drive*7.95*(p.gain??1)*(1-.82*clamp((Math.abs(diff)-.69)/1.8,0,1));
  if(p.down){
   // Thrown to the ground: a slide that dies out, a moment to get up, then the first steps.
   const d=p.down;d.t+=dt;p.v=d.t<d.stop?d.v*(1-d.t/d.stop):2.6*clamp((d.t-d.end)/.4+1,0,1);if(d.t>=d.end)p.down=null;
  }else if(line){
   // A body has weight: speed is gained by the legs, kept for a while, and a little is lost in each landing.
   const gap=desired-p.v;p.v+=dt*(gap>0?Math.min(gap*3.6,p.boost>0?10:8):Math.max(gap*(p.gain<.7?4.5:1.1),-16));
   if(p.fall&&p.since<.12&&p.v>4)p.v-=dt*p.fall*1.1;
  }else p.v+=(desired-p.v)*ease(dt*(p.v>desired?9.8:4.85));
  if(p.v<.04&&!drive)p.v=0;
  let dx=Math.sin(p.yaw),ds=Math.cos(p.yaw);
  const hit=p.down?null:p.up&&above(p,4.6)||(city?scan(p,dx,ds):findObstacle(p,dx,ds));
  const act=city&&hit&&hit.a<=hit.trigger&&p.v>.12?choose(p,hit,dx,ds):null;
  const go=hit&&(!city||!hit.block&&(hit.a>hit.trigger||act)||act)&&p.v>.12&&(drive>.01||p.v>2.05);
  approach=go?hit:null;
  // Legs still taking a landing are already bent: no extra crouch, and no jump over a pool before they have.
  const taking=p.modern&&p.fall&&p.since<.12;
  const want=go&&!taking?clamp(1-(hit.a-hit.trigger)/Math.max(.5,p.v*.24),0,1):0;
  const bent=p.prepare;
  p.prepare+=(want-p.prepare)*ease(dt*26);
  if(go&&hit.a<=hit.trigger&&!(taking&&p.since<.085&&(hit.b.kind==='pool'&&hit.a>.35||(hit.leap||hit.down)&&hit.a>.12)||(hit.leap||hit.down)&&hit.a>.12&&want-bent>.25)){
   p.action=city?act:plan(p,hit);
   p.action.prep=p.modern?bent:p.prepare;
   p.action.phase0=p.phase;
   const expected=p.phase+2*Math.PI*p.action.length/p.stride;
   p.action.phase1=Math.max(p.phase+1.5,Math.round((expected+.36)/Math.PI)*Math.PI-.36);
   if(p.modern)takeOff(p,p.action);
   begin=p.action.name??p.action.type;p.prepare=0;
   advance(p,dt);
  }else if(city){
   // On stairs the hips follow the slope a moment later.
   const from=p.floor;walk(p,dx*p.v*dt,ds*p.v*dt);p.sink=(p.sink||0)+p.floor-from;
  }
  else{
   let len=p.v*dt;
   if(hit)len=Math.min(len,Math.max(0,hit.a-.02));
   let x=clamp(p.x+dx*len,-limit,limit),s=clamp(p.s+ds*len,-limit,limit);
   if(p.top&&!inside(x,s,p.top)){x=p.x;s=p.s}
   p.x=x;p.s=s;
  }
 }
 if(p.sink)p.sink*=Math.exp(-dt/.05);
 const ds=Math.hypot(p.x-oldX,p.s-oldS);
 p.dist+=ds;
 const targetStride=clamp(.99+.36*p.v,1.34,3.94);
 if(p.action){
  const a=p.action,u=a.t/a.duration;
  p.phase=p.modern?airborne(a,u):a.phase0+(a.phase1-a.phase0)*u;
 }else{
  p.stride+=(targetStride-p.stride)*ease(dt*18);
  if(p.modern)footfall(p,approach,end?over:ds);
  else p.phase+=ds*Math.PI*2/p.stride;
 }
 p.push+=(clamp((p.v-oldV)/(dt*17),-1,1)-p.push)*ease(dt*8);
 p.turn+=(clamp(wrap(p.yaw-oldYaw)/dt*.14,-.96,.96)-p.turn)*ease(dt*7.5);
 p.stall=auto&&ds<.0002&&!p.action?p.stall+dt:0;
 if(ds<.0001&&!p.action&&drive>.1)p.v*=.75;
 return {begin,end};
}
