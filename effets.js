import * as T from './three.module.min.js';
import {athlete} from './runner.js';
import {gates} from './course.js';
import {shortcuts} from './quartier.js';
import {city,line} from './arena.js';
// What the rules look like in the scene: take-off ring, checkpoints, trail and ghost.
export function makeEffects(scene){
 const flat=(color,opacity)=>new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide,fog:false});
 const ring=(a,b,m)=>{const o=new T.Mesh(new T.RingGeometry(a,b,40),m);o.rotation.x=-Math.PI/2;o.visible=false;o.renderOrder=3;scene.add(o);return o};
 const goal=ring(.4,.47,flat(0xffffff,.85)),closing=ring(.42,.47,flat(0xffffff,.9));
 const white=new T.Color(0xffffff),gold=new T.Color(2.2,1.35,.25);
 // Checkpoints: a column of light, stronger at its foot.
 const column=()=>{
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time:{value:0},force:{value:1},tint:{value:new T.Color(1.9,.72,.16)}},
   vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 at;uniform float time,force;uniform vec3 tint;void main(){float band=.5+.5*sin(at.y*34.-time*5.);float a=pow(1.-at.y,2.2)*(.3+.22*band)+smoothstep(.035,.0,at.y)*.6;gl_FragColor=vec4(tint,a*force);}'});
  const o=new T.Mesh(new T.CylinderGeometry(1.5,1.5,5.5,28,1,true).translate(0,2.75,0),m);o.visible=false;o.renderOrder=2;scene.add(o);return o;
 };
 const here=column(),then=column();then.material.uniforms.force.value=.3;
 // Golden arrows where a surge opens a shortcut: brighter once the gauge allows it.
 const gilt=flat(new T.Color(2.1,1.25,.2),.5),arrow=new T.Shape([[-.62,-.3],[0,.32],[.62,-.3],[.62,.06],[0,.68],[-.62,.06]].map(q=>new T.Vector2(...q)));
 const arrows=city&&!line?shortcuts.flatMap(([x,s,y,a])=>[0,1,2].map(i=>{const o=new T.Mesh(new T.ShapeGeometry(arrow),gilt),d=(i-2)*1.05-.75;o.rotation.set(-Math.PI/2,0,-a);o.position.set(x+Math.sin(a)*d,y+.03,-s-Math.cos(a)*d);o.renderOrder=3;scene.add(o);return o})):[];
 // Seen from the side: a ring to run into, with the gesture it asks for above it.
 const face=(g,color)=>{const o=new T.Mesh(g,new T.MeshBasicMaterial({color,transparent:true,depthTest:false,depthWrite:false,fog:false}));o.renderOrder=9;o.visible=false;scene.add(o);return o};
 const tints={tap:new T.Color(1.5,1.5,1.5),up:new T.Color(2.1,1.25,.2),low:new T.Color(.3,1.5,2)};
 const hoop=line&&{ring:face(new T.RingGeometry(.52,.6,40),0xffffff),closing:face(new T.RingGeometry(.53,.6,40),0xffffff),marks:[0,1].map(()=>face(new T.ShapeGeometry(arrow),0xffffff))};
 function sign(p,next,t){
  const show=next&&next.eta<1.7&&next.left>-.35;for(const o of [hoop.ring,hoop.closing,...hoop.marks])o.visible=!!show;if(!show)return;
  const x=p.x+next.left,y=p.floor+1.02,k=Math.max(0,next.eta),c=tints[next.ask]??tints.tap,now=k<.13;
  hoop.ring.position.set(x,y,.2);hoop.closing.position.set(x,y,.2);hoop.closing.scale.setScalar(1+k*1.7);
  hoop.ring.material.color.copy(now?tints.up:c);hoop.closing.material.color.copy(now?tints.up:c);hoop.ring.material.opacity=.95;hoop.closing.material.opacity=Math.max(0,.9-k*.5);
  const way=next.ask==='low'?-1:1,some=next.ask!=='tap'||next.bold;
  hoop.marks.forEach((o,i)=>{o.visible=some;o.position.set(x,y+way*0+1.02+i*.3+(way>0?.09:-.09)*Math.sin(t*9),.2);o.rotation.z=way>0?0:Math.PI;o.scale.setScalar(.62);o.material.color.copy(next.ask==='tap'?tints.up:c);o.material.opacity=next.ask==='tap'?.75:1});
 }
 // Trail behind the runner
 const n=26,path=[],trail=new T.BufferGeometry(),pos=new Float32Array(n*6),fade=new Float32Array(n*2),ids=[];
 for(let i=0;i<n;i++){fade[i*2]=fade[i*2+1]=(1-i/(n-1))**1.5;if(i)ids.push(i*2-2,i*2-1,i*2,i*2,i*2-1,i*2+1)}
 trail.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));trail.setAttribute('fade',new T.BufferAttribute(fade,1));trail.setIndex(ids);
 const tail=new T.Mesh(trail,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{force:{value:0}},
  vertexShader:'attribute float fade;varying float f;void main(){f=fade;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying float f;uniform float force;void main(){gl_FragColor=vec4(mix(vec3(1.4,.25,.1),vec3(2.1,1.2,.35),f),f*force*.55);}'}));
 tail.frustumCulled=false;scene.add(tail);
 // Ghost: the same body, as a pale silhouette.
 let ghost=null;
 function makeGhost(){
  const known=new Set(scene.children),pose=athlete(scene,true),parts=scene.children.filter(o=>!known.has(o)),fadeIn={value:0};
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
  update({p,y,t,dt,camera,next,race,flow,ghostRunner}){
   gilt.opacity=p.boost>0||flow>=.5?.72+.28*Math.sin(t*7):.3;
   if(line)sign(p,next,t);
   const show=!line&&!!next&&next.eta<1.05&&next.left>-.2;goal.visible=closing.visible=show;
   if(show){
    const x=p.x+Math.sin(p.yaw)*next.left,s=p.s+Math.cos(p.yaw)*next.left,k=Math.max(0,next.eta);
    goal.position.set(x,p.floor+.035,-s);closing.position.set(x,p.floor+.04,-s);closing.scale.setScalar(1+k*3.4);
    const c=k<.13?gold:white;goal.material.color.copy(c);closing.material.color.copy(c);closing.material.opacity=.95-k*.6;
   }
   for(const [o,i] of [[here,0],[then,1]]){
    const g=race&&!race.done&&(line?i?null:gates.at(-1):gates[race.next+i]);o.visible=!!g;if(g){o.position.set(g[0],g[2]+.02,-g[1]);o.material.uniforms.time.value=t}
   }
   path.unshift([p.x,y+.12,-p.s]);if(path.length>n||path.length>1&&Math.hypot(path[0][0]-path[1][0],path[0][2]-path[1][2])>2)path.length=Math.min(path.length,path.length>n?n:1);
   for(let i=0;i<n;i++){const q=path[Math.min(i,path.length-1)],h=.2*(1-i/n)+.02;pos.set([q[0],q[1]-h,q[2],q[0],q[1]+h,q[2]],i*6)}
   trail.attributes.position.needsUpdate=true;tail.material.uniforms.force.value=p.boost>0?1.6:Math.max(0,flow-.2)*1.25;tail.visible=flow>.2||p.boost>0;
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
