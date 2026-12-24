import {groundSolver,motion,flightLimb,fallSpeed,height,hop} from './motion.js';
import {joiner} from './raccord.js';
import {surface as floorAt} from './city.js';
import {face} from './niveau.js';
import {tail} from './arena.js';
import {drawn,figure,high,lands,lower as firstHold,over as crosses,paced,palm,palmAt,share,shown as sketch,step,turned,upon} from './figures.js';
import * as T from './three.module.min.js';
import {cel} from './cel.js';
import {makeBody} from './body.js';
import {blank,blend,read,toward,when} from './mime.js';
const PI=Math.PI,clamp=x=>Math.max(0,Math.min(x,1)),mix=(a,b,t)=>a+(b-a)*t,ease=x=>clamp(x)**2*(3-2*clamp(x));
export function athlete(scene){
 const group=(parent,x=0,y=0,z=0)=>{const a=new T.Group();a.position.set(x,y,z);parent.add(a);return a};
 const accent=0xff5124;
 const root=group(scene),body=group(root),pelvis=group(body),chest=group(body,0,.048),head=group(chest,0,.562,-.029);
 const limbs=[];
 for(let side of [-1,1]){
  const thigh=group(pelvis,side*.091,0),shin=group(thigh,0,-.449),foot=group(shin,0,-.439);
  const arm=group(chest,side*.219,.415),elbow=group(arm,0,-.313),hand=group(elbow,0,-.303);
  limbs.push({side,thigh,shin,foot,arm,elbow,hand,socket:arm.position.clone(),shrug:new T.Vector3(),flex:0,grip:0});
 }
 const dress=makeBody(scene,{root,body,pelvis,chest,head,limbs},cel({vertexColors:true},{rim:true}),
  {cloth:0xf8f2e6,denim:0x34509c,shoe:0x1f2548,white:0xfff3dc,flesh:0x9c5641,lip:0x8a4238,curls:0x2a2038,accent});
 const shadowTex=document.createElement('canvas');shadowTex.width=shadowTex.height=64;
 let ctx=shadowTex.getContext('2d'),g=ctx.createRadialGradient(32,32,1,32,32,32);g.addColorStop(0,'#1c1425a7');g.addColorStop(1,'#19132700');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
 const shadow=new T.Mesh(new T.PlaneGeometry(1.13,.77),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowTex),transparent:true,depthWrite:false}));scene.add(shadow);shadow.rotation.x=-PI/2;
 // Resolve two arm segments in shoulder space, keeping the elbow behind the wrist.
 const down=new T.Vector3(0,-1,0),aim=new T.Vector3(),pole=new T.Vector3(),upperDir=new T.Vector3(),lowerDir=new T.Vector3(),handTarget=new T.Vector3(),rot=new T.Quaternion(),inv=new T.Quaternion();
 function plant(l,x,y,s,w,overhead){
  if(w<.001)return;
  handTarget.set(x,y+.051,-s);
  chest.worldToLocal(handTarget);
  aim.copy(handTarget).sub(l.arm.position);
  // The last centimetres of reach are eased, or the elbow would snap straight; out of reach, the hand lets go.
  const far=aim.length(),d=far<.56?Math.max(.09,far):.56+.084*(1-Math.exp((.56-far)/.084)),len=.313,reach=.336;
  w*=1-ease((far-.7)/.5);if(w<.001)return;
  aim.normalize();
  pole.set(l.side*.48,-.41,1);
  pole.addScaledVector(aim,-aim.dot(pole)).normalize();
  const along=(d*d+len*len-reach*reach)/(2*d);
  upperDir.copy(aim).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,len*len-along*along)));
  lowerDir.copy(aim).multiplyScalar(d).sub(upperDir).normalize();
  upperDir.normalize();
  // Overhead, swing from the current pose: "down" and "up" share no single arc.
  if(overhead){aim.copy(down).applyQuaternion(l.arm.quaternion);rot.setFromUnitVectors(aim,upperDir).multiply(l.arm.quaternion)}
  else rot.setFromUnitVectors(down,upperDir);
  inv.copy(rot).invert();l.arm.quaternion.slerp(rot,w);
  lowerDir.applyQuaternion(inv);rot.setFromUnitVectors(down,lowerDir);
  l.elbow.quaternion.slerp(rot,w);l.hand.rotation.x*=1-w;
 }
 // Recorded pose of the moment, and how much of it shows.
 const mime=blank(),other=blank(),side=new T.Vector3(1,0,0),bendQ=new T.Quaternion(),level=new T.Quaternion(),flat=new T.Euler();
 const sample=new T.Vector3(),low=new T.Quaternion(),shift=new T.Vector3();
 // Tip of the shoe, with the toes bent up by l.flex.
 // On stairs, each foot is measured against its own step.
 const over=(y,base)=>y+base-floorAt(sample.x,-sample.z,base,.6);
 const tip=l=>support(l.foot,0,-.116+.072*Math.sin(l.flex),-.12-.072*Math.cos(l.flex));
 function support(object,x,y,z){return sample.set(x,y,z).applyMatrix4(object.matrixWorld).y}
 // Swing one segment of an arm just enough to keep its far end over the ground.
 const from=new T.Vector3(),end=new T.Vector3(),turnQ=new T.Quaternion(),frame=new T.Quaternion();
 function aboveGround(joint,tipOf,margin){
  joint.updateWorldMatrix(true,true);from.setFromMatrixPosition(joint.matrixWorld);end.setFromMatrixPosition(tipOf.matrixWorld).sub(from);
  const long=end.length(),low=root.userData.base+margin-from.y;if(end.y>=low)return;
  end.normalize();sample.copy(end);const y=Math.min(.95,low/long),flat=Math.hypot(end.x,end.z)||1,k=Math.sqrt(1-y*y)/flat;
  sample.set(end.x*k,y,end.z*k);turnQ.setFromUnitVectors(end,sample);
  joint.parent.getWorldQuaternion(frame);joint.quaternion.premultiply(turnQ.multiply(frame)).premultiply(frame.invert());
 }
 // Where the whole body balances, seen from the hips: a point and a share of the mass for each segment.
 const weights=[[pelvis,.03,.11],[chest,.24,.325],[head,.11,.069],...limbs.flatMap(l=>[[l.thigh,-.184,.142],[l.shin,-.195,.043],[l.foot,-.09,.014],[l.arm,-.18,.027],[l.elbow,-.14,.016],[l.hand,-.07,.006]])],mass=new T.Vector3();
 function balance(){
  root.updateMatrixWorld(true);mass.set(0,0,0);
  for(const [o,h,k] of weights)mass.addScaledVector(sample.set(0,h,0).applyMatrix4(o.matrixWorld),k);
  return mass.sub(root.position);
 }
 // In the air it is this point that flies along the arc, and the hips that turn around it. In a run it stays about here.
 const thrown=['air','speed','leap','jump','precision','flip','sideflip','twist','gainer','soft','dropflip','kong','pop','dash','step','lazy'],ahead=.1,above=.05;
 const bump=(u,a,b,c,d)=>ease((u-a)/(b-a))*ease((d-u)/(d-c));
 const cycle=(keys,t)=>{
  const n=keys.length,f=(t%1+1)%1*n,i=f|0,k=f-i;
  const a=keys[(i+n-1)%n],b=keys[i],c=keys[(i+1)%n],d=keys[(i+2)%n];
  return b+.5*k*(c-a+k*(2*a-5*b+4*c-d+k*(3*(b-c)+d-a)));
 };
 // Distance-synchronised foot cycle. Heel-off and the recovery swing are
 // separate phases, with a shorter contact window as cadence increases.
 const walkHip=[.19,-.035,-.21,-.31,-.27,.028,.37,.62,.73,.695,.545,.356];
 const walkKnee=[-.38,-.35,-.32,-.3,-.47,-.81,-1.04,-.96,-.73,-.51,-.26,-.21];
 const {plantFoot:solveFoot,clearFoot,press}=groundSolver(pelvis);
 const sprintHip=[.445,.164,-.386,-.51,-.24,.26,.88,1.31,1.54,1.48,1.22,.91];
 const sprintKnee=[-.9,-1.13,-1.01,-1.23,-1.96,-2.36,-2.29,-2.02,-1.72,-1.26,-.77,-.77];
 const sprintShoe=[0,-.76,-1.19,-1.42,-1.44,-1.26,-.81,-.55,-.31,-.18,.05,.11];
 // Weight. "ready": the hips go down before a take-off, then the leg drives them up, so that the jump is already under way
 // when the foot leaves the ground. "heft": what the body does without being asked when a contact loads it.
 const ready={k:0,t:0,of:null,e:0,w:0},seen={y:0,v:0,a:0,t:0},heft=[[chest,.0038,19,.5],[head,.0042,13,.45],...limbs.map(l=>[l.elbow,.011,14,.45]),...limbs.map(l=>[l.arm,.0048,11,.5])].map(([o,k,w,z])=>({o,k,w,z,x:0,v:0}));
 const DEEP=.24,SETTLE=.12,DRIVE=24;
 function gather(p,t,v,A){
  const n=p.launch,h=Math.max(0,Math.min(.05,t-ready.t)),left=!A&&!p.down&&n?.kind&&n.kind!=='gate'&&v>3.4?n.left/v:9;ready.t=t;
  // The obstacle is enough to make the runner ready; the gesture makes it go all the way down.
  ready.k+=((left<1?n.sure?1:.6:0)-ready.k)*(1-Math.exp(-h*(n?.sure?24:12)));
  const up=n?.sure?Math.max(0,Math.min(SETTLE+.03,SETTLE-left)):0;
  return ready.k*DEEP*ease((.44-left)/(.44-SETTLE))-DRIVE*up*up/2;
 }
 const drift={k:0,v:0},urge={k:0,t:0},sway={a:0,v:0,t:0,since:9},flail=new T.Quaternion();
 // Fall forward, by key poses: time (0 to 1 while sliding, then 1 to 2 while getting up), pitch of the body, hips,
 // chest, head, thigh and knee of the leading leg, of the other one, arms, elbows, spread, feet.
 const plunge=[
  [0,.75,.74,-.1,.3, .1,-.9,-.3,-1, 1.5,.5,.5,-.3],
  [.22,1.2,.42,-.05,.55, -.1,-.8,-.5,-1.1, 2.1,.7,.35,-.7],
  [.45,1.56,.17,.12,.6, -.25,-1.1,-.3,-1.5, 2.45,.9,.35,-.9],
  [1,1.52,.15,.1,.5, 0,-.25,.05,-.15, 2.2,1.3,.45,-.9],
  [1.25,1.36,.24,.25,.45, .35,-.9,0,-.3, .9,1.75,.4,-.5],
  [1.52,.95,.46,.05,.4, 1.75,-1.95,.2,-1.15, .95,.35,.2,.2],
  [1.78,.6,.72,-.12,.3, 1.35,-1.3,-.35,-.75, .3,.7,.2,.1],
  [2,.3,.88,-.1,.2, .8,-.8,-.3,-.5, 0,.9,.15,0]];
 const reached=new T.Vector3(),drawing=blank(),brace=blank(),solid=['block','wall','rail','bench','garden'];let past=null,clock=0,shock=null;
 const to=(o,x,k,z=0)=>o.quaternion.slerp(flail.setFromEuler(flat.set(x,0,z)),k);
 function fallen(d){
  const k=(d.k??(d.back||d.deep?1:ease(d.t/.13)))*(1-ease((d.t-d.end+.24)/.24)),up=clamp((d.t-d.stop)/(d.end-d.stop));let hips;
  if(d.back){
   // Knocked over by the gate: on the back, feet first, legs thrown up by the shock.
   hips=read('rise',d.t<d.stop?0:.12+.88*up,other);body.quaternion.slerp(flail.identity(),k);const kick=d.k===undefined?0:Math.sin(PI*clamp(d.t/.45)),limp=1-ease(up/.35);
   [pelvis,chest,head,...limbs.flatMap(l=>[l.thigh,l.shin,l.foot,l.arm,l.elbow,l.hand])].forEach((o,i)=>toward(o,other,i,k));
   for(const l of limbs){l.thigh.quaternion.multiply(bendQ.setFromAxisAngle(side,k*(kick*(l.side>0?.95:.6)+limp*(l.side>0?.75:.3))));l.shin.quaternion.multiply(bendQ.setFromAxisAngle(side,-k*limp*(l.side>0?1.15:.45)))}
   head.quaternion.premultiply(bendQ.setFromAxisAngle(side,-.45*limp*k));
  }else{
   const x=d.t<d.stop?d.t/d.stop:1+up;let i=0;while(i<plunge.length-2&&plunge[i+1][0]<x)i++;
   const a=plunge[i],b=plunge[i+1],m=ease((x-a[0])/(b[0]-a[0])),q=a.map((v,j)=>mix(v,b[j],m));hips=q[2];
   to(body,-q[1],k,.12*Math.sin(PI*clamp(x/1.6)));to(pelvis,0,k);to(chest,q[3],k);to(head,q[4],k);
   for(const l of limbs){const j=l.side>0?5:7;to(l.thigh,q[j],k,l.side*.07);to(l.shin,q[j+1],k);to(l.foot,q[12],k);to(l.arm,q[9]+l.side*.12,k,l.side*q[11]);to(l.elbow,q[10],k);to(l.hand,-.15,k)}
  }
  return mix(.93,hips,k);
 }
 const smoothly=joiner([body,pelvis,chest,head,...limbs.flatMap(l=>[l.thigh,l.shin,l.foot,l.arm,l.elbow,l.hand])]);
 return function pose(p,t){
  const {s,v,phase,action:A}=p,base=p.floor,u=A?clamp(A.t/A.duration):0,type=A?.type;
  // A missed obstacle stops the body for a moment; it makes up for the lost ground while it falls and gets up.
  const trip=A?.botch&&solid.includes(A.target?.kind)?clamp((A.t-A.since)/(A.duration-A.since)):-1;
  if(trip>=0&&shock?.of!==A)shock={of:A,t:t-(A.t-A.since)};
  const hit=shock?t-shock.t:9,late=hit>=0&&hit<.95?.6*(1-Math.exp(-hit/.08))*(1-ease((hit-.25)/.7)):0,x=p.x-late*Math.sin(p.yaw);
  const b=A?.b,dir=A?.side??1,vel=A?mix(A.entry,A.exit,u):v;
  const run=ease(vel/1.82),sprint=ease((vel-1.42)/5.7),gait=ease((vel-1.1)/3.45);
  const wave=Math.sin(phase-.11),travel=phase/(2*PI);
  const land=1-p.land,since=p.fall?p.since:0;
  // With a known fall speed, the legs give way at that speed, then recover.
  const settled=[.19,.21,.14][p.mark?p.mark>0?2:1:0],fell=p.fall>6?6+.4*(p.fall-6):p.fall,load=p.fall?34.14*since*Math.exp(-since/settled):land<.26?ease(land/.26):1-ease((land-.26)/.74);
  const anticipate=A?A.prep*(1-ease(u/.19)):p.prepare;
  const given=load*(p.fall?fell/34.14:(.085+.08*sprint)*(p.impact??1)),compression=.5*(1-Math.exp(-given/.5)),ask=gather(p,t,v,A),sinking=ask>0?ask*Math.max(0,1-Math.max(0,compression)/.24):ask; // legs already bent by a landing need no other crouch
  const breath=Math.sin(t*2.7+.35),settle=Math.sin(t*.89);
  const runningHeight=mix(.979-.011*Math.cos(2*phase),.948-.059*Math.cos(2*phase-.08),gait);
  let y=base+mix(.983+.003*breath,runningHeight,run)-compression-sinking-(p.crouch||0)-(p.sink||0);
  // In a surge the whole body leans into the run.
  urge.k+=((p.boost>0&&!p.down?1:0)-urge.k)*(1-Math.exp(-Math.max(0,Math.min(.05,t-urge.t))*8));urge.t=t;
  const lean0=-.11*urge.k-.096-.42*(p.slope||0)-.057*run-.157*sprint-compression*1.94-Math.max(0,sinking)*1.1-.068*(p.push||0);
  let lean=lean0,spin=0,tilt=0,twist=0,gaze=-lean*.70+.036,w=0,grip=0,handY=0,handS=0;
  let tuck=0,roll=0,pull=0,aside=0;
  if(A){
   w=bump(u,0,.22,.71,1);
   const rise=b.y+.907;
   y+=b.y-base;
   const neutral=y;
   switch(type){
    case 'precision':case 'jump':case 'leap':
     lean=mix(lean,-.13-.27*ease((u-.56)/.38),w);twist=.26*dir*w;break;
    case 'climb':
     pull=ease((tail(A,u)-.32)/.39);
     y=mix(y,rise,w)+b.h*(.356*ease(u/.32)+.64*ease((u-.255)/.53)+.004*ease(u))+(A.sag?A.sag*(1-Math.min(1,u/.36)**2):0);
     lean=mix(lean,-.225-.83*bump(u,.37,.57,.67,.91),w);
     gaze+=.55*w;grip=bump(u,.11,.29,.585,.76);handY=b.y+b.h;handS=b.s-.10;
     break;
    case 'drop':{
     const k=clamp(u/.576);roll=clamp((u-.56)/.44);
     tuck=bump(roll,0,.18,.69,.97);
     y=mix(y,rise,w)+.28*Math.sin(PI*k)-b.h*k*k-.378*bump(roll,0,.23,.68,.78)+.17*ease(u/.07)*ease((.15-u)/.08);
     y+=.309*bump(roll,.20,.36,.45,.60);spin=-2*PI*ease(roll);tilt=.52*tuck*dir;
     lean-=.93*tuck;gaze-=.81*tuck;break;
    }
    case 'slide':
     y=mix(y,b.y+(.18),bump(u,.01,.305,.684,.97));break;
   }
   ({y,lean,gaze,tilt,twist,spin,grip,tuck,w,handS,roll,aside=0}=motion(A,u,neutral,{y,lean,gaze,tilt,twist,spin,grip,tuck,w,roll,handS}));
   if(trip>=0){
    // Up and over the edge, belly on the obstacle, whatever its height.
    const top=b.y+A.target.h;y=mix(neutral,top+.2,bump(trip,0,.3,.52,.92));
    lean=lean0;gaze=-lean*.7;spin=tilt=twist=w=tuck=grip=0;handY=top;
   }
  }

  // The take-off starts from where the hips are, at the speed the leg has given them.
  if(A&&ready.of!==A){ready.of=A;const fresh=A.t<.035&&!['air','drop','slide'].includes(type);ready.e=fresh?seen.y+seen.v*(t-seen.t)-y:0;ready.w=fresh?seen.v:0}
  if(A){const s=A.t/.13;if(s<1&&trip<0)y+=(ready.e*(1+2*s)+ready.w*.13*s)*(1-s)**2}

  // A drawn figure shows from the last stride before it to the first one after it.
  let fig=null,when0=u,drive=1;
  if(trip>=0){past={type:'trip',duration:A.duration-A.since,driving:A.driving};fig='trip';when0=trip;drive=-A.driving}
  else if(A){const name=sketch(A);past=drawn(name)?A:null;if(past){fig=name;drive=-A.driving}}
  else if(p.down)past=null;
  else if(past&&p.fall&&(when0=1+since/past.duration)<1.4){fig=sketch(past);drive=-past.driving}
  else {past=null;const n=p.launch,[name,time]=upon(n?.sure&&n.kind,p.bold,{turn:n?.turn,rough:p.rough,fast:p.boost>0||v>8});if(name&&v>=4.2){when0=-n.left/v/time;fig=name;drive=Math.round((n.phase-.61)/PI)%2?-1:1}}
  if(A&&fig&&trip<0){
   when0=paced(fig,u,b.s/A.length,A.steps);const on=turned(fig,when0);if(on){tilt=on[0]*drive;twist=on[1]*drive}
   // A figure drawn to the end hands over to the run itself.
   if(!['drop','dive','climb','arm','runup','dyno'].includes(fig))w=0;
  }
  const shows=fig?share(when0,fig):{top:0,hips:0,legs:0};if(fig)figure(fig,when0,drive,drawing,A?.target?.id??0);
  const freedom=(1-w);
  let shown=0,legs=0;
  {
   // Idle, walk, jog and sprint share the phase of the feet; slide and roll take over during their move.
   const at=phase/(2*PI);
   read('walk',at,mime);
   const jog=ease((vel-1.3)/2.4),fast=ease((vel-4)/2.8);
   if(jog>0){read('jog',at,other);blend(mime,other,jog)}
   if(fast>0){read('sprint',at,other);blend(mime,other,fast)}
   if(run<1){read('idle',t/2.5,other);blend(mime,other,1-run)}
   shown=freedom;
   // At full speed the computed stride drives the knees higher: keep about half of it.
   legs=shown*(1-(.45*fast+.6*(1-run)));
  }
  const stride=run*freedom,rest=(1-run)*freedom;
  root.position.set(x,y,-s-aside);root.rotation.y=-p.yaw;
  body.rotation.set(spin,twist,tilt-p.turn*.3*freedom-.025*stride*Math.cos(phase),'YZX');
  pelvis.rotation.set(.019*rest,-(.087+.064*sprint)*wave*stride+.083*rest,.06*stride*Math.cos(phase+.24)-.048*rest);
  toward(pelvis,mime,0,shown);
  pelvis.position.x=.024*rest+.013*stride*Math.cos(phase);
  chest.rotation.set(lean+.013*breath*rest+.021*stride*Math.cos(phase*2+.46),
   (.115+.071*sprint)*wave*stride-.104*rest-.14*p.turn*freedom,
   .044*wave*stride+.033*rest);
  // Landings and take-offs still fold the trunk over the recorded pose.
  let soften=0;
  if(shown){
   if(p.fall&&since<.42){soften=.6*ease(since/.06)*(1-ease((since-.12)/.3))*(A?1-ease(u/.16):1);read('land',.08+since*.8,other)}
   const fold=-(compression*1.6+.068*(p.push||0));
   if(soften)for(let i=4;i<8;i++)mime[i]=mix(mime[i],other[i]*Math.sign(other[4]*mime[4]+other[5]*mime[5]+other[6]*mime[6]+other[7]*mime[7]||1),soften*.35);
   low.set(mime[4],mime[5],mime[6],mime[7]).normalize().premultiply(bendQ.setFromAxisAngle(side,fold)).toArray(mime,4);
   toward(chest,mime,1,shown);
  }
  // After a heavy fall the whole body goes down, hands to the ground.
  const heavy=!A&&!p.down&&p.fall&&since<.5?ease((p.fall-9)/3)*ease(since/.07)*ease((.5-since)/.2):0;if(heavy)figure('land',since*2,past?-past.driving:1,brace);
   toward(pelvis,drawing,0,shows.hips);toward(chest,drawing,1,shows.top);
   if(heavy){toward(pelvis,brace,0,heavy);toward(chest,brace,1,heavy)}
  // Bend at mid-back: the hips carry the lower spine, the ribs turn above it.
   low.copy(pelvis.quaternion).slerp(chest.quaternion,.55);
   chest.position.set(0,.17,0).applyQuaternion(low).sub(shift.set(0,.17,0).applyQuaternion(chest.quaternion));
   // The roll already has its own contact path along the back.
   chest.position.multiplyScalar(1-bump(roll,0,.15,.75,1));chest.position.y+=.048;
  head.rotation.set(gaze-.012*breath*rest,-chest.rotation.y*.87-.18*p.turn+.065*settle*rest,-.68*chest.rotation.z+.11*p.turn);
  toward(head,mime,2,shown*.85);toward(head,drawing,2,shows.top);if(heavy)toward(head,brace,2,heavy);
  // A straight leg would snap at the landing: it bends a little just before, more so after a long fall.
  const give=(.75+.35*(A?type==='air':!!p.hard))*(A?Math.min(1,fallSpeed(A)/9)*ease((A.t-A.duration+.15)/.13):p.fall?Math.min(1,p.fall/9)*(1-ease(since/.18)):0);
  for(const l of limbs){
   const {side:k,arm,elbow,hand,thigh,shin,foot}=l,lead=k===dir;
   const q=travel+(k<0?.5:0),r=k*Math.sin(phase+.18);
   let hip=mix(cycle(walkHip,q),cycle(sprintHip,q),gait);
   let knee=mix(cycle(walkKnee,q),cycle(sprintKnee,q),gait);
   let ankle=cycle(sprintShoe,q)*(.39+.61*gait);
   const stance=l.stance=q-Math.round(q);
   const width=mix(.22,.083,gait);
   
   hip=mix(k>0?.03:.17,hip,run);knee=mix(k>0?-.11:-.27,knee,run);ankle*=run;
   let upper=mix(-.11-.08*k+.023*settle*k,-.106-.11*gait+(.42+.56*sprint)*r,run)-anticipate*.72-load*(p.fall?-.2:.49);
   let lower=mix(.32+.074*k,.42+.96*gait+(.12+.26*gait)*r,run);
   let spread=.117+.045*run+.06*Math.max(0,-r)*run+compression+.12*Math.abs(p.turn),legOut=.092-.06*run;
   {
    // Contralateral drive, delayed forearm recovery and an open chest at toe-off.
    const drive=k*Math.sin(phase+.31);
    upper+=run*sprint*(.125*drive-.076)+anticipate*(.36-.4*drive);
    lower+=run*sprint*(.18*k*Math.cos(phase-.48)-.095);
   }
   if(A){
    let h=0,n=0,b0=0,d=0,f=.24,o=.12,shoe=-.54;
    switch(type){
     case 'precision':
      h=1.53-.51*u;n=-1.85+.9*u;b0=1.45;d=.32;f=.25;o=.05;break;
     case 'climb':
      h=lead?.61+1.46*ease((u-.542)/.216):.16+1.35*pull;n=lead?-1.88-.43*pull:-.88-1.36*pull;
      b0=2.84-2.56*pull;d=.23+.75*Math.sin(PI*pull);f=.27;o=.24;break;
     case 'drop':
      h=mix(lead?1.05:.24,2.03,tuck);n=mix(-1.07,-2.46,tuck);b0=mix(.31,.63,tuck);d=2.24*tuck;f=mix(1.38,.2,tuck);break;
    }
    ({h,n,b0,d,f,o,shoe}=flightLimb(A,u,lead,tuck,{h,n,b0,d,f,o,shoe}));
    h=Math.min(h,PI+lean-.48);
    hip=mix(hip,h,w);knee=mix(knee,n,w);upper=mix(upper,b0,w);lower=mix(lower,d,w);spread=mix(spread,f,w);legOut=mix(legOut,o,w);ankle=mix(ankle,shoe,w);
   }
   l.flex=0;l.grip=0;
   thigh.rotation.set(hip,-k*.071*rest,k*legOut);shin.rotation.x=knee;foot.rotation.x=ankle-hip-knee;
   const J=k>0?3:9;
   if(legs){toward(thigh,mime,J,legs);toward(shin,mime,J+1,legs);toward(foot,mime,J+2,legs)}
   if(shows.legs){toward(thigh,drawing,J,shows.legs);toward(shin,drawing,J+1,shows.legs);toward(foot,drawing,J+2,shows.legs)}
   // Reaching for the ground does not straighten it again.
   l.most=.886*Math.cos(give/2);
   if(give>0){
    const b=give*ease(1-2*Math.atan2(Math.abs(shin.quaternion.x),Math.abs(shin.quaternion.w))/1.3);
    thigh.quaternion.multiply(bendQ.setFromAxisAngle(side,b*.52));shin.quaternion.multiply(bendQ.setFromAxisAngle(side,-b));foot.quaternion.premultiply(bendQ.setFromAxisAngle(side,b*.48));
   }
   if((!A||u<.1||u>.9))solveFoot(l,p,stance,gait,run,A?ease(1-Math.min(u,1-u)*12):1);
   
   if(type==='drop'&&k===A.recover.side&&u>.828){
    solveFoot(l,p,.012,1,1,bump(u,.828,.878,.941,.986),A.recover);
   }
   if(type==='climb'&&k===A.recover.side)solveFoot(l,p,.012,1,1,bump(tail(A,u),.64,.73,.87,.95),A.recover);
   arm.rotation.set(upper,k*(.06+.115*r)*stride,k*spread);elbow.rotation.set(lower,k*.19*stride,0);hand.rotation.set(-.12-.07*r*stride,0,0);
   if(shown){
    toward(arm,mime,J+3,shown);toward(elbow,mime,J+4,shown);toward(hand,mime,J+5,shown);
    if(soften){toward(arm,other,J+3,soften);toward(elbow,other,J+4,soften)}
    sample.set(0,-1,0).applyQuaternion(arm.quaternion);upper=mix(upper,Math.atan2(-sample.z,-sample.y),shown);
   }
   if(shows.top){
    toward(arm,drawing,J+3,shows.top);toward(elbow,drawing,J+4,shows.top);toward(hand,drawing,J+5,shows.top);
    sample.set(0,-1,0).applyQuaternion(arm.quaternion);upper=Math.atan2(-sample.z,-sample.y);
   }
   if(heavy){
    toward(arm,brace,J+3,heavy);toward(elbow,brace,J+4,heavy);toward(hand,brace,J+5,heavy);
    sample.set(0,-1,0).applyQuaternion(arm.quaternion);upper=Math.atan2(-sample.z,-sample.y);
   }
   // The shoulder rises and slides with the arm instead of staying nailed to the ribs.
   const reachUp=ease((upper-.7)/1.9),swing=Math.sin(Math.max(-1.2,Math.min(1.5,upper)))*(1-reachUp);
   l.shrug.set(-k*.03*reachUp,.05*reachUp+.012*Math.abs(swing),-.04*swing);
   arm.position.copy(l.socket);arm.position.add(l.shrug);
   
   // Hands come down onto the obstacle from above.
   const hold=A&&fig?palm(fig,when0,k===drive):grip;
   if(hold){
    const held=crosses(fig)||trip>=0,[along,lateral]=held?palmAt(fig,when0,k,drive):[handS-b.s,k*.255];if(held)handY=b.y+A.target.h;const low=firstHold(fig,when0);
    const o=A.target,far=b.s+along,tx=A.x+A.dx*far+lateral*A.ds,ts=A.s+A.ds*far-lateral*A.dx;
    if(low){l.on=[A.x+A.dx*(b.s-.1),b.y+A.target.hold+.3*(1-hold),ts];plant(l,...l.on,hold,true);l.grip=hold;continue}
    plant(l,Math.max(o.x-o.w*.5+.032,Math.min(o.x+o.w*.5-.032,tx)),handY+(.3*(1-hold)),Math.max(o.s-o.d*.5+.032,Math.min(o.s+o.d*.5-.032,ts)),hold,high(fig));l.grip=hold;l.on=[Math.max(o.x-o.w*.5+.032,Math.min(o.x+o.w*.5-.032,tx)),handY+(.3*(1-hold)),Math.max(o.s-o.d*.5+.032,Math.min(o.s+o.d*.5-.032,ts))];
   }
  }
  const ledge=(type==='climb'&&tail(A,u)>.5||A?.down&&u<.3);
  if((!A||u<.15||u>.87||ledge||type==='slide'||type==='drop'&&u>.44)){
   root.updateMatrixWorld(true);
   for(const l of limbs){
    let depth=0;
    for(const z of [-.192,.065]){
     const low=z<0?tip(l):support(l.foot,0,-.116,z);
     // A foot still over the platform rests on it, wherever the hips are.
     const ground=floorAt(sample.x,-sample.z,ledge?b.y+(type==='climb'?b.h:0):base,A?.1:.6);
     depth=Math.max(depth,ground+.003-low);
    }
    if(depth>0)clearFoot(l,depth);
   }
  }
  let orbit=0;
  {
   // Mistakes: arms that beat the air and a trunk thrown forward, then the fall itself and the way back up.
   const botch=A?.botch&&trip<0&&type!=='slide'&&type!=='climb'?ease((A.t-A.since)/.2):0,shaken=p.stagger?ease(p.stagger/.08)*(1-ease((p.stagger-.42)/.5)):0,// A gesture made only just in time still shows after the landing: the trunk goes too far, the arms bring it back.
    unsure=!A&&p.fall&&p.mark<0?.5*ease(since/.12)*(1-ease((since-.3)/.4)):0,wild=p.down?0:Math.max(botch,shaken,unsure);
   if(wild>0){
    const beat=t*13;
    chest.quaternion.premultiply(bendQ.setFromAxisAngle(side,-wild*(.5+.14*Math.sin(beat*.8))));head.quaternion.premultiply(bendQ.setFromAxisAngle(side,wild*.34));
    for(const l of limbs){l.arm.quaternion.slerp(flail.setFromEuler(flat.set(.55+1.35*Math.sin(beat+l.side*1.3),0,l.side*(.75+.3*Math.cos(beat)))),wild*.9);l.elbow.quaternion.slerp(flail.setFromEuler(flat.set(.55+.35*Math.cos(beat+l.side),0,0)),wild*.9)}
    y-=.1*shaken;root.position.y-=.1*shaken;
    if(botch&&A.botch>1){
     // The feet catch: the body tips over the obstacle, head first.
     const k=ease((A.t-A.since)/.3)*.85;to(body,-.8,k);for(const l of limbs){to(l.thigh,l.side>0?-.25:.25,k*.8,l.side*.07);to(l.shin,l.side>0?-.8:-1.2,k*.8)}
    }
   }
   if(A?.botch&&type==='slide'){const at=fallen({t:A.t-A.since,stop:9,end:99,back:true,k:ease((A.t-A.since)/.14)})-(y-base);y+=at;root.position.y+=at}
   if(p.down){const at=fallen(p.down,p.stride)-(y-base);y+=at;root.position.y+=at}
   // Weight of the trunk: it leans into an acceleration, tips forward at the landing and swings back past upright.
   const h=Math.max(0,Math.min(.05,t-sway.t));sway.t=t;
   if(!A&&p.fall&&since<sway.since)sway.v-=Math.min(9,p.fall)*.3;sway.since=A?9:since;
   for(let n=Math.ceil(h*240),i=0;i<n;i++){sway.v+=((A?0:-.42*(p.push||0))-sway.a)*150*h/n-sway.v*8.5*h/n;sway.a+=sway.v*h/n}
   const loose=(A?1-ease(u/.15):1)*Math.max(-.24,Math.min(.14,sway.a));
   if(Math.abs(loose)>1e-4){
    chest.quaternion.premultiply(bendQ.setFromAxisAngle(side,loose));head.quaternion.premultiply(bendQ.setFromAxisAngle(side,-loose*.7));
    for(const l of limbs)l.arm.quaternion.premultiply(bendQ.setFromAxisAngle(side,-loose*.8));
   }
   // The body drops and the arms stay behind: they rise to the sides, the trunk tips, the leg that lands stretches to the ground.
   // The spring throws them down again at the impact.
   {
    const v=A?.path&&!roll&&trip<0?(height(A,A.t+.01)-height(A,A.t))/.01:0,want=type==='air'||fig==='dive'?0:clamp((-v-.2)/3.6)*(type==='drop'?ease((.44-u)/.16):1),front=A&&(lands(fig??'')==='d'?-1:1)*A.driving;
    for(let n=Math.ceil(h*240),i=0;i<n;i++){drift.v+=((want-drift.k)*620-drift.v*36)*h/n;drift.k+=drift.v*h/n}
    const k=drift.k;
    if(Math.abs(k)>.004){
     chest.quaternion.premultiply(bendQ.setFromAxisAngle(side,-.17*k));head.quaternion.premultiply(bendQ.setFromAxisAngle(side,-.12*k));
     for(const l of limbs){
      if(k>0){const own=l.side!==front;l.arm.quaternion.slerp(flail.setFromEuler(flat.set(own?1.9:-1.15,0,l.side*.42)),.72*k*(1-l.grip));l.elbow.quaternion.slerp(flail.setFromEuler(flat.set(.3,0,0)),.55*k*(1-l.grip))}
      else l.arm.quaternion.premultiply(bendQ.setFromAxisAngle(side,.9*k));
      if(A&&k>0&&u>.5&&u<.95&&l.side===front)l.shin.quaternion.slerp(flail.identity(),.4*k*ease((.95-u)/.12));
     }
    }
   }
   // Folded in the air, the hands hold the shins.
   if(type==='air'&&A.tuck>.3){root.updateMatrixWorld(true);for(const l of limbs){const k=ease((A.tuck-.3)/.6);support(l.shin,l.side*.02,A.pike?-.3:-.17,-.06);plant(l,sample.x,sample.y-.051,-sample.z,k,true)}}
   // A load folds the trunk, drops the head and opens the elbows, each a moment after the other; in the air they come back.
   {
    const pull=Math.max(-14,Math.min(42,seen.a))*(p.down||roll?0:1)*(1-.5*Math.max(limbs[0].grip,limbs[1].grip));
    for(const m of heft){
     for(let n=Math.ceil(h*240),i=0;i<n;i++){m.v+=((-m.k*pull-m.x)*m.w*m.w-2*m.z*m.w*m.v)*h/n;m.x+=m.v*h/n}
     m.o.quaternion.premultiply(bendQ.setFromAxisAngle(side,m.x));
    }
   }
   if(type==='slide'||p.down||type==='drop'&&roll>0&&roll<.9){root.userData.base=base;root.updateMatrixWorld(true);for(const l of limbs){aboveGround(l.arm,l.elbow,.06);aboveGround(l.elbow,l.hand,.05)}}
   smoothly.join(t,x);
   if(thrown.includes(type)&&trip<0){
    const c=balance(),k=bump(u,0,.1,.9,1);
    root.position.x+=k*(ahead*A.dx-c.x);root.position.z-=k*(ahead*A.ds+c.z);root.position.y+=orbit=k*(above-c.y);y+=orbit;
   }
   const firm=A?1-ease(u/.15):p.since===undefined?1:ease(p.since/.14);
   if(firm>.01){
    // A foot still on its way must not cut through the floor.
    root.updateMatrixWorld(true);
    for(const l of limbs){const low=Math.min(tip(l),support(l.foot,0,-.116,.065)),depth=floorAt(sample.x,-sample.z,base,.1)+.003-low;if(depth>0&&depth<.3)clearFoot(l,depth*firm*Math.min(1,(.3-depth)*8))}
   }
  }
  // Contact floor for the heels, toes and hands when the trunk descends.
  if(!A||u<.1||u>.87||type==='slide'||type==='drop'&&u>(.44)||type!=='drop'&&u<.13){
   root.updateMatrixWorld(true);
   let minimum=y;
   for(const l of limbs){
    if(type==='slide'){minimum=Math.min(minimum,tip(l),support(l.foot,0,-.116,.065));continue}
    minimum=Math.min(minimum,over(tip(l),base),over(support(l.foot,0,-.116,.065),base),support(l.hand,0,-.104,0)-.022,support(l.elbow,0,0,0)-(.043));
   }
   if(type==='drop'&&u>.44||(p.down||A?.botch&&type==='slide')){
    // Roll the support point over the far shoulder, torso, then hips.
    minimum=Math.min(minimum,support(head,0,.144,-.015)-.12,
     support(chest,-.18,.407,.028)-.092,support(chest,.18,.407,.028)-.092,
     support(chest,0,.315,0)-.144,support(chest,0,.15,0)-.149,support(pelvis,0,0,.015)-.135);
     for(const l of limbs)minimum=Math.min(minimum,support(l.shin,0,0,0)-.077);
   }
   const lift=Math.max(0,base+.003-minimum);
   root.position.y+=lift;y+=lift;
  }
  {const d=smoothly.height(y,type==='drop'?u>.5&&roll<.5:p.hard&&!A&&p.since<.3);root.position.y+=d;y+=d;
   // Contact has the last word: the hips may go on sinking, the knees take it up, and the hands stay on what they lean on.
   root.updateMatrixWorld(true);
   if(d<0)for(const l of limbs){const low=Math.min(tip(l),support(l.foot,0,-.116,.065)),depth=floorAt(sample.x,-sample.z,base,.1)+.003-low;if(depth>0&&depth<.4)clearFoot(l,depth)}
   if(type==='drop'&&roll>0&&roll<.9)for(const l of limbs){aboveGround(l.arm,l.elbow,.03);aboveGround(l.elbow,l.hand,.03)}
   // A foot that has landed stays there until it leaves the ground; the shift this takes is given back in the air.
   const walks=!p.down&&(!A||(u<.06||u>.85)&&!['slide','climb','drop'].includes(type)),fade=Math.exp(-clamp(t-clock,0,.1)/.05);clock=t;
   // With the hips low, the foot that swings through has to be lifted higher, or it would drag along the ground.
   {const low=walks?compression+Math.max(0,sinking):0;if(low>.015)for(const l of limbs){const k=ease((Math.abs(l.stance)-.12)/.17);if(k>0)clearFoot(l,k*Math.min(.24,low))}}
   for(const l of limbs){
    const o=l.stand??={x:0,z:0,dx:0,dz:0,on:false},low=support(l.foot,0,-.116,-.12)-floorAt(sample.x,-sample.z,base,.1);let on=walks&&Math.abs(l.stance)<.2&&low<(o.on?.03:.012);
    if(on){if(!o.on){o.x=sample.x+o.dx;o.z=sample.z+o.dz}o.dx=o.x-sample.x;o.dz=o.z-sample.z;on=Math.hypot(o.dx,o.dz)<.25}
    if(!on){o.dx*=fade;o.dz*=fade}
    o.on=on;if(Math.abs(o.dx)+Math.abs(o.dz)>5e-4)clearFoot(l,0,o.dx,o.dz);
   }
   // A figure that succeeds goes over: a foot on its way rises along a slope up to the edge of the obstacle.
   if(A&&(trip>=0||crosses(type)&&!A.botch))for(const l of limbs)for(const z of [-.12,.065]){
    const low=support(l.foot,0,-.116,z),far=Math.abs((sample.x-A.x)*A.dx-(sample.z+A.s)*A.ds-A.b.s)-A.target.w/2,depth=A.b.y+A.target.h+.015-1.6*Math.max(0,far)-low;
    if(depth>0&&depth<.5)clearFoot(l,depth);
   }
   // A deck hangs in the air: nothing under its edge to push on.
   if(A&&fig&&!(type==='climb'&&(A.target.y||0)>A.b.y+.3))for(const l of limbs){
    const at=step(fig,when0,l.side===drive);if(!at?.[0])continue;
    const [k,along,up]=at,front=up<0&&type!=='climb'?-A.target.w/2:0,low=support(l.foot,0,-.116,-.12);
    // Only as far as the leg reaches.
    const goal=A.x+A.dx*(A.b.s+front+along),height=A.b.y+(up>.5?0:A.target.h)+up;l.thigh.getWorldPosition(reached);const near=k*ease((1.02-Math.hypot(goal-reached.x,height-reached.y))/.22);
    if(near>.001)clearFoot(l,near*(height-low),near*(goal-sample.x));
   }
   // Each step on a wall beside the run: the foot stays on one point of it while the body goes by.
   if(A?.feet)for(const [v,n] of A.feet)for(const l of limbs){
    if((n%2?-1:1)!==l.side)continue;const s=(u-v)*A.duration,k=ease((s+.13)/.06)*ease((.12-s)/.05);if(k<.01)continue;
    press(l,A.x+A.dx*(v*A.length+.02),A.b.y+.36+hop(A,v*A.duration),-A.s-face+.004,A.dx,-A.ds,k,.7*ease((s-.01)/.09));
   }
   for(const l of limbs){
    const k=heavy*palm('land',since*2,l.side>0);if(k<.02){l.brace=null;continue}
    // The palm stays where it meets the ground.
    if(!l.brace){support(l.hand,0,-.104,0);l.brace=[sample.x,base+.02,-sample.z]}plant(l,...l.brace,k,false);
   }
   for(const l of limbs)if(l.grip>0)plant(l,...l.on,l.grip,high(fig));
  }
  if(dress)dress(t,{run,tuck,air:A&&fig?bump(u,0,.2,.8,1):w,type,yaw:p.yaw});
  const below=floorAt(x,s,y-.45,0);
  shadow.position.set(x,below+.029,-s);shadow.visible=true;
  shadow.material.opacity=clamp(1.9-y+below)*(.4);
  {const h=t-seen.t,now=y-orbit;if(h>0){const v=h<.09?(now-seen.y)/h:0,a=h<.09?(v-seen.v)/h:0;seen.a+=(a-seen.a)*(1-Math.exp(-h/.022));seen.v=v}seen.y=now;seen.t=t}
  // The camera follows the arc, not the hips that turn around it.
  return y-orbit;
 }
}
