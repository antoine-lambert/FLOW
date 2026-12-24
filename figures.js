// Whole figures, drawn by key poses, from the last stride before the take-off to the first one after the landing.
// Time: 0 at the take-off, 1 at the landing. Each joint has its own keys, so that they never all move together.
// Angles in degrees, seen from the side: 0 hangs straight down (or stands straight up for the trunk and the head),
// positive goes forward and up. Knees, ankles and elbows are measured from the limb above. "d" is the leg that pushes
// off and lands first, with the arm of its side; "f" is the other one.
import * as T from './three.module.min.js';
const rad=Math.PI/180;
const figures={
 // Dive over the wall, both palms on it, then the legs shoot through between the arms.
 kong:{
  // When each palm is down, and where on the wall. They throw the body up again: see kongArc in motion.js.
  hands:{d:[.215,.385],f:[.235,.405]},reach:-.04,
  trunk:[-.4,-16,-.12,-26,0,-34,.12,-64,.24,-92,.35,-88,.45,-62,.56,-36,.7,-17,.85,-10,1,-14,1.15,-24,1.4,-18],
  hips:[-.4,-8,-.05,-14,.03,-30,.13,-64,.25,-88,.34,-76,.43,-42,.54,-12,.68,3,.84,4,1,-4,1.2,-8],
  gaze:[-.4,-6,0,-14,.2,-30,.36,-34,.5,-26,.68,-20,.9,-10,1.1,-14,1.4,-6],
  thigh:{d:[-.08,24,.045,-34,.14,-54,.23,-60,.31,-36,.39,26,.48,76,.58,88,.7,70,.84,42,1,24],
         f:[-.08,30,.03,46,.13,-6,.22,-46,.3,-42,.38,10,.47,64,.58,82,.7,60,.84,30,1,4]},
  knee: {d:[-.08,-60,.045,-8,.14,-16,.24,-40,.34,-108,.44,-136,.56,-114,.7,-62,.84,-26,1,-16],
         f:[-.08,-100,.04,-78,.15,-34,.24,-40,.34,-100,.44,-136,.57,-126,.7,-92,.84,-78,1,-104]},
  ankle:{d:[-.05,-12,.04,-42,.2,-46,.36,-22,.5,-4,.7,6,.86,8,1,2],f:[-.05,-6,.08,-26,.2,-44,.36,-26,.5,-6,.7,0,1,-16]},
  arm:  {d:[-.4,-10,-.27,-42,-.14,-54,0,-14,.12,42,.21,46,.3,8,.4,-34,.5,-66,.62,-60,.78,-38,.95,-44,1.15,-30,1.4,-10],
         f:[-.4,-14,-.25,-36,-.12,-48,.02,-8,.14,44,.23,46,.32,10,.42,-30,.52,-58,.64,-44,.8,-8,.97,22,1.15,18,1.4,0]},
  elbow:{d:[-.4,70,-.2,44,-.05,30,.08,46,.18,24,.3,26,.4,8,.52,16,.68,40,.85,58,1.1,78,1.4,84],
         f:[-.4,74,-.18,48,-.03,34,.1,48,.2,24,.32,26,.42,8,.54,18,.7,48,.88,74,1.1,84,1.4,84]},
  spread:{d:[-.4,8,.05,14,.2,12,.4,12,.55,30,.68,38,.85,24,1.1,10],f:[-.4,8,.05,14,.2,12,.4,12,.57,26,.7,34,.87,20,1.1,10]},
  open:{d:[0,4,.25,6,.45,12,.7,7,1,4],f:[0,4,.25,6,.45,13,.7,8,1,4]}
 }
};
// Smooth curve through the keys: neither its slope nor its bend ever jumps, so nothing starts or stops dead.
function curve(flat){
 const n=flat.length/2,x=[],y=[],m=Array(n).fill(0),c=[0];for(let i=0;i<n;i++){x.push(flat[2*i]);y.push(flat[2*i+1]*rad)}
 for(let i=1;i<n-1;i++){
  const a=1/(x[i]-x[i-1]),b=1/(x[i+1]-x[i]),k=2*(a+b)-a*c[i-1];
  c[i]=b/k;m[i]=(3*((y[i]-y[i-1])*a*a+(y[i+1]-y[i])*b*b)-a*m[i-1])/k;
 }
 for(let i=n-2;i>0;i--)m[i]-=c[i]*m[i+1];
 return u=>{
  if(u<=x[0])return y[0];if(u>=x[n-1])return y[n-1];
  let i=0;while(x[i+1]<u)i++;const h=x[i+1]-x[i],k=(u-x[i])/h,r=1-k;
  return y[i]*r*r*(1+2*k)+y[i+1]*k*k*(1+2*r)+h*k*r*(r*m[i]-k*m[i+1]);
 };
}
const each=(o,f)=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,f(v)]));
for(const g of Object.values(figures))g.at=each(g,v=>Array.isArray(v)?curve(v):Array.isArray(v?.d)&&v.d.length>2?each(v,curve):null);
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
export const drawn=type=>type in figures;
export const palmAt=type=>figures[type].reach;
// How firmly a hand holds the obstacle.
export const palm=(type,u,own)=>{const [a,b]=figures[type].hands[own?'d':'f'];return ease((u-a+.16)/.16)*ease((b+.1-u)/.1)};
// How much of the figure shows: arms and trunk get ready before the feet leave the ground, and settle after the landing.
export const share=u=>({top:ease((u+.4)/.3)*ease((1.4-u)/.38),hips:ease((u+.06)/.1)*ease((1.4-u)/.38),legs:ease((u+.06)/.09)*ease((1.02-u)/.16)});
// Writes the pose into "to", in the order of the joints of gestes.js.
const e=new T.Euler(),q=new T.Quaternion();
export function figure(type,u,drive,to){
 const g=figures[type].at,put=(i,x,y=0,z=0)=>q.setFromEuler(e.set(x,y,z)).toArray(to,i*4),trunk=g.trunk(u),hips=g.hips(u);
 put(0,hips);put(1,trunk);put(2,g.gaze(u)-trunk);
 for(const k of [1,-1]){
  const j=k>0?3:9,s=k===drive?'d':'f';
  put(j,g.thigh[s](u)-hips,0,k*g.open[s](u));put(j+1,g.knee[s](u));put(j+2,g.ankle[s](u));
  put(j+3,g.arm[s](u)-trunk,0,k*g.spread[s](u));put(j+4,g.elbow[s](u));put(j+5,-.12);
 }
 return to;
}
