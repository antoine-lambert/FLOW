// Rules of the game, without any display: timing, flow and the timed race.
// Everything here depends only on its inputs, so a recorded run can be replayed exactly.
import {spawn,travel} from './control.js';
import {city,findObstacle,clamp,wrap} from './arena.js';
import {scan} from './city.js';
export const version=1;
// Checkpoints of the race: x, s, floor. The route between them is free.
export const gates=[[0,-7,2.4],[1,12,4.2],[-13,5,6.6],[-24.4,-5.8,11.4],[-22.8,6.6,6.6],[-22.4,17,4.2],[-16.4,26,0],[8.5,14,0],[8.5,-6,0],[15,4,4.8],[15.4,18.4,7],[4.8,23.4,6.2],[1,11,4.2],[0,-2.4,4.8],[0,-23.6,0]];
// Seconds between the ideal moment and the press.
const exact=.1,fair=.2,far=.7;
export function start(modern,race){
 return {p:spawn(modern),flow:0,combo:0,most:0,exact:0,moves:0,grade:null,hold:0,kick:0,trip:0,drag:0,fault:false,recent:[],race:race?{next:0,t:0,on:false,splits:[],done:false}:null};
}
// The next move on the runner's line, and the time left before it starts.
export function ahead(p){
 if(p.action||p.v<2)return null;
 const dx=Math.sin(p.yaw),ds=Math.cos(p.yaw),hit=city?scan(p,dx,ds,9.5):findObstacle(p,dx,ds,9.5);
 if(!hit||hit.block)return null;
 const left=hit.a-hit.trigger;return {left,eta:left/p.v};
}
function judge(g){
 const p=g.p,a=p.action;
 if(a){
  if(a.judged||g.grade)return null;
  return a.t<=exact?'parfait':a.t<=fair?'bien':a.t<=fair+.14?'tard':null;
 }
 if(g.grade)return null;
 const next=ahead(p);if(!next||next.eta>far)return null;
 return next.eta<=exact?'parfait':next.eta<=fair?'bien':'tot';
}
function settle(g,grade,type){
 g.p.action.judged=true;g.moves++;
 const again=g.recent.includes(type);g.recent=[type,...g.recent].slice(0,3);
 if(grade==='parfait'||grade==='bien'){
  const top=grade==='parfait';g.combo++;g.most=Math.max(g.most,g.combo);if(top)g.exact++;
  g.flow=Math.min(1,g.flow+(top?.17:.09)*(again?.65:1));g.kick=top?1:.4;
 }else if(grade){g.combo=0;g.flow*=.45;g.fault=true}
 else{g.combo=0;g.flow=Math.max(0,g.flow-.05);g.slack=true}
}
export function tick(g,dt,drive,dir,auto,pressed){
 const p=g.p,out={};
 if(pressed&&!auto){
  const grade=judge(g);
  if(grade){out.grade=grade;if(p.action)settle(g,grade,p.action.name??p.action.type);else{g.grade=grade;g.hold=1}}
 }
 if(g.hold>0&&(g.hold-=dt)<=0)g.grade=null;
 // Flow lifts the top speed; a stumble or a move without timing costs some of it.
 p.gain=auto?1:1+.11*g.flow+.05*g.kick-(g.trip>0?.6:0)-(g.drag>0&&g.race?.12:0);
 const e=travel(p,dt,drive,dir,auto);Object.assign(out,e);
 if(!auto){
  const a=p.action;
  if(e.begin&&g.grade){settle(g,g.grade,e.begin);g.grade=null;g.hold=0}
  else if(a&&!a.judged&&a.t>fair+.14)settle(g,null,a.name??a.type);
  if(e.end){
   if(g.fault){g.trip=.5;p.fall=Math.max(p.fall||0,8.6);p.since=p.since||0;out.trip=true}
   if(g.slack)g.drag=.6;g.fault=g.slack=false;
  }
  if(!a){g.kick*=Math.exp(-dt*1.1);g.trip-=dt;g.drag-=dt;g.flow=Math.max(0,g.flow-dt*(p.v<3?.2:.035))}
 }
 const r=g.race;
 if(r&&!r.done){
  if(!r.on&&Math.hypot(p.x,p.s+26.7)>.4)r.on=true;
  if(r.on)r.t+=dt;
  const [x,s,y]=gates[r.next];
  if(Math.hypot(p.x-x,p.s-s)<2.5&&Math.abs(p.floor-y)<1.3){
   r.splits.push(r.t);r.next++;out.gate=r.next;if(r.next===gates.length){r.done=true;out.finish=true}
  }
 }
 return out;
}
// Inputs are rounded before use, so that the record holds exactly what was played.
export const round={drive:v=>Math.round(v*200)/200,dir:v=>Math.round(wrap(v)*1000)/1000,delta:v=>Math.round(v*1e4)/1e4};
export const pack=(steps,delta,drive,dir,press)=>[steps,Math.round(delta*1e4),Math.round(drive*200),Math.round(dir*1000),press?1:0].map(v=>v.toString(36)).join();
// Replays a record until its own clock reaches the given time.
export function ghostOf(record){
 const g=start(true,true),frames=record.split(';');let i=0;
 return {g,to(time){
  while(i<frames.length&&g.race.t<time&&!g.race.done){
   const [n,d,v,a,b]=frames[i++].split(',').map(q=>parseInt(q,36));
   for(let k=0;k<n&&d;k++)tick(g,d/1e4/n,v/200,a/1000,false,b&&k===0);
  }
  return g.p;
 }};
}
export const medals=[['Or',44],['Argent',50],['Bronze',62]];
export const clock=t=>Math.floor(t/60)+':'+(t%60<10?'0':'')+(t%60).toFixed(2).replace('.',',');
