// The runner's body: one skinned surface over the animated joints of runner.js.
// Helper bones share out every bend (spine, collarbones, half joints, toes, fingers) and carry loose motion.
import * as T from './three.module.min.js';
import {celDepth} from './cel.js';
const PI=Math.PI,V=T.Vector3,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,smooth=(a,b,x)=>{const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k)};
export function makeBody(scene,joints,material,ink){
 const {root,body,pelvis,chest,head,limbs}=joints;
 const bones=[],ids=new Map();
 const id=b=>{if(!ids.has(b)){ids.set(b,bones.length);bones.push(b)}return ids.get(b)};
 const bone=(parent,x,y,z)=>{const b=new T.Bone();b.position.set(x,y,z);b.userData.rest=b.position.clone();parent.add(b);return b};
 const spine=bone(body,0,.048,0),hem=bone(pelvis,0,.06,0),hair=bone(head,0,.166,.01),eyes=bone(head,0,.095,-.1);
 for(const l of limbs){
  l.clav=bone(chest,l.side*.05,.44,0);l.delt=bone(chest,...l.arm.position.toArray());l.crook=bone(l.arm,...l.elbow.position.toArray());
  l.groin=bone(pelvis,...l.thigh.position.toArray());l.knee=bone(l.thigh,...l.shin.position.toArray());l.toe=bone(l.foot,0,-.1,-.12);
  l.palm=bone(l.hand,0,0,0);l.fingers=bone(l.palm,0,-.088,0);l.tips=bone(l.fingers,0,-.036,0);l.thumb=bone(l.palm,-l.side*.004,-.022,-.026);
 }
 root.updateMatrixWorld(true);
 const pos=[],nor=[],col=[],skin=[],weight=[],tris=[];
 const tint=new T.Color(),v=new V();
 // Add one closed surface. "w(ring,point)" lists [bone, weight] pairs.
 function add(points,faces,color,w,line=1){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));g.setIndex(faces);g.computeVertexNormals();
  const n=g.attributes.normal,all=points.map((p,i)=>w(i,p)),lines=points.map((_,i)=>typeof line==='function'?line(i):line);
  for(const outline of lines.some(x=>x>0)?[false,true]:[false]){
   const first=pos.length/3;
   points.forEach((p,i)=>{
    const k=outline?Math.max(.02,lines[i]):1;tint.set(typeof color==='function'?color(i,p):color);
    pos.push(...p);nor.push(n.getX(i)*k,n.getY(i)*k,n.getZ(i)*k);
    if(outline)col.push(-Math.max(.001,tint.r),-tint.g,-tint.b);else col.push(tint.r,tint.g,tint.b);
    const list=all[i].filter(e=>e[1]>.001).slice(0,4),sum=list.reduce((s,e)=>s+e[1],0);
    for(let j=0;j<4;j++){skin.push(list[j]?id(list[j][0]):0);weight.push(list[j]?list[j][1]/sum:0)}
   });
   for(let i=0;i<faces.length;i+=3)outline?tris.push(first+faces[i],first+faces[i+2],first+faces[i+1]):tris.push(first+faces[i],first+faces[i+1],first+faces[i+2]);
  }
 }
 // Tube through rings {c:centre, x:half width, z:half depth, w:weights}, going down or along "axis".
 function tube(rings,color,{seg=16,line=1,square=1,along=null,close=true}={}){
  const pts=[],faces=[];
  rings.forEach((r,j)=>{for(let i=0;i<seg;i++){
   const a=i/seg*PI*2,c=Math.cos(a),s=Math.sin(a),e=r.sq??square,cx=Math.sign(c)*Math.abs(c)**e,sx=Math.sign(s)*Math.abs(s)**e;
   if(along){v.copy(along.u).multiplyScalar(cx*r.x).addScaledVector(along.v,sx*r.z);pts.push([r.c[0]+v.x,r.c[1]+v.y,r.c[2]+v.z])}
   else pts.push([r.c[0]+cx*r.x,r.c[1],r.c[2]+sx*r.z]);
   if(j){const l=(j-1)*seg+i,k=(j-1)*seg+(i+1)%seg;faces.push(l,k,l+seg,k,k+seg,l+seg)}
  }});
  if(close){
   const top=pts.length;pts.push([...rings[0].c]);const end=pts.length;pts.push([...rings.at(-1).c]);const last=(rings.length-1)*seg;
   for(let i=0;i<seg;i++)faces.push(top,(i+1)%seg,i,end,last+i,last+(i+1)%seg);
  }
  const ring=i=>i<rings.length*seg?rings[Math.floor(i/seg)]:i===rings.length*seg?rings[0]:rings.at(-1);
  add(pts,faces,typeof color==='function'?(i,p)=>color(ring(i),p):color,(i,p)=>{const w=ring(i).w;return typeof w==='function'?w(p):w},i=>(ring(i).line??1)*line);
 }
 const ball=(b,x,y,z,w,h,d,color,line=0,turn)=>{
  const g=new T.SphereGeometry(1,12,8);g.scale(w,h,d);if(turn)g.rotateZ(turn);g.translate(x,y,z);const a=g.attributes.position;
  add(Array.from({length:a.count},(_,i)=>[a.getX(i),a.getY(i),a.getZ(i)]),[...g.index.array],color,()=>[[b,1]],line);
 };
 const {cloth,denim,shoe,white,flesh,curls,accent}=ink;
 // Shirt: hips, lower back and rib cage follow the pelvis, the spine and the chest.
 const L=limbs.find(l=>l.side<0),R=limbs.find(l=>l.side>0);
 const trunk=([x,y])=>{
  const low=1-smooth(.03,.17,y),high=smooth(.14,.36,y),mid=Math.max(0,1-low-high),s=smooth(.07,.19,Math.abs(x))*smooth(.3,.47,y);
  const drape=smooth(.06,-.02,y)*.45;
  return [[chest,high*(1-s)],[x>0?R.clav:L.clav,high*s],[spine,mid],[y<.1?pelvis:spine,low*(1-drape)],[hem,low*drape]].sort((a,b)=>b[1]-a[1]);
 };
 const T0=(y,x,z,cz=0,sq=.86)=>({c:[0,y,cz],x,z,w:trunk,sq});
 tube([T0(.566,.058,.056,-.004,1),T0(.556,.08,.068,-.002,1),T0(.539,.118,.08,.002,.95),T0(.516,.162,.093,.004,.9),T0(.482,.19,.107,.004),T0(.43,.195,.12,.001),T0(.37,.19,.126,-.003),T0(.3,.178,.122,-.002),T0(.23,.164,.113,.002),T0(.16,.156,.108,.006),T0(.1,.158,.112,.008),T0(.05,.169,.125,.008),T0(.01,.179,.137,.006),T0(-.022,.185,.144,.004),T0(-.027,.176,.135,.004)],cloth,{seg:28});
 tube([{c:[0,.574,-.012],x:.053,z:.054,w:trunk},{c:[0,.57,-.01],x:.066,z:.064,w:trunk},{c:[0,.556,-.006],x:.073,z:.069,w:trunk},{c:[0,.548,-.004],x:.066,z:.06,w:trunk}],denim,{seg:20,line:.6});
 // Two chevrons on the back.
 for(const k of [-1,1])for(let j=0;j<2;j++){
  const y=.352+j*.042,p=(x,h)=>[k*x,y+h,.128-.0*x];const q=[p(0,.028),p(0,.008),p(.078,-.036),p(.078,-.016)];
  add([...q,...q.map(a=>[a[0],a[1],a[2]-.02])],k>0?[0,1,2,0,2,3]:[0,2,1,0,3,2],j?denim:accent,(i,a)=>trunk(a),0);
 }
 // Trousers: seat, then legs that blend into it.
 const seat=w=>()=>[[pelvis,w],[hem,1-w]];
 tube([{c:[0,.075,.008],x:.142,z:.1,w:seat(1)},{c:[0,.03,.012],x:.158,z:.115,w:seat(1)},{c:[0,-.02,.016],x:.166,z:.123,w:seat(1)},{c:[0,-.065,.016],x:.155,z:.116,w:seat(1)},{c:[0,-.1,.01],x:.11,z:.09,w:seat(1)},{c:[0,-.122,.005],x:.05,z:.05,w:seat(1)}],denim,{seg:24,square:.9,line:.8});
 for(const l of limbs){
  const k=l.side,X=k*.091;
  const leg=(y,x,z,cz,w,cx=0,line=1)=>({c:[X+k*cx,y,cz],x,z,w,line});
  const {thigh,shin,foot,groin,knee,toe}=l;
  tube([leg(.045,.05,.075,.012,[[pelvis,.7],[groin,.3]],-.004,0),leg(0,.077,.1,.012,[[pelvis,.4],[groin,.6]],-.003,.1),leg(-.05,.087,.114,.014,[[groin,.8],[thigh,.2]],-.002,.6),leg(-.11,.092,.114,.008,[[groin,.35],[thigh,.65]]),leg(-.18,.09,.108,.001,[[thigh,1]]),leg(-.26,.084,.099,-.006,[[thigh,1]]),leg(-.33,.076,.089,-.007,[[thigh,1]]),leg(-.385,.07,.081,-.007,[[thigh,.8],[knee,.2]]),leg(-.425,.067,.077,-.008,[[thigh,.35],[knee,.65]]),leg(-.449,.066,.075,-.008,[[knee,1]]),leg(-.475,.065,.073,-.005,[[knee,.65],[shin,.35]]),leg(-.515,.065,.074,.004,[[knee,.15],[shin,.85]]),leg(-.57,.067,.079,.013,[[shin,1]]),leg(-.63,.064,.077,.017,[[shin,1]]),leg(-.7,.058,.068,.013,[[shin,1]]),leg(-.765,.053,.06,.008,[[shin,1]]),leg(-.8,.056,.062,.006,[[shin,1]]),leg(-.815,.05,.055,.005,[[shin,1]]),leg(-.842,.049,.053,.004,[[shin,1]]),leg(-.848,.042,.046,.004,[[shin,1]])],denim,{seg:18});
  tube([leg(-.83,.036,.042,.006,[[shin,1]]),leg(-.862,.036,.041,.008,[[shin,.7],[foot,.3]]),leg(-.888,.038,.043,.01,[[shin,.35],[foot,.65]]),leg(-.92,.04,.048,.01,[[foot,1]])],white,{seg:14,line:.7});
  // Shoes run forward along -z; their front third belongs to the toe bone.
  const A=-.888,way={u:new V(1,0,0),v:new V(0,1,0)},bend=([,,z])=>{const t=smooth(-.095,-.145,z);return [[foot,1-t],[toe,t]]};
  const at=(z,x,h,y,cx=0,sq=.85)=>({c:[X-k*cx,A+y,z],x,z:h,w:bend,sq});
  tube([at(.098,.02,.026,-.066),at(.092,.036,.046,-.058),at(.07,.045,.06,-.048),at(.03,.047,.069,-.04),at(-.01,.047,.064,-.044),at(-.045,.05,.05,-.058),at(-.085,.054,.038,-.07,.002),at(-.125,.056,.031,-.077,.004),at(-.165,.053,.027,-.08,.007),at(-.197,.042,.022,-.084,.01),at(-.216,.022,.013,-.088,.012)],shoe,{seg:18,along:way});
  tube([at(.105,.02,.01,-.098),at(.1,.038,.015,-.1),at(.07,.05,.0165,-.102),at(.02,.05,.0165,-.103),at(-.04,.053,.0155,-.104),at(-.1,.06,.015,-.105,.002),at(-.15,.06,.0145,-.105,.005),at(-.195,.048,.014,-.103,.01),at(-.222,.026,.012,-.1,.012),at(-.229,.01,.007,-.098,.012)],white,{seg:18,along:way,square:.6});
  // Laces, heel tab and side stripe.
  for(let j=0;j<3;j++)ball(foot,X,A-.004-j*.0105,-.035-j*.019,.027,.004,.0065,white);
  ball(foot,X,A-.03,.094,.014,.024,.01,accent);
  ball(foot,X+k*.0475,A-.062,-.012,.007,.01,.05,accent,0);
  // Arms: sleeve cap over the collarbone, then half bones at the shoulder and the elbow.
  const {arm,elbow,hand,clav,delt,crook,palm,fingers,tips,thumb}=l,S=k*.219;
  const part=(y,x,z,cz,w,cx=0,line=1)=>({c:[S+k*cx,y,cz],x,z,w,line});
  tube([part(.518,.02,.034,.002,[[clav,.8],[delt,.2]],-.05,0),part(.51,.041,.056,.002,[[clav,.55],[delt,.45]],-.036,.1),part(.493,.054,.068,.002,[[clav,.25],[delt,.75]],-.017,.5),part(.468,.059,.075,.002,[[delt,.8],[arm,.2]],-.007),part(.435,.06,.077,.002,[[delt,.35],[arm,.65]]),part(.39,.059,.074,0,[[arm,1]]),part(.34,.06,.073,0,[[arm,1]]),part(.295,.062,.074,0,[[arm,1]]),part(.275,.064,.076,0,[[arm,1]]),part(.27,.055,.067,0,[[arm,1]])],cloth,{seg:20});
  if(k<0)for(const [y,h,g,c] of [[.33,.016,.0035,accent],[.303,.005,.0045,denim]])tube([part(y+h,.058,.071,0,[[arm,1]]),part(y+h,.061+g,.0735+g,0,[[arm,1]]),part(y-h,.0615+g,.074+g,0,[[arm,1]]),part(y-h,.058,.071,0,[[arm,1]])],c,{seg:20,line:0,close:false});
  tube([part(.33,.046,.054,0,[[arm,1]],0,0),part(.26,.047,.053,-.003,[[arm,1]]),part(.21,.043,.047,-.002,[[arm,1]]),part(.175,.04,.043,.002,[[arm,.7],[crook,.3]]),part(.15,.04,.042,.005,[[crook,1]]),part(.125,.041,.044,.002,[[crook,.35],[elbow,.65]]),part(.085,.043,.048,-.001,[[elbow,1]]),part(.03,.039,.044,-.001,[[elbow,1]]),part(-.04,.032,.036,0,[[elbow,1]]),part(-.1,.026,.031,0,[[elbow,1]]),part(-.14,.0235,.03,0,[[elbow,.7],[palm,.3]]),part(-.158,.022,.029,0,[[elbow,.3],[palm,.7]]),part(-.17,.021,.029,0,[[palm,1]])],flesh,{seg:16});
  tube([part(-.088,.026,.031,0,[[elbow,1]]),part(-.09,.0315,.0365,0,[[elbow,1]]),part(-.122,.029,.0345,0,[[elbow,1]]),part(-.124,.024,.029,0,[[elbow,1]])],shoe,{seg:16,line:.6});
  // Hand: the palm faces the thigh, thumb forward. Four fingers on two joints.
  const W=-.153,h=(y,x,z,cz=0,cx=0,w=[[palm,1]])=>({c:[S+k*cx,W+y,cz],x,z,w,sq:.85});
  tube([h(.004,.02,.026),h(-.022,.021,.033,-.001),h(-.05,.0205,.04,-.002),h(-.076,.018,.0415,-.002),h(-.094,.013,.038,-.002,0,[[palm,.6],[fingers,.4]])],flesh,{seg:14,line:.8});
  [[-.031,.066,.0102],[-.0105,.075,.0105],[.0105,.07,.0102],[.0305,.055,.009]].forEach(([z,len,r],j)=>{
   const f=(t,q,cx,w)=>h(-.082-len*t,r*q,r*q,z*(1-.08*t),cx,w);
   tube([f(-.12,.95,0,[[palm,1]]),f(.06,1,0,[[palm,.4],[fingers,.6]]),f(.3,.98,-.001,[[fingers,1]]),f(.5,.96,-.002,[[fingers,.5],[tips,.5]]),f(.75,.9,-.004,[[tips,1]]),f(.93,.72,-.006,[[tips,1]]),f(1,.34,-.007,[[tips,1]])],flesh,{seg:8,line:.55});
  });
  const th=(t,r,w)=>({c:[S-k*(.006+.012*t),W-.016-.062*t,-.024-.034*Math.sin(t*1.35)],x:r,z:r,w});
  tube([th(-.1,.013,[[palm,1]]),th(.15,.0135,[[palm,.5],[thumb,.5]]),th(.45,.012,[[thumb,1]]),th(.75,.011,[[thumb,1]]),th(.94,.0085,[[thumb,1]]),th(1,.004,[[thumb,1]])],flesh,{seg:8,line:.55});
 }
 // Neck and head share one skin.
 const H=[0,.626,-.029],face=(y,x,z,cz,w=[[head,1]],line=1)=>({c:[0,H[1]+y,H[2]+cz],x,z,w,line});
 tube([face(-.105,.06,.064,.022,[[chest,1]]),face(-.075,.052,.057,.02,[[chest,.75],[head,.25]]),face(-.04,.05,.055,.017,[[chest,.35],[head,.65]]),face(-.005,.051,.057,.014,[[head,1]]),face(.03,.052,.058,.012)],flesh,{seg:18,line:.7});
 tube([face(-.062,.014,.014,-.078),face(-.058,.031,.03,-.07),face(-.044,.048,.05,-.056),face(-.02,.064,.07,-.04),face(.01,.077,.085,-.026),face(.045,.0855,.098,-.014),face(.08,.0905,.105,-.006),face(.12,.093,.109,.001),face(.16,.09,.106,.006),face(.195,.076,.091,.01),face(.22,.048,.058,.013),face(.231,.012,.014,.014)].reverse(),flesh,{seg:24,square:.94});
 const y0=H[1],z0=H[2];
 for(const k of [-1,1]){
  ball(head,k*.0915,y0+.066,z0+.008,.011,.028,.018,flesh,.5,k*-.12);
  // Eyes sit on their own bone, which closes them.
  ball(eyes,k*.036,y0+.077,z0-.0965,.0185,.0135,.0095,0xfdf6ee);
  ball(eyes,k*.0345,y0+.076,z0-.103,.0092,.0122,.0058,0x3b1f1a);
  ball(eyes,k*.0375,y0+.0815,z0-.1068,.0026,.003,.0025,0xffffff);
  ball(eyes,k*.037,y0+.0905,z0-.0985,.0215,.0034,.0095,curls,0,k*-.07);
  ball(head,k*.0375,y0+.111,z0-.1,.0225,.0048,.009,curls,0,k*.1);
 }
 ball(head,0,y0+.046,z0-.1085,.0105,.02,.0125,flesh);ball(head,0,y0+.035,z0-.1105,.0165,.0085,.0095,flesh);
 ball(head,0,y0+.0025,z0-.1045,.0205,.0024,.0065,0x5a2726);ball(head,0,y0-.0055,z0-.1035,.014,.005,.0065,ink.lip);
 // Close-cropped sides, then short twists that follow the head a moment late.
 const cap=(y,x,z,cz)=>({c:[0,y0+y,z0+cz],x,z,w:[[head,1]]});
 tube([cap(.24,.012,.014,.016),cap(.229,.054,.063,.016),cap(.203,.083,.095,.014),cap(.166,.0965,.108,.013),cap(.13,.099,.1,.022),cap(.09,.0965,.084,.034),cap(.05,.088,.066,.044),cap(.02,.07,.05,.046),cap(.012,.05,.04,.044)],curls,{seg:24});
 for(let i=0;i<34;i++){
  const a=i*2.39996,q=Math.sqrt((i+.6)/34),r=q*1.12,dir=new V(Math.sin(r)*Math.cos(a),Math.cos(r),Math.sin(r)*Math.sin(a));
  const base=[dir.x*.08,y0+.128+dir.y*.092,z0+.012+dir.z*.092],len=.05+.026*q+.012*Math.sin(i*5.1)-(dir.z<-.25?.014:0),front=dir.z<-.25;
  const rings=[0,.35,.7,.92,1].map((t,j)=>{
   const out=len*t,fall=.044*q*t*t*(front?.2:.9);
   return {c:[base[0]+dir.x*out*.9,base[1]+dir.y*out*.75-fall,base[2]+dir.z*out*.8-(front?.006:-.004)*t],x:[.0165,.0165,.0145,.0095,.003][j],z:[.0165,.0165,.0145,.0095,.003][j],w:[[head,1-t*.85],[hair,t*.85]]};
  });
  tube(rings.reverse(),curls,{seg:6,line:.5});
 }
 const g=new T.BufferGeometry();
 for(const [name,list,n] of [['position',pos,3],['normal',nor,3],['color',col,3],['skinWeight',weight,4]])g.setAttribute(name,new T.Float32BufferAttribute(list,n));
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(skin,4));g.setIndex(tris);
 const mesh=new T.SkinnedMesh(g,material);mesh.castShadow=true;mesh.customDepthMaterial=celDepth;mesh.frustumCulled=false;scene.add(mesh);
 mesh.bind(new T.Skeleton(bones),new T.Matrix4());
 // Loose parts trail behind their support, in its own frame.
 const still=new T.Quaternion(),turn=new T.Quaternion(),basis=new T.Matrix4(),X=new V(),Y=new V(),Z=new V(),here=new V(),wind=new V();
 const loose=[{on:head,lag:new V(),b:hair,most:.42,gain:1.05,rate:15},{on:pelvis,lag:new V(),b:hem,most:.16,gain:.32,rate:13}];
 let last=0;
 return function(t,{modern,run,tuck,air,type,yaw}){
  let dt=t-last;last=t;const jump=dt<0||dt>.2;if(jump)dt=1;
  const ease=k=>1-Math.exp(-k*dt);
  if(!modern){chest.position.set(0,.048,0);spine.position.copy(chest.position)}
  spine.quaternion.copy(pelvis.quaternion).slerp(chest.quaternion,.55);
  for(const l of limbs){
   l.clav.position.copy(l.clav.userData.rest);
   if(l.shrug)l.clav.position.add(l.shrug);
   l.delt.position.copy(l.arm.position);l.delt.quaternion.copy(still).slerp(l.arm.quaternion,.5);
   l.crook.quaternion.copy(still).slerp(l.elbow.quaternion,.5);
   l.groin.quaternion.copy(still).slerp(l.thigh.quaternion,.5);l.knee.quaternion.copy(still).slerp(l.shin.quaternion,.5);
   l.toe.rotation.x=l.flex||0;
   // Loose hands while running, open in flight, hooked over rails and edges, flat on walls.
   const hold=l.grip||0,hook=['rail','speed','lazy','climb'].includes(type)?.75:.06;
   const want=mix(mix(mix(.32,.62,run),mix(.2,.75,tuck),air),hook,smooth(.1,.6,hold));
   l.curl=mix(l.curl??want,want,ease(16));
   l.fingers.rotation.z=-l.side*l.curl;l.tips.rotation.z=-l.side*(l.curl*1.15+.1);
   l.thumb.rotation.set(-.15+.35*l.curl,0,-l.side*.5*l.curl);
   l.palm.quaternion.copy(still);
   if(hold>.001){
    // Palm down on the obstacle, fingers forward.
    l.hand.updateWorldMatrix(true,false);
    Y.set(-Math.sin(yaw)*.96,.27,Math.cos(yaw)*.96).normalize();X.set(0,l.side,0).addScaledVector(Y,-l.side*Y.y).normalize();Z.crossVectors(X,Y);
    turn.setFromRotationMatrix(basis.makeBasis(X,Y,Z));l.hand.getWorldQuaternion(l.palm.quaternion).invert().multiply(turn);
    turn.copy(l.palm.quaternion);l.palm.quaternion.copy(still).slerp(turn,smooth(0,.8,hold));
   }
  }
  root.updateMatrixWorld(true);
  for(const o of loose){
   here.setFromMatrixPosition(o.on.matrixWorld);
   if(jump)o.lag.copy(here);else o.lag.lerp(here,ease(o.rate));
   wind.copy(o.lag).sub(here).multiplyScalar(o.gain);o.on.getWorldQuaternion(turn).invert();wind.applyQuaternion(turn);
   o.b.rotation.set(clamp(wind.z,-o.most,o.most),0,clamp(-wind.x,-o.most,o.most));
   o.b.position.y=o.b.userData.rest.y+clamp(wind.y*.12,-.012,.02);
  }
  const blink=(t*.27+.35*Math.sin(t*.4))%1;
  eyes.scale.y=blink<.035?.12:1;
 };
}
