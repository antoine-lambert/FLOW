// FLOW — locomotion and contact planning. Distances in metres, angles in radians.
import * as T from './three.module.min.js';
import {surface} from './city.js';
import {tail} from './arena.js';
import {bend,lands,over,paced,pathOf,pick,pushes,shown,tall} from './figures.js';
const pi=Math.PI, turn=pi*2, sat=x=>Math.max(0,Math.min(x,1));
const mix=(a,b,t)=>a+(b-a)*t, smooth=x=>sat(x)**2*(3-2*sat(x));
const pulse=(u,a,b,c,d)=>smooth((u-a)/(b-a))*smooth((d-u)/(d-c));

// Adapt the last stride over the approach, within a bounded cadence range.
// The launch is just after toe-off. Keep the same choice across physics ticks.
export function footfall(p,hit,ds,sure){
 const left=hit?hit.a-hit.trigger:Infinity;
 if(!hit||left>2.65||p.v<1.6){
  p.launch=null;
 }else if(p.launch?.id!==hit.b.id||!p.launch.sure){
  // Chosen again while the speed settles, until the move is certain.
  const forecast=p.phase+turn*Math.max(0,left)/p.stride;
  p.launch={id:hit.b.id,phase:Math.round((forecast-.61)/pi)*pi+.61};
 }
 // What is coming and how far: once the move is certain, the body gets ready for it.
 if(p.launch){p.launch.sure=sure;p.launch.left=left;p.launch.kind=hit.beside?hit.name:hit.b.kind==='tower'&&!hit.leap&&hit.b.h>2.75?hit.b.hold?'dyno':'runup':hit.leap?'leap':hit.arm?'arm':hit.air||hit.down?'':hit.b.kind;p.launch.turn=hit.b.turn}
 // A heavy landing holds the foot down longer before the cadence returns.
 const natural=turn*ds/p.stride*(p.fall?1-.45*Math.exp(-((p.since/.17)**4))+(p.mark<0?.24*smooth((p.since-.15)/.08)*(1-smooth((p.since-.5)/.2)):0):1); // and one more step after a poor one
 const adjusted=p.launch&&(sure||left>0)?(p.launch.phase-p.phase)*ds/Math.max(ds,.001,left):natural;
 p.phase+=Math.max(natural*.71,Math.min(natural*1.29,adjusted));
 // Capture the ankle's ground reference once, retaining it during turns.
 p.pins??={};
 for(const k of [-1,1]){
  const cycles=p.phase/turn+(k<0?.5:0),index=Math.round(cycles),q=cycles-index;
  const capture=mix(.26,.13,smooth((p.v-1.1)/3.45));
  if(p.pins[k]?.index===index&&q>=-capture)continue;
  const lead=-q*p.stride,dx=Math.sin(p.yaw),ds=Math.cos(p.yaw);
  const pin=p.pins[k]={index,x:p.x+dx*lead+ds*k*.099,s:p.s+ds*lead-dx*k*.099,yaw:p.yaw};
  {const y=surface(pin.x,pin.s,p.floor,.6);pin.y=y<p.floor-.6?p.floor:y}
 }
}
export function takeOff(p,a){
 if(a.type==="drop")a.duration*=1.24;
 const support=Math.round((p.phase-.61)/pi);
 a.driving=support%2===0?-1:1;
 // The free leg leads the figure: the foot on the ground is the one that pushes.
 if(!['slide','climb','drop'].includes(a.type))a.side=a.driving;
 a.show=a.figure??pick(a.type,a.name==='roll'?{}:{turn:a.target?.turn,rough:p.rough,fast:p.boost>0||p.v>8});
 // Foot that reaches forward on the way out. Flip parity for the second step.
 const lead=lands(shown(a))==='d'?-a.driving:a.driving;
 let touchdown=Math.round((p.phase+turn*a.length/p.stride+.365)/pi);
 if((touchdown%2===0?1:-1)!==lead)touchdown++;
 // On a wall beside the run, the feet keep their order: one after the other, up to the landing.
 if(a.steps){touchdown=support+a.steps.length+1;a.feet=a.steps.map((u,i)=>[u,support+1+i])}
 a.phase1=touchdown*pi-(flights.includes(a.type)?.5:.365);
 a.rate=turn/p.stride;throwing(a);
 if(a.type==='drop'){
  const distance=.46*a.exit/6.95;
  a.recover={side:-lead,x:a.tx-a.dx*distance-a.ds*lead*.12,
   s:a.ts-a.ds*distance+a.dx*lead*.12,yaw:a.yaw};
 }
 // Step onto the ledge with the free leg before the receiving foot lands.
 if(a.type==='climb'){
  const d=a.b.s+.42;
  a.recover={side:-lead,x:a.x+a.dx*d-a.ds*lead*.1,s:a.s+a.ds*d+a.dx*lead*.1,y:a.b.y+a.b.h,yaw:a.yaw};
 }
 a.arrival={};
 const x=a.tx,s=a.ts,yaw=a.yaw;
 for(const k of [-1,1]){
  const cycles=a.phase1/turn+(k<0?.5:0),index=Math.round(cycles);
  const reach=-(cycles-index)*p.stride;
  a.arrival[k]={index,x:x+reach*a.dx+k*.099*a.ds,s:s+reach*a.ds-k*.099*a.dx,yaw};
 }
 p.launch=null;
}
// Do not cycle the feet through the vault. Carry the entry velocity into a
// held takeoff pose, then unfreeze the receiving leg before ground contact.
export function airborne(a,u){
 if(a.feet){
  return bend([[0,a.phase0],...a.feet.map(([v,n])=>[v,n*pi]),[1,a.phase1]],u);
 }
 // The stride dies out in the same time, however long the flight.
 const k=.078*Math.min(1,.8/a.duration),fade=(x,v)=>v*a.rate*a.duration*k*(1-Math.exp(-x/k));
 const entry=a.phase0+fade(u,a.entry),exit=a.phase1-fade(1-u,a.exit);
 return mix(entry,exit,smooth((u-.34)/.29));
}

// Segment interpolation with bounded slopes. Irregular spacing preserves the
// short push and long suspension without pausing at each authored key.
function track(keys,t){
 let i=0;
 while(i+2<keys.length&&keys[i+1][0]<t)i++;
 const a=keys[i],b=keys[i+1],h=b[0]-a[0],x=sat((t-a[0])/h);
 const slope=(l,m,r)=>{
  if(!l||!r)return 0;
  let u=(m[1]-l[1])/(m[0]-l[0]),v=(r[1]-m[1])/(r[0]-m[0]);
  return u*v<=0?0:2*u*v/(u+v);
 };
 return mix(a[1],b[1],smooth(x))+h*x*(1-x)*((1-x)*slope(keys[i-1],a,b)-x*slope(a,b,keys[i+2]));
}
// One weight for every flight, whatever the move: the body is thrown up by a leg, hangs for a moment, then falls much harder
// than it rose. What a hand or a foot gives on the way is added to it: [from, to, metres a second], in the time of the figure.
const rising=15,falling=26,shove=.075,rate=240;
// Longer flights than this do not go higher: a slow runner would soar.
const longest=.8;
// Heights above the take-off, "rate" times a second.
export function throwUp(kick,time,{pushes=[],when=u=>u,light=1}={}){
 const y=[0];let h=0,v=0,w=when(0);
 for(let i=1;i<=time*rate+1;i++){
  v+=((i-.5)/rate<shove?kick/shove:-light*mix(rising,falling,smooth((1-v)/2)))/rate;
  // The arms give first, then push.
  const n=pushes.length&&when(Math.min(1,i/rate/time));for(const [a,b,s] of pushes){const x=((n+w)/2-a)/(b-a);if(x>0&&x<1)v+=s*12*x*x*(1-x)*(n-w)/(b-a)}w=n;
  h+=v/rate;y.push(h);
 }
 return y;
}
const heightAt=(y,t)=>{const n=Math.max(0,Math.min(y.length-1.001,t*rate)),i=Math.floor(n);return mix(y[i],y[i+1],n-i)};
export const height=(a,t)=>heightAt(a.path,t);
// The throw that lands "end" metres higher after that time.
function aim(time,end,how){
 let a=-4,b=24;for(let i=0;i<26;i++){const m=(a+b)/2;if(heightAt(throwUp(m,time,how),time)>end)b=m;else a=m}
 return throwUp(b,time,how);
}
// Time of a fall from a height, after a small jump.
export const fallTime=(h,hop=.15)=>shove/2+Math.sqrt(2*hop/rising)+Math.sqrt(2*(h+hop)/falling);
const flights=['leap','kong','pop','speed','lazy','step','dash','jump','precision','flip','sideflip','twist','gainer'],downs=['soft','dropflip','drop'];
// Share of the drop spent falling, before the shoulder roll.
export const tumble=.54;
function throwing(a){
 const T=a.duration,fig=shown(a);
 if(flights.includes(a.type))a.path=aim(T,a.fall||0,{pushes:pushes(fig),when:u=>paced(fig,u,a.b.s/a.length),light:Math.min(a.under?.25:1,a.type==='pop'?1:(longest/T)**2)});
 else if(downs.includes(a.type))a.path=aim(a.type==='drop'?T*tumble:T,.06-a.b.h);
}
// Along a wall: a jump, a push of the foot at each step, the same gravity between them. The pushes are shared so that the
// body comes down exactly on the roof that waits.
const pull=10.6,pushTime=n=>n>2?.13:.16;
export function hops(a){
 const T=a.duration,n=a.steps.length,first=[.85,1,1.25][Math.min(n,3)-1],span=pushTime(n);
 return {first,span,kick:(a.fall+pull*(T-shove)**2/2)/(first*(T-shove/2)+a.steps.reduce((v,u)=>v+T-u*T,0))};
}
export function hop(a,t){
 const v=a.first*a.kick;let y=t<shove?v*t*t/2/shove:v*(t-shove/2)-pull*(t-shove)**2/2;
 for(const u of a.steps){const s=t-u*a.duration+a.span/2;y+=a.kick*(s<=0?0:s<a.span?s*s/2/a.span:s-a.span/2)}return y;
}
export const fallSpeed=a=>a.steps?Math.max(2.5,(hop(a,a.duration-.01)-hop(a,a.duration))/.01):a.path&&a.type!=='drop'?(height(a,a.duration-.01)-height(a,a.duration))/.01:-(a.fall||0)/a.duration;
// Hip height above the ground through the roll, and its even rotation.
const rollPath=[[-.1,1.9],[0,.93],[.035,.74],[.08,.63],[.16,.585],[.26,.597],[.36,.575],[.46,.543],[.54,.4],[.6,.27],[.66,.185],[.71,.185],[.77,.25],[.87,.41],[1,.58]];
// The runner leaves the roll still crouched and finishes rising in stride.
export const rollExit=.2;
const turnOver=[[0,0],[.1,.05],[.25,.2],[.45,.43],[.65,.66],[.82,.87],[.94,.98],[1,1]];
// Head first, the body has already tipped over when its hands meet the ground.
const plunge=[[0,0],[.15,.12],[.35,.5],[.54,1.05],[.6,1.3],[.72,2]];
// Quick turn while tucked, already open when the ground comes back.
const snap=[[0,0],[.1,.03],[.24,.15],[.4,.41],[.58,.75],[.73,.93],[.87,.99],[1,1]];
export function motion(a,u,neutral,pose){
 const {type,b,side:k}=a,fig=shown(a);
 const at=b.y+.926, air=pulse(u,0,.25,.69,1);
 let {y,lean,gaze,tilt,twist,spin,grip,tuck,w,roll,handS}=pose;
 // Freeze the running bob at its launch and landing values: only the arc moves the hips.
 const bob=ph=>.059*Math.cos(2*ph-.08);
 const ballistic=()=>mix(neutral+bob(airborne(a,u))-bob(u<.5?a.phase0:a.phase1),at,air)+height(a,u*a.duration)+(over(fig)?(a.target.h-tall(fig))*pulse(u,0,.3,.55,1):0);

 if(flights.includes(type))y=ballistic();
 let aside=0;
 if(a.steps){
  // Out to the wall for the first step, back over the line for the landing; the body leans away from the wall, on its feet.
  y=neutral+bob(airborne(a,u))-bob(u<.5?a.phase0:a.phase1)+hop(a,u*a.duration);w=0;
  const [p,q]=[a.steps[0],a.steps.at(-1)],on=smooth(u/p)*smooth((1-u)/(1-q));aside=(a.steps.length>2?.27:.34)*on;tilt=-(a.steps.length>2?.58:.42)*on;
  return {y,lean:lean-.05*on,gaze,tilt,twist,spin,grip:0,tuck:0,w,handS,roll,aside};
 }
 // A landing higher or lower than the launch.
 if(a.fall&&!a.path)y+=a.fall*(u<.12?u*u/.2256:(u-.06)/.94);
 if(type==='jump'||type==='leap'||type==='precision'){
  lean+=air*(-.126+.21*Math.sin(u*pi));
  twist=(type!=='precision'?-.35*k*Math.cos(pi*u):.07*k)*air;
 }else if(type==='air'){
  // The finger turns the body (see whirl in course.js); the path does not depend on it.
  w=pulse(u,0,.1/a.duration,.94,1);tuck=a.tuck;y=b.y+height(a,u*a.duration)+mix(neutral-b.y,.96,w);
  spin=-a.turn;const s=u*a.duration;lean=mix(lean,-.24-(a.pike?.95:.76)*tuck+.32*(1-smooth((s-.16)/.3))*(1-tuck)-.12*smooth((s-.7)/.5)*(1-tuck),w);gaze=mix(gaze,.3*(1-smooth((s-.2)/.3))-.32-.4*tuck,w);
 }else if(type==='gainer'){
  // Backward rotation while still travelling forward: one leg kicks it off.
  spin=turn*track(snap,u);tuck=pulse(u,.14,.33,.54,.8);
  lean+=.3*pulse(u,.02,.16,.3,.5)-.2*tuck;gaze+=.35*pulse(u,.3,.6,.75,.95);
 }else if(type==='soft'||type==='dropflip'){
  const still=neutral+bob(airborne(a,u))-bob(u<.5?a.phase0:a.phase1);
  y=b.y+.87+height(a,u*a.duration)+mix(still-b.y-.87,still-b.y-.93,smooth((u-.4)/.2))*(1-pulse(u,0,.3,.6,1));
  w=pulse(u,0,.2,.8,1);
  if(type==='soft'){tuck=pulse(u,.08,.34,.5,.8);lean=mix(lean,-.3,w)}
  else {spin=-turn*track(snap,u);tuck=pulse(u,.12,.34,.55,.8);lean-=.3*tuck;if(a.vrille)twist=k*turn*track(snap,sat((u-.05)/.9))}
 }else if(['flip','sideflip','twist'].includes(type)){
  const turned=snap,angle=-turn*track(turned,u);
  if(type==='sideflip')tilt=angle*k;
  else spin=angle;
  if(type==='twist')twist=k*turn*track(turned,sat((u-.044)/.903));
  tuck=pulse(u,.087,.33,.567,.862);
  lean+=.16*air;
 }else if(type==='drop'){
  // Shoulder roll with an explicit low contact and recovery through one leg.
  roll=sat((u-tumble)/(1-tumble));tuck=pulse(roll,0,.175,.633,.96);
  const path=roll?b.y-b.h+track(rollPath,roll):b.y+.87+height(a,u*a.duration);
  y=mix(neutral-(roll?b.h+rollExit:0),path,smooth(u/.12)*(1-smooth((roll-.74)/.26)));
  spin=-turn*track(turnOver,roll);if(fig==='dive')spin=mix(-track(plunge,u),spin,smooth(roll/.36));
  tilt=k*(.28*tuck+.59*pulse(roll,.11,.286,.404,.58));
  twist=k*.29*pulse(roll,.09,.296,.48,.72);
  w=pulse(u,0,.23,.862,1);
  lean=mix(lean,-.79,tuck);
  gaze=mix(gaze,-1.02,tuck);
 }else if(type==='climb'){
  if(a.figure){
   // Up a tall wall: the path is drawn with the figure, for any height.
   const v=tail(a,u);y=mix(neutral,b.y+pathOf(a.figure,u,b.h,a.target.hold),pulse(u,0,.09,.86,1))+(u>.5?b.h*(1-pulse(u,0,.09,.86,1)):0);
   return {y,lean,gaze,tilt,twist,spin,grip:0,tuck,w:pulse(u,0,.1,.86,1),handS,roll};
  }
  grip=pulse(u,.125,.301,.51,.68);
  lean-=.13*pulse(u,.39,.54,.67,.83);
  // The arms take the weight: the hips swing below them before the pull.
  y-=.07*pulse(u,.21,.33,.37,.54);
  // Stay low over the ledge, then stand up through the stepping leg.
  y-=.3*pulse(u,.59,.76,.81,1);
 }
 // Upper body leads recovery, so head and hand don't move in lockstep.
 gaze-=.105*air*Math.sin(pi*2*(u-.14));
 return {y,lean,gaze,tilt,twist,spin,grip,tuck,w,handS,roll};
}
export function flightLimb(a,u,lead,tuck,values){
 let {h,n,b0,d,f,o,shoe}=values;
 const out=smooth((u-.54)/.38),release=smooth((u-.38)/.32);
 switch(a.type){
 case 'jump':case 'leap':
  h=lead?1.54-.68*out:-.47+.28*out;
  n=lead?-1.72+1.18*release:-.52-.92*release;
  b0=lead?-1.35+.91*out:1.59-1.42*out;d=lead?.77:.52+.38*out;
  f=.21+.71*pulse(u,.36,.63,.74,1);shoe=lead?-.67+.78*release:-1.12;break;
 case 'air':{
  // Thrown up at full length, arms overhead; folded round the shins, or in half with long legs, while it turns; then open and
  // falling: arms wide to keep the balance, knees soft; the legs reach for the roof at the end.
  const s=u*a.duration,left=a.duration-s,push=1-smooth((s-.1)/.26),reach=smooth((.34-left)/.26),beat=s*7+(lead?0:pi*.8);
  h=lead?.62:.16;n=lead?-.85:-.98;b0=lead?1.75:-.95;d=.34;f=.55;o=.15;shoe=lead?-.2:-.7;
  // A body that falls is never still: the arms draw circles, the legs pedal a little against them.
  h+=.24*Math.sin(beat+1);n-=.2*(1+Math.cos(beat+1));b0+=.4*Math.sin(beat);f+=.24*Math.cos(beat);d+=.2*Math.cos(beat+.7);
  h=mix(h,lead?.68:.36,reach);n=mix(n,lead?-.42:-.62,reach);b0=mix(b0,lead?1.5:-.5,reach);d=mix(d,.4,reach);f=mix(f,.5,reach);shoe=mix(shoe,-.08,reach);
  h=mix(h,lead?1.32:-.55,push);n=mix(n,lead?-1.7:-.08,push);b0=mix(b0,lead?2.62:2.42,push);d=mix(d,.24,push);f=mix(f,.3,push);shoe=mix(shoe,lead?-.3:-1.15,push);
  // Folded, it keeps closing and opening a little as it turns.
  const live=.07*Math.sin(a.turn+(lead?0:.6));
  h=mix(h,(a.pike?2.12:2.06)+live,tuck);n=mix(n,a.pike?-.32:-2.5-live,tuck);b0=mix(b0,a.pike?1.75:1.5,tuck);d=mix(d,a.pike?.25:.7,tuck);f=mix(f,.24,tuck);o=mix(o,a.pike?.05:.16,tuck);shoe=mix(shoe,h+n-.5,tuck);break;}
 case 'climb':
  h+=lead?.58*pulse(u,.05,.22,.33,.49):.22*pulse(u,.16,.33,.48,.54);
  n+=lead?.48*pulse(u,.05,.22,.33,.49):0;
  break;
 case 'drop':
  h=mix(lead?1.1:.48,lead?1.92:1.72,tuck);
  n=mix(lead?-.95:-.76,-2.46,tuck);
  b0=.33+1.07*pulse(u,.32,.47,.52,.623)-.75*smooth((u-.84)/.14);d=Math.max(tuck*1.78,1.1*pulse(u,.6,.75,.86,.97));
  f=mix(1.33,.25,tuck);break;
 }
 return {h,n,b0,d,f,o,shoe};
}

// Two-bone leg IK in the pelvis frame. The ankle lifts around the toe before
// leaving the ground. Compute in world space first to compensate for banking.
export function groundSolver(pelvis){
 const to=new T.Vector3(),axis=new T.Vector3(),pole=new T.Vector3(),knee=new T.Vector3();
 const down=new T.Vector3(0,-1,0),hinge=new T.Vector3(1,0,0);
 const q=new T.Quaternion(),kq=new T.Quaternion(),local=new T.Quaternion(),global=new T.Quaternion();
 const sole=new T.Quaternion(),a=.449,b=.439;
 function plantFoot(l,p,stance,gait,run,weight,override){
  const k=l.side,pin=override??(p.action&&p.action.t>p.action.duration*.5?p.action.arrival:p.pins)?.[k];
  if(!pin||!weight)return;
  const half=mix(.177,.069,gait);
  const alpha=weight*run*(1-smooth((Math.abs(stance)-half)/(.052+.069*Math.abs(p.push))));
  if(alpha<.001)return;
  const roll=smooth((stance-half*.35)/(.064+.034*(1-gait)));
  const angle=-(.41+.34*gait)*roll;
  // Push off the ball of the foot: the toes stay flat on the ground.
  const back=.12*(1-Math.cos(angle))-.12*Math.sin(angle);
  const lift=.12*Math.cos(angle)-.12*Math.sin(angle);
  l.flex=Math.max(l.flex,-angle*alpha);
  to.set(pin.x+back*Math.sin(pin.yaw),(pin.y??p.floor)+lift+.003,-pin.s-back*Math.cos(pin.yaw));
  pole.set(k*.108,0,-1);
  sole.setFromAxisAngle(down,pin.yaw).multiply(local.setFromAxisAngle(hinge,angle));
  reach(l,alpha);
 }
 // Bend the leg in the plane of "pole" until its ankle meets the world point
 // "to", with the shoe held at the world rotation "sole".
 function reach(l,alpha){
  pelvis.worldToLocal(to).sub(l.thigh.position);
  const dist=Math.min(l.most??.886,Math.max(.15,to.length()));
  axis.copy(to).normalize();
  pole.addScaledVector(axis,-axis.dot(pole)).normalize();
  const along=(a*a+dist*dist-b*b)/(2*dist);
  knee.copy(axis).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along))).normalize();
  q.setFromUnitVectors(down,knee);
  // Align the hinge to the plane of the knee, avoiding lateral shin drift.
  const forward=pole.multiplyScalar(-along/a).addScaledVector(axis,Math.sqrt(Math.max(0,a*a-along*along))/a);
  forward.applyQuaternion(local.copy(q).invert());
  q.multiply(local.setFromAxisAngle(down,-Math.atan2(forward.x,forward.z)));
  kq.setFromAxisAngle(hinge,-Math.acos((dist*dist-a*a-b*b)/(2*a*b)));
  pelvis.getWorldQuaternion(global);global.multiply(q).multiply(kq).invert();
  global.multiply(sole);
  l.thigh.quaternion.slerp(q,alpha);l.shin.quaternion.slerp(kq,alpha);l.foot.quaternion.slerp(global,alpha);
 }
 // Move a foot, to keep it out of the ground or where it stands, leaving the pelvis on its path.
 function clearFoot(l,depth,x=0,z=0){
  l.foot.getWorldPosition(to);
  l.foot.getWorldQuaternion(sole);
  // The knee keeps pointing where it is off the line from hip to ankle, but always to the front of the leg.
  axis.copy(to);pelvis.worldToLocal(axis).sub(l.thigh.position).normalize();
  pole.copy(l.shin.position).applyQuaternion(l.thigh.quaternion);pole.addScaledVector(axis,-axis.dot(pole));
  {const front=pole.z*axis.y-pole.y*axis.z,miss=Math.max(0,.03-front);pole.y-=axis.z*miss;pole.z+=axis.y*miss}
  to.y+=depth;to.x+=x;to.z+=z;
  reach(l,1);
 }
 // Press the sole flat against a wall beside the run: its ball at x, y, z, the toes forward and a little up; "peel" lifts the heel.
 const X=new T.Vector3(),Y=new T.Vector3(),Z=new T.Vector3(),basis=new T.Matrix4();
 function press(l,x,y,z,dx,dz,alpha,peel=0){
  const up=.42;Y.set(-dz,0,dx).normalize();Z.set(-dx*Math.cos(up),-Math.sin(up),-dz*Math.cos(up));
  // The heel comes off the wall around the ball of the foot.
  Z.applyAxisAngle(X.crossVectors(Y,Z).normalize(),-peel);Y.crossVectors(Z,X);
  basis.makeBasis(X,Y,Z);sole.setFromRotationMatrix(basis);
  to.set(x,y,z).addScaledVector(Y,.116).addScaledVector(Z,.12);pole.set(l.side*.05,.15,-1);reach(l,alpha);
 }
 return {plantFoot,clearFoot,press};
}
