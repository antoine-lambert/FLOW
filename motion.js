// FLOW — locomotion and contact planning. Distances in metres, angles in radians.
import * as T from './three.module.min.js';
import {city} from './arena.js';
import {surface} from './city.js';
const pi=Math.PI, turn=pi*2, sat=x=>Math.max(0,Math.min(x,1));
const mix=(a,b,t)=>a+(b-a)*t, smooth=x=>sat(x)**2*(3-2*sat(x));
const pulse=(u,a,b,c,d)=>smooth((u-a)/(b-a))*smooth((d-u)/(d-c));

// Adapt the last stride over the approach, within a bounded cadence range.
// The launch is just after toe-off. Keep the same choice across physics ticks.
export function footfall(p,hit,ds){
 const left=hit?hit.a-hit.trigger:Infinity;
 if(!hit||left>2.65||p.v<1.6){
  p.launch=null;
 }else if(p.launch?.id!==hit.b.id){
  const forecast=p.phase+turn*Math.max(0,left)/p.stride;
  p.launch={id:hit.b.id,phase:Math.round((forecast-.61)/pi)*pi+.61};
 }
 // A heavy landing holds the foot down longer before the cadence returns.
 const natural=turn*ds/p.stride*(p.fall?1-.35*Math.exp(-((p.since/.12)**4)):1);
 const adjusted=p.launch?(p.launch.phase-p.phase)*ds/Math.max(ds,.001,left):natural;
 p.phase+=Math.max(natural*.71,Math.min(natural*1.29,adjusted));
 // Capture the ankle's ground reference once, retaining it during turns.
 p.pins??={};
 for(const k of [-1,1]){
  const cycles=p.phase/turn+(k<0?.5:0),index=Math.round(cycles),q=cycles-index;
  const capture=mix(.26,.13,smooth((p.v-1.1)/3.45));
  if(p.pins[k]?.index===index&&q>=-capture)continue;
  const lead=-q*p.stride,dx=Math.sin(p.yaw),ds=Math.cos(p.yaw);
  const pin=p.pins[k]={index,x:p.x+dx*lead+ds*k*.099,s:p.s+ds*lead-dx*k*.099,yaw:p.yaw};
  if(city){const y=surface(pin.x,pin.s,p.floor,.6);pin.y=y<p.floor-.6?p.floor:y}
 }
}
export function takeOff(p,a){
 if(a.type==="drop")a.duration*=1.24;
 const support=Math.round((p.phase-.61)/pi);
 a.driving=support%2===0?-1:1;
 // Foot that reaches forward on the way out. Flip parity for the second step.
 const lead=['speed','rail','step','jump','leap','lazy','dash'].includes(a.type)?a.side:a.driving;
 let touchdown=Math.round((p.phase+turn*a.length/p.stride+.365)/pi);
 if((touchdown%2===0?1:-1)!==lead)touchdown++;
 a.phase1=touchdown*pi-(rise(a)?.5:.365);
 a.rate=turn/p.stride;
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
 const fade=(x,v)=>v*a.rate*a.duration*.078*(1-Math.exp(-x/.078));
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
// Unit height of the kong and speed vaults: a short push on the ground, then a single ballistic arc that is
// still falling at touchdown. fallSpeed hands that velocity to the landing.
const thrust=.1,launchV=1/(thrust/2+(1-thrust)**2/(4*(1-thrust/2)));
const fallG=2*launchV*(1-thrust/2)/(1-thrust)**2;
const vaultArc=u=>u<thrust?launchV*u*u/(2*thrust):launchV*(u-thrust/2)-fallG*(u-thrust)**2/2;
// Height added to the hips by each jump, or 0 when it does not end in a fall.
export function rise(a){
 switch(a.type){
 case 'leap':return a.lift;
 case 'kong':return .65;
 case 'speed':return .74;
 case 'lazy':return a.modern?.935:.921;
 case 'rail':return a.modern?.85:.921;
 case 'tictac':return .6;
 case 'wheel':return .98;
 case 'step':return a.target.h-.16;
 case 'dash':return a.target.h-.12;
 case 'reverse':return a.target.h-(a.modern?.09:.055);
 case 'split':return a.target.h-.055;
 case 'jump':case 'precision':return a.modern&&a.type==='jump'?.67: .57+.17*a.pace;
 case 'flip':case 'sideflip':case 'twist':case 'gainer':return a.modern?1.96*a.duration**2+(a.type==='flip'&&a.b.type==='flip'&&a.target.h>.9?.22:0):1.04;
 }
 return 0;
}
// Leaving a platform on the feet: hop up, then one fall down to the lower ground.
const hopOf=a=>a.type==='dropflip'?.5*a.duration*4.4:.16;
const sail=(a,u)=>.87+hopOf(a)*u-(a.b.h-.06+hopOf(a))*u*u;
export const fallSpeed=a=>['soft','dropflip'].includes(a.type)?(2*(a.b.h-.06)+hopOf(a))/a.duration:
 (rise(a)*(fallG*(1-thrust)-launchV)-(a.fall||0)/.94)/a.duration;
// Hip height above the ground through the roll, and its even rotation.
const rollPath=[[-.1,1.45],[0,.93],[.05,.75],[.11,.635],[.18,.585],[.26,.597],[.36,.575],[.46,.543],[.54,.4],[.6,.27],[.66,.185],[.71,.185],[.77,.25],[.87,.41],[1,.58]];
// The runner leaves the roll still crouched and finishes rising in stride.
export const rollExit=.2;
// Share of the drop spent falling, before the shoulder roll.
const tumble=.54;
const turnOver=[[0,0],[.1,.05],[.25,.2],[.45,.43],[.65,.66],[.82,.87],[.94,.98],[1,1]];
// Standing jumps used to leave the ground at full speed within one tick.
export const spring=u=>4*u*(1-u)-(u<.28?4*u*(1-u/.28)**2:0);
// Quick turn while tucked, already open when the ground comes back.
const snap=[[0,0],[.1,.03],[.24,.15],[.4,.41],[.58,.75],[.73,.93],[.87,.99],[1,1]];
const open=[[0,0],[.09,.023],[.25,.148],[.43,.394],[.65,.739],[.8,.922],[.94,.995],[1,1]];
export function motion(a,u,neutral,pose){
 const {type,b,side:k}=a;
 const at=b.y+.926, air=pulse(u,0,.25,.69,1);
 let {y,lean,gaze,tilt,twist,spin,grip,tuck,w,roll,handS}=pose;
 const flight=mix(neutral,at,air);
 // Freeze the running bob at its launch and landing values: only the arc moves the hips.
 const bob=ph=>.049*Math.cos(2*ph-.08);
 const ballistic=()=>mix(neutral+bob(airborne(a,u))-bob(u<.5?a.phase0:a.phase1),at,air)+rise(a)*vaultArc(u);

 if(rise(a))y=ballistic();
 // A landing higher or lower than the launch.
 if(a.fall)y+=a.fall*(u<.12?u*u/.2256:(u-.06)/.94);
 if(type==='kong'){
  // Dive, load both palms, then extend the arms and send the feet through.
  const diveIn=pulse(u,0,.34,.411,.64);
  // Pitch the hips with the trunk: one stretched line, legs trailing.
  spin=-.38*pulse(u,.02,.27,.33,.51);
  lean=mix(lean,-1.47,diveIn)-spin+.34*pulse(u,.416,.526,.685,.9);
  gaze=mix(gaze,1.08,diveIn);
  handS=b.s-.055;grip=pulse(u,.185,.347,.436,.581);
  tuck=pulse(u,.26,.50,.56,.873);
 }else if(type==='speed'){
  tilt=k*1.16*pulse(u,.06,.37,.45,.832);
  lean=mix(lean,-.84,air);
  twist=-k*.24*air;
  grip=pulse(u,.16,.32,.412,.544);
 }else if(type==='jump'||type==='leap'||type==='precision'){
  lean+=air*(-.126+.21*Math.sin(u*pi));
  twist=(type!=='precision'?-.35*k*Math.cos(pi*u):.07*k)*air;
 }else if(type==='dash'){
  y+=.18*pulse(u,.05,.24,.28,.5);
 }else if(type==='split'){
  y+=.24*pulse(u,0,.25,.28,.52);
 }else if(type==='gainer'){
  // Backward rotation while still travelling forward: one leg kicks it off.
  spin=turn*track(snap,u);tuck=pulse(u,.14,.33,.54,.8);
  lean+=.3*pulse(u,.02,.16,.3,.5)-.2*tuck;gaze+=.35*pulse(u,.3,.6,.75,.95);
 }else if(type==='wheel'){
  // Turn side-on, plant the hands in line and bring the legs over the top.
  twist=k*pi/2*pulse(u,.02,.24,.66,.95);tilt=-k*turn*track(open,u);
  lean=mix(lean,-.04,air);gaze=mix(gaze,.1,air);
  grip=pulse(u,.2,.35,.47,.6);w=pulse(u,0,.2,.74,1);
 }else if(type==='tictac'){
  // Feet to the wall, head away from it, then open toward the way out.
  const push=pulse(u,.05,.32,.42,.72);
  tilt=k*.36*push;twist=-k*.22*pulse(u,.38,.56,.66,.95);lean=mix(lean,-.12,air);w=pulse(u,0,.22,.74,1);
 }else if(type==='soft'||type==='dropflip'){
  const still=neutral+bob(airborne(a,u))-bob(u<.5?a.phase0:a.phase1);
  y=b.y+sail(a,u)+mix(still-b.y-.87,still-b.y-.93,smooth((u-.4)/.2))*(1-pulse(u,0,.3,.6,1));
  w=pulse(u,0,.2,.8,1);
  if(type==='soft'){tuck=pulse(u,.08,.34,.5,.8);lean=mix(lean,-.3,w)}
  else {spin=-turn*track(snap,u);tuck=pulse(u,.12,.34,.55,.8);lean-=.3*tuck;if(a.vrille)twist=k*turn*track(snap,sat((u-.05)/.9))}
 }else if(['flip','sideflip','twist'].includes(type)){
  const turned=a.modern?snap:open,angle=-turn*track(turned,u);
  if(type==='sideflip')tilt=angle*k;
  else spin=angle;
  if(type==='twist')twist=k*turn*track(turned,sat((u-.044)/.903));
  tuck=pulse(u,.087,.33,.567,.862);
  lean+=.16*air;
 }else if(type==='drop'){
  // Shoulder roll with an explicit low contact and recovery through one leg.
  const fall=sat(u/tumble),hop=.3;
  roll=sat((u-tumble)/(1-tumble));tuck=pulse(roll,0,.175,.633,.96);
  const path=roll?b.y-b.h+track(rollPath,roll):b.y+.87+hop*fall-(b.h-.06+hop)*fall*fall;
  y=mix(neutral-(roll?b.h+rollExit:0),path,smooth(u/.12)*(1-smooth((roll-.74)/.26)));
  spin=-turn*track(turnOver,roll);
  tilt=k*(.28*tuck+.59*pulse(roll,.11,.286,.404,.58));
  twist=k*.29*pulse(roll,.09,.296,.48,.72);
  w=pulse(u,0,.23,.862,1);
  lean=mix(lean,-.79,tuck);
  gaze=mix(gaze,-1.02,tuck);
 }else if(type==='climb'){
  grip=pulse(u,.125,.301,.51,.68);
  lean-=.13*pulse(u,.39,.54,.67,.83);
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
 case 'kong':{
  const legTuck=lead?tuck:pulse(u,.30,.51,.59,.907);
  h=mix(lead?.2:-.45,lead?1.83:1.67,legTuck);
  n=mix(lead?-.93:-.55,lead?-2.5:-2.52,pulse(u,lead?.24:.265,lead?.41:.44,.59,.907));
  h=mix(h,lead?1.19:-.34,out);n=mix(n,lead?-.87:-1.44,out);
  b0=1.82+.85*pulse(u,.03,.15,.19,.32)-2.55*smooth((u-.33)/.3)+.2*out; d=.24+.6*pulse(u,.04,.13,.15,.24)+.64*pulse(u,.28,.36,.39,.49)+.39*out;
  f=.23+.47*pulse(u,.4,.61,.68,.96);o=.114;shoe=-.98+.72*legTuck+.31*out;
  break;
 }
 case 'speed':
  h=mix(lead?1.6:.23,lead?1.59:1.16,tuck);
  n=mix(lead?-1.27:-.92,lead?-1.35:-2.13,tuck);
  h=mix(h,lead?1.02:-.49,out);n=mix(n,lead?-.76:-1.1,out);
  b0=lead?-.76-.73*release:1.29-2.14*release;
  d=lead?.98-.57*release:.34;f=lead?.36+.85*tuck:.52;
  shoe=lead?-.28+.36*out:-.97;break;
 case 'jump':case 'leap':
  h=lead?1.54-.68*out:-.47+.28*out;
  n=lead?-1.72+1.18*release:-.52-.92*release;
  b0=lead?-1.35+.91*out:1.59-1.42*out;d=lead?.77:.52+.38*out;
  f=.21+.71*pulse(u,.36,.63,.74,1);shoe=lead?-.67+.78*release:-1.12;break;
 case 'gainer':
  h=lead?mix(1.75,1.95,tuck):mix(-.3,1.8,tuck);n=mix(lead?-.5:-.6,-2.4,tuck);
  h=mix(h,lead?1.05:-.3,out);n=mix(n,lead?-.8:-1.1,out);
  b0=2.5*pulse(u,-.1,.12,.3,.55)-.35*out;d=.3+.9*tuck;f=.28+.5*out;o=.12;shoe=-.7+.5*out;break;
 case 'wheel':
  h=lead?.42:-.3;n=-.22;b0=2.75-3*out;d=.12+.4*out;f=.24+.5*out;o=.72*pulse(u,.12,.36,.56,.84)+.1;shoe=-.95;
  h=mix(h,lead?1.05:-.42,out);n=mix(n,lead?-.8:-1.1,out);break;
 case 'tictac':{
  // "lead" is the leg on the wall side: it steps, the other knee drives up.
  const step=pulse(u,.04,.26,.4,.56);
  h=lead?mix(1.25,-.3,smooth((u-.36)/.26)):mix(-.2,1.45,pulse(u,.24,.46,.62,.9));
  n=lead?mix(-1.3,-.9,step):mix(-1.2,-1.75,pulse(u,.24,.46,.62,.9));
  b0=lead?-.7+1.6*release:1.1-1.7*release;d=.75;f=lead?.35:.6+.5*step;o=.1;shoe=lead?-.1:-.6;break;
 }
 case 'soft':
  h=mix(lead?.95:.75,1.75,tuck);n=mix(-.85,-2,tuck);h=mix(h,.62,out);n=mix(n,-.62,out);
  b0=1.35*pulse(u,-.1,.2,.55,.95)+.2;d=.35;f=.42+.4*out;o=.13;shoe=-.6+.5*out;break;
 case 'dropflip':
  h=mix(.25,1.95,tuck);n=mix(-.7,-2.45,tuck);h=mix(h,lead?.85:-.1,out);n=mix(n,lead?-.7:-.95,out);
  b0=2.5-1.5*tuck-1.6*out;d=.4+.7*tuck;f=.3+.6*out;o=.12;shoe=-.6+.4*out;break;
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
  const dist=Math.min(.886,Math.max(.15,to.length()));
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
 // Fold a leg that would sink into the ground, leaving the pelvis on its path.
 function clearFoot(l,depth){
  l.foot.getWorldPosition(to);to.y+=depth;
  l.foot.getWorldQuaternion(sole);
  pole.copy(l.shin.position).applyQuaternion(l.thigh.quaternion);
  reach(l,1);
 }
 // Press the sole flat against a wall. "n" points from the wall to the runner.
 const X=new T.Vector3(),Y=new T.Vector3(),Z=new T.Vector3(),basis=new T.Matrix4();
 function wallFoot(l,x,y,s,nx,ns,way,weight){
  if(weight<.001)return;
  Y.set(nx,0,-ns);Z.set(-way.dx*.55,-.83,way.ds*.55);Z.addScaledVector(Y,-Z.dot(Y)).normalize();
  sole.setFromRotationMatrix(basis.makeBasis(X.crossVectors(Y,Z),Y,Z));
  to.set(x+nx*.123,y,-(s+ns*.123));pole.set(0,.35,-1);reach(l,weight);
 }
 return {plantFoot,clearFoot,wallFoot};
}
