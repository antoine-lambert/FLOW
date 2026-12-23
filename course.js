// Rules of the game, without any display: timing, flow and the timed race.
// Everything here depends only on its inputs, so a recorded run can be replayed exactly.
import {spawn,travel} from './control.js';
import {city,line,findObstacle,daring,clamp,wrap} from './arena.js';
import {scan,above,roofed} from './city.js';
import {marks,saltos} from './toits.js';
export const version=line?5:2;
// Checkpoints of the race: x, s, floor. The route between them is free.
export const gates=line?marks:[[0,-7,2.4],[1,12,4.2],[-13,5,6.6],[-24.4,-5.8,11.4],[-22.8,6.6,6.6],[-22.4,17,4.2],[-16.4,26,0],[8.5,14,0],[8.5,-6,0],[15,4,4.8],[15.4,18.4,7],[1,11,4.2],[3.9,-1.4,4.8],[0,-23.6,0]];
// Seconds between the ideal moment and the press.
const exact=.1,fair=.2,far=.7;
// On the line a gesture can be made long before: very little is accepted after the take-off.
const over=line?.2:fair+.14;
// A somersault is asked for earlier, by a swipe that has to be over before the take-off.
const boldExact=.17,boldFair=.31;
// Surge: spends half the gauge on a burst of speed, during which the runner jumps further.
export const surge={cost:.5,time:1.7};
export const press={tap:1,bold:2,surge:3,low:4};
// In the line, a drone follows: metres of lead at most, and its speed.
export const lead=15,chase=6.45;
export function start(modern,race){
 return {p:spawn(modern),flow:0,combo:0,most:0,exact:0,moves:0,grade:null,order:null,rest:9,sore:0,hold:0,kick:0,trip:0,drag:0,fault:false,recent:[],bolds:0,surges:0,hunter:line&&race?-lead:null,race:race?{next:0,t:0,on:true,splits:[],done:false}:null};
}
// The next move on the runner's line, and the time left before it starts.
// In the line it is known earlier, even during a move, with the names of the figures on offer.
const plain={wall:'kong',rail:'speed',bench:'jump',garden:'dash',pool:'flip',gate:'slide',tower:'climb'},risky={wall:'flip',rail:'sideflip',bench:'gainer',garden:'twist',pool:'twist'};
function foresee(p,offers){
 const a=p.action,q=a?{...p,action:null,x:a.tx,s:a.ts,yaw:a.yaw,v:a.exit,floor:a.land??p.floor,up:false,low:false,bold:false}:p.down?{...p,v:6}:p,wait=a?a.duration-a.t:p.down?p.down.end-p.down.t+.3:0;
 if(q.v<2)return null;
 const dx=Math.sin(q.yaw),ds=Math.cos(q.yaw),hit=scan(q,dx,ds,15),up=offers&&above(q,15);
 const told=(h,o)=>{const left=h.a-h.trigger,at=q.x+h.a;return {left,fancy:saltos.some(x=>Math.abs(x-(h.leap||h.down?at:h.b.x))<1.2),eta:wait+left/q.v,x:q.x+left,floor:q.floor,...o}};
 // A deck within reach is an offer: nothing is lost by running under it.
 if(up&&(!hit||up.a<hit.a+1)&&up.a-up.trigger>-.1)return told(up,{bold:true,up:true,ask:'up',alt:'deck'});
 if(!hit||hit.block)return null;
 const kind=hit.b.kind,low=kind==='gate'&&!hit.leap&&!hit.down,bold=daring(q,hit)&&!low&&!(!hit.leap&&!hit.down&&roofed(hit.b.x,q.s,q.floor));
 return told(hit,{bold,ask:low||hit.down?'low':'up',leap:!!hit.leap,now:hit.leap?'leap':hit.down?'down':plain[kind],
  alt:bold?hit.leap?'leapflip':hit.down?hit.b.id%2?'droptwist':'dropflip':risky[kind]:null,under:!!hit.leap&&!!scan({...q,low:true},dx,ds,15)?.down});
}
export function ahead(p,offers=true){
 if(line)return foresee(p,offers);
 if(p.action||p.v<2)return null;
 const dx=Math.sin(p.yaw),ds=Math.cos(p.yaw),hit=city?scan(p,dx,ds,9.5):findObstacle(p,dx,ds,9.5);
 if(!hit||hit.block)return null;
 const left=hit.a-hit.trigger;
 return {left,eta:left/p.v,bold:daring(p,hit),ask:'tap',leap:!!hit.leap};
}
// The press may reach the rules a little after the finger: age is that delay.
// Would a surge cross the gap ahead, when the present speed does not?
export function opening(p){
 if(!city||p.action||p.boost>0||p.v<5)return null;
 const dx=Math.sin(p.yaw),ds=Math.cos(p.yaw),now=scan(p,dx,ds,9);if(!now||!(now.leap||now.down||now.block))return null;
 const then=scan({...p,boost:1,v:9.9},dx,ds,9);
 if(!then||then.a>now.a+.5||!(then.leap||then.down))return null;
 const gain=then.leap&&!now.leap||then.down&&(now.block||then.fall>now.fall+1);
 return gain?then:null;
}
function judge(g,age,bold){
 const p=g.p,a=p.action;
 if(a){
  if(a.judged||g.grade)return null;
  const late=Math.abs(a.t-age);return late<=exact?'parfait':late<=fair?'bien':late<=fair+.14?'tard':null;
 }
 if(g.grade)return null;
 const next=ahead(p);if(!next||next.eta>far)return null;
 if(bold&&next.bold){p.bold=true;return next.eta<=boldExact?'parfait':next.eta<=boldFair?'bien':'tot'}
 const early=next.eta+age;return early<=exact?'parfait':early<=fair?'bien':'tot';
}
// In the line each obstacle has its own figure: a swipe up goes over, a swipe down goes under or drops. It can be
// given as soon as the move is in sight and changed until it starts; given, or repeated, right at the circle it is perfect.
function command(g,kind,age,out){
 const p=g.p,a=p.action;
 // A gesture that does not suit the move under way is meant for the next one.
 if(a&&a.judged&&kind===press.tap&&a.t-age<=over){
  // Touching again just after the take-off still belongs to that move.
  if(a.t-age<=exact&&!g.fault&&!a.top){a.top=true;g.exact++;g.flow=Math.min(1,g.flow+.08);out.grade='parfait'}return;
 }
 if(a&&!a.judged&&a.t-age<=over&&(kind===press.tap||(kind===press.low?a.type==='slide'||a.b?.down:a.type!=='slide'))){
  const late=Math.abs(a.t-age),grade=late<=exact?'parfait':late<=fair?'bien':'tard';
  settle(g,grade,a.name??a.type);out.grade=grade;return;
 }
 const what=kind===press.tap?g.order?.kind??press.bold:kind,again=g.order?.kind===what,next=a?null:ahead(p,what===press.bold);
 const close=next&&next.eta+(kind===press.tap?age:0)<=(kind===press.tap?exact:boldExact)&&g.rest>.3;
 g.order={kind:what,grade:close?'parfait':'bien',bad:false};g.rest=0;out.order=true;
}
function follow(g){
 const p=g.p,o=g.order,next=o&&ahead(p,o.kind===press.bold);
 if(!o){p.bold=p.up=p.low=false;return}
 if(!next)return;
 const low=o.kind===press.low;
 o.bad=low?!(next.ask==='low'||next.under||next.now==='down'):next.now==='slide';
 p.low=low&&(next.under||!!p.low&&next.now==='down');p.up=!low&&!!next.up;p.bold=next.bold&&next.fancy&&!next.up&&!p.low&&!o.bad;
}
// A mistake on the line shows: over something low the runner stumbles; over a wall, a gap, a drop or under a gate, or
// when still shaken by the last mistake, there is a real fall. A missed climb is a struggle up the wall.
const steep=['kong','flip','leap','drop','dropflip','slide'];
function blunder(g,grade){
 const a=g.p.action,fall=grade!=='tard'&&steep.includes(a.type)||g.sore>0;
 a.botch=g.fault=fall?2:1;a.since=grade==='faux'?.06:a.t;g.sore=3;g.combo=0;g.flow*=fall?.15:.5;g.p.boost=0;
 if(a.type==='climb'){a.t*=1.8;a.duration*=1.8}
}
function tumble(g,type){
 const p=g.p,back=type==='slide',hit=scan(p,Math.sin(p.yaw),Math.cos(p.yaw),9),room=hit?Math.max(.9,hit.a-1.5):9,far=Math.min(3.3,p.v*.4,room),stop=Math.max(.32,2*far/p.v);
 p.down={t:0,back,deep:!back&&!!type&&type!=='climb',v:Math.min(p.v,2*far/stop),stop,end:stop+(back?1.05:.95)};
}
function settle(g,grade,type){
 g.p.action.judged=true;g.moves++;
 const bold=g.p.bold||g.p.up;g.p.bold=g.p.up=g.p.low=false;if(bold&&(grade==='parfait'||grade==='bien'))g.bolds++;
 const again=g.recent.includes(type);g.recent=[type,...g.recent].slice(0,3);
 if(grade==='parfait'||grade==='bien'){
  const top=grade==='parfait';g.combo++;g.most=Math.max(g.most,g.combo);if(top)g.exact++;
  if(line){g.p.action.top=top;g.flow=Math.min(1,g.flow+(top?.2:.12)*(again?.75:1));g.kick=top?1:.4}
  else g.flow=Math.min(1,g.flow+(bold?top?.32:.2:top?.12:.07)*(again?.6:1)),g.kick=(top?1:.4)*(bold?.3:1);
 }else if(line)blunder(g,grade);
 else if(grade){g.combo=0;g.flow*=bold&&!line?.2:.45;g.fault=bold&&!line?2:1}
 else{g.combo=0;g.flow=Math.max(0,g.flow-.05);g.slack=true}
}
export function tick(g,dt,drive,dir,auto,pressed){
 const p=g.p,out={};
 const code=pressed&3,kind=code||(pressed?press.low:0),age=code?(pressed>>2)/100:0;
 if(kind===press.surge&&!auto&&g.flow>=surge.cost&&!(p.boost>0)){g.flow-=surge.cost;p.boost=surge.time;g.surges++;if(!line)p.v=Math.min(p.v+1.3,10);out.surge=true}
 else if(line){if(kind&&kind!==press.surge&&!auto)command(g,kind,age,out)}
 else if(kind&&kind!==press.surge&&!auto){
  const grade=judge(g,age,kind===press.bold);
  if(grade){out.grade=grade;if(p.action)settle(g,grade,p.action.name??p.action.type);else{g.grade=grade;g.hold=1}}
 }
 if(line){g.rest+=dt;g.sore-=dt;if(p.stagger&&(p.stagger+=dt)>1)p.stagger=0;if(!p.action)follow(g)}
 if(g.hold>0&&(g.hold-=dt)<=0){g.grade=null;p.bold=p.up=p.low=false}
 // Flow lifts the top speed; a stumble or a move without timing costs some of it.
 p.gain=auto?1:1+.07*g.flow+.09*g.kick+(p.boost>0?.27:0)-(g.trip>0?line?.36:.6:0)-(g.drag>0&&g.race?.12:0);
 const e=travel(p,dt,drive,dir,auto);Object.assign(out,e);
 if(!auto){
  const a=p.action;
  if(e.begin&&g.order){out.grade=g.order.bad?'faux':g.order.grade;settle(g,out.grade,e.begin);g.order=null}
  else if(e.begin&&g.grade){settle(g,g.grade,e.begin);g.grade=null;g.hold=0}
  else if(a&&!a.judged&&a.t>over){settle(g,null,a.name??a.type);out.missed=line}
  if(e.end){
   if(g.fault&&line){p.boost=0;p.since=p.since||0;if(g.fault>1)tumble(g,e.end);else{g.trip=.85;p.stagger=1e-3}out.trip=g.fault}
   else if(g.fault){g.trip=g.fault>1?.85:.5;p.boost=0;p.fall=Math.max(p.fall||0,8.6);p.since=p.since||0;out.trip=true}
   if(g.slack)g.drag=.6;g.fault=g.slack=false;
  }
  if(!a){if(p.boost>0)p.boost-=dt;g.kick*=Math.exp(-dt*1.1);g.trip-=dt;g.drag-=dt;g.flow=Math.max(0,g.flow-dt*(p.v<3?.2:.035))}
 }
 const r=g.race;
 if(g.hunter!==null&&r&&!r.done){
  // It circles above a runner in trouble instead of rushing in: one mistake hurts, a series is fatal.
  if(p.x>5)g.hunter+=chase*(p.down?.45:p.stagger?.7:1)*dt;g.hunter=Math.max(g.hunter,p.x-lead);if(p.x-g.hunter<1.3&&!r.caught)r.caught=out.caught=true;
 }
 if(r&&!r.done){
  r.t+=dt;
  const [x,s,y]=gates[r.next];
  if(line?p.x>=x:Math.hypot(p.x-x,p.s-s)<2.5&&Math.abs(p.floor-y)<1.3){
   r.splits.push(r.t);r.next++;out.gate=r.next;if(r.next===gates.length){r.done=true;out.finish=true}
  }
 }
 return out;
}
// Inputs are rounded before use, so that the record holds exactly what was played.
export const round={drive:v=>Math.round(v*200)/200,dir:v=>Math.round(wrap(v)*1000)/1000,delta:v=>Math.round(v*1e4)/1e4};
export const pack=(steps,delta,drive,dir,press)=>[steps,Math.round(delta*1e4),Math.round(drive*200),Math.round(dir*1000),press|0].map(v=>v.toString(36)).join();
// Replays a record until its own clock reaches the given time.
export function ghostOf(record){
 const g=start(true,true),frames=record.split(';');let i=0;
 return {g,to(time){
  while(i<frames.length&&g.race.t<time&&!g.race.done){
   const [n,d,v,a,b]=frames[i++].split(',').map(q=>parseInt(q,36));
   for(let k=0;k<n&&d;k++)tick(g,d/1e4/n,v/200,a/1000,false,k?0:b);
  }
  return g.p;
 }};
}
export const medals=line?[['Or',40],['Argent',44],['Bronze',50]]:[['Or',42],['Argent',48],['Bronze',60]];
export const clock=t=>Math.floor(t/60)+':'+(t%60<10?'0':'')+(t%60).toFixed(2).replace('.',',');
