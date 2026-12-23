// Plan coordinates use x for east and s for north. The renderer uses z = -s.
import {cityObjects} from './quartier.js';
import {lineObjects} from './toits.js';
// The level is chosen by the address: ?niveau=ville opens the old town.
// ?niveau=toits opens the level in one line, which follows the rules of the town.
const address=typeof location!=='undefined'?location.search:'';
export const line=/niveau=toits/.test(address),city=line||/niveau=ville/.test(address),limit=line?1e4:28.65;
const plaza=[
 [0,-20,'wall',4.4,.62],[0,-10,'rail',4.8,.18],[0,0,'tower',5.6,5.6],[0,11,'gate',4.8,1.05],[0,20,'pool',5,2.4],
 [-20,-20,'bench',4,.68],[-10,-19,'tower',4.5,4.2],[10,-20,'garden',.98,4.7],[20,-20,'rail',5,.18],
 [-20,-10,'gate',4.4,1],[-10,-9,'wall',.62,4.4],[10,-10,'bench',4.2,.7],[20,-10,'pool',5,2.3],
 [-20,0,'pool',4.8,2.55],[-10,1,'garden',1.08,4.5],[10,0,'gate',1,5],[20,0,'tower',4.6,4.9],
 [-20,10,'tower',4.6,4.6],[-10,10,'rail',.18,5],[10,10,'wall',.65,4.4],[20,10,'garden',4.4,1.05],
 [-20,20,'wall',4.7,.64],[-10,20,'pool',2.4,4.8],[10,20,'tower',4.6,4.5],[20,20,'bench',4.3,.73],
 [-6,-25,'rail',.18,3.8],[6,25,'rail',.18,3.8],[-25,-5,'bench',.66,3.45],[25,6,'wall',.65,3.4]
].map(([x,s,kind,w,d],id)=>({id,x,s,kind,w,d,h:({tower:id===2?2.45:2.08,wall:.98,rail:1.12,bench:.53,gate:2.52,pool:.12,garden:.78})[kind]}));
export const objects=line?lineObjects:city?cityObjects:plaza;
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
export function findObstacle(p,dx,ds,range=4.5){
 if(p.top){
  const hit=ray(p.x,p.s,dx,ds,p.top);
  return {a:hit?.end??0,b:p.top,drop:true,trigger:.58};
 }
 let pick=null;
 for(const b of objects){
  if(Math.abs(p.x-b.x)>range+2.5||Math.abs(p.s-b.s)>range+2.5)continue;
  const hit=ray(p.x,p.s,dx,ds,b);
  if(!hit||hit.a<-.04||hit.a>range||pick&&hit.a>pick.a)continue;
  pick={...hit,trigger:reachOf(b,p,dx,ds)};
 }
 return pick;
}
// In the line a move never brakes the run: how long it lasts, and the share of it spent before the obstacle.
export const beat={kong:[.6,.39],speed:[.56,.375],jump:[.54,.46],dash:[.56,.43],slide:[.66,.5],flip:[.7,.5],sideflip:[.7],gainer:[.68],twist:[.72]};
export const climbReach=v=>clamp(.235*v+.1,1.5,2.5);
const paced=(v,time)=>time*(1+.34*(1-clamp(v/7.95,0,1)));
// Distance from which a move starts.
export function reachOf(b,p,dx,ds){
 if(line&&p.v>=4.2&&b.kind!=='tower'){const [time,part]=beat[pickType(b,p.v,Math.abs(b.w>b.d?dx:ds),true)]??[];if(part)return clamp(part*p.v*paced(p.v,time)-b.w/2,.9,3.3)}
 const trigger=({pool:1.45,wall:1.59,bench:1.27,garden:1.48,gate:2.12,tower:1.84,rail:1.72})[b.kind];
 // Long vaults leave earlier, so that the hips are high enough over the edge.
 const early=p.modern?{kong:.3,speed:.15,rail:.3,split:.2,wheel:.15}[pickType(b,p.v,Math.abs(b.w>b.d?dx:ds),true)]??0:0;
 return trigger+early;
}
// Moves added after V4 start from the same obstacles, with narrower conditions.
const extra=(b,speed,slant)=>{
 if(b.kind==='garden'&&speed>=4.2&&slant>.36&&slant<.9)return 'wheel';
 if(b.kind==='pool'&&speed>=5.4&&slant<=.39&&(b.x===-20||b.x===-15.4))return 'gainer';
};
const leave=(b,speed)=>speed<4.2?'soft':speed>5.2&&b.id!==2?'dropflip':'drop';
// Running along a tower: one step on its wall, unless the wall ends too soon.
function wallRun(p,hit,dx,ds){
 const b=hit.b;if(b.kind!=='tower'||p.v<5)return null;
 const onX=hit.axis==='x',along=onX?ds:dx,into=onX?dx:ds;
 if(Math.abs(along)<.8)return null;
 const n=Math.sign(into),t=Math.sign(along),face=(onX?b.x-n*b.w/2:b.s-n*b.d/2);
 const gap=n*(face-(onX?p.x:p.s)),start=onX?p.s:p.x,step=start+t*1.5;
 if(Math.abs(step-(onX?b.s:b.x))>(onX?b.d:b.w)/2-.25)return null;
 return {onX,n,t,face,gap,start,step};
}
const pickType=(b,speed,slant,modern)=>{
 const more=modern&&extra(b,speed,slant);if(more)return more;
 switch(b.kind){
 case 'wall':return speed<4.2?'step':slant>.36?'reverse':'kong';
 case 'rail':return speed<4.2?'lazy':slant>.38?'rail':'speed';
 case 'garden':return speed<4.2?'step':'dash';
 case 'tower':return 'climb';
 case 'gate':return 'slide';
 case 'bench':return speed<4.2?'step':slant>.41?'split':'jump';
 case 'pool':return speed<5.4?'precision':slant>.39?'sideflip':b.x===20||b.x===18.6?'twist':'flip';
 }
};
// Moves that a runner can turn into a somersault, when asked to.
export const daring=(p,hit)=>p.modern&&p.v>=4.6&&(hit.leap?true:hit.down?hit.fall>=1.5:hit.drop?true:!hit.block&&['wall','rail','bench','garden','pool'].includes(hit.b.kind));
const somersault={wall:'flip',rail:'sideflip',bench:'gainer',garden:'twist',pool:'twist'};
export function plan(p,hit){
 const b=hit.b,dx=Math.sin(p.yaw),ds=Math.cos(p.yaw),cross=b.w>b.d;
 const slant=Math.abs(cross?dx:ds);
 const wall=p.modern&&!hit.drop?wallRun(p,hit,dx,ds):null;
 const usual=hit.drop?p.modern?leave(b,p.v):'drop':wall?'tictac':pickType(b,p.v,slant,p.modern);
 const bold=p.bold&&daring(p,hit),type=!bold?usual:hit.drop?'dropflip':usual===somersault[b.kind]?'gainer':somersault[b.kind];
 const X=p.x,S=p.s;
 let tx,ts,point=Math.max(0,hit.a),duration;
 if(type==='climb'){
  const ix=X+dx*point,is=S+ds*point,on=p.modern?1.15:1.72;
  tx=b.x+clamp(ix-b.x+dx*on,-b.w/2+.92,b.w/2-.92);
  ts=b.s+clamp(is-b.s+ds*on,-b.d/2+.92,b.d/2-.92);
  duration=line?.84:p.modern?1:.92;
 }else if(wall){
  const end=wall.start+wall.t*3.9,off=wall.face-wall.n*1.15;
  tx=wall.onX?off:end;ts=wall.onX?end:off;duration=.56;
 }else if(hit.drop){
  let reach=type==='soft'?Math.max(1,.55*p.v-.3):p.modern?type==='drop'?5.8:5:4.75;
  for(const other of objects){
   if(other===b)continue;
   const o=ray(X,S,dx,ds,other,.38);
   // Leave room to absorb the landing before the next obstacle, when the gap allows it.
   if(o&&o.a>0)reach=Math.min(reach,o.a-point-.48,p.modern?Math.max(1.8,o.a-point-.95):9);
  }
  tx=clamp(X+dx*(point+reach),-limit,limit);ts=clamp(S+ds*(point+reach),-limit,limit);
  duration={soft:.72,dropflip:.83}[type]??(p.modern?1.14:.93);
 }else{
  const side=cross?Math.sign(ds||1):Math.sign(dx||1);
  const width=cross?b.d:b.w;
  const tail=({pool:1.45,gate:2.06,bench:1.38,garden:1.52,wall:1.72,rail:1.73})[b.kind]+(p.modern?{kong:.5,speed:.4,reverse:.5,rail:.5,jump:.45,lazy:.2,wheel:.4}[type]??0:0);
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
  duration=({pool:.8,gate:.70,bench:.46,garden:.57,wall:.55,rail:.5})[b.kind];
  if(p.modern)duration={kong:.64,speed:.58,reverse:.66,rail:.64,split:.5,jump:.54,lazy:.6,wheel:.72}[type]??duration;
 }
 // Never land inside a neighbour: bring the landing back toward the straight line.
 if(!hit.drop&&type!=='climb'&&p.modern)for(let i=0;i<24&&objects.some(o=>o.id!==b.id&&(!city||o.y+o.h>p.floor+.35&&o.y<p.floor+1.9)&&inside(tx,ts,o,.3));i++){
  if(cross)tx-=Math.sign(tx-X)*Math.min(.15,Math.abs(tx-X));else ts-=Math.sign(ts-S)*Math.min(.15,Math.abs(ts-S));
 }
 tx=clamp(tx,-limit,limit);ts=clamp(ts,-limit,limit);
 if(line&&beat[type]&&p.v>=4.2){duration=paced(p.v,beat[type][0]);const far=p.v*.9925*duration;tx=X+dx*far;ts=S+ds*far}
 const length=Math.hypot(tx-X,ts-S),ax=(tx-X)/length,az=(ts-S)/length;
 const exact=ray(X,S,ax,az,b);
 if(type==='climb')point=exact?.a??point;
 else if(wall)point=length*.385;
 else if(!hit.drop)point=exact?(exact.a+exact.end)*.5:length/2;
 const entry=p.v,pace=clamp(entry/7.95,0,1);
 if(type!=='soft')duration*=1+.34*(1-pace);
 duration=Math.max(duration,length/(p.boost>0?10.8:9.3));
 // Somersaults keep the speed of the run instead of hanging in the air.
 if(p.modern&&['flip','sideflip','twist','gainer'].includes(type))duration=clamp(length/entry,b.h>.9?.74:b.h>.4?.7:.64,.78);
 if(line&&beat[type]&&p.v>=4.2)duration=length/entry/.9925;
 const vrille=bold&&usual==='dropflip';
 return {type,vrille,name:vrille?'droptwist':undefined,target:b,entry,exit:Math.max(1.7,entry*(type==='climb'?line?.88:p.modern?.58:.76:type==='drop'?p.modern?.8:.88:type==='soft'?.55:type==='dropflip'?.9:.985)),pace,
  b:{y:p.floor,h:b.h,s:point,type,down:!!hit.drop},x:X,s:S,dx:ax,ds:az,yaw:Math.atan2(ax,az),from:p.yaw,
  side:wall?wall.onX?Math.sign(wall.n*wall.t):-Math.sign(wall.n*wall.t):(cross?dx:-ds)>.01?-1:1,wall,down:!!hit.drop,tx,ts,length,duration,t:0,modern:p.modern};
}
// Cubic from a to b over a span h, with imposed end speeds.
const glide=(a,b,v,w,h,x)=>a+(b-a)*x*x*(3-2*x)+h*x*(1-x)*((1-x)*v-x*w);
export function advance(p,dt){
 const a=p.action,b=a.b;a.t+=dt;
 const u=Math.min(1,a.t/a.duration),k=u*u*(3-2*u);
 let dist=a.length*u;
 if(a.type==='climb'){
  const hold=Math.max(.02,b.s-.59),reach=Math.max(.03,b.s-(line?.3:.39)),drift=line?1.25*a.duration:0;
  if(u<.36)dist=a.modern?glide(0,hold,Math.min(a.entry*a.duration,8*hold),drift,.36,u/.36):hold*(1-(1-u/.36)**2);
  else if(a.modern){
   // Hang, step over the edge, then leave at the planned exit speed.
   const over=2*a.duration;
   dist=u<.62?glide(hold,reach,drift,over,.26,(u-.36)/.26):glide(reach,a.length,over,a.exit*a.duration,.38,(u-.62)/.38);
  }else if(u<.63)dist=hold+(reach-hold)*((u-.36)/.27)**2;
  else dist=reach+(a.length-reach)*((u-.63)/.37)**1.55;
 }else{
  const cap=a.length*(a.modern?a.type==='drop'?2:1.8:1.4),v0=Math.min(cap,a.entry*a.duration),v1=Math.min(cap,a.exit*a.duration);
  dist=k*a.length+u*(1-u)*((1-u)*v0-u*v1);
 }
 p.yaw=a.from+wrap(a.yaw-a.from)*Math.min(1,u*4);
 p.x=a.x+dist*a.dx;p.s=a.s+dist*a.ds;
 if(a.wall){
  // Lean the path toward the wall until the hips are one leg away from it.
  const w=a.wall,here=w.onX?p.x:p.s,near=u<.4?u/.4:(1-u)/.6,k=near*near*(3-2*near);
  const pull=k*(w.face-w.n*.6-(w.onX?a.x+(a.tx-a.x)*.385:a.s+(a.ts-a.s)*.385));
  if(w.onX)p.x=here+pull;else p.s=here+pull;
 }
 if(a.type==='climb'&&dist>b.s)p.floor=b.y+b.h;
 if(a.down&&dist>b.s||a.fall&&dist>Math.max(b.s,a.length*.5))p.floor=a.land??0;
 if(u>=1){
  // Spend the time left in this tick on the ground instead of dropping it.
  const rest=a.exit*(a.t-a.duration);
  p.x=clamp(a.tx+a.dx*rest,-limit,limit);p.s=clamp(a.ts+a.ds*rest,-limit,limit);p.v=a.exit;p.top=a.type==='climb'&&!city?a.target:null;p.floor=a.land??(p.top?.h||0);p.action=null;
 }
 return u;
}
