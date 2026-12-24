import {footfall,takeOff,airborne,fallSpeed,rollExit} from './motion.js';
import {level,airs} from './niveau.js';
import {scan,choose,walk,above,free,hang} from './city.js';
import {wrap,clamp,advance,top} from './arena.js';
const ease=x=>1-Math.exp(-x);
export const spawn=()=>({x:0,s:0,v:0,vx:0,stride:1.55,push:0,yaw:Math.PI/2,turn:0,phase:0,prepare:0,land:0,action:null,floor:level.start,started:false,dist:0});
// A roll on arrival: the last part of a drop, started where the runner stands.
export function rollOut(p){
 const time=1.42,length=p.v*time,part=.545,dx=Math.sin(p.yaw),ds=Math.cos(p.yaw),x=p.x-dx*length*part,s=p.s-ds*length*part;
 const a=p.action={type:'drop',name:'roll',judged:true,target:null,entry:p.v,exit:p.v,pace:clamp(p.v/top,0,1),b:{y:p.floor,h:0,s:0,type:'drop'},x,s,dx,ds,yaw:p.yaw,from:p.yaw,side:1,tx:x+dx*length,ts:s+ds*length,length,duration:time/1.24,t:0,land:p.floor,prep:0,phase0:p.phase};
 takeOff(p,a);a.t=part*a.duration;p.fall=0;p.land=0;
}
// Speed lost in a landing, for each metre a second of the fall: good timing, only just, perfect.
const brake=[1.9,3.7,.5];
// Share of the top speed that the runner holds alone; a surge gives the rest.
const cruise=.9;
// Below this speed the runner, still shaken, gets over things without being asked.
const slowest=3.6;
function launch(p,act){
 p.action=act;act.prep=p.prepare;act.phase0=p.phase;
 const expected=p.phase+2*Math.PI*act.length/p.stride;
 act.phase1=Math.max(p.phase+1.5,Math.round((expected+.36)/Math.PI)*Math.PI-.36);
 takeOff(p,act);p.prepare=0;return act.name??act.type;
}
export function travel(p,dt,drive,angle){
 const oldX=p.x,oldS=p.s,oldYaw=p.yaw,oldV=p.v;
 p.land=Math.max(0,p.land-dt*4.8);
 if(p.fall)p.since+=dt;
 if(p.crouch){p.lifted+=dt;p.crouch=rollExit*(1+22*p.lifted)*Math.exp(-22*p.lifted)}
 let begin,end,approach,near,over=0;
 if(p.action){
  const a=p.action;
  if(advance(p,dt)>=1){
   over=a.exit*(a.t-a.duration);p.fall=fallSpeed(a);p.since=a.t-a.duration;
   p.crouch=a.type==='drop'?rollExit:0;p.lifted=0;
   p.hard=a.type==='air';p.mark=a.mark??0;p.phase=a.phase1;p.pins=a.arrival;p.impact=Math.min(1,.38+a.pace*.4+(['flip','sideflip','twist','gainer','dropflip'].includes(a.type)?.22:a.type==='climb'?-.45:0))
   p.land=['drop','slide'].includes(a.type)?0:1;end=a.name??a.type;
  }
 }else{
  const diff=wrap(angle-p.yaw);
  if(drive>.01)p.yaw+=clamp(diff*ease(13*dt),-dt*7.7,dt*7.7);
  const desired=drive*top*(p.boost>0?1:cruise)*(p.gain??1)*(1-.3*(p.slope||0))*(1-.82*clamp((Math.abs(diff)-.69)/1.8,0,1));
  if(p.down){
   // Thrown to the ground: a slide that dies out, a moment to get up, then the first steps.
   const d=p.down;d.t+=dt;p.v=d.t<d.stop?d.v*(1-d.t/d.stop):2.6*clamp((d.t-d.end)/.4+1,0,1);if(d.t>=d.end)p.down=null;
  }else {
   // A body has weight: speed is gained by the legs, kept for a while, and a little is lost in each landing.
   // Every landing brakes, and how much is a matter of timing: a perfect one runs straight on, a poor one lands heavily.
   const gap=desired-p.v,taking=p.fall&&p.since<.14;
   if(taking){if(p.v>4)p.v-=dt*Math.max(4,Math.min(8,p.fall))*brake[p.mark?p.mark>0?2:1:0]}
   else p.v+=dt*(gap>0?p.boost>0?Math.min(gap*3.6,14):Math.min(gap*2.3,5.5):Math.max(gap*(p.gain<.7?4.5:1.1),-16));
  }
  if(p.v<.04&&!drive)p.v=0;
  let dx=Math.sin(p.yaw),ds=Math.cos(p.yaw);
  const hit=p.down?null:p.up&&above(p,4.6)||scan(p,dx,ds);
  // Only a springboard works by itself. Anything else waits for the gesture, and is hit when none comes in time.
  const slow=p.v<slowest,asked=hit&&(hit.air||p.go||slow),due=hit&&p.v>.12&&(asked?hit.a<=hit.trigger:(hit.lip??hit.a-(hit.b.kind==='tower'?.7:.4))<=.08);
  // Late, or missed: the move is taken up where it should be by now.
  const held=due&&!asked&&(hit.leap||hit.beside)?hang(p,hit,dx,ds):null,back=due&&!hit.air&&!held?Math.max(0,hit.trigger-hit.a):0;
  const act=due?held||choose(back?{...p,x:p.x-dx*back,s:p.s-ds*back}:p,back?{...hit,a:hit.a+back,end:hit.end+back,far:hit.far+back}:hit,dx,ds):null;
  approach=asked&&(!hit.block||act)?hit:null;
  // The end of a springboard is above the runner: look for it on purpose.
  near=hit||(airs.some(([x])=>x>p.x&&x-p.x<3.2)?scan({...p,far:true},dx,ds):null);if(near?.block)near=null;
  // Legs still taking a landing are already bent: no extra crouch, and no jump over a pool before they have.
  const taking=p.fall&&p.since<.12;
  const want=!approach||taking?0:p.go?1:clamp(1-(hit.a-hit.trigger)/Math.max(.5,p.v*.24),0,1);
  p.prepare+=(want-p.prepare)*ease(dt*26);
  const loose=p.free&&!p.down&&!act?free(p,p.free,dx,ds):null;p.free=null;
  if(loose){begin=launch(p,loose);advance(p,dt)}
  else if(act&&!(taking&&p.since<.05&&(hit.lip??1)>.12)){
   begin=launch(p,act);if(!asked)act.miss=true;else if(!hit.air&&!p.go)act.judged=true;
   advance(p,dt);for(let i=0;back&&i<60&&(p.x-act.x)*dx+(p.s-act.s)*ds<back&&act.t<act.duration*.36;i++)advance(p,dt);
  }else {
   // The hips follow a step a moment later; on a slope the trunk stays upright instead.
   const from=p.floor,far=p.v*dt;walk(p,dx*far,ds*far);const fell=p.floor-from,even=Math.abs(fell)<far*.6;
   if(!even)p.sink=(p.sink||0)+fell;p.slope=(p.slope||0)+((even&&far>1e-5?fell/far:0)-(p.slope||0))*ease(9*dt);
  }
 }
 if(p.sink)p.sink*=Math.exp(-dt/.05);
 const ds=Math.hypot(p.x-oldX,p.s-oldS);
 p.dist+=ds;
 const targetStride=clamp(.99+.36*p.v,1.34,3.94);
 if(p.action){
  const a=p.action,u=a.t/a.duration;
  p.phase=airborne(a,u);
 }else{
  p.stride+=(targetStride-p.stride)*ease(dt*18);
  // The strides fit the obstacle before any gesture: whenever it comes, the right foot is there to push.
  footfall(p,approach??near,end?over:ds,!!approach);
 }
 p.push+=(clamp((p.v-oldV)/(dt*17),-1,1)-p.push)*ease(dt*8);
 p.turn+=(clamp(wrap(p.yaw-oldYaw)/dt*.14,-.96,.96)-p.turn)*ease(dt*7.5);
 if(ds<.0001&&!p.action&&drive>.1)p.v*=.75;
 return {begin,end};
}
