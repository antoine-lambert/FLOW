// Rules of the game, without any display: timing, flow and the timed race.
// Everything here depends only on its inputs, so a recorded run can be replayed exactly.
import {rollOut,spawn,travel} from './control.js';
import {daring,wrap} from './arena.js';
import {scan,above,roofed} from './city.js';
import {marks,saltos,level} from './niveau.js';
export const {version,medals}=level;
// Checkpoints of the race: x, s, floor. The route between them is free.
export const gates=marks;
// Seconds between the ideal moment and the press.
const exact=.1,fair=.2;
// On the line a gesture can be made long before: very little is accepted after the take-off.
const over=.2;
// A somersault is asked for earlier, by a swipe that has to be over before the take-off.
const boldExact=.17;
// Surge: spends half the gauge on a burst of speed, during which the runner jumps further.
export const surge={cost:.5,time:1.7};
// A full gauge sets the runner ablaze until the first mistake, or until the gauge is spent: faster, with cheaper surges.
export const cost=g=>g.fire?.3:surge.cost;
export const press={tap:1,bold:2,surge:3,low:4};
// A drone follows: metres of lead at most, and its speed.
export const lead=14,chase=level.chase??6.1;
// In the air after a springboard, the finger is the figure: held, the body folds and turns; released, it opens and only
// finishes the turn under way. What counts is how upright it is when the roof comes.
const round0=2*Math.PI,quick=11.4,slow=6.5;
export const aloft=p=>p.action?.type==='air'?p.action:null;
function whirl(a,dt,hold,out){
 a.held=hold?a.held+dt:0;const on=a.held>.06&&a.t>.05,part=a.turn%round0,whole=Math.floor(a.turn/round0+1e-6);
 a.tuck+=((on?1:0)-a.tuck)*(1-Math.exp(-dt*(on?15:11)));
 if(on)a.rate+=Math.min(quick-a.rate,75*dt);
 else if(part<1e-4)a.rate=0;
 // Hardly started: let it come back instead of going all the way round.
 else if(part<.8){a.rate=0;a.turn=Math.max(whole*round0,a.turn-6*dt);return}
 else a.rate+=Math.max(slow-a.rate,-60*dt);
 a.turn+=a.rate*dt;if(!on&&a.turn>=(whole+1)*round0){a.turn=(whole+1)*round0;a.rate=0}
 const n=Math.floor(a.turn/round0+.12);if(n>(a.count||0)){a.count=n;out.turned=n}
}
// Seconds needed to finish the turn under way once released.
export const unwind=a=>{const part=a.turn%round0;return part<.8?0:(round0-part)/slow};
function touch(g,a,out){
 const p=g.p,part=a.turn%round0,off=Math.min(part,round0-part),n=Math.round(a.turn/round0),rolled=a.dive!==undefined;
 g.order=null;out.air={turns:n,rolled,off};
 if(off>1.3||off>.6&&!rolled){
  const fall=off>1.3;g.fault=fall?2:1;g.sore=3;g.combo=0;g.flow*=fall?.15:.5;p.boost=0;g.fire=false;out.grade='rate';out.air.turns=0;return;
 }
 if(n){g.moves++;g.combo++;g.most=Math.max(g.most,g.combo);g.turns+=n;if(n>1||rolled)g.exact++;g.kick=1;out.grade=n>1||rolled?'parfait':'bien'}
 g.flow=Math.min(1,g.flow+([0,.2,.5,.9][Math.min(n,3)]+(rolled?.08:0)));
 // Several turns throw the runner forward, like a free surge.
 p.boost=Math.max(p.boost||0,[0,0,.6,1.3][Math.min(n,3)]);
 // A roll carries the speed on; a landing on the feet pays for the height.
 const hit=scan(p,Math.sin(p.yaw),Math.cos(p.yaw),9);
 if(rolled&&!(hit&&hit.a-Math.max(0,hit.trigger)<p.v*.6+.6))rollOut(p);else p.v*=rolled?1:.86;
}
export function start(race){
 return {p:spawn(),flow:0,combo:0,most:0,exact:0,moves:0,turns:0,order:null,rest:9,sore:0,fire:false,kick:0,trip:0,fault:false,recent:[],bolds:0,surges:0,hunter:race?-lead:null,race:race?{next:0,t:0,on:true,splits:[],done:false}:null};
}
// The next move on the runner's line, and the time left before it starts.
// In the line it is known earlier, even during a move, with the names of the figures on offer.
const plain={wall:'kong',rail:'speed',bench:'jump',garden:'dash',pool:'flip',gate:'slide',tower:'climb'},risky={wall:'flip',rail:'sideflip',bench:'gainer',garden:'twist',pool:'twist'};
export function ahead(p,offers=true){
 const a=p.action,q=a?{...p,action:null,x:a.tx,s:a.ts,yaw:a.yaw,v:a.exit,floor:a.land??p.floor,up:false,low:false,bold:false}:p.down?{...p,v:6}:p,wait=a?a.duration-a.t:p.down?p.down.end-p.down.t+.3:0;
 if(q.v<2)return null;
 const dx=Math.sin(q.yaw),ds=Math.cos(q.yaw),hit=scan({...q,far:true},dx,ds,15),up=offers&&above(q,15);
 const told=(h,o)=>{const left=h.a-h.trigger,at=q.x+h.a;return {left,fancy:saltos.some(x=>Math.abs(x-(h.leap||h.down?at:h.b.x))<1.2),eta:wait+left/q.v,x:q.x+left,floor:h.floor??q.floor,...o}};
 // A deck within reach is an offer: nothing is lost by running under it.
 if(up&&(!hit||up.a<hit.a+1)&&up.a-up.trigger>-.1)return told(up,{bold:true,up:true,ask:'up',alt:'deck'});
 if(!hit||hit.block)return null;
 if(hit.air)return told(hit,{air:true,ask:'hold',now:'air'});
 const kind=hit.b.kind,low=kind==='gate'&&!hit.leap&&!hit.down,bold=daring(q,hit)&&!low&&!(!hit.leap&&!hit.down&&roofed(hit.b.x,q.s,hit.floor));
 return told(hit,{bold,ask:low||hit.down?'low':'up',leap:!!hit.leap,now:hit.leap?'leap':hit.down?'down':plain[kind],
  alt:bold?hit.leap?'leapflip':hit.down?hit.b.id%2?'droptwist':'dropflip':risky[kind]:null,under:!!hit.leap&&!!scan({...q,far:true,low:true},dx,ds,15)?.down});
}
// The press may reach the rules a little after the finger: age is that delay.
// Would a surge cross the gap ahead, when the present speed does not?
export function opening(p){
 if(p.action||p.boost>0||p.v<5)return null;
 const dx=Math.sin(p.yaw),ds=Math.cos(p.yaw),now=scan(p,dx,ds,9);if(!now||!(now.leap||now.down||now.block))return null;
 const then=scan({...p,boost:1,v:8.8},dx,ds,9);
 if(!then||then.a>now.a+.5||!(then.leap||then.down))return null;
 const gain=then.leap&&!now.leap||then.down&&(now.block||then.fall>now.fall+1);
 return gain?then:null;
}
// Each obstacle has its own figure: a swipe up goes over, a swipe down goes under or drops. It can be
// given as soon as the move is in sight and changed until it starts; given, or repeated, right at the circle it is perfect.
function command(g,kind,age,out){
 const p=g.p,a=p.action;
 // In the air a swipe down prepares the roll, in the last moments only.
 if(aloft(p)){if(kind===press.low&&a.duration-a.t+age<.95)a.dive=a.t;return}
 // A gesture that does not suit the move under way is meant for the next one.
 if(a&&a.judged&&kind===press.tap&&a.t-age<=over){
  // Touching again just after the take-off still belongs to that move.
  if(a.t-age<=exact&&!g.fault&&!a.top){a.top=true;g.exact++;g.flow=Math.min(1,g.flow+.08);out.grade='parfait'}return;
 }
 if(a&&!a.judged&&a.t-age<=over&&(kind===press.tap||(kind===press.low?a.type==='slide'||a.b?.down:a.type!=='slide'))){
  const late=Math.abs(a.t-age),grade=late<=exact?'parfait':late<=fair?'bien':'tard';
  settle(g,grade,a.name??a.type);out.grade=grade;return;
 }
 const what=kind===press.tap?g.order?.kind??press.bold:kind,next=a?null:ahead(p,what===press.bold);
 if(next?.air)return;
 const close=next&&next.eta+(kind===press.tap?age:0)<=(kind===press.tap?exact:boldExact)&&g.rest>.3;
 g.order={kind:what,grade:close?'parfait':'bien',bad:false};g.rest=0;out.order=true;
}
function follow(g){
 const p=g.p,o=g.order,next=o&&ahead(p,o.kind===press.bold);
 if(!o){p.bold=p.up=p.low=false;return}
 if(!next)return;
 if(next.air){g.order=null;return}
 const low=o.kind===press.low;
 o.bad=low?!(next.ask==='low'||next.under||next.now==='down'):next.now==='slide';
 p.low=low&&(next.under||!!p.low&&next.now==='down');p.up=!low&&!!next.up;p.bold=next.bold&&next.fancy&&!next.up&&!p.low&&!o.bad;
}
// A mistake on the line shows: over something low the runner stumbles; over a wall, a gap, a drop or under a gate, or
// when still shaken by the last mistake, there is a real fall. A missed climb is a struggle up the wall.
const steep=['kong','flip','leap','drop','dropflip','slide'];
function blunder(g,grade){
 const a=g.p.action,fall=grade!=='tard'&&steep.includes(a.type)||g.sore>0;
 a.botch=g.fault=fall?2:1;a.since=grade==='faux'?.06:a.t;g.sore=3;g.combo=0;g.flow*=fall?.15:.5;g.p.boost=0;g.fire=false;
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
  g.p.action.top=top;g.flow=Math.min(1,g.flow+(top?.23:.18)*(again?.8:1));g.kick=top?1:.4
 }else blunder(g,grade);
}
export function tick(g,dt,drive,dir,pressed){
 const p=g.p,out={},hot=g.fire;
 // Bit 128: the finger is on the screen.
 const hold=!!(pressed&128);pressed&=127;
 const code=pressed&3,kind=code||(pressed?press.low:0),age=code?(pressed>>2)/100:0;
 if(kind===press.surge&&g.flow>=cost(g)&&!(p.boost>0)&&!aloft(p)){g.flow-=cost(g);p.boost=surge.time;g.surges++;out.surge=true}
 else {if(kind&&kind!==press.surge)command(g,kind,age,out)}
 g.rest+=dt;g.sore-=dt;if(p.stagger&&(p.stagger+=dt)>1)p.stagger=0;if(!p.action)follow(g)
 // Flow lifts the top speed; a stumble or a move without timing costs some of it.
 p.gain=1+.07*g.flow+(g.fire?.03:0)+.09*g.kick+(p.boost>0?.27:0)-(g.trip>0?.36:0);
 const flying=aloft(p);if(flying)whirl(flying,dt,hold,out);
 const e=travel(p,dt,drive,dir);Object.assign(out,e);
 if(e.begin==='air')g.order=null;else if(e.end==='air')touch(g,flying,out);
 {
  const a=p.action;
  if(e.begin&&g.order){out.grade=g.order.bad?'faux':g.order.grade;settle(g,out.grade,e.begin);g.order=null}
  else if(a&&!a.judged&&a.t>over){settle(g,null,a.name??a.type);out.missed=true}
  if(e.end){
   if(g.fault){p.boost=0;p.since=p.since||0;if(g.fault>1)tumble(g,e.end);else{g.trip=.85;p.stagger=1e-3}out.trip=g.fault}
   g.fault=false;
  }
  if(!a){if(p.boost>0)p.boost-=dt;g.kick*=Math.exp(-dt*1.1);g.trip-=dt;g.flow=Math.max(0,g.flow-dt*(p.v<3?.2:.035))}
 }
 if(g.flow>=.999)g.fire=true;else if(g.flow<.02)g.fire=false;
 if(g.fire!==hot)out.fire=g.fire?1:-1;
 const r=g.race;
 if(g.hunter!==null&&r&&!r.done){
  // It circles above a runner in trouble instead of rushing in: one mistake hurts, a series is fatal.
  if(p.x>5)g.hunter+=chase*(p.down?.45:p.stagger?.7:1)*dt;g.hunter=Math.max(g.hunter,p.x-lead);if(p.x-g.hunter<1.3&&!r.caught)r.caught=out.caught=true;
 }
 if(r&&!r.done){
  r.t+=dt;
  const [x]=gates[r.next];
  if(p.x>=x){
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
 const g=start(true),frames=record.split(';');let i=0;
 return {g,to(time){
  while(i<frames.length&&g.race.t<time&&!g.race.done){
   const [n,d,v,a,b]=frames[i++].split(',').map(q=>parseInt(q,36));
   for(let k=0;k<n&&d;k++)tick(g,d/1e4/n,v/200,a/1000,k?b&128:b);
  }
  return g.p;
 }};
}
export const clock=t=>Math.floor(t/60)+':'+(t%60<10?'0':'')+(t%60).toFixed(2).replace('.',',');
