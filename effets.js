import * as T from './three.module.min.js';
import {athlete} from './runner.js';
import {gates,early,late} from './course.js';
// What the rules look like in the scene: take-off ring, finish, trail and ghost.
export function makeEffects(scene){
 // Checkpoints: a column of light, stronger at its foot.
 const column=()=>{
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time:{value:0},force:{value:1},tint:{value:new T.Color(1.9,.72,.16)}},
   vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 at;uniform float time,force;uniform vec3 tint;void main(){float band=.5+.5*sin(at.y*34.-time*5.);float a=pow(1.-at.y,2.2)*(.3+.22*band)+smoothstep(.035,.0,at.y)*.6;gl_FragColor=vec4(tint,a*force);}'});
  const o=new T.Mesh(new T.CylinderGeometry(1.5,1.5,5.5,28,1,true).translate(0,2.75,0),m);o.visible=false;o.renderOrder=2;scene.add(o);return o;
 };
 const here=column();
 // Seen from the side: a ring to run into, with the gesture it asks for above it.
 const face=(g,color)=>{const o=new T.Mesh(g,new T.MeshBasicMaterial({color,transparent:true,depthTest:false,depthWrite:false,fog:false}));o.renderOrder=9;o.visible=false;scene.add(o);return o};
 const tints={tap:new T.Color(1.5,1.5,1.5),up:new T.Color(2.1,1.25,.2),bad:new T.Color(2,.3,.15)};
 const hoop={ring:face(new T.RingGeometry(.52,.6,40),0xffffff),closing:face(new T.RingGeometry(.53,.6,40),0xffffff)};
 // Where the roof will be met, closing in as it comes.
 const spotOn=[[.8,.92],[.9,1]].map(([a,b])=>{const o=face(new T.RingGeometry(a,b,44),0xffffff);o.rotation.x=-Math.PI/2;return o});
 function landing(p){
  const a=p.action?.type==='air'?p.action:null;for(const o of spotOn)o.visible=!!a;if(!a)return;
  const left=a.duration-a.t,late=left<.45;spotOn.forEach((o,i)=>{o.position.set(a.tx,a.land+.05,-a.ts);o.scale.setScalar(i?1+left*1.3:1);o.material.color.copy(late?tints.bad:tints.up);o.material.opacity=(i?.55:.95)*Math.min(1,a.t*5)});
 }
 function sign(p,next,order){
  const show=next&&!next.air&&p.action?.type!=='air'&&next.eta<2.2&&next.left>-1.7;for(const o of [hoop.ring,hoop.closing])o.visible=!!show;if(!show)return;
  const x=next.x,y=next.floor+1.02,k=Math.max(0,next.eta),c=next.eta<-late?tints.bad:tints.tap,now=order?.set||!p.action&&next.eta<=early&&next.eta>=-late;
  hoop.ring.position.set(x,y,.2);hoop.closing.position.set(x,y,.2);hoop.closing.scale.setScalar(1+k*1.5);
  hoop.ring.material.color.copy(now?tints.up:c);hoop.closing.material.color.copy(now?tints.up:c);hoop.ring.material.opacity=now?1:.6;hoop.closing.material.opacity=Math.max(0,.8-k*1.7);
 }
 // Trail behind the runner
 const n=26,path=[],trail=new T.BufferGeometry(),pos=new Float32Array(n*6),fade=new Float32Array(n*2),ids=[];
 for(let i=0;i<n;i++){fade[i*2]=fade[i*2+1]=(1-i/(n-1))**1.5;if(i)ids.push(i*2-2,i*2-1,i*2,i*2,i*2-1,i*2+1)}
 trail.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));trail.setAttribute('fade',new T.BufferAttribute(fade,1));trail.setIndex(ids);
 const tail=new T.Mesh(trail,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{force:{value:0},hot:{value:0}},
  vertexShader:'attribute float fade;varying float f;void main(){f=fade;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying float f;uniform float force,hot;void main(){gl_FragColor=vec4(mix(mix(vec3(1.4,.25,.1),vec3(1.7,.1,.75),hot),mix(vec3(2.1,1.2,.35),vec3(2.7,1.7,.55),hot),f),f*force*.55);}'}));
 tail.frustumCulled=false;scene.add(tail);
 // Each figure bursts: a ring that opens and sparks thrown backwards. Ablaze, the feet keep throwing some.
 const waves=[0,1,2].map(()=>Object.assign(face(new T.RingGeometry(.86,1,44),0xffffff),{at:9}));let wave=0,due=0,hot=0;
 const sparks=Array.from({length:44},()=>({t:9,life:1})),flakes=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:new T.Color(2.4,1.35,.35),side:T.DoubleSide,fog:false}),sparks.length);let turn=0;
 flakes.frustumCulled=false;flakes.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(flakes);
 const M=new T.Matrix4(),Q=new T.Quaternion(),Z=new T.Vector3(0,0,1),V=new T.Vector3(),K=new T.Vector3();
 const spark=(x,y,z,vx,vy,life)=>Object.assign(sparks[turn++%sparks.length],{t:0,life,x,y,z,vx,vy});
 function burst(x,y,z,force){
  const o=waves[wave++%3];o.at=0;o.force=force;o.position.set(x,y,z-.3);o.material.color.copy(force>.9?tints.up:tints.tap);
  for(let i=0,n=Math.round(4+force*8+hot*4);i<n;i++){const a=2.2+2.1*(i+Math.random())/n,v=(3+4*Math.random())*(.6+.5*force);spark(x,y,z+.25-.5*Math.random(),Math.cos(a)*v+3,Math.sin(a)*v+1.5,.28+.25*Math.random())}
 }
 function glitter(p,y,dt){
  if(hot>.5&&!p.down&&(due-=dt)<0){due=.035;spark(p.x-.25,y-.75+Math.random()*.9,-p.s+.3-.6*Math.random(),p.v*.35-Math.random()*2,.4+Math.random()*1.8,.3+.3*Math.random())}
  for(const o of waves){o.at+=dt;const u=o.at/.34;if(o.visible=u<1){o.scale.setScalar(.35+(1.1+o.force*.9)*(1-(1-u)**3));o.material.opacity=(1-u)**1.5*(.35+.5*o.force)}}
  sparks.forEach((s,i)=>{s.t+=dt;const u=s.t/s.life;if(u>=1){flakes.setMatrixAt(i,M.makeScale(0,0,0));return}
   s.vy-=9*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;flakes.setMatrixAt(i,M.compose(V.set(s.x,s.y,s.z),Q.setFromAxisAngle(Z,Math.atan2(s.vy,s.vx)),K.set(.1+.03*Math.hypot(s.vx,s.vy),.035*(1-u)+.004,1)))});
  flakes.instanceMatrix.needsUpdate=true;
 }
 // Ghost: the same body, as a pale silhouette.
 let ghost=null;
 function makeGhost(){
  const known=new Set(scene.children),pose=athlete(scene),parts=scene.children.filter(o=>!known.has(o)),fadeIn={value:0};
  const m=new T.MeshBasicMaterial({color:0xffffff,transparent:true,fog:false});
  m.onBeforeCompile=s=>{
   s.uniforms.fadeIn=fadeIn;
   s.vertexShader='attribute vec3 color;varying vec3 vN;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vN=normalize(transformedNormal);if(color.r<0.)gl_Position=vec4(0.,0.,-9.,1.);');
   s.fragmentShader='varying vec3 vN;uniform float fadeIn;\n'+s.fragmentShader.replace('#include <opaque_fragment>','float edge=1.-abs(normalize(vN).z);outgoingLight=mix(vec3(.16,.5,1.),vec3(.75,1.25,1.7),edge*edge);diffuseColor.a=mix(.3,.95,edge*edge)*fadeIn;\n#include <opaque_fragment>');
  };
  let blob;for(const o of parts)o.traverse(q=>{if(q.isSkinnedMesh){q.material=m;q.castShadow=false}else if(q.isMesh)blob=q});
  return {pose,parts,blob,fadeIn};
 }
 return {
  burst,
  update({p,y,t,dt,fire,camera,next,order,race,flow,ghostRunner}){
   sign(p,next,order);landing(p);hot=fire;glitter(p,y,dt);
   const g=race.done?null:gates.at(-1);here.visible=!!g;if(g){here.position.set(g[0],g[2]+.02,-g[1]);here.material.uniforms.time.value=t}
   path.unshift([p.x-.12,y+.12,-p.s-.22]);if(path.length>n||path.length>1&&Math.hypot(path[0][0]-path[1][0],path[0][2]-path[1][2])>2)path.length=Math.min(path.length,path.length>n?n:1);
   for(let i=0;i<n;i++){const q=path[Math.min(i,path.length-1)],h=(.2+hot*(.2+.07*Math.sin(t*23-i*.9)))*(1-i/n)*Math.min(1,.25+i/6)+.02;pos.set([q[0],q[1]-h,q[2],q[0],q[1]+h,q[2]],i*6)}
   trail.attributes.position.needsUpdate=true;tail.material.uniforms.hot.value=hot;tail.material.uniforms.force.value=Math.max(p.boost>0?1.6:Math.max(0,flow-.2)*1.25,hot*1.5,p.action?.type==='air'?1.3:0);tail.visible=flow>.2||p.boost>0||hot>.05||p.action?.type==='air';
   if(ghostRunner){
    ghost??=makeGhost();const d=Math.hypot(ghostRunner.x-p.x,ghostRunner.s-p.s);
    ghost.pose(ghostRunner,t);ghost.blob.visible=false;
    // Neither over the runner nor across the lens.
    const lens=Math.hypot(ghostRunner.x-camera.position.x,-ghostRunner.s-camera.position.z);
    ghost.fadeIn.value=Math.min(1,Math.max(0,(d-.5)/1.4))*Math.min(1,Math.max(0,(lens-2.2)/2.2));
   }
   if(ghost)for(const o of ghost.parts)if(o!==ghost.blob)o.visible=!!ghostRunner;
  },
  clear(){path.length=0}
 };
}
