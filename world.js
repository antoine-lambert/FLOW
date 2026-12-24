import * as T from './three.module.min.js';
import {mergeGeometries} from './merge.js';
import {objects,along,level} from './niveau.js';
import {horizon} from './horizon.js';
import {dressCity} from './decor.js';
import {pictures} from './motifs.js';
import {cel,celDepth,celSky,inkOf} from './cel.js';
// Boxes with cut corners, in real size: their edges catch the light.
const cuts=new Map();
function cut(w,h,d){
 const key=[w,h,d].map(v=>v.toFixed(3)).join();if(cuts.has(key))return cuts.get(key);
 const c=Math.min(.034,Math.min(w,h,d)*.2),H=[w/2,h/2,d/2],pos=[],nor=[],ids=[];
 const face=(points,n)=>{
  const o=pos.length/3,[a,b,e]=points,u=b.map((v,i)=>v-a[i]),v=e.map((q,i)=>q-a[i]);
  const turned=(u[1]*v[2]-u[2]*v[1])*n[0]+(u[2]*v[0]-u[0]*v[2])*n[1]+(u[0]*v[1]-u[1]*v[0])*n[2]<0;
  if(turned)points.reverse();const l=Math.hypot(...n);
  for(const p of points){pos.push(...p);nor.push(...n.map(q=>q/l))}
  for(let i=2;i<points.length;i++)ids.push(o,o+i-1,o+i);
 };
 const at=(axis,s)=>{const p=[0,1,2].map(i=>s[i]*(H[i]-(i===axis?0:c)));return p};
 for(let a=0;a<3;a++)for(const s of [-1,1]){
  const b=(a+1)%3,e=(a+2)%3,n=[0,0,0];n[a]=s;
  face([[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{const q=[0,0,0];q[a]=s;q[b]=i;q[e]=j;return at(a,q)}),n);
  for(const r of [-1,1]){const m=[0,0,0];m[a]=s;m[b]=r;face([[a,-1],[b,-1],[b,1],[a,1]].map(([x,j])=>{const q=[0,0,0];q[a]=s;q[b]=r;q[e]=j;return at(x,q)}),m)}
 }
 for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])face([0,1,2].map(a=>at(a,[x,y,z])),[x,y,z]);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setIndex(ids);cuts.set(key,g);return g;
}
let seed=72931;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[Math.floor(rand()*a.length)];
export function makeWorld(scene,sunWay){
 const v=new T.Vector3(),q=new T.Quaternion(),m=new T.Matrix4(),scale=new T.Vector3(),e=new T.Euler();
 const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(.5,.5,1,10),ball=new T.DodecahedronGeometry(.5,0),leafy=new T.IcosahedronGeometry(.5,2);
 {const n=leafy.attributes.normal,a=leafy.attributes.position;for(let i=0;i<n.count;i++){v.fromBufferAttribute(a,i).normalize();n.setXYZ(i,v.x,v.y,v.z)}}
 const colors=new Map(),normal=cel({vertexColors:true},{ground:true}),chalk=0xfff3d9,navy=0x283757,orange=0xff5425;
 // Smallest shape worth an ink line: [thinnest, middle, longest side].
 const line=[.05,.08,.5];let drawn=line,lift=0,crisp=false,sway=null;
 const windy=cel({vertexColors:true},{ground:true,wind:true}),glass=c=>c+0x2000000,water=c=>c+0x4000000;
 // Short round tile seen from its end: six sides, one cap.
 const tube=mergeGeometries([new T.CylinderGeometry(.5,.5,1,7,1,true),new T.CircleGeometry(.5,7).rotateX(-Math.PI/2).translate(0,.5,0),new T.CircleGeometry(.5,7).rotateX(Math.PI/2).translate(0,-.5,0)]);
 let parts=[],group,trees=[],birds=[];
 function add(shape,x,y,s,w,h,d,c,rz=0,rx=0,ry=0){
  q.setFromEuler(e.set(rx,ry,rz));m.compose(v.set(x,y+lift,-s),q,scale.set(w,h,d));
  const bevel=crisp&&shape===cube&&Math.min(w,h,d)>=.09&&Math.max(w,h,d)>=.5&&!(c>0xffffff);
  const g=bevel?cut(w,h,d).clone().applyMatrix4(m.compose(v,q,scale.set(1,1,1))):shape.clone().applyMatrix4(m);const n=g.attributes.position.count,cs=new Float32Array(n*3);
  if(!colors.has(c)){const k=new T.Color(c&0xffffff);k.b+=c>0x3ffffff?4:c>0x1ffffff?2:0;colors.set(c,k)}const col=colors.get(c);
  for(let i=0;i<n;i++)col.toArray(cs,3*i);
  g.setAttribute('color',new T.BufferAttribute(cs,3));parts.push(g);
  // Lighter paint on worn edges: the cut faces come after the six flat ones.
  if(bevel){const nr=cut(w,h,d).attributes.normal;for(let i=0;i<n;i++)if(Math.max(Math.abs(nr.getX(i)),Math.abs(nr.getY(i)),Math.abs(nr.getZ(i)))<.9)for(let j=0;j<3;j++)cs[i*3+j]=Math.min(1,cs[i*3+j]*1.16+.03)}
  if(sway){const a=g.attributes.position,k=new Float32Array(n);for(let i=0;i<n;i++)k[i]=sway(a.getX(i),a.getY(i),a.getZ(i));g.setAttribute('sway',new T.BufferAttribute(k,1))}
  const [thin,middle,long]=[w,h,d].sort((a,b)=>a-b);
  if(drawn&&(shape===cube||shape===cyl||shape===ball)&&thin>=drawn[0]&&middle>=drawn[1]&&long>=drawn[2]){
   // Corners share one direction, so that the line stays closed around hard edges.
   const at=shape.attributes.position;
   parts.push(inkOf(g,(i,o)=>{
    o.set(at.getX(i),at.getY(i),at.getZ(i));
    if(shape===cube)o.set(Math.sign(o.x),Math.sign(o.y),Math.sign(o.z));
    else if(shape===cyl){const y=Math.sign(o.y);o.y=0;o.normalize();o.y=y}
    else o.set(o.x/w,o.y/h,o.z/d).normalize();
    o.applyQuaternion(q);
   }));
  }
 }
 function box(...a){add(cube,...a)}
 function pole(...a){add(cyl,...a)}
 function orb(...a){add(ball,...a)}
 // A ready-made model with its own colours.
 function serve(model,x,y,s,size,ry=0){parts.push(model.clone().applyMatrix4(m.compose(v.set(x,y+lift,-s),q.setFromEuler(e.set(0,ry,0)),scale.setScalar(size))))}
 function flush(cast=true,receive=true,material=normal){
  if(!parts.length)return;if(parts.some(p=>p.attributes.sway))material=windy;
  const g=mergeGeometries(parts);group=new T.Mesh(g,material);group.castShadow=cast;group.receiveShadow=receive;if(cast)group.customDepthMaterial=celDepth;scene.add(group);group.matrixAutoUpdate=false;parts=[];return group;
 }
 // Small details go to a second pile, drawn only when the camera is near.
 let spare=[];
 const fine=f=>(...a)=>{[parts,spare]=[spare,parts];f(...a);[parts,spare]=[spare,parts]};
 function nearby(x,y,s,range){
  if(!spare.length)return;const main=group;[parts,spare]=[spare,parts];const mesh=flush(false);[parts,spare]=[spare,parts];
  const lod=new T.LOD();lod.position.set(x,y,-s);mesh.position.set(-x,-y,s);mesh.updateMatrix();lod.addLevel(mesh,0);lod.addLevel(new T.Object3D(),range);scene.add(lod);group=main;
 }
 const terra=0xcd6344,sea=0x286070,cement=0xc4bfba;
 crisp=true;
 for(const b of objects){
  if(['tower','post','side','ledge'].includes(b.kind))continue;
  lift=b.y||0;
  const {x,s,w,d,h,kind}=b,rot=w<d,L=Math.max(w,d),D=Math.min(w,d);
  function rect(i,y,j,a,H,c,color,ang=0){
   if(rot)box(x+j,y,s+i,c,H,a,color,0,ang);else box(x+i,y,s+j,a,H,c,color,ang);
  }
  for(const k of [-1,1]){
   rect(0,.01,k*(D*.5+.32),L+.46,.008,.075,chalk);
   for(let j of [-1,1])rect(j*(L/2+.24),.012,k*(D/2+.12),.065,.01,.46,chalk);
  }
  if(kind==='wall'||kind==='block'){
   rect(0,h*.5,0,L,h-.01,D,0x81798a);
   rect(0,h-.133,0,L+.03,.17,D+.026,orange);
   rect(0,h-.029,0,L+.075,.062,D+.076,chalk);
   rect(0,h+.004,0,L-.31,.014,D-.29,cement);
   rect(0,.074,0,L+.045,.14,D+.04,navy);
   for(let k of [-1,1]){
    for(let i of [-1,1]){
     for(let q=0;q<2;q++){
      rect(i*.225,h*.42+.23*q,k*(D/2+.017),.58,.096,.025,chalk,-i*.58);
     }
     rect(i*(L*.5-.24),h*.46,k*(D/2+.012),.08,h*.61,.02,navy);
    }
   }
  }else if(kind==='rail'){
   for(let i=-1;i<=1;i++){
    rect(i*(L/2-.07),.534,0,.083,1.068,.083,navy);
    rect(i*(L/2-.07),.05,0,.23,.09,.38,navy);
   }
   for(const H of [.4,1.06])pole(x,H,s,.112,L,.112,H>.6?orange:navy,rot?0:Math.PI/2,rot?Math.PI/2:0);
  }else if(kind==='gate'){
   for(let k of [-1,1]){
    rect(k*(L*.5-.087),1.25,0,.17,2.5,D,navy);
    rect(k*(L*.5-.087),.45,0,.19,.9,D+.024,orange);
   }
   for(let j=0;j<4;j++)rect(0,1.34+.332*j,0,L,.31,D,j===0?orange:navy);
   for(let k of [-1,1])for(let i of [-1,1])for(let j of [0,.28])rect(i*.21,1.73+j,k*(D/2+.02),.53,.1,.036,chalk,i*.55);
  }else if(kind==='pool'){
   rect(0,.045,0,L,.09,D,water(0x26b4c6));
   for(let k of [-1,1]){
    rect(0,.066,k*(D/2-.08),L,.13,.16,sea);rect(k*(L/2-.08),.065,0,.16,.13,D,sea);
   }
   for(let j=0;j<31;j++)rect((rand()-.5)*(L-.9),.096,(rand()-.5)*(D-.5),.08+rand()*.45,.01,.038,0xa0e8e2);
  }else if(kind==='garden'){
   rect(0,.345,0,L,.69,D,terra);rect(0,.71,0,L+.055,.118,D+.055,chalk);
   for(let j=0;j<20;j++){
    const f=(j/20-.475)*(L-.2);
    orb(x+(rot?0:f),.77,s+(rot?f:0),.55,.38,.59,pick([0x347258,0x649441,0x55a351]));
    orb(x+(rot?.19:f),.91,s+(rot?f:.19),.16,.145,.16,pick([0xffdb75,0xf66555]));
   }
  }else{
   for(let i of [-1,1])rect(i*L*.35,.217,0,.18,.434,D*.84,navy);
   for(let j=-2;j<=2;j++)rect(0,.47,j*D*.2,L,.118,D*.178,j%2?0xc47743:0xe79852);
  }
  if(kind==='wall'||kind==='block'){
   for(let k of [-1,1]){
    for(let i=0;i<Math.floor(L);i++){
     const off=(i+.5-Math.floor(L)/2)*.92;
     rect(off,.154,k*(D*.5+.019),.025,.032,.016,0x423e56);
    }
    for(let side of [-1,1]){
     for(let j=0;j<3;j++)rect(side*(L*.5-.46-.14*j),h*.46,k*(D/2+.033),.072,.22,.022,0xffb051,-.41);
     rect(side*(L*.5-.17),h-.132,k*(D/2+.031),.17,.165,.016,navy);
    }
   }
  }
  if(kind==='rail')for(const k of [-1,1])for(let i=0;i<3;i++)rect(k*(L*.5-.25-.15*i),1.06,0,.063,.12,.12,chalk);
  if(kind==='pool')for(let j=0;j<32;j++)rect((rand()-.5)*(L-.89),.097,(rand()-.5)*(D-.5),.05+rand()*.64,.003,.021,0xffe6a3);
  flush();
 }
 lift=0;
 drawn=[.05,.3,.9];
 {const art=pictures(scene);dressCity({shape:add,serve,fine,nearby,box,pole,tile:(...a)=>add(tube,...a),orb,tree,palm,flush,rand,pick,trees,glass,wave:f=>sway=f,art});art?.finish()}
 crisp=false;
 // Waterfront buildings, shutters, wrought iron balconies and rooftop furniture.
 const roofs=[0xce6741,0xc05131,0xb74b32,0xda7550],walls=[0xffbd88,0xffe6c6,0xeb9c7e,0xffcf98,0xf08f79,0xffeace,0xffbf84];
 function tree(x,y,s,size=1){
  pole(x,y+size*.7,s,.16,1.5*size,.16,0x705239);
  sway=(a,b)=>Math.max(0,b-y-size)*.022;
  for(let i=0;i<5;i++){const u=i/4;add(leafy,x+Math.sin(i*2.4)*.07*size,y+(.85+u*2.5)*size,s+Math.cos(i*2.4)*.07*size,(1.16-u*.82)*size,(1.5-u*.35)*size,(1.16-u*.82)*size,[0x2f6a4c,0x38784d,0x458650,0x55934f,0x68a052][i],0,0,i)}
  sway=null;
 }
 function palm(x,y,s,r){
  // Arched fronds with irregular edges, each split into lit and shaded halves.
  const phi=(x*.74+s*.31);
  const lean=Math.cos(phi)*.34;
  const trunk=new T.CylinderGeometry(.094,.17,r,8);
  add(trunk,x+lean/2,y+r*.5,s,1,1,1,0x9a6a4e,-lean/r);
  for(let i=0;i<8;i++)pole(x+lean*(1-i*.03),y+r*(1-i*.03),s,.219,.055,.22,0x402c3c);
  const top=[x+Math.cos((x*.74+s*.31))*.34,-s];sway=(a,b,c)=>{const d=Math.hypot(a-top[0],c-top[1]);return d*d*.028};
  for(let k=0;k<14;k++){
   let ang=k*2.39+phi,size=(k<8?2.7:1.88)+.48*Math.sin(k*41.4+phi),lift=k<8?1.13:1.47;
   const rows=[],leaves=[];
   for(let j=0;j<=12;j++){
    const u=j/12,d=size*u,w=.008+.266*Math.pow(Math.sin(Math.PI*u),.76);
    const yo=4*lift*u*(1-u)-(k<8?.94:-.38)*u;
    rows.push(d,yo,0,d-.046,yo-w*.68,w,d-.06,yo-w*.72,-w);
    if(j>2&&j<11)leaves.push(d-.21,yo-.21,w*1.35,d-.17,yo-.23,-w*1.13);
   }
   const g=new T.BufferGeometry();
   const faces=[];
   for(let j=1;j<=12;j++){
    const a=3*j;
    faces.push(a-3,a-2,a,a,a-2,a+1,a-3,a,a-1,a-1,a,a+2);
    if(j>2&&j<11){const o=39+2*(j-3);faces.push(a,a+1,o,a,o+1,a+2)}
   }
   g.setAttribute('position',new T.Float32BufferAttribute([...rows,...leaves],3));g.setIndex(faces);g.computeVertexNormals();
   const color=([0x2f8a55,0x3f9d50,0x58ab4e,0x2a7c58])[k%4];
   add(g,x+lean,y+r,s,1,1,1,color,0,0,ang);
   g.setIndex([...faces].reverse());g.computeVertexNormals();
   add(g,x+lean,y+r,s,1,1,1,0x1f6350,0,0,ang);
  }
  sway=null;
 }
 function building(x,s,w,d,h,detail=true){
  let sign=-Math.sign(x),front=x+sign*w*.5,wall=pick(walls),roof=pick(roofs),shutter=pick([0x399894,0x3d7680,0x679691,0x6a87a9,0x478b9c]);
  box(x,h/2-9,s,w,h+18,d,wall);box(x,h-.16,s,w+.32,.33,d+.32,chalk);
  if(rand()<.68){
   for(let k of [-1,1])box(x+k*w*.25,h+w*.066,s,w*.535,.2,d+.4,roof,-k*.26);
   box(x,h+w*.134,s,.26,.27,d+.55,roof);
   if(detail)for(let a=-d*.5;a<d*.5;a+=.36)box(x+sign*w*.25,h+w*.066+.095,s+a,w*.53,.06,.055,0xe58555,-sign*.26);
   box(x+1,h+1.05,s+1,.75,2.1,.69,wall);box(x+1,h+2.09,s+1,.94,.13,.89,chalk);
   for(let k of [-1,1])pole(x+1+k*.2,h+2.38,s+1,.28,.53,.28,0xb65737);
  }else{
   box(x,h+.1,s,w,.2,d,0xc3b5a4);
   for(let k of [-1,1])box(x+k*w*.49,h+.31,s,.2,.62,d,chalk);
   if(detail){
    for(let k=0;k<3;k++){
     box(x,h+.56,s+k*1.6,1.8,1,1.37,0xeee7d9);
     for(let i=0;i<5;i++)box(x+sign*.91,h+.27+i*.14,s+k*1.6,.03,.075,1.08,0x738288)
    }
    tree(front-sign*1.2,h,s-2,1.15);
   }
  }
  if(detail){
   for(let f of [-1,1])for(let n=0;n<3;n++)for(let j=-w*.5+1.6;j<w*.5-1;j+=2.9){
    const cy=h-2.05-n*3.22;
    box(x+j,cy,s+f*(d*.5+.027),1.03,1.77,.13,n===0&&j<0?0xffbe75:glass(0x394765));
    box(x+j,cy,s+f*(d*.5+.111),.046,1.76,.04,0xffd5ac);
    box(x+j,cy+.36,s+f*(d*.5+.111),1,.046,.04,0xffd5ac);
    for(let k of [-1,1])box(x+j+k*.8,cy,s+f*(d*.5+.02),.45,1.77,.127,shutter);
    box(x+j,cy-.96,s+f*(d*.5+.11),1.47,.14,.29,chalk);
   }
   // Striped sun awnings and a bright fabric valance.
   for(let j=0;j<10;j++){
    const c=j%2?chalk:(s%3>1?0xf66c45:0x24968c);
    box(front+sign*.76,h-1.11,s-d*.27+j*.32,1.54,.065,.32,c,-sign*.225);
    box(front+sign*1.5,h-1.37,s-d*.27+j*.32,.057,.21,.32,c);
   }
   pole(x-1,h+1.85,s-1,.05,4.9,.05,navy);
   for(let i=0;i<3;i++)box(x-1,h+4-i*.38,s-1,.06,.04,1.6-i*.3,navy);
  }
  for(let lvl=0;lvl<(detail?5:3);lvl++){
   let t=h-2.05-lvl*3.22;
   for(let i=-d*.5+1.55;i<d*.5-1;i+=3.05){
    box(front,t,s+i,.1,1.89,1.06,glass(0x344c6c));
    if(detail){
     for(let k of [-1,1])box(front+sign*.06,t,s+i+k*.85,.13,1.91,.51,shutter);
     box(front+sign*.09,t,s+i,.05,1.9,.065,chalk);
     box(front+sign*.11,t-.98,s+i,.34,.12,1.42,chalk);
     box(front+sign*.1,t+1.04,s+i,.29,.145,1.4,chalk);
     if(rand()<.48){
      box(front+sign*.42,t-1,s+i,1.01,.16,2.57,chalk);
      box(front+sign*.92,t-.08,s+i,.065,.065,2.44,navy);
      for(let j=-1.2;j<1.22;j+=.24)box(front+sign*.92,t-.5,s+i+j,.037,.81,.04,navy);
      for(let k of [-1,1])box(front+sign*.52,t-.08,s+i+k*1.2,.84,.065,.055,navy);
      if(rand()<.55){box(front+sign*.7,t-.76,s+i,.29,.38,.9,roof);orb(front+sign*.7,t-.49,s+i,.58,.45,1.29,0x4d843a)}
     }
    }
   }
   for(let i=-w*.5+1.45;i<w*.5-.8;i+=2.9){
    box(x+i,t,s-d/2,1.05,1.8,.12,glass(0x394765));
    if(detail){for(let k of [-1,1])box(x+i+k*.8,t,s-d/2,.45,1.83,.13,shutter);box(x+i,t-.96,s-d/2,1.36,.14,.29,chalk)}
   }
  }
 }
 horizon({level,along,box,pole,orb,tree,palm,building,flush,rand,pick,water,ink:v=>drawn=v,cone:(x,y,s,r,h,c,tilt=0)=>add(new T.ConeGeometry(r,h,tilt?3:4),x,y,s,1,1,tilt||1,c,0,0,.785)});
 for(let i=0;i<12;i++){
  for(let k of [-1,1])box(k*.32,0,0,.7,.048,.15,0x435164,k*.33);
  let bird=flush(false,false);bird.position.set(rand()*65-35,5+rand()*9,-rand()*65-14);birds.push(bird);
 }
 // Gradient skydome
 const sky=new T.Mesh(new T.SphereGeometry(390,32,20),celSky(rand,sunWay));
 sky.renderOrder=-5;scene.add(sky);
 return (p,t,cam)=>{
 sky.position.copy(cam.position);
 const cx=cam.position.x,cs=-cam.position.z;
 for(const tree of trees){
  const u=Math.min(1,Math.max(0,((tree.x-cx)*(p.x-cx)+(tree.s-cs)*(p.s-cs))/((p.x-cx)**2+(p.s-cs)**2)));
  tree.obj.visible=Math.hypot(tree.x-cx-u*(p.x-cx),tree.s-cs-u*(p.s-cs))>1.92;
 }
 birds.forEach((b,i)=>{b.position.x=Math.sin(t*.14+i*10)*26+(p.x);b.rotation.z=.19*Math.sin(i+t*2);b.position.y=5+i*.63+Math.sin(t*1.3+i)});
 };
}
