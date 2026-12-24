import * as T from './three.module.min.js';
import {mergeGeometries} from './merge.js';
import {cel} from './cel.js';
// The watchman of the roofs: a small drone that gains ground after every mistake.
export function makeDrone(scene){
 const paint=(g,c)=>{if(g.index)g=g.toNonIndexed();const k=new T.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)k.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));g.deleteAttribute('uv');return g};
 const box=(x,y,z,w,h,d,c)=>paint(new T.BoxGeometry(w,h,d).translate(x,y,z),c),tube=(x,y,z,r,h,c)=>paint(new T.CylinderGeometry(r,r,h,12).translate(x,y,z),c);
 const parts=[paint(new T.IcosahedronGeometry(.3,2).scale(1.25,.72,1),0xf4efe6),box(0,.03,0,.8,.09,.5,0x283757),box(-.06,.2,0,.34,.08,.3,0xff5425),box(0,-.24,.17,.62,.035,.035,0x283757),box(0,-.24,-.17,.62,.035,.035,0x283757)];
 for(const i of [-1,1])for(const j of [-1,1])parts.push(box(i*.42,.06,j*.33,.36,.05,.06,0x283757),tube(i*.58,.1,j*.42,.05,.16,0x283757),tube(i*.58,.07,j*.42,.26,.045,0xff8a4a));
 const o=new T.Group(),body=new T.Mesh(mergeGeometries(parts),cel({vertexColors:true},{rim:true}));
 const eye=new T.Mesh(new T.SphereGeometry(.105,12,10),new T.MeshBasicMaterial({color:new T.Color(3,.25,.12),fog:false}));eye.position.set(.33,-.02,.1);
 const blur=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.28,depthWrite:false,side:T.DoubleSide}),blades=[];
 for(const i of [-1,1])for(const j of [-1,1]){const b=new T.Mesh(new T.CircleGeometry(.24,14).rotateX(-Math.PI/2),blur);b.position.set(i*.58,.19,j*.42);o.add(b);blades.push(b)}
 const beamPaint=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{force:{value:.3}},vertexShader:'varying float d;void main(){d=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float d;uniform float force;void main(){gl_FragColor=vec4(1.,.16,.08,d*d*force);}'});
 const beam=new T.Mesh(new T.ConeGeometry(.75,4.2,20,1,true).translate(0,-2.1,0),beamPaint);beam.position.copy(eye.position);
 o.add(body,eye,beam);o.visible=false;scene.add(o);let y=0,x=0,on=false;
 return {
  update(p,hunter,t,dt,caught){
   if(hunter===null){o.visible=on=false;return}
   if(!on){on=true;x=hunter;y=p.floor+2.4}
   // Drawn at half its real distance, so that it shows before it is too late.
   const gap=p.x-hunter;hunter=p.x-gap*.5;
   const close=Math.max(0,Math.min(1,(9.5-gap)/8)),goal=caught?p.x-.2:hunter;
   x+=(goal-x)*(1-Math.exp(-dt*(caught?9:14)));y+=(p.floor+(caught?1.95:2.3)+.16*Math.sin(t*2.7)-y)*(1-Math.exp(-dt*3.5));
   o.visible=true;o.position.set(x,y,-p.s+.35+.2*Math.sin(t*1.7));o.rotation.set(.06*Math.sin(t*2.1),0,-.16-.1*close);
   const aim=Math.atan2(p.x-x,y-p.floor-.8);beam.rotation.z=aim-o.rotation.z;beamPaint.uniforms.force.value=.22+.5*close*(.7+.3*Math.sin(t*14));
   eye.scale.setScalar(1+.25*close*Math.sin(t*16));for(const b of blades)b.scale.setScalar(.9+.1*Math.sin(t*90+b.position.x*9));
  }
 };
}
