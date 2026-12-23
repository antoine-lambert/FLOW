import * as T from './three.module.min.js';
import {mergeGeometries} from './merge.js';
import {cel} from './cel.js';
import {along} from './toits.js';
// Small life around the runner: dust under the feet, pigeons that take off, petals in the wind.
const flocks={
 toits:[[9,1.8,4.2],[47.5,2.4,3.9],[90,3,4.4],[127,2,4.4],[153,.3,2.4],[231,2.6,4.5],[255,2.4,7.2],[299,2,10.2]].map(([x,...o])=>[along(x),...o]),
 ville:[[2.6,-6.4,2.4],[-3.4,12.8,4.2],[-14.6,-7.4,6.6],[-21.2,-1.6,9],[17.4,11.8,4.8],[3.4,-23.6,0],[-20.4,3,6.6],[13,19,7]],
 place:[[3.4,-17.4,0],[-5.4,-13.4,0],[5.4,6.2,0],[-15,2.4,0],[15,14.6,0],[-6,24,0]]
};
export function makeLife(scene,level){
 const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),v=new T.Vector3(),k=new T.Vector3();
 const paint=(g,c)=>{const col=new T.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)col.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g};
 const swarm=(g,count,extra={})=>{const o=new T.InstancedMesh(g,cel({vertexColors:true,...extra}),count);o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(o);return o};
 // Dust
 const puffs=Array.from({length:26},()=>({t:9})),dust=swarm(paint(new T.IcosahedronGeometry(1,1),0xffe2bd),puffs.length,{transparent:true,opacity:.34,depthWrite:false});let turn=0;
 function puff(x,y,s,force,dx=0,ds=0){
  const n=force>.8?9:force>.4?4:2;
  for(let i=0;i<n;i++){const a=i/n*6.283+turn,p=puffs[turn++%puffs.length];Object.assign(p,{t:0,life:.3+force*.22+Math.random()*.12,x,y:y+.03,s,vx:Math.sin(a)*force*1.5-dx*.5,vs:Math.cos(a)*force*1.5-ds*.5,vy:.35+Math.random()*.5*force,size:.07+force*.09})}
 }
 // Pigeons
 const part=(g,x,y,z,sx,sy,sz,c)=>paint(g.clone().scale(sx,sy,sz).translate(x,y,z),c),ball=new T.IcosahedronGeometry(1,1);
 const body=mergeGeometries([part(ball,0,.1,0,.062,.06,.115,0x8d95b0),part(ball,0,.185,-.1,.036,.042,.04,0x4d7d86),part(new T.BoxGeometry(),0,.1,.155,.06,.014,.12,0x5d6480),part(new T.BoxGeometry(),0,.18,-.145,.012,.012,.03,0xffb86a)]);
 const wing=paint(new T.BoxGeometry(.22,.012,.11).translate(.11,0,0),0xb9bfd4);
 const birds=[];for(const [x,s,y] of flocks[level])for(let i=0;i<4;i++){const a=i*1.9+x;birds.push({hx:x+Math.sin(a)*.75,hs:s+Math.cos(a)*.75,hy:y,yaw:a*2.3,away:0,seed:i*7.1+x})}
 for(const b of birds)Object.assign(b,{x:b.hx,s:b.hs,y:b.hy});
 const bodies=swarm(body,birds.length),wings=swarm(wing,birds.length*2);
 // Petals
 const n=64,g=new T.InstancedBufferGeometry(),leaf=new T.PlaneGeometry(.07,.045);g.index=leaf.index;g.setAttribute('position',leaf.attributes.position);
 g.setAttribute('seed',new T.InstancedBufferAttribute(Float32Array.from({length:n*3},()=>Math.random()),3));g.instanceCount=n;
 const wind=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{time:{value:0},eye:{value:new T.Vector3()}},
  vertexShader:`attribute vec3 seed;uniform float time;uniform vec3 eye;varying vec3 tint;
   void main(){vec3 box=vec3(20.,8.,20.),p=seed*box+vec3(time*(.9+seed.y),-time*(.22+seed.x*.2),time*.35+sin(time+seed.x*20.)*.5);
   p=mod(p-eye,box)-box*.5+eye+vec3(0.,1.,0.);
   float a=time*(1.5+seed.z*2.)+seed.x*30.;mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));vec3 o=position;o.xy=r*o.xy;o.yz=mat2(cos(a*.7),sin(a*.7),-sin(a*.7),cos(a*.7))*o.yz;
   tint=seed.z>.5?vec3(1.,.42,.5):vec3(1.,.83,.6);gl_Position=projectionMatrix*viewMatrix*vec4(p+o,1.);}`,
  fragmentShader:'varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}'});
 const petals=new T.Mesh(g,wind);petals.frustumCulled=false;scene.add(petals);
 const set=(mesh,i,x,y,z,rx,ry,rz,a,b,c)=>mesh.setMatrixAt(i,m.compose(v.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz,'YXZ')),k.set(a,b,c)));
 function update(p,t,dt,camera){
  puffs.forEach((d,i)=>{
   if(d.t>=(d.life||0)){set(dust,i,0,-50,0,0,0,0,.001,.001,.001);return}
   d.t+=dt;const u=Math.min(1,d.t/d.life),r=d.size*(.5+1.3*u)*Math.min(1,(1-u)*2.2)+.001;d.x+=d.vx*dt*(1-u);d.s+=d.vs*dt*(1-u);d.y+=d.vy*dt*(1-u);
   set(dust,i,d.x,d.y+r*.5,-d.s,u,i,0,r,r*.82,r);
  });
  dust.instanceMatrix.needsUpdate=true;
  let start=false;
  birds.forEach((b,i)=>{
   const near=Math.hypot(p.x-b.hx,p.s-b.hs);
   if(!b.away&&near<4.6&&Math.abs(p.floor-b.hy)<1.6){b.away=.001;b.yaw=Math.atan2(b.hx-p.x,b.hs-p.s)+Math.sin(b.seed)*.8;start=true}
   let flap=0,tip=0;
   if(b.away){
    b.away+=dt;const u=b.away;
    if(u<4){const f=3.4+Math.min(3,u*2);b.x+=Math.sin(b.yaw)*f*dt;b.s+=Math.cos(b.yaw)*f*dt;b.y+=(3.4-u*.55)*dt;b.yaw+=Math.sin(b.seed)*.5*dt;flap=1;tip=.35}
    else if(near>11||b.back){
     b.back=(b.back||0)+dt;const w=1-Math.exp(-dt*(.5+b.back*.35)),ox=b.x,os=b.s;b.x+=(b.hx-b.x)*w;b.s+=(b.hs-b.s)*w;b.y+=(b.hy-b.y)*w;
     if(Math.hypot(b.x-ox,b.s-os)>.002)b.yaw=Math.atan2(b.x-ox,b.s-os);flap=b.y-b.hy>.05?.8:0;
     if(Math.hypot(b.x-b.hx,b.s-b.hs,b.y-b.hy)<.04){b.away=b.back=0;b.x=b.hx;b.s=b.hs;b.y=b.hy}
    }else{b.yaw+=dt*.6;b.x+=Math.sin(b.yaw)*3*dt;b.s+=Math.cos(b.yaw)*3*dt;flap=.9}
   }else{const c=(t*.7+b.seed)%5;tip=c<1.2?-.55*Math.abs(Math.sin(c*8)):0;if(c>4.6)b.yaw+=dt*2}
   set(bodies,i,b.x,b.y,-b.s,tip,-b.yaw,0,1,1,1);
   // Never right in front of the lens.
   if(b.away&&Math.hypot(b.x-camera.position.x,b.y-camera.position.y,-b.s-camera.position.z)<2.2)b.y+=dt*9;
   const beat=flap?Math.sin(t*26+b.seed)*.95*flap+.15:-1.25,span=flap?1:.62;
   for(const j of [0,1]){const n=j?-1:1;set(wings,i*2+j,b.x+n*(flap?.03:.055)*Math.cos(b.yaw),b.y+.125,-b.s+n*(flap?.03:.055)*Math.sin(b.yaw),0,-b.yaw+(j?Math.PI:0),beat,span,1,1)}
  });
  bodies.instanceMatrix.needsUpdate=wings.instanceMatrix.needsUpdate=true;
  wind.uniforms.time.value=t;wind.uniforms.eye.value.copy(camera.position);
  return start;
 }
 return {puff,update};
}
