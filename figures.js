// Whole figures, drawn by key poses, from the last stride before the take-off to the first one after the landing.
// Time: 0 at the take-off, 1 at the landing. Each joint has its own keys, so that they never all move together.
// "on" is the obstacle, "time" its length in seconds at full speed. The body follows two arcs, joined by the push of the
// hands: "fall" is the weight, "push" the speed they give, in metres and lengths of the figure; the take-off follows from both.
// Angles in degrees, seen from the side: 0 hangs straight down (or stands straight up for the trunk and the head),
// positive goes forward and up. Knees, ankles and elbows are measured from the limb above. "d" is the leg that pushes
// off, with the arm of its side; "f" is the other one.
import * as T from './three.module.min.js';
const rad=Math.PI/180;
const figures={
 // Dive over the wall, both palms on it, then the legs shoot through between the arms.
 kong:{
  on:'wall',tall:.98,time:.72,fall:9.12,push:1.64,
  // When each palm is down, and where on the wall.
  hands:{d:[.215,.385],f:[.235,.405]},reach:-.04,
  trunk:[-.4,-16,-.14,-28,0,-34,.12,-62,.23,-84,.35,-84,.45,-60,.56,-30,.68,-8,.82,-4,1,-15,1.15,-27,1.4,-18],
  hips:[-.4,-8,-.05,-16,.03,-32,.13,-68,.24,-92,.34,-82,.43,-44,.54,-6,.66,14,.82,8,1,-5,1.2,-9],
  gaze:[-.4,-6,0,-10,.2,-22,.36,-32,.5,-24,.68,-14,.9,-12,1.1,-16,1.4,-6],
  thigh:{d:[-.08,26,.045,-38,.13,-64,.23,-78,.31,-52,.39,20,.48,80,.59,98,.71,80,.85,46,1,24],
         f:[-.08,34,.03,52,.13,-8,.22,-62,.3,-58,.38,4,.47,68,.59,90,.71,62,.85,28,1,4]},
  knee: {d:[-.08,-62,.045,-4,.14,-8,.23,-20,.34,-104,.44,-138,.55,-104,.69,-34,.84,-18,1,-16],
         f:[-.08,-100,.03,-98,.09,-78,.17,-36,.24,-26,.34,-96,.44,-138,.56,-122,.7,-76,.85,-72,1,-104]},
  ankle:{d:[-.05,-12,.04,-46,.2,-50,.36,-26,.5,-4,.7,10,.86,10,1,2],f:[-.05,-6,.08,-10,.2,-50,.36,-28,.5,-6,.7,2,1,-16]},
  arm:  {d:[-.4,-10,-.27,-54,-.14,-72,0,-16,.12,52,.21,50,.3,8,.4,-40,.51,-84,.63,-82,.79,-40,.95,-46,1.15,-34,1.4,-10],
         f:[-.4,-14,-.25,-46,-.12,-64,.02,-8,.14,54,.23,50,.32,10,.42,-36,.53,-76,.65,-62,.81,-2,.97,34,1.15,24,1.4,0]},
  elbow:{d:[-.4,70,-.22,36,-.08,22,.07,36,.18,12,.3,22,.4,6,.52,8,.68,24,.85,52,1.1,78,1.4,84],
         f:[-.4,74,-.2,40,-.06,24,.09,36,.2,12,.32,22,.42,6,.54,10,.7,34,.88,66,1.1,84,1.4,84]},
  spread:{d:[-.4,8,-.12,18,.05,14,.2,10,.4,12,.54,38,.68,52,.85,32,1.1,10],f:[-.4,8,-.12,18,.05,14,.2,10,.4,12,.56,34,.7,48,.87,26,1.1,10]},
  open:{d:[0,4,.25,5,.45,12,.7,7,1,4],f:[0,4,.25,7,.45,13,.7,9,1,4]}
 },
 // Feet first and seated above the obstacle; the palms land behind the hips and throw them forward. The free leg lands first.
 dash:{
  on:'garden',tall:.78,time:.66,fall:6,push:2.2,
  hands:{d:[.41,.56],f:[.43,.58]},reach:.1,
  trunk:[-.4,-16,-.12,-20,0,-10,.14,12,.3,32,.46,34,.6,14,.75,-10,.9,-18,1.05,-20,1.2,-24,1.4,-18],
  hips:[-.4,-8,-.05,-8,.1,14,.25,40,.42,46,.58,24,.74,2,.9,-5,1.2,-8],
  gaze:[-.4,-6,0,-6,.25,-12,.45,-18,.7,-20,1,-14,1.4,-6],
  thigh:{f:[-.08,32,.03,60,.14,92,.26,102,.42,97,.58,86,.74,64,.88,40,1,24],
         d:[-.08,24,.03,-30,.11,54,.19,116,.27,129,.4,114,.56,86,.72,46,.87,14,1,4]},
  knee: {f:[-.08,-100,.03,-82,.13,-42,.22,-12,.4,-6,.58,-10,.74,-18,.88,-13,1,-16],
         d:[-.08,-58,.03,-8,.12,-100,.2,-112,.28,-66,.37,-28,.48,-14,.6,-36,.74,-80,.88,-104,1,-104]},
  ankle:{f:[-.05,-6,.12,-4,.25,8,.6,6,.85,10,1,2],d:[-.05,-12,.04,-42,.15,4,.35,6,.6,-6,.8,-14,1,-16]},
  arm:  {d:[-.4,-14,-.15,12,0,34,.13,54,.26,12,.39,-18,.5,-30,.66,-64,.78,-52,.9,-6,1,22,1.15,18,1.4,0],
         f:[-.4,-10,-.15,-26,0,10,.13,46,.27,16,.4,-18,.52,-28,.68,-60,.82,-62,.96,-44,1.15,-30,1.4,-10]},
  elbow:{d:[-.4,74,0,56,.15,38,.32,22,.46,14,.6,8,.72,20,.9,64,1.1,84,1.4,84],
         f:[-.4,70,0,60,.15,40,.33,22,.47,14,.61,8,.74,18,.92,54,1.1,78,1.4,84]},
  spread:{d:[-.4,8,0,18,.16,48,.32,44,.46,20,.6,16,.72,32,.88,20,1.1,10],f:[-.4,8,0,18,.17,46,.33,46,.47,20,.61,16,.74,34,.9,20,1.1,10]},
  open:{d:[0,4,.25,8,.45,6,.7,5,1,4],f:[0,4,.25,5,.45,5,.7,5,1,4]}
 },
 // The missed move: a shin hits the front of the obstacle, the body folds over it on its hands, the legs drag behind.
 // Time runs from the shock to the landing.
 trip:{
  hands:{d:[.1,.46],f:[.13,.49]},reach:0,feet:{d:[-.1,.1,-.05,-.4]},
  trunk:[-.1,-16,.1,-40,.28,-84,.46,-98,.66,-74,.84,-50,1,-44,1.4,-18],
  hips:[-.1,-8,.1,-18,.28,-62,.46,-84,.66,-58,.86,-26,1,-20,1.4,-8],
  gaze:[-.1,-8,.18,-6,.46,-34,.7,-22,1,-12,1.4,-6],
  thigh:{d:[-.1,24,.08,12,.28,-54,.46,-86,.62,-58,.78,14,.9,42,1,30],f:[-.1,-24,.1,-20,.28,-70,.46,-96,.64,-78,.8,-22,.92,2,1,-6]},
  knee: {d:[-.1,-56,.08,-50,.28,-34,.46,-26,.62,-84,.78,-94,.9,-42,1,-24],f:[-.1,-50,.1,-34,.28,-22,.46,-38,.64,-78,.8,-102,1,-88]},
  ankle:{d:[-.1,4,.1,-6,.28,-40,.5,-44,.8,-8,1,2],f:[-.1,-20,.28,-44,.5,-46,.8,-22,1,-16]},
  arm:  {d:[-.1,-10,.1,64,.28,38,.46,-14,.62,4,.8,78,1,58,1.4,0],f:[-.1,-24,.12,56,.3,34,.48,-18,.66,18,.84,88,1,66,1.4,-10]},
  elbow:{d:[-.1,60,.1,34,.28,40,.46,18,.7,34,1,44,1.4,80],f:[-.1,64,.12,38,.3,44,.48,20,.72,30,1,40,1.4,80]},
  spread:{d:[-.1,10,.2,16,.46,14,.7,46,1,40,1.4,10],f:[-.1,10,.2,16,.46,14,.7,52,1,44,1.4,10]},
  open:{d:[-.1,4,.4,7,1,5],f:[-.1,4,.4,9,1,6]}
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
const known=Object.fromEntries(Object.entries(figures).filter(([,g])=>g.on).map(([name,g])=>[g.on,[name,g.time]]));
// Height of the obstacle the figure was drawn for: the body goes higher or lower over another one.
export const tall=type=>figures[type].tall;
export const upon=kind=>known[kind]??[];
// Height of the body above its run: a push of the leg, a fall, the push of the hands, a second fall.
const leg=.1;
export function arc(type,u){
 const {hands:{d,f},fall,push}=figures[type],a=(d[0]+f[0])/2,b=(d[1]+f[1])/2,h=b-a,x=(u-a)/h,kick=(fall*(1-leg)**2/2-(1-(a+b)/2)*push)/(1-leg/2);
 return (u<leg?kick*u*u/2/leg:kick*(u-leg/2)-fall*(u-leg)**2/2)+push*(x<=0?0:x>=1?u-(a+b)/2:h*x*x*x*(1-x/2));
}
// How firmly a hand holds the obstacle.
export const palm=(type,u,own)=>{const [a,b]=figures[type].hands[own?'d':'f'];return ease((u-a+.16)/.16)*ease((b+.1-u)/.1)};
// How firmly a foot stands on the obstacle, with the place of its ball: from the middle of the top, along the run and up.
// A place before the front edge, given by a negative height, is on the front face.
export function step(type,u,own){const c=figures[type].feet?.[own?'d':'f'];return c&&[ease((u-c[0]+.08)/.08)*ease((c[1]+.08-u)/.08),c[2],c[3]]}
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
