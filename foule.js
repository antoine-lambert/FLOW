// Passers-by. One low body carries every outfit; the graphics card poses it from a table of recorded moves,
// so the whole crowd costs one draw call, plus three for its shadows. It never affects the runner or the race.
import * as T from './three.module.min.js';
import {clips,pace,data} from './gestes-foule.js';
import {cel,light} from './cel.js';
import {sunPlan} from './lumiere.js';
import {objects,city,line} from './arena.js';
import {lineTables,along} from './toits.js';
import {solid} from './city.js';
const PI=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=(a,b,x)=>{const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k)};
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// Joints: pelvis, chest, head, then thigh, shin, foot, arm, elbow, hand on the right and on the left.
const rest=[[0,0,0],[0,.048,0],[0,.61,-.029]];for(const k of [1,-1])rest.push([k*.091,0,0],[k*.091,-.449,0],[k*.091,-.888,0],[k*.219,.463,0],[k*.219,.15,0],[k*.219,-.153,0]);
const parent=[-1,-1,1,0,3,4,1,6,7,0,9,10,1,12,13],soles=[[-.116,.09],[-.116,-.14]];
function poses(){
 const raw=new Int16Array(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer),n=raw.length/60,out=new Float32Array(n*45*4),height={};
 const at=rest.map(r=>new T.Vector3(...r)),q=rest.map(()=>new T.Quaternion()),p=rest.map(()=>new T.Vector3()),v=new T.Vector3(),m=new T.Matrix4();
 for(const [name,c] of Object.entries(clips)){height[name]=0;for(let i=0;i<c.n;i++){
  const f=c.first+i,hip=c.hips[i];let low=9;
  for(let j=0;j<15;j++){
   q[j].fromArray(raw,(f*15+j)*4).normalize();const o=parent[j];
   if(o<0)p[j].copy(at[j]);else{p[j].copy(at[j]).sub(at[o]).applyQuaternion(q[o]).add(p[o]);q[j].premultiply(q[o])}
   if(j===5||j===11)for(const [y,z] of soles)low=Math.min(low,v.set(0,y,z).applyQuaternion(q[j]).add(p[j]).y);
  }
  height[name]+=-low/c.n;
  for(let j=0;j<15;j++){
   m.makeRotationFromQuaternion(q[j]);v.copy(at[j]).applyMatrix4(m);const e=m.elements,t=[p[j].x-v.x,p[j].y-v.y-low,p[j].z-v.z];
   for(let r=0;r<3;r++)out.set([e[r],e[r+4],e[r+8],t[r]],((f*15+j)*3+r)*4);
  }
 }}
 const t=new T.DataTexture(out,45,n,T.RGBAFormat,T.FloatType);t.needsUpdate=true;return {table:t,height};
}
// Colour zones: 0 top, 1 trousers, 2 hair, 3 skin, 4 calves, 5 forearms, -1 fixed colour.
const looks={court:1,long:2,chignon:3,paille:4,jupe:5,barbe:6,lunettes:7,sac:8,telephone:9,tablier:10,brasnus:11,mollets:12};
function body(){
 const pos=[],nor=[],col=[],bone=[],zone=[],ids=[],solidOnly=[],tint=new T.Color();
 function add(points,faces,{z=-1,c=0xffffff,only=0,line=1,w}){
  let volume=0;const a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3();
  for(let i=0;i<faces.length;i+=3){a.fromArray(points[faces[i]]);b.fromArray(points[faces[i+1]]);d.fromArray(points[faces[i+2]]);volume+=a.dot(b.cross(d))}
  if(volume<0)for(let i=0;i<faces.length;i+=3)[faces[i],faces[i+1]]=[faces[i+1],faces[i]];
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));g.setIndex(faces);g.computeVertexNormals();const n=g.attributes.normal;tint.set(c);
  for(const outline of line?[0,1]:[0]){
   const first=pos.length/3;
   points.forEach((p,i)=>{pos.push(...p);nor.push(n.getX(i)*(outline?line:1),n.getY(i)*(outline?line:1),n.getZ(i)*(outline?line:1));
    if(outline)col.push(-Math.max(.01,tint.r),tint.g,tint.b);else col.push(tint.r,tint.g,tint.b);bone.push(...w(p));zone.push(z,only)});
   if(!outline&&line>=.7)solidOnly.push(...faces.map(i=>i+first));
   for(let i=0;i<faces.length;i+=3)outline?ids.push(first+faces[i],first+faces[i+2],first+faces[i+1]):ids.push(first+faces[i],first+faces[i+1],first+faces[i+2]);
  }
 }
 // Rings: [y, half width, half depth, z, x].
 function tube(rings,seg,o){
  const pts=[],f=[];rings.forEach(([y,a,b,cz=0,cx=0],j)=>{for(let i=0;i<seg;i++){const t=(i+.5)/seg*PI*2;pts.push([cx+Math.cos(t)*a,y,cz+Math.sin(t)*b]);if(j){const l=(j-1)*seg+i,k=(j-1)*seg+(i+1)%seg;f.push(l,k,l+seg,k,k+seg,l+seg)}}});
  const top=pts.length,last=(rings.length-1)*seg;for(const [y,,,cz=0,cx=0] of [rings[0],rings.at(-1)])pts.push([cx,y,cz]);
  for(let i=0;i<seg;i++)f.push(top,(i+1)%seg,i,top+1,last+i,last+(i+1)%seg);add(pts,f,o);
 }
 function ball(x,y,z,a,b,c,o,seg=7){tube([[y+b,a*.3,c*.3,z,x],[y+b*.7,a*.74,c*.74,z,x],[y,a,c,z,x],[y-b*.7,a*.74,c*.74,z,x],[y-b,a*.3,c*.3,z,x]],seg,o)}
 const on=j=>()=>[j,j,1],between=(a,b,hi,lo)=>([,y])=>[a,b,smooth(lo,hi,y)],HEAD={w:on(2)};
 // Shirt, belt, skirt.
 tube([[.575,.052,.056,-.006],[.548,.1,.07,-.002],[.51,.165,.09],[.45,.19,.112],[.35,.182,.118],[.22,.163,.112],[.1,.158,.112,.004],[.02,.166,.12,.01],[-.03,.18,.137,.012]],9,{z:0,w:between(1,0,.26,.04)});
 tube([[.02,.15,.11,.01],[-.05,.165,.12,.012],[-.1,.135,.105,.01],[-.135,.05,.05,.006]],9,{z:1,w:on(0),line:.8});
 tube([[.06,.162,.117,.008],[-.06,.19,.14,.01],[-.25,.215,.175,.008],[-.45,.235,.2,.005],[-.56,.245,.212,.004],[-.555,.2,.17,.004]],10,{z:1,only:looks.jupe,w:([x,y])=>[x>0?3:9,0,smooth(-.02,-.5,y)*.85*smooth(0,.12,Math.abs(x))]});
 tube([[.3,.12,.03,-.105],[.1,.165,.04,-.1],[-.1,.175,.045,-.105],[-.36,.18,.04,-.11]],8,{c:0xfff3d9,only:looks.tablier,w:between(1,0,.26,.04)});
 for(const [k,j] of [[1,3],[-1,9]]){
  const X=k*.091,S=k*.219,leg=(y,a,b,z=0,x=X)=>[y,a,b,z,x];
  tube([leg(.03,.066,.09,.012,X*.95),leg(-.1,.088,.108,.008),leg(-.26,.078,.092),leg(-.4,.064,.074),leg(-.449,.061,.07),leg(-.5,.058,.066,.002)],7,{z:1,w:([,y])=>y>-.36?[j,0,smooth(.05,-.1,y)*.5+.5]:[j,j+1,smooth(-.5,-.4,y)]});
  tube([leg(-.47,.052,.058,.002),leg(-.58,.055,.064,.012),leg(-.74,.046,.05,.01),leg(-.86,.045,.05,.006),leg(-.9,.043,.05,.004)],7,{z:4,w:between(j+1,j+2,-.8,-.9)});
  tube([leg(-.865,.042,.05,.008),leg(-.91,.048,.085,-.018),leg(-.95,.054,.13,-.05),leg(-.985,.057,.137,-.052),leg(-1.004,.053,.13,-.052)],7,{c:k>0?0xf4ead9:0xf4ead9,w:on(j+2)});
  tube([leg(.512,.03,.045,0,k*.17),leg(.49,.055,.066,0,k*.2),leg(.44,.06,.072,0,S),leg(.34,.056,.066,0,S),leg(.23,.054,.062,0,S)],7,{z:0,w:([,y])=>[j+3,1,smooth(.52,.43,y)]});
  tube([leg(.25,.042,.047,0,S),leg(.15,.041,.044,0,S),leg(.04,.039,.043,-.002,S),leg(-.12,.029,.034,0,S)],6,{z:5,w:between(j+3,j+4,.2,.1)});
  tube([leg(-.11,.022,.028,0,S),leg(-.17,.023,.04,-.003,S),leg(-.24,.019,.04,-.004,S),leg(-.3,.012,.026,-.004,S)],5,{z:3,w:on(j+5)});
  ball(S-k*.012,-.2,-.045,.012,.038,.014,{z:3,w:on(j+5),line:.5},5);
  ball(k*.091,.69,-.021,.012,.028,.018,{z:3,...HEAD,line:.5},5);
  ball(k*.036,.704,-.122,.014,.019,.009,{c:0x2a1b22,...HEAD,line:0},6);
  ball(k*.037,.741,-.126,.022,.0055,.008,{z:2,...HEAD,line:0},5);
  tube([[.725,.029,.006,-.137,k*.038],[.71,.032,.007,-.139,k*.038],[.688,.024,.006,-.138,k*.038]],7,{c:0x20243a,only:looks.lunettes,...HEAD,line:.4});
 }
 // Neck and head, as on the runner.
 const f=(y,a,b,z)=>[.626+y,a,b,-.029+z];
 tube([f(.02,.05,.056,.012),f(-.05,.05,.055,.018),f(-.11,.06,.064,.024)],9,{z:3,w:between(2,1,.63,.55),line:.7});
 tube([f(.225,.03,.04,.012),f(.2,.072,.085,.01),f(.16,.09,.106,.006),f(.12,.093,.109,.001),f(.08,.0905,.105,-.006),f(.045,.0855,.098,-.014),f(.01,.077,.085,-.026),f(-.02,.064,.07,-.04),f(-.044,.048,.05,-.056),f(-.062,.014,.014,-.07)],10,{z:3,...HEAD});
 ball(0,.668,-.139,.011,.022,.014,{z:3,...HEAD,line:.4},5);ball(0,.628,-.131,.021,.0045,.006,{c:0x8a3a3a,...HEAD,line:0},6);
 const crown=[f(.24,.02,.022,.016),f(.226,.058,.068,.016),f(.2,.086,.098,.014),f(.165,.099,.111,.014),f(.13,.102,.1,.024)];
 tube([...crown,f(.09,.098,.082,.038),f(.045,.09,.064,.048),f(.012,.06,.045,.048)],9,{z:2,only:looks.court,...HEAD});
 tube([...crown,f(.08,.106,.09,.036),f(-.02,.108,.08,.05),f(-.12,.1,.062,.068),f(-.2,.07,.035,.08)],9,{z:2,only:looks.long,w:([,y])=>[2,1,smooth(.44,.6,y)*.8+.2]});
 tube([...crown,f(.09,.098,.082,.038),f(.045,.088,.06,.048),f(.02,.05,.04,.05)],9,{z:2,only:looks.chignon,...HEAD});ball(0,.84,.075,.052,.048,.05,{z:2,only:looks.chignon,...HEAD});
 tube([[.638,.05,.02,-.112],[.622,.07,.042,-.098],[.596,.062,.05,-.09],[.565,.03,.028,-.095]],9,{z:2,only:looks.barbe,...HEAD,line:.6});
 // Straw hat over short hair.
 tube([f(.27,.05,.055,.012),f(.262,.082,.09,.012),f(.19,.103,.115,.012),f(.17,.115,.128,.012),f(.165,.205,.215,.008),f(.152,.207,.217,.008),f(.158,.1,.11,.01)],12,{c:0xf0cf85,only:looks.paille,...HEAD});
 tube([f(.2,.103,.115,.012),f(.198,.108,.12,.012),f(.175,.112,.125,.012),f(.173,.105,.117,.012)],10,{z:0,only:looks.paille,...HEAD,line:0});
 // Shoulder bag and phone.
 tube([[-.02,.045,.13,.02,.275],[-.06,.05,.15,.02,.28],[-.33,.05,.17,.02,.285],[-.36,.04,.15,.02,.285]],8,{c:0xe9c48c,only:looks.sac,w:on(0)});
 tube([[.53,.012,.02,.0,.15],[.3,.012,.02,.0,.245],[-.03,.012,.02,.01,.275]],5,{c:0xb9834f,only:looks.sac,w:between(1,0,.26,.04),line:.4});
 tube([[-.13,.008,.036,-.01,.196],[-.285,.008,.036,-.01,.196]],6,{c:0x20243a,only:looks.telephone,w:on(8),line:.6});
 const g=new T.InstancedBufferGeometry();
 for(const [k,list,n] of [['position',pos,3],['normal',nor,3],['color',col,3],['bone',bone,3],['zone',zone,2]])g.setAttribute(k,new T.Float32BufferAttribute(list,n));
 g.setIndex(ids);const low=new T.InstancedBufferGeometry();for(const k of ['position','normal','color','bone','zone'])low.setAttribute(k,g.attributes[k]);low.setIndex(solidOnly);return [g,low];
}
const skin=`attribute vec3 bone;attribute vec2 zone;attribute vec4 clip;attribute vec4 tints;attribute vec4 look;uniform highp sampler2D poses;uniform float clock;
 mat4 pose0;bool worn;vec3 neck0;
 mat4 row0(int j,int f){vec4 a=texelFetch(poses,ivec2(j*3,f),0),b=texelFetch(poses,ivec2(j*3+1,f),0),c=texelFetch(poses,ivec2(j*3+2,f),0);return transpose(mat4(a,b,c,vec4(0.,0.,0.,1.)));}
 mat4 joint0(float j,int a,int b,float k){return row0(int(j+.5),a)*(1.-k)+row0(int(j+.5),b)*k;}
 void prepare(){
  worn=zone.y<.5||mod(floor(look.y/exp2(zone.y)),2.)>.5;
  float f=fract(clip.z+clock*clip.w)*clip.y;int a=int(clip.x+floor(f)),b=int(clip.x+mod(floor(f)+1.,clip.y));float k=fract(f);
  pose0=joint0(bone.x,a,b,k);if(bone.z<.999)pose0=pose0*bone.z+joint0(bone.y,a,b,k)*(1.-bone.z);
  // The head, and a little of the chest, turn towards the runner.
  float turn=look.x*(bone.x>1.5&&bone.x<2.5?.75*bone.z+.25:bone.x<1.5&&bone.x>.5?.22*bone.z:0.);
  if(abs(turn)>.001){vec3 n=(joint0(1.,a,b,k)*vec4(0.,.55,0.,1.)).xyz;float c=cos(turn),s=sin(turn);mat4 r=mat4(c,0.,-s,0.,0.,1.,0.,0.,s,0.,c,0.,0.,0.,0.,1.);r[3].xyz=n-mat3(r)*n;pose0=r*pose0;}
 }`;
export function makeCrowd(scene){
 const {table,height}=poses(),clock={value:0},[g,low]=body(),most=48;
 const sheet=()=>Object.fromEntries(['mat','clip','tints','look'].map(k=>[k,new T.InstancedBufferAttribute(new Float32Array(most*(k==='mat'?16:4)),k==='mat'?16:4).setUsage(T.DynamicDrawUsage)]));
 // Far away, the same bodies without ink, faces or cast shadow.
 const spec=sheet(),plain=sheet(),bare=low.clone();for(const k in low.attributes)bare.setAttribute(k,low.attributes[k]);for(const k of ['clip','tints','look'])bare.setAttribute(k,plain[k]);
 for(const k of ['clip','tints','look']){g.setAttribute(k,spec[k]);low.setAttribute(k,spec[k])}
 const material=cel({vertexColors:true},{rim:true}),shade=material.onBeforeCompile;
 material.onBeforeCompile=s=>{
  shade(s);Object.assign(s.uniforms,{poses:{value:table},clock});
  s.vertexShader=skin+`
   vec3 paint0(float c){return pow(vec3(floor(c/65536.),mod(floor(c/256.),256.),mod(c,256.))/255.,vec3(2.2));}\n`+s.vertexShader
   .replace('#include <color_vertex>',`prepare();vColor=vec3(abs(color.r),color.g,color.b);
    {float z=zone.x;if(z>-.5){if(z>4.5)z=mod(floor(look.y/${2**looks.brasnus}.),2.)>.5?3.:0.;else if(z>3.5)z=mod(floor(look.y/${2**looks.mollets}.),2.)>.5?3.:1.;
     vColor=paint0(z<.5?tints.x:z<1.5?tints.y:z<2.5?tints.z:tints.w);}}`)
   .replace('#include <beginnormal_vertex>','vec3 objectNormal=mat3(pose0)*normal;')
   .replace('#include <begin_vertex>','vec3 transformed=worn?(pose0*vec4(position,1.)).xyz:vec3(0.,.3,0.);');
 };
 material.customProgramCacheKey=()=>'foule';
 const people=new T.InstancedMesh(g,material,most);people.instanceMatrix=spec.mat;const others=new T.InstancedMesh(bare,material,most);others.instanceMatrix=plain.mat;for(const o of [people,others]){o.receiveShadow=true;o.frustumCulled=false;scene.add(o)}
 // Shadows: the same bodies pressed on the ground. The first pass marks the pixels in the alpha channel,
 // the second one darkens each of them once and restores it, so that overlapping limbs do not add up.
 const flat=(front,extra)=>new T.ShaderMaterial({uniforms:{poses:{value:table},clock,toSun:light.toSun},transparent:true,depthWrite:false,blending:T.CustomBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,...extra,
  vertexShader:skin+`uniform vec3 toSun;attribute vec3 color;varying float strong;void main(){prepare();vec4 w=modelMatrix*instanceMatrix*vec4(worn?(pose0*vec4(position,1.)).xyz:vec3(0.,.3,0.),1.);
   float base=instanceMatrix[3].y,h=max(0.,w.y-base);w.xz-=toSun.xz/toSun.y*h;w.y=base+.014;strong=look.z;gl_Position=projectionMatrix*viewMatrix*w;if(color.r<0.||look.z<.02)gl_Position=vec4(0.,0.,-9.,1.);}`.replace('attribute vec3 color;',''),
  fragmentShader:front});
 const mark=flat('varying float strong;void main(){gl_FragColor=vec4(0.,0.,0.,1.-.6*strong);}',{blendSrc:T.ZeroFactor,blendDst:T.OneFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.ZeroFactor});
 const dark=flat('varying float strong;void main(){gl_FragColor=vec4(.075,.045,.12,1.);}',{blendSrc:T.OneMinusDstAlphaFactor,blendDst:T.DstAlphaFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.ZeroFactor});
 const cast=[mark,dark].map((m,i)=>{m.vertexColors=true;const o=new T.InstancedMesh(low,m,most);o.instanceMatrix=spec.mat;o.frustumCulled=false;o.renderOrder=5+i;scene.add(o);return o});
 // Soft contact under the feet, in the sun as in the shade.
 const spot=new T.InstancedMesh(new T.CircleGeometry(.36,16).rotateX(-PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3,
  vertexShader:'varying vec2 at;void main(){at=position.xz/.36;gl_Position=projectionMatrix*viewMatrix*(modelMatrix*instanceMatrix*vec4(position.x,.012,position.z,1.));}',fragmentShader:'varying vec2 at;void main(){gl_FragColor=vec4(.07,.04,.12,.42*smoothstep(1.,.15,length(at)));}'}),most);
 spot.instanceMatrix=spec.mat;spot.frustumCulled=false;spot.renderOrder=4;scene.add(spot);
 const folk=cast_(line?'toits':city?'ville':'place',height);
 const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),v=new T.Vector3(),k=new T.Vector3(),view=new T.Vector3(),blocks=objects.filter(o=>o.kind==='tower'||o.kind==='wall'||o.kind==='gate');
 const sun=sunPlan.map(a=>a/Math.hypot(...sunPlan));
 // Is this point in the sun? Obstacles are boxes.
 function lit(x,s,y){
  for(const o of blocks){let a=.05,b=60;const y0=o.y||0;for(const [p,d,lo,hi] of [[x,sun[0],o.x-o.w/2,o.x+o.w/2],[s,sun[1],o.s-o.d/2,o.s+o.d/2],[y,sun[2],y0+(o.kind==='gate'?1.3:0),y0+o.h]]){const u=(lo-p)/d,w=(hi-p)/d;a=Math.max(a,Math.min(u,w));b=Math.min(b,Math.max(u,w))}if(a<b)return 0}
  return 1;
 }
 let turn=0,shown=[];
 function update(p,t,dt,camera){
  clock.value=t;camera.getWorldDirection(view);let n=0,n2=0;turn++;shown=[];
  const vx=Math.sin(p.yaw)*p.v,vs=Math.cos(p.yaw)*p.v;
  folk.forEach((f,i)=>{
   if(f.path){
    // Follow the route; stop for a moment when the runner cuts it.
    const near=Math.hypot(p.x-f.x,p.s-f.s)<1.5&&Math.abs(p.floor-f.y)<1.2;f.pace+=((near?.25:1)-f.pace)*Math.min(1,dt*5);
    f.at+=f.speed*f.pace*dt;f.phase+=f.rate*f.pace*dt;const [x,s,a]=f.path(f.at);f.yaw+=wrap(a-f.yaw)*Math.min(1,dt*3.5);f.hx=x+Math.cos(f.yaw)*f.aside;f.hs=s-Math.sin(f.yaw)*f.aside;
   }else f.phase+=f.rate*dt;
   const dx=f.hx+f.ox-p.x,ds=f.hs+f.os-p.s,level=Math.abs(p.y-f.y)<1.9;
   if(!f.fixed){
    // Step out of the way: look at the closest approach within the next half second.
    let tx=0,ts=0,rush=2.2;
    if(level&&Math.hypot(dx,ds)<5.5){
     // Facing a runner, always sideways: never pushed along in front.
     const w=p.v*p.v,run=w>.6,ahead=run?(dx*vx+ds*vs)/w:0,nx=run?-vs/p.v:0,ns=run?vx/p.v:0,off=dx*nx+ds*ns;
     const c=run?ahead>.75||ahead<-.12?9:Math.abs(off):Math.hypot(dx,ds);
     if(c<.95){
      if(c>.12||!f.way)f.way=run?(off>=0?1:-1):1;
      const ax=run?nx*f.way:c>.02?dx/c:1,as=run?ns*f.way:c>.02?ds/c:0,more=run?1-off*f.way:1-c;tx=f.ox+ax*more;ts=f.os+as*more;rush=13;
      if(solid(f.hx+tx,f.hs+ts,f.y,.24)){f.way=-f.way;const back=run?1+off*f.way*-1:0;tx=f.ox-ax*back;ts=f.os-as*back;if(!run||solid(f.hx+tx,f.hs+ts,f.y,.24)){tx=f.ox;ts=f.os}}
     }else{
      // Nor does anyone stand between the camera and the runner.
      const lx=camera.position.x-p.x,ls=-camera.position.z-p.s,long=Math.hypot(lx,ls)||1,u=(dx*lx+ds*ls)/long,side=(dx*-ls+ds*lx)/long;
      if(u>.2&&u<long+.8&&Math.abs(side)<1.15){
       if(Math.abs(side)>.12||!f.aim)f.aim=side>=0?1:-1;const more=(1.15-side*f.aim)*f.aim;tx=f.ox-ls/long*more;ts=f.os+lx/long*more;rush=7;if(solid(f.hx+tx,f.hs+ts,f.y,.24)){tx=f.ox;ts=f.os}
      }else if(Math.hypot(dx,ds)<2.4||u>0&&u<long+.8&&Math.abs(side)<1.6){tx=f.ox;ts=f.os}
     }
    }
    const go=1-Math.exp(-rush*dt);f.ox+=clamp(tx-f.ox,-1,1)*go;f.os+=clamp(ts-f.os,-1,1)*go;
   }
   f.x=f.hx+f.ox;f.s=f.hs+f.os;
   const cx=f.x-camera.position.x,cy=f.y+.9-camera.position.y,cz=-f.s-camera.position.z,far=Math.hypot(cx,cy,cz)*(line?.6:1),front=cx*view.x+cy*view.y+cz*view.z;
   const away=Math.hypot(f.x-p.x,f.s-p.s),side=wrap(Math.atan2(p.x-f.x,p.s-f.s)-f.yaw);
   const want=away<8&&Math.abs(p.y-f.y)<4&&Math.abs(side)<2.3?-clamp(side,-1.15,1.15):0;f.look+=(want-f.look)*Math.min(1,dt*(want?7:2.5));
   if(solid(f.x,f.s,f.y,.16)){f.ox*=.85;f.os*=.85}
   if(far>46||front<-1.2||far<.95)return;const to=far<17?spec:plain,at=far<17?n++:n2++;
   if(f.sun===undefined||(f.path&&(turn+i)%14===0)){const l=f.shaded?0:lit(f.x,f.s,f.y+.7);f.sunny=l;f.sun??=l}
   f.sun+=(f.sunny-f.sun)*Math.min(1,dt*6);
   m.compose(v.set(f.x,f.y,-f.s),q.setFromEuler(e.set(0,-f.yaw,0)),k.setScalar(f.size)).toArray(to.mat.array,at*16);
   const c=clips[f.clip];to.clip.setXYZW(at,c.first,c.n,((f.phase%1)+1)%1,0);to.tints.setXYZW(at,...f.tints);to.look.setXYZW(at,f.look,f.mask,f.sun*(1-smooth(14.5,17,far)),0);shown.push(f);
  });
  for(const a of [...Object.values(spec),...Object.values(plain)])a.needsUpdate=true;others.count=n2;people.count=spot.count=n;for(const o of cast)o.count=n;
 }
 return {update,folk,get shown(){return shown}};
}
// Who is where. Places are checked against the obstacles by outils/verifier-foule.mjs.
export function cast_(level,height){
 let seed=5179;const r=()=>(seed=(seed*16807)%2147483647)/2147483647,pick=a=>a[Math.floor(r()*a.length)],folk=[];
 const tops=[0xf26b4e,0x2f9a94,0xffd27a,0xf4efe6,0x5a86c8,0xf08aa8,0x86a860,0x3b4a78,0xe9a44c],legs=[0x35477a,0xe6d2b0,0x4a4458,0x7a8fb5,0xf2ead9,0x6b5a4a,0x2f6f73],hairs=[0x241a24,0x4a2c22,0x8a5a30,0xd9a95a,0xb8b4bc,0x6a3028],skins=[0xe9b088,0xe0a478,0xb87850,0x8a5238,0x6b3d2c,0xefbc94];
 function person(x,s,y,yaw,clip,o={}){
  const woman=o.woman??r()<.5,worn=[],hat=r()<.2;
  if(hat)worn.push('paille',woman?'chignon':'court');else worn.push(woman?pick(['long','long','chignon']):'court');if(hat&&woman)worn.splice(1,1);
  if(woman&&!o.fixed&&r()<.55)worn.push('jupe','mollets');else if(r()<.3)worn.push('mollets');
  if(!woman&&r()<.35)worn.push('barbe');if(r()<.3)worn.push('lunettes');if(r()<.75)worn.push('brasnus');if(!o.fixed&&(clip==='stroll'||clip==='walk')&&r()<.45)worn.push('sac');
  worn.push(...(o.wear||[]));
  // Neighbours in the list never share a colour.
  const n=folk.length,top=tops[(n*4+2)%tops.length],leg=legs[(n*3+1)%legs.length];
  folk.push({hx:x,hs:s,x,s,y,yaw,clip,rate:pace[clip]*(.92+r()*.16),phase:r(),size:(woman?.94:1)*(.96+r()*.08),mask:[...new Set(worn)].reduce((a,w)=>a+2**looks[w],0),tints:[top,leg,hairs[(n*5+(r()<.3?1:0))%hairs.length],skins[(n*2+(n>>2))%skins.length]],ox:0,os:0,look:0,fixed:!!o.fixed,shaded:!!o.shaded});
  return folk.at(-1);
 }
 // Two people at a table, facing each other.
 function table([x,s,y,shaded]){person(x-.78,s,y,PI/2,pick(['chat','sit']),{fixed:true,shaded});person(x+.78,s,y,-PI/2,pick(['chat','chat','sit']),{fixed:true,shaded})}
 function walker(points,start,aside=0,o){
  const legs0=[];let total=0;points.forEach((a,i)=>{const b=points[(i+1)%points.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);legs0.push([a,b,l,total]);total+=l});
  const f=person(...points[0],points.y||0,0,pick(['stroll','walk']),o);f.speed=pace[f.clip]*f.size;f.rate=STEP;f.at=start*total;f.pace=1;
  f.path=d=>{d=((d%total)+total)%total;const [a,b,l,from]=legs0.findLast(q=>q[3]<=d+1e-9),u=l?(d-from)/l:0,yaw=Math.atan2(b[0]-a[0],b[1]-a[1]);return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,yaw]};f.aside=aside;
  [f.hx,f.hs,f.yaw]=f.path(f.at);return f;
 }
 const back=(...p)=>[...p,...p.slice(1,-1).reverse()];
 if(level==='toits'){
  for(const t of terraces)table(t);
  for(const [x,s,y,a,c,o] of [[2.5,3.4,4.2,PI,'talk'],[3.4,3.1,4.2,-PI/2-.4,'arms'],[29,4.6,4.2,PI,'phone',{wear:['telephone']}],[41.5,4.2,3.9,PI-.4,'arms'],[56,3.6,3.9,PI,'talk'],[84,3.8,4.4,PI,'phone',{wear:['telephone']}],[94,5,4.4,PI,'arms'],[116,3.6,4.4,PI-.5,'talk'],[117,3.2,4.4,-PI/2-.5,'arms'],[131,4,4.4,PI,'arms'],[191.4,3.4,4.5,PI,'talk',{wear:['tablier'],woman:false}],[222,3.7,4.5,PI+.4,'arms'],[232,4,4.5,PI,'phone',{wear:['telephone']}],[248.6,4,7.2,PI,'talk'],[260,3.6,7.2,PI,'arms'],[267.5,3.8,7.8,PI,'phone',{wear:['telephone']}],[291.6,3.6,10.2,PI,'arms'],[301,3.8,10.2,PI,'talk'],[321,3.2,7,PI,'talk'],[324.6,3.4,7,PI+.4,'arms'],[326.4,2.9,7,-PI/2-.5,'talk']])person(along(x),s,y,a,c,o);
 }else if(level==='ville'){
  for(const t of terraces)table(t);
  person(10.52,-19,0,-PI/2,'arms',{fixed:true,woman:false,wear:['tablier']});
  person(-5.9,-14.7,0,.9,'talk');person(-5.1,-14,0,.9+PI,'arms');person(-15.6,-13.6,0,2.6,'phone',{wear:['telephone']});
  person(5.2,-13.55,0,PI-.3,'talk',{woman:true,wear:['tablier']});person(26,-28.9,0,PI,'rail');person(-12.6,-28.9,0,PI,'rail');person(-28.9,13,0,-PI/2,'rail');
  person(-26.3,4.2,6.6,-PI/2,'phone',{wear:['telephone']});person(12.4,24.8,7,.4,'arms');
  walker(back([9.5,6],[9.5,26.4]),.1);walker(back([-5.42,-3.4],[-5.42,5.6]),.3);
  const square=[[-8,-14.9],[-19.4,-14.6],[-19.4,-18.6],[-9,-18.6]];walker(square,.2);walker(square,.72);walker([...square].reverse(),.5);
  walker(back([-24,-28.1],[-6,-28.1]),.6);walker(back([-24,-28.1],[-6,-28.1]),.6,.72);walker(back([24,28.4],[-24,28.4]),.35);walker(back([28.2,-26],[28.2,12]),.2);
 }else{
  for(const [x,s,a] of [[-9,-28.9,PI],[13,28.9,0],[-28.9,8,-PI/2],[28.9,-14,PI/2]])person(x,s,0,a,'rail');
  person(24.6,24.4,0,.7,'talk');person(25.4,25.1,0,.7+PI,'arms');person(-24.9,-25.4,0,.5,'phone',{wear:['telephone']});
  const tour=back([-7,-27.9],[-27.9,-27.9],[-27.9,27.9],[27.9,27.9],[27.9,-27.9],[7,-27.9]);walker(tour,.02);walker(tour,.02,.72);walker(tour,.4);walker(tour,.2);walker(tour,.62);walker(tour,.86);
 }
 return folk;
}
// Double steps per second in the recorded walks.
const STEP=.75;
// Tables: [x, s, floor, under a parasol].
export const terraces=line?lineTables:[[-16.4,19.25,0,0],[-13.8,19.25,0,0],[24.6,5.6,4.8,1],[24.6,8.6,4.8,1],[7.3,-21.2,0,1],[7.3,-24,0,1]];
