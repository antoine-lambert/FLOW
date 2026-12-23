import * as T from './three.module.min.js';
// Joins moves without a jolt. Each joint follows its pose, but its speed only changes as fast as a body allows;
// what is left over becomes an offset, which returns to zero like a well damped spring.
export function joiner(joints,hard=650,back=21){
 const list=joints.map(o=>({o,q:new T.Quaternion(),r:new T.Vector3(),x:new T.Vector3(),v:new T.Vector3()})),r=new T.Vector3(),e=new T.Vector3(),q=new T.Quaternion(),turn=new T.Quaternion();
 const hip={y:0,r:0,x:0,v:0};let last=-1,place=0,h=0,grow=0,fresh=true,due=false,xx,xv,vx,vv;
 const log=(q,to)=>{const k=q.w<0?-1:1,n=Math.hypot(q.x,q.y,q.z),a=n<1e-7?2:2*Math.atan2(n,q.w*k)/n;return to.set(q.x,q.y,q.z).multiplyScalar(a*k)};
 const exp=(to,x)=>{const a=x.length(),k=a<1e-7?.5:Math.sin(a/2)/a;return to.set(x.x*k,x.y*k,x.z*k,Math.cos(a/2))};
 function join(t,x){
  const step=t-last;if(step===0)return;
  const lost=!(step>0&&step<.09)||Math.abs(x-place)>2.5;grow=fresh?1:step/h;last=t;place=x;h=step;due=true;
  const k=Math.exp(-back*h);xx=k*(1+back*h);xv=k*h;vx=-k*back*back*h;vv=k*(1-back*h);
  for(const j of list){
   const now=j.o.quaternion;
   if(lost){j.r.set(0,0,0);j.x.set(0,0,0);j.v.set(0,0,0);j.q.copy(now);continue}
   log(q.copy(j.q).invert().premultiply(now),r);j.q.copy(now);
   if(fresh)j.r.copy(r);
   e.copy(r).addScaledVector(j.r,-grow);const n=e.length(),free=hard*h*h;if(n>free)e.multiplyScalar(free/n);
   j.r.multiplyScalar(grow).add(e);
   // Movement shown in this step: the followed speed, plus the return of the offset.
   e.copy(j.x).multiplyScalar(xx-1).addScaledVector(j.v,xv);j.v.multiplyScalar(vv).addScaledVector(j.x,vx);e.add(j.r);
   log(exp(q,e).multiply(exp(turn,j.x)).multiply(exp(turn,r).invert()),j.x);
   now.premultiply(exp(q,j.x));
  }
  fresh=lost;
 }
 // Correction of the hip height, once the contacts with the ground are known.
 function height(y,firm){
  if(!due)return hip.x;due=false;
  if(fresh){hip.r=hip.x=hip.v=0;hip.y=y;return 0}
  const s=y-hip.y,free=(firm?420:75)*h*h,d=Math.max(-free,Math.min(free,s-hip.r*grow)),x0=hip.x;
  hip.r=hip.r*grow+d;hip.x=x0*xx+hip.v*xv+hip.r-s;hip.v=hip.v*vv+x0*vx;hip.y=y;return hip.x;
 }
 return {join,height};
}
