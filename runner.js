import {groundSolver,motion,flightLimb,spring,rise as leap} from './motion.js';
import {inside,city,line} from './arena.js';
import {joiner} from './raccord.js';
import {surface as floorAt} from './city.js';
import * as T from './three.module.min.js';
import {cel} from './cel.js';
import {makeBody} from './body.js';
import {blank,blend,read,toward,when} from './mime.js';
const PI=Math.PI,clamp=x=>Math.max(0,Math.min(x,1)),mix=(a,b,t)=>a+(b-a)*t,ease=x=>clamp(x)**2*(3-2*clamp(x));
// The computed roll meets the ground; from the back up to the feet, the recorded one takes over at the same tilt.
const ROLL=[[.5,15],[.65,17.6],[.8,21.5],[.92,25],[1,27]];
export function athlete(scene,gpu){
 const group=(parent,x=0,y=0,z=0)=>{const a=new T.Group();a.position.set(x,y,z);parent.add(a);return a};
 const cloth=0x20243a,dark=0x16192e,black=0x0d1022,white=0xffebcc,skin=0x854639,hair=0x161223,accent=0xff5124;
 const mat=new Map();
 const tones=new T.DataTexture(new Uint8Array([0,5,45,103,170,235,255]),7,1,T.RedFormat);
 tones.needsUpdate=true;
 function toon(c,options){
  if(!mat.has(c)){
   const m=new T.MeshToonMaterial({gradientMap:tones,...options});
   m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 toEye=normalize(vViewPosition);
     float edge=pow(1.0-clamp(dot(normal,toEye),0.,1.),3.);
     vec3 warmLight=normalize(mat3(viewMatrix)*vec3(.63,.53,-.96));
     float rim=smoothstep(.04,.77,dot(normal,warmLight));
     outgoingLight+=vec3(.006,.005,.012)+edge*(vec3(.015,.016,.034)+vec3(1.,.345,.115)*rim*.83);
     #include <opaque_fragment>`);
   };
   mat.set(c,m);
  }
  return mat.get(c);
 }
 // These pieces serve the software renderer only: see body.js for the skinned body.
 function shape(o,geo,x,y,z,c){
  if(gpu)return o;
  let obj=new T.Mesh(geo,toon(c,{color:c}));obj.position.set(x,y,z);o.add(obj);obj.castShadow=true;
  return obj;
 }
 function oval(o,x,y,z,w,h,d,c){
  let a=shape(o,gpu||new T.SphereGeometry(1,14,10),x,y,z,c);if(gpu)return new T.Object3D();a.scale.set(w/2,h/2,d/2);return a;
 }
 function block(o,x,y,z,w,h,d,c){return gpu?new T.Object3D():shape(o,new T.BoxGeometry(w,h,d),x,y,z,c)}
 function taper(o,x,y,z,top,bottom,h,depth,c){
  if(gpu)return;let a=shape(o,new T.CylinderGeometry(top/2,bottom/2,h,16),x,y,z,c);a.scale.z=depth;return a;
 }
 const root=group(scene),body=group(root),pelvis=group(body),chest=group(body,0,.048),head=group(chest,0,.562,-.029);
 // Each loop defines an anatomical cross section. Rings near the joint follow
 // an intermediate rotation so the elbow and knee stay connected in flexion.
 const updates=[];
 function surface(parent,loops,color,joint=null,pivot=0){
  if(gpu)return new T.Object3D();
  const seg=16,points=loops.length*seg;
  const g=new T.BufferGeometry(),a=new T.BufferAttribute(new Float32Array(points*3),3),ids=[];
  g.setAttribute('position',a);
  for(let j=0;j<loops.length-1;j++)for(let i=0;i<seg;i++){
   let l=j*seg+i,r=j*seg+(i+1)%seg;
   ids.push(l,r,l+seg,r,r+seg,l+seg);
  }
  g.setIndex(ids);
  const pts=loops.map(([y,w,d,z=0,x=0])=>Array.from({length:seg},(_,i)=>new T.Vector3(x+w*Math.cos(i*PI*2/seg),pivot-y,z+d*Math.sin(i*PI*2/seg))));
  const q=new T.Quaternion(),tmp=new T.Vector3();
  function rebuild(){
   let n=0;
   for(let j=0;j<loops.length;j++){
    const weight=loops[j][5]??(loops[j][0]>pivot?1:0);
    if(joint)q.identity().slerp(joint.quaternion,weight);
    for(const pt of pts[j]){
     tmp.copy(pt);if(joint)tmp.applyQuaternion(q);
     a.setXYZ(n++,tmp.x,tmp.y-pivot,tmp.z);
    }
   }
   a.needsUpdate=true;g.computeVertexNormals();
  }
  rebuild();if(joint){updates.push(rebuild);g.boundingSphere=new T.Sphere(new T.Vector3(0,-pivot,0),pivot+.6)}
  return shape(parent,g,0,0,0,color);
 }
 // Continuous fitted shirt, loose hem and curved shoulder line.
 oval(pelvis,0,-.013,.018,.339,.244,.269,dark);
 surface(chest,[[-.527,.065,.074,-.021],[-.50,.105,.093,-.012],[-.473,.163,.112,-.008],[-.445,.219,.119],[-.409,.242,.132],[-.353,.229,.147,-.008],[-.28,.197,.133,.003],[-.213,.167,.119,.012],[-.147,.156,.114,.017],[-.094,.157,.121,.015],[-.061,.168,.13,.012],[-.038,.163,.122,.012],[.002,.175,.131,.009],[.042,.18,.132,.007],[.055,.15,.113]],cloth);
 taper(chest,0,.521,-.026,.146,.175,.147,1.05,skin);
 taper(chest,0,.492,-.018,.183,.239,.04,.99,black);
 for(let i of [-1,1]){
  oval(chest,i*.166,.297,.036,.034,.237,.104,dark).rotation.z=i*-.32;
  for(let j=0;j<2;j++){
   let stripe=block(chest,i*.043,.32+j*.039,.139-.004*j,.094,.016,.01,j?white:accent);
   stripe.rotation.z=-i*.44;stripe.rotation.y=i*.22;
  }
 }
 // Forehead, jaw, cheekbones and nape share one contour.
 surface(head,[[-.208,.037,.058,-.009],[-.184,.086,.091],[-.139,.104,.116],[-.086,.103,.119,-.007],[-.045,.098,.105,-.017],[-.004,.088,.088,-.03],[.033,.065,.074,-.049],[.052,.032,.04,-.076],[.056,.002,.003,-.077]],skin);
 oval(head,0,.107,.029,.223,.223,.216,hair);
 oval(head,0,.175,-.006,.232,.176,.262,hair).rotation.x=.12;
 for(let k of [-1,1]){
  oval(head,.102*k,.067,-.007,.03,.056,.035,skin);
  oval(head,.044*k,.09,-.118,.023,.009,.009,black);
  oval(head,.044*k,.105,-.118,.046,.009,.009,hair).rotation.z=k*.12;
  oval(head,.094*k,.122,.005,.031,.083,.101,hair);
 }
 for(let i=0;i<8;i++){
  const u=(i-3.5)/3.5;
  oval(head,.086*u,.219-.034*u*u,-.039,.061,.084,.183,hair).rotation.set(.23-.08*Math.cos(i*2),-.27,-.28);
 }
 oval(head,0,.061,-.127,.026,.046,.029,skin);
 oval(head,0,.018,-.115,.046,.006,.008,0x522c2c);
 const limbs=[];
 for(let side of [-1,1]){
  const thigh=group(pelvis,side*.091,0),shin=group(thigh,0,-.449),foot=group(shin,0,-.439);
  surface(thigh,[[-.067,.035,.051,.018],[-.033,.081,.109,.017],[.038,.09,.121,.012],[.119,.096,.117,-.004],[.19,.093,.109,-.012],[.27,.085,.091,-.012],[.323,.076,.083,0],[.365,.068,.075,.002,0,.03],[.415,.065,.069,-.001,0,.25],[.449,.067,.072,-.006,0,.5],[.49,.062,.063,.003,0,.76],[.546,.067,.079,.014],[.603,.067,.082,.021],[.662,.06,.073,.02],[.75,.049,.054,.009],[.786,.045,.049,.005],[.809,.05,.052,.005],[.835,.042,.043],[.866,.035,.036]],dark,shin,.449);
  taper(shin,0,-.377,0,.099,.085,.041,1.09,black);
  taper(shin,0,-.417,0,.081,.082,.053,1,cloth);
  const shoe=surface(foot,[[-.092,.027,.039,.037],[-.081,.054,.062,.034],[-.047,.062,.073,.029],[.03,.059,.068,.03],[.104,.068,.044,.048],[.173,.066,.029,.064],[.212,.049,.021,.065],[.229,.009,.008,.066]],black);
  shoe.rotation.x=PI/2;
  oval(foot,0,-.091,-.063,.139,.058,.311,white);
  oval(foot,0,-.109,-.068,.135,.029,.305,0x3e3341);
  oval(foot,0,-.049,.081,.093,.029,.028,accent);
  oval(foot,side*.061,-.049,-.034,.009,.022,.132,white).rotation.x=-.24;
  const arm=group(chest,side*.219,.415),elbow=group(arm,0,-.313),hand=group(elbow,0,-.303);
  surface(arm,[[-.065,.024,.038],[-.048,.058,.064],[.01,.076,.087],[.084,.07,.08],[.156,.062,.071],[.205,.061,.068],[.259,.05,.056,.006,0,.07],[.313,.046,.05,.014,0,.5],[.35,.052,.053,.008,0,.87],[.397,.054,.061],[.446,.049,.055,-.002],[.523,.039,.045],[.58,.034,.038],[.62,.032,.032]],skin,elbow,.313);
  surface(arm,[[-.068,.002,.005],[-.059,.052,.053],[-.025,.075,.077],[.017,.082,.092],[.107,.077,.089],[.151,.074,.084],[.167,.078,.084],[.184,.076,.082],[.185,.06,.072]],cloth);
  if(side<0){
   taper(arm,0,-.14,0,.156,.157,.055,1.11,accent);
   taper(arm,0,-.102,0,.159,.158,.009,1.13,white);
  }
  taper(elbow,0,-.266,0,.081,.074,.049,1.07,black);
  oval(hand,0,-.045,0,.079,.146,.094,skin);
  oval(hand,-side*.032,-.037,-.031,.034,.079,.047,skin).rotation.x=.38;
  limbs.push({side,thigh,shin,foot,arm,elbow,hand,socket:arm.position.clone(),shrug:new T.Vector3(),flex:0,grip:0});
 }
 const dress=gpu&&makeBody(scene,{root,body,pelvis,chest,head,limbs},cel({vertexColors:true},{rim:true}),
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
  const d=Math.min(.646,Math.max(.09,aim.length())),len=.313,reach=.336;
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
 const over=(y,base)=>city?y+base-floorAt(sample.x,-sample.z,base,.6):y;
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
 const bump=(u,a,b,c,d)=>ease((u-a)/(b-a))*ease((d-u)/(d-c));
 const cycle=(keys,t)=>{
  const n=keys.length,f=(t%1+1)%1*n,i=f|0,k=f-i;
  const a=keys[(i+n-1)%n],b=keys[i],c=keys[(i+1)%n],d=keys[(i+2)%n];
  return b+.5*k*(c-a+k*(2*a-5*b+4*c-d+k*(3*(b-c)+d-a)));
 };
 // Distance-synchronised foot cycle. Heel-off and the recovery swing are
 // separate phases, with a shorter contact window as cadence increases.
 const thighKeys=[.42,-.19,-.38,-.22,.13,.61,1.08,1.36,1.46,1.33,1.09,.84];
 const kneeKeys=[-.82,-.56,-.56,-1.16,-1.85,-2.16,-2.14,-1.91,-1.69,-1.32,-.85,-.68];
 const shoeKeys=[0,-.25,-1.03,-1.37,-1.44,-1.13,-.76,-.55,-.34,-.16,.025,.113];
 const walkHip=[.19,-.035,-.21,-.31,-.27,.028,.37,.62,.73,.695,.545,.356];
 const walkKnee=[-.38,-.35,-.32,-.3,-.47,-.81,-1.04,-.96,-.73,-.51,-.26,-.21];
 const {plantFoot:solveFoot,clearFoot,wallFoot}=groundSolver(pelvis);
 const sprintHip=[.445,.164,-.386,-.51,-.24,.26,.88,1.31,1.54,1.48,1.22,.91];
 const sprintKnee=[-.9,-1.13,-1.01,-1.23,-1.96,-2.36,-2.29,-2.02,-1.72,-1.26,-.77,-.77];
 const sprintShoe=[0,-.76,-1.19,-1.42,-1.44,-1.26,-.81,-.55,-.31,-.18,.05,.11];
 const sway={a:0,v:0,t:0,since:9},flail=new T.Quaternion();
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
 const smoothly=line&&gpu&&joiner([body,pelvis,chest,head,...limbs.flatMap(l=>[l.thigh,l.shin,l.foot,l.arm,l.elbow,l.hand])]);
 return function pose(p,t){
  const modern=p.modern;
  const {s,x,v,phase,action:A}=p,base=p.floor,u=A?clamp(A.t/A.duration):0,type=A?.type;
  const b=A?.b,dir=A?.side??1,vel=A?mix(A.entry,A.exit,u):v;
  const run=ease(vel/1.82),sprint=ease((vel-1.42)/5.7),gait=ease((vel-1.1)/3.45);
  const wave=Math.sin(phase-.11),travel=phase/(2*PI);
  const land=1-p.land,since=p.fall?p.since:0;
  // With a known fall speed, the legs give way at that speed, then recover.
  const load=p.fall?2.008*Math.exp(-9*since)*Math.sin(17*since):land<.26?ease(land/.26):1-ease((land-.26)/.74);
  const anticipate=A?A.prep*(1-ease(u/.19)):p.prepare;
  const compression=anticipate*(modern?.106:.089)+load*(p.fall?p.fall/34.14:modern?(.085+.08*sprint)*(p.impact??1):.049+.062*sprint);
  const breath=Math.sin(t*2.7+.35),settle=Math.sin(t*.89);
  const runningHeight=mix(.979-.011*Math.cos(2*phase),modern?.96-.049*Math.cos(2*phase-.08):.949-.036*Math.cos(2*phase-.23),gait);
  let y=base+mix(.983+.003*breath,runningHeight,run)-compression-(p.crouch||0)-(p.sink||0);
  const lean0=-.096-.057*run-.157*sprint-compression*1.94-.068*(p.push||0);
  let lean=lean0,spin=0,tilt=0,twist=0,gaze=-lean*.70+.036,w=0,grip=0,handY=0,handS=0;
  let tuck=0,roll=0,pull=0,arc=0;
  if(A){
   arc=modern?spring(u):4*u*(1-u);w=bump(u,0,.22,.71,1);
   const rise=b.y+.907;
   y+=b.y-base;
   const neutral=y;
   switch(type){
    case 'dash':case 'step':case 'split':case 'reverse':{
     tuck=bump(u,.1,.36,.63,.89);
     const dash=type==='dash',step=type==='step',rev=type==='reverse';
     y=mix(y,rise,w)+leap(A)*arc;
     if(dash)y+=.18*bump(u,.07,.22,.26,.45);
     if(type==='split')y+=.24*(modern?bump(u,0,.25,.28,.52):bump(u,.01,.14,.19,.38));
     lean=mix(lean,dash?.48:step?-.49:-.67,w);
     if(rev)twist=dir*PI*2*ease((u-.05)/.88);
     else twist=(step?-.56:dash?.11:.18)*tuck*dir;
     tilt=step?.38*dir*tuck:0;
     handY=b.y+A.target.h;handS=b.s;grip=dash?bump(u,.32,.49,.59,.78):rev?0:bump(u,.17,.35,.47,.68);
     break;
    }
    case 'kong':
     tuck=bump(u,.11,.375,.58,.88);
     y=mix(y,rise,w)+.782*arc;lean=mix(lean,-1.32+.54*ease((u-.39)/.35),w);
     gaze+=.49*w;grip=bump(u,.15,.265,.415,.56);handY=b.y+.98;handS=b.s-.14;
     break;
    case 'speed':case 'lazy':case 'rail':
     tuck=bump(u,.16,.42,.55,.88);
     y=mix(y,rise,w)+.921*arc;tilt=dir*(type==='speed'?.78:type==='lazy'?.45:1.04)*tuck;twist=-dir*(type==='lazy'?1.1:.34)*w;
     lean=mix(lean,-.65,w);grip=bump(u,.20,.35,.47,.6);handY=b.y+1.14;handS=b.s;
     break;
    case 'precision':case 'jump':case 'leap':
     y=mix(y,rise,w)+leap(A)*arc;
     lean=mix(lean,-.13-.27*ease((u-.56)/.38),w);twist=.26*dir*w;break;
    case 'twist':case 'sideflip':case 'flip':
     tuck=bump(u,.08,.32,.61,.89);spin=-2*PI*ease((u-.045)/.88);
     y=mix(y,rise,w)+leap(A)*arc;lean-=.52*tuck;gaze-=.5*tuck;tilt=.15*arc*dir;
     if(type==='sideflip'){tilt=spin*dir;spin=0;twist=dir*.41*tuck}
     if(type==='twist')twist=dir*PI*2*ease((u-.12)/.77);
     break;
    case 'wheel':handY=b.y+A.target.h;handS=b.s;break;
    case 'climb':
     pull=ease((u-.32)/.39);
     y=mix(y,rise,w)+b.h*(.356*ease(u/.32)+.64*ease((u-.255)/.53)+.004*ease(u));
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
     w=bump(u,0,.245,.74,1);
     y=mix(y,b.y+(modern?.18:.26),modern?bump(u,.01,.305,.684,.97):bump(u,.10,.305,.684,.90));lean=mix(lean,.98,w);tilt=-.25*w*dir;gaze-=.73*w;break;
   }
   if(modern)({y,lean,gaze,tilt,twist,spin,grip,tuck,w,handS,roll}=motion(A,u,neutral,{y,lean,gaze,tilt,twist,spin,grip,tuck,w,roll,handS}));
  }

  const freedom=(1-w);
  let shown=0,act=0,legs=0;
  if(modern){
   // Idle, walk, jog and sprint share the phase of the feet; slide and roll take over during their move.
   const at=phase/(2*PI);
   read('walk',at,mime);
   const jog=ease((vel-1.3)/2.4),fast=ease((vel-4)/2.8);
   if(jog>0){read('jog',at,other);blend(mime,other,jog)}
   if(fast>0){read('sprint',at,other);blend(mime,other,fast)}
   if(run<1){read('idle',t/2.5,other);blend(mime,other,1-run)}
   shown=freedom;
   if(type==='slide'){
    // The hips keep their computed, even path; the recorded pose is the one found at that height.
    act=bump(u,0,.14,.88,1);const h=y-b.y;
    if(u<.5)read('down',mix(when('down',h,0,5),1,ease((u-.24)/.24)),other);else read('up',mix(.0,when('up',h,5,13),ease((u-.6)/.14)),other);
   }else if(type==='drop'){
    act=bump(u,.77,.85,.89,1);let i=0;while(i<3&&ROLL[i+1][0]<roll)i++;const [f,m]=ROLL[i],[g,n]=ROLL[i+1];
    read('roll',mix(m,n,clamp((roll-f)/(g-f)))/39,other);
   }
   if(act){shown=Math.max(freedom,act);blend(mime,other,act/shown)}
   // At full speed the computed stride drives the knees higher: keep about half of it.
   legs=shown*(1-(.45*fast+.6*(1-run))*(1-act));
  }
  const stride=run*freedom,rest=(1-run)*freedom;
  root.position.set(x,y,-s);root.rotation.y=-p.yaw;
  body.rotation.set(spin,twist,tilt-p.turn*.3*freedom-.025*stride*Math.cos(phase),'YZX');
  pelvis.rotation.set(.019*rest,-(.087+.064*sprint)*wave*stride+.083*rest,.06*stride*Math.cos(phase+.24)-.048*rest);
  if(act){level.setFromEuler(flat.set(0,0,-p.turn*.3*freedom));body.quaternion.slerp(level,act)}
  toward(pelvis,mime,0,shown);
  pelvis.position.x=.024*rest+.013*stride*Math.cos(phase);
  chest.rotation.set(lean+.013*breath*rest+.021*stride*Math.cos(phase*2+.46),
   (.115+.071*sprint)*wave*stride-.104*rest-.14*p.turn*freedom,
   .044*wave*stride+.033*rest);
  // Landings and take-offs still fold the trunk over the recorded pose.
  let soften=0;
  if(shown){
   if(p.fall&&since<.42){soften=.6*ease(since/.06)*(1-ease((since-.12)/.3))*(A?1-ease(u/.16):1);read('land',.08+since*.8,other)}
   const fold=-(compression*1.6+.068*(p.push||0))*(1-act);
   if(soften)for(let i=4;i<8;i++)mime[i]=mix(mime[i],other[i]*Math.sign(other[4]*mime[4]+other[5]*mime[5]+other[6]*mime[6]+other[7]*mime[7]||1),soften*.35);
   low.set(mime[4],mime[5],mime[6],mime[7]).normalize().premultiply(bendQ.setFromAxisAngle(side,fold)).toArray(mime,4);
   toward(chest,mime,1,shown);
  }
  if(modern){
   // Bend at mid-back: the hips carry the lower spine, the ribs turn above it.
   low.copy(pelvis.quaternion).slerp(chest.quaternion,.55);
   chest.position.set(0,.17,0).applyQuaternion(low).sub(shift.set(0,.17,0).applyQuaternion(chest.quaternion));
   // The roll already has its own contact path along the back.
   chest.position.multiplyScalar(1-bump(roll,0,.15,.75,1));chest.position.y+=.048;
  }else chest.position.set(0,.048,0);
  head.rotation.set(gaze-.012*breath*rest,-chest.rotation.y*.87-.18*p.turn+.065*settle*rest,-.68*chest.rotation.z+.11*p.turn);
  toward(head,mime,2,shown*.85);
  for(const l of limbs){
   const {side:k,arm,elbow,hand,thigh,shin,foot}=l,lead=k===dir;
   const q=travel+(k<0?.5:0),r=k*Math.sin(phase+.18);
   let hip=mix(cycle(walkHip,q),cycle(modern?sprintHip:thighKeys,q),gait);
   let knee=mix(cycle(walkKnee,q),cycle(modern?sprintKnee:kneeKeys,q),gait);
   let ankle=cycle(modern?sprintShoe:shoeKeys,q)*(.39+.61*gait);
   const stance=q-Math.round(q);
   const width=mix(.22,.083,gait),lock=1-ease((Math.abs(stance)-width)/.065);
   if(lock>0&&!modern){
    const len=p.stride||1.48;
    const dx=stance*len-.091*k*Math.sin(pelvis.rotation.y);
    const dy=runningHeight-compression-.119+k*.091*Math.sin(pelvis.rotation.z);
    const bend=Math.acos(Math.min(1,Math.hypot(dx,dy)/.888));
    hip=mix(hip,bend-Math.atan2(dx,dy),lock);
    knee=mix(knee,-2*bend,lock);ankle=mix(ankle,0,lock);
   }
   hip=mix(modern?k>0?.03:.17:k>0?.063:.39,hip,run);knee=mix(modern?k>0?-.11:-.27:k>0?-.275:-.46,knee,run);ankle*=run;
   let upper=mix(-.11-.08*k+.023*settle*k,-.106-.11*gait+(.42+.56*sprint)*r,run)-anticipate*.72-load*(p.fall?-.2:.49);
   let lower=mix(.32+.074*k,.42+.96*gait+(.12+.26*gait)*r,run);
   let spread=.117+.045*run+.06*Math.max(0,-r)*run+compression+.12*Math.abs(p.turn),legOut=.092-.06*run;
   if(modern){
    // Contralateral drive, delayed forearm recovery and an open chest at toe-off.
    const drive=k*Math.sin(phase+.31);
    upper+=run*sprint*(.125*drive-.076)+anticipate*(.36-.4*drive);
    lower+=run*sprint*(.18*k*Math.cos(phase-.48)-.095);
   }
   if(A){
    let h=0,n=0,b0=0,d=0,f=.24,o=.12,shoe=-.54;
    switch(type){
     case 'dash':
      h=mix(.76,lead?1.77:1.53,tuck);n=mix(-1.06,lead?-.34:-.54,tuck);b0=-.87;d=.32;f=.31;shoe=.88;break;
     case 'split':
      h=1.07;n=-.4;b0=.65;d=.24;f=.3;o=1.13*tuck;break;
     case 'step':
      h=lead?1.72:1.51;n=lead?-1.24:-1.71;b0=lead?.72:.49;d=.54;f=lead?1.12:.45;o=.29;break;
     case 'reverse':
      h=lead?1.92:1.61;n=lead?-1.61:-2.06;b0=.57;d=.71;f=lead?.57:1.25;o=.26;break;
     case 'kong':
      h=mix(lead?.42:-.25,2.14,tuck);n=mix(lead?-.6:-1.04,-2.47,tuck);
      b0=1.81-2.85*ease((u-.32)/.42);d=.35;f=.32;o=.15;break;
     case 'speed':
      h=lead?1.67:1.21;n=lead?-1.68:-1.85;b0=lead?-1.15:.53;d=.37;f=lead?1.18:.45;o=.34;break;
     case 'lazy':
      h=lead?1.77:1.56;n=lead?-.66:-1.58;b0=lead?1.08:.56;d=.4;f=.91;o=.36;break;
     case 'rail':
      h=lead?1.83:1.55;n=lead?-1.27:-2.1;b0=lead?1.25:.32;d=.48;f=lead?1.82:.75;o=.32;break;
     case 'precision':
      h=1.53-.51*u;n=-1.85+.9*u;b0=1.45;d=.32;f=.25;o=.05;break;
     case 'jump':
      h=lead?1.49-.55*u:-.43+u*.88;n=lead?-1.43+.75*u:-1.12;
      b0=lead?-.85:1.67-1.42*u;d=.65;f=.53+.72*ease(u);o=.12;break;
     case 'twist':case 'sideflip':case 'flip':
      h=.52+1.57*tuck;n=-.91-1.56*tuck;b0=2.58-1.38*tuck-2.07*ease((u-.58)/.24);d=.45+.67*tuck;f=.26+.85*ease((u-.62)/.28);break;
     case 'climb':
      h=lead?.61+1.46*ease((u-.542)/.216):.16+1.35*pull;n=lead?-1.88-.43*pull:-.88-1.36*pull;
      b0=2.84-2.56*pull;d=.23+.75*Math.sin(PI*pull);f=.27;o=.24;break;
     case 'drop':
      h=mix(lead?1.05:.24,2.03,tuck);n=mix(-1.07,-2.46,tuck);b0=mix(.31,.63,tuck);d=2.24*tuck;f=mix(1.38,.2,tuck);break;
     case 'slide':
      h=lead?1.64:2.17;n=lead?-.22:-1.63;b0=-2.14;d=.36;f=.41;o=.14;shoe=.82;break;
    }
    if(modern)({h,n,b0,d,f,o,shoe}=flightLimb(A,u,lead,tuck,{h,n,b0,d,f,o,shoe}));
    if(modern)h=Math.min(h,PI+lean-.48);
    hip=mix(hip,h,w);knee=mix(knee,n,w);upper=mix(upper,b0,w);lower=mix(lower,d,w);spread=mix(spread,f,w);legOut=mix(legOut,o,w);ankle=mix(ankle,shoe,w);
   }
   l.flex=0;l.grip=0;
   thigh.rotation.set(hip,-k*.071*rest,k*legOut);shin.rotation.x=knee;foot.rotation.x=ankle-hip-knee;
   const J=k>0?3:9;
   if(legs){toward(thigh,mime,J,legs);toward(shin,mime,J+1,legs);toward(foot,mime,J+2,legs)}
   if(modern&&(!A||u<.1||u>.9))solveFoot(l,p,stance,gait,run,A?ease(1-Math.min(u,1-u)*12):1);
   if(type==='tictac'&&lead){
    const W=A.wall,at=W.step,n=-W.n;
    wallFoot(l,W.onX?W.face:at,b.y+.92,W.onX?at:W.face,W.onX?n:0,W.onX?0:n,A,bump(u,.14,.3,.44,.55));
   }
   if(modern&&type==='drop'&&k===A.recover.side&&u>.828){
    solveFoot(l,p,.012,1,1,bump(u,.828,.878,.941,.986),A.recover);
   }
   if(modern&&type==='climb'&&k===A.recover.side)solveFoot(l,p,.012,1,1,bump(u,.64,.73,.87,.95),A.recover);
   arm.rotation.set(upper,k*(.06+.115*r)*stride,k*spread);elbow.rotation.set(lower,k*.19*stride,0);hand.rotation.set(-.12-.07*r*stride,0,0);
   if(shown){
    toward(arm,mime,J+3,shown);toward(elbow,mime,J+4,shown);toward(hand,mime,J+5,shown);
    if(soften){toward(arm,other,J+3,soften);toward(elbow,other,J+4,soften)}
    sample.set(0,-1,0).applyQuaternion(arm.quaternion);upper=mix(upper,Math.atan2(-sample.z,-sample.y),shown);
   }
   // The shoulder rises and slides with the arm instead of staying nailed to the ribs.
   const reachUp=ease((upper-.7)/1.9),swing=Math.sin(Math.max(-1.2,Math.min(1.5,upper)))*(1-reachUp);
   l.shrug.set(-k*.03*reachUp,.05*reachUp+.012*Math.abs(swing),-.04*swing);
   arm.position.copy(l.socket);if(modern)arm.position.add(l.shrug);else l.shrug.set(0,0,0);
   // In a wheel the hands land one after the other, along the way.
   if(type==='wheel')grip=bump(u+k*dir*.045,.2,.34,.4,.56);
   // Hands come down onto the obstacle from above.
   if(grip&&(!['rail','speed','lazy','step'].includes(type)||!lead)){
    const lateral=type==='wheel'?0:['rail','speed','lazy'].includes(type)?.45:.255;
    if(type==='wheel')handS=b.s-k*dir*.2;
    const o=A.target,tx=A.x+A.dx*handS+k*lateral*A.ds,ts=A.s+A.ds*handS-k*lateral*A.dx;
    plant(l,Math.max(o.x-o.w*.5+.032,Math.min(o.x+o.w*.5-.032,tx)),handY+(modern?.3*(1-grip):0),Math.max(o.s-o.d*.5+.032,Math.min(o.s+o.d*.5-.032,ts)),grip,type==='wheel');l.grip=grip;
   }
  }
  const ledge=modern&&(type==='climb'&&u>.5||A?.down&&u<.3);
  if(modern&&(!A||u<.15||u>.87||ledge||type==='slide'||type==='drop'&&u>.44)){
   root.updateMatrixWorld(true);
   for(const l of limbs){
    let depth=0;
    for(const z of [-.192,.065]){
     const low=z<0?tip(l):support(l.foot,0,-.116,z);
     // A foot still over the platform rests on it, wherever the hips are.
     const ground=city?floorAt(sample.x,-sample.z,ledge?b.y+(type==='climb'?b.h:0):base,A?.1:.6):ledge?inside(sample.x,-sample.z,A.target,A.down?.12:0)?type==='climb'?b.y+b.h:b.y:0:base;
     depth=Math.max(depth,ground+.003-low);
    }
    if(depth>0)clearFoot(l,depth);
   }
  }
  if(smoothly){
   // Mistakes: arms that beat the air and a trunk thrown forward, then the fall itself and the way back up.
   const botch=A?.botch&&type!=='slide'&&type!=='climb'?ease((A.t-A.since)/.2):0,shaken=p.stagger?ease(p.stagger/.08)*(1-ease((p.stagger-.42)/.5)):0,wild=p.down?0:Math.max(botch,shaken);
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
   if(type==='slide'||p.down){root.userData.base=base;root.updateMatrixWorld(true);for(const l of limbs){aboveGround(l.arm,l.elbow,.06);aboveGround(l.elbow,l.hand,.05)}}
   smoothly.join(t,x);
   const firm=A?1-ease(u/.15):p.since===undefined?1:ease(p.since/.14);
   if(firm>.01){
    // A foot still on its way must not cut through the floor.
    root.updateMatrixWorld(true);
    for(const l of limbs){const low=Math.min(tip(l),support(l.foot,0,-.116,.065)),depth=floorAt(sample.x,-sample.z,base,.1)+.003-low;if(depth>0&&depth<.3)clearFoot(l,depth*firm*Math.min(1,(.3-depth)*8))}
   }
  }
  for(const rebuild of updates)rebuild();
  // Contact floor for the heels, toes and hands when the trunk descends.
  if(!A||modern&&u<.1||u>.87||type==='slide'||type==='drop'&&u>(modern?.44:.56)||type!=='drop'&&u<.13){
   root.updateMatrixWorld(true);
   let minimum=y;
   if(modern&&type==='slide'&&!smoothly){
    root.userData.base=base;
    // The arm that reaches the ground gives way; it does not lift the body.
    for(const l of limbs){aboveGround(l.arm,l.elbow,.06);aboveGround(l.elbow,l.hand,.05)}
    root.updateMatrixWorld(true);
   }
   for(const l of limbs){
    if(modern&&type==='slide'){minimum=Math.min(minimum,tip(l),support(l.foot,0,-.116,.065));continue}
    minimum=Math.min(minimum,over(tip(l),base),over(support(l.foot,0,-.116,.065),base),support(l.hand,0,-.104,0)-.022,support(l.elbow,0,0,0)-(modern?.043:.065));
   }
   if(modern&&type==='drop'&&u>.44||(p.down||A?.botch&&type==='slide')&&smoothly){
    // Roll the support point over the far shoulder, torso, then hips.
    minimum=Math.min(minimum,support(head,0,.144,-.015)-.12,
     support(chest,-.18,.407,.028)-.092,support(chest,.18,.407,.028)-.092,
     support(chest,0,.315,0)-.144,support(chest,0,.15,0)-.149,support(pelvis,0,0,.015)-.135);
     for(const l of limbs)minimum=Math.min(minimum,support(l.shin,0,0,0)-.077);
   }
   const lift=Math.max(0,base+.003-minimum);
   root.position.y+=lift;y+=lift;
  }
  if(smoothly){const d=smoothly.height(y);root.position.y+=d;y+=d}
  if(dress)dress(t,{modern,run,tuck,air:w,type,yaw:p.yaw});
  const below=city?floorAt(x,s,y-.45,0):base;
  shadow.position.set(x,below+.029,-s);shadow.visible=true;
  shadow.material.opacity=clamp(1.9-y+below)*(gpu?.4:.74);
  return y;
 }
}
