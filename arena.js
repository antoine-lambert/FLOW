// Plan coordinates use x for east and s for north. The renderer uses z = -s.
import {objects,level} from './niveau.js';
export {objects};
export const limit=1e4;
// Speed of a plain run on the flat, in metres a second.
export const top=7;
export const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const inside=(x,s,b,r=0)=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(s-b.s)<b.d/2+r;
export function ray(x,s,dx,ds,b,pad=0){
 const X=b.w/2+pad,Z=b.d/2+pad;
 dx=Math.abs(dx)<1e-8?1e-8:dx;ds=Math.abs(ds)<1e-8?1e-8:ds;
 const x0=(b.x-X-x)/dx,x1=(b.x+X-x)/dx,z0=(b.s-Z-s)/ds,z1=(b.s+Z-s)/ds;
 const tx=Math.min(x0,x1),tz=Math.min(z0,z1),a=Math.max(tx,tz),end=Math.min(Math.max(x0,x1),Math.max(z0,z1));
 if(a>end||end<.001)return null;
 return {a,end,axis:tx>tz?'x':'s',b};
}
// A move never brakes the run: how long it lasts, and the share of it spent before the obstacle.
export const beat={kong:[.72,.39],speed:[.67,.375],jump:[.63,.46],dash:[.66,.47],slide:[.76,.5],flip:[.77,.5],sideflip:[.77],gainer:[.75],twist:[.79],pop:[1.05,.37]};
// Walls higher than a climb: run up, or reached from a first hold. Only in the levels made for them.
export const tallest=level.tall??2.75;
export const climbReach=v=>clamp(.267*v+.1,1.5,2.5);
const paced=(v,time)=>time*(1+.34*(1-clamp(v/top,0,1)));
// Distance from which a move starts.
export function reachOf(b,p){
 if(p.v>=4.2&&b.kind!=='tower'){const [time,part]=beat[pickType(b,p.v)]??[];if(part)return clamp(part*p.v*paced(p.v,time)-b.w/2,.9,3.3)}
 const trigger=({pool:1.45,wall:1.59,bench:1.27,garden:1.48,gate:2.12,tower:1.84,rail:1.72,block:1.9})[b.kind];
 // Long vaults leave earlier, so that the hips are high enough over the edge.
 const early={kong:.3,speed:.15}[pickType(b,p.v)]??0;
 return trigger+early;
}
const pickType=(b,speed)=>{
 switch(b.kind){
 case 'wall':return speed<4.2?'step':'kong';
 case 'rail':return speed<4.2?'lazy':'speed';
 case 'garden':return speed<4.2?'step':'dash';
 case 'tower':return 'climb';
 case 'gate':return 'slide';
 case 'block':return 'pop';
 case 'bench':return speed<4.2?'step':'jump';
 case 'pool':return speed<5.4?'precision':'flip';
 }
};
// Moves that a runner can turn into a somersault, when asked to.
export const daring=(p,hit)=>p.v>=4.6&&(hit.leap?true:hit.down?hit.fall>=1.5:hit.drop?true:!hit.block&&['wall','rail','bench','garden','pool'].includes(hit.b.kind));
const somersault={wall:'flip',rail:'sideflip',bench:'gainer',garden:'twist',pool:'twist'};
export function plan(p,hit){
 const b=hit.b,dx=Math.sin(p.yaw),ds=Math.cos(p.yaw),cross=b.w>b.d;
 const slant=Math.abs(cross?dx:ds);
 const usual=pickType(b,p.v);
 const bold=p.bold&&daring(p,hit),type=!bold?usual:usual===somersault[b.kind]?'gainer':somersault[b.kind];
 const X=p.x,S=p.s;
 let tx,ts,point=Math.max(0,hit.a),duration;
 if(type==='climb'){
  const ix=X+dx*point,is=S+ds*point,on=1.15;
  tx=b.x+clamp(ix-b.x+dx*on,-b.w/2+.92,b.w/2-.92);
  ts=b.s+clamp(is-b.s+ds*on,-b.d/2+.92,b.d/2-.92);
  // Swinging up to a deck: nothing under the feet to walk on, a single pull.
  duration=hit.quick?.68:b.hold?2:b.h>2.75?1.55:.95;
 }else{
  const side=cross?Math.sign(ds||1):Math.sign(dx||1);
  const width=cross?b.d:b.w;
  const tail=({pool:1.45,gate:2.06,bench:1.38,garden:1.52,wall:1.72,rail:1.73,block:2.2})[b.kind]+({kong:.5,speed:.4,jump:.45,lazy:.2}[type]??0);
  // For a grazing approach, carry the runner over the narrow side instead of along a rail.
  const target=(cross?b.s:b.x)+side*(width/2+tail);
  const delta=Math.abs(target-(cross?S:X));
  const across=clamp(delta*slant/Math.max(.58,Math.abs(cross?ds:dx)),0,3.6);
  tx=cross?X+across*Math.sign(dx):target;
  ts=cross?target:S+across*Math.sign(ds);
  if(hit.end-hit.a<.32||slant>.94){
   const reach=Math.min(hit.end+tail,point+width+tail);
   tx=X+dx*reach;ts=S+ds*reach;
   if(inside(tx,ts,b,.28)){
    if(cross)ts=b.s+side*(width/2+.65);else tx=b.x+side*(width/2+.65);
   }
  }
  duration=({pool:.8,gate:.70,bench:.46,garden:.57,wall:.55,rail:.5,block:1})[b.kind];
  duration={kong:.64,speed:.58,jump:.54,lazy:.6}[type]??duration;
 }
 // Never land inside a neighbour: bring the landing back toward the straight line.
 if(type!=='climb')for(let i=0;i<24&&objects.some(o=>o.id!==b.id&&(o.y+o.h>p.floor+.35&&o.y<p.floor+1.9)&&inside(tx,ts,o,.3));i++){
  if(cross)tx-=Math.sign(tx-X)*Math.min(.15,Math.abs(tx-X));else ts-=Math.sign(ts-S)*Math.min(.15,Math.abs(ts-S));
 }
 tx=clamp(tx,-limit,limit);ts=clamp(ts,-limit,limit);
 if(beat[type]&&p.v>=4.2){duration=paced(p.v,beat[type][0]);const far=p.v*.9925*duration;tx=X+dx*far;ts=S+ds*far}
 const length=Math.hypot(tx-X,ts-S),ax=(tx-X)/length,az=(ts-S)/length;
 const exact=ray(X,S,ax,az,b);
 if(type==='climb')point=exact?.a??point;
 else point=exact?(exact.a+exact.end)*.5:length/2;
 const entry=p.v,pace=clamp(entry/top,0,1);
 duration*=1+.34*(1-pace);
 duration=Math.max(duration,length/(p.boost>0?9.5:8.2));
 // Somersaults keep the speed of the run instead of hanging in the air.
 if(['flip','sideflip','twist','gainer'].includes(type))duration=clamp(length/entry,b.h>.9?.74:b.h>.4?.7:.64,.78);
 if(beat[type]&&p.v>=4.2)duration=length/entry/.9925;
 return {type,target:b,entry,exit:Math.max(1.7,entry*(type==='climb'?hit.quick?.97:b.h>2.75?.78:.88:type==='pop'?.94:.985)),pace,
  b:{y:p.floor,h:b.h,s:point,type},x:X,s:S,dx:ax,ds:az,yaw:Math.atan2(ax,az),from:p.yaw,
  side:(cross?dx:-ds)>.01?-1:1,tx,ts,length,duration,t:0};
}
// Cubic from a to b over a span h, with imposed end speeds.
const glide=(a,b,v,w,h,x)=>a+(b-a)*x*x*(3-2*x)+h*x*(1-x)*((1-x)*v-x*w);
// The end of a tall climb is that of a plain one: its share of the time, seen from the plain one.
export const tail=(a,u)=>a.figure?u<.575?u*.522:.3+(u-.575)*1.647:u;
export function advance(p,dt){
 const a=p.action,b=a.b;a.t+=dt;
 const u=Math.min(1,a.t/a.duration),k=u*u*(3-2*u);
 let dist=a.length*u;
 if(a.type==='climb'){
  const near=a.figure?.2:.36,out=a.figure?.769:.62;
  const hold=Math.max(.02,b.s-.59),reach=Math.max(.03,b.s-(.3)),drift=1.25*a.duration;
  if(u<near)dist=glide(0,hold,Math.min(a.entry*a.duration,(a.figure?14:8)*hold),drift,near,u/near);
  else {
   // Hang, step over the edge, then leave at the planned exit speed.
   const over=2*a.duration;
   dist=u<out?glide(hold,reach,drift,over,out-near,(u-near)/(out-near)):glide(reach,a.length,over,a.exit*a.duration,1-out,(u-out)/(1-out));
  }
 }else{
  const cap=a.length*(a.type==='drop'?2:1.8),v0=Math.min(cap,a.entry*a.duration),v1=Math.min(cap,a.exit*a.duration);
  dist=k*a.length+u*(1-u)*((1-u)*v0-u*v1);
 }
 p.yaw=a.from+wrap(a.yaw-a.from)*Math.min(1,u*4);
 p.x=a.x+dist*a.dx;p.s=a.s+dist*a.ds;
 if(a.type==='climb'&&dist>b.s)p.floor=b.y+b.h;
 if(a.down&&dist>b.s||a.fall&&dist>Math.max(b.s,a.length*.5))p.floor=a.land??0;
 if(u>=1){
  // Spend the time left in this tick on the ground instead of dropping it.
  const rest=a.exit*(a.t-a.duration);
  p.x=clamp(a.tx+a.dx*rest,-limit,limit);p.s=clamp(a.ts+a.ds*rest,-limit,limit);p.v=a.exit;p.floor=a.land??0;p.action=null;
 }
 return u;
}
