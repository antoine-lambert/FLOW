// Nothing may stick out more than .45 m: the camera slides along the walls at .55 m (sight, city.js).
// Pieces of a Riviera façade. Every piece is placed by "i" along the wall, a height, and its distance out of the wall.
import {surface} from './city.js';
const chalk=0xfff3d9,navy=0x283757,iron=0x2d3a4e,dark=0x27304d,terra=0xcd6344;
const shade=(c,k)=>[16,8,0].reduce((v,b)=>v|Math.min(255,Math.round((c>>b&255)*k))<<b,0);
export function facades({fine,box,pole,tile,orb,rand,pick,glass,art}){
 // "part" is a box turned around a vertical hinge or tipped away from the wall.
 function kit(side){
  const {at,put,n,onX}=side;
  const part=(i,y,out,len,H,thick,c,yaw=0,pitch=0)=>{
   const [x,s]=at(i,out);
   if(onX)box(x,y,s,thick,H,len,c,-n*pitch,0,Math.atan2(-n*Math.sin(yaw),Math.cos(yaw)));
   else box(x,y,s,len,H,thick,c,0,-n*pitch,Math.atan2(n*Math.sin(yaw),Math.cos(yaw)));
  };
  const disc=(i,y,out,r,thick,c)=>{const [x,s]=at(i,out);onX?pole(x,y,s,r*2,thick,r*2,c,Math.PI/2):pole(x,y,s,r*2,thick,r*2,c,0,Math.PI/2)};
  const knob=(i,y,out,r,thick,c)=>{const [x,s]=at(i,out);onX?tile(x,y,s,r*2,thick,r*2,c,Math.PI/2):tile(x,y,s,r*2,thick,r*2,c,0,Math.PI/2)};
  const post=(i,y,out,r,H,c)=>{const [x,s]=at(i,out);pole(x,y,s,r*2,H,r*2,c)};
  const ball=(i,y,out,r,c)=>{const [x,s]=at(i,out);orb(x,y,s,r*2,r*1.8,r*2,c)};
  const picture=(name,i,y,w,h,out=.03,turn=0)=>{const [x,s]=at(i,out);art?.wall(name,x,y,s,w,h,onX?n:0,onX?0:n,turn)};
  const below=(i,y,out=.6)=>y-surface(...at(i,out),y);
  const small=fine(put),bit=fine(part),bud=fine(ball);
  return {...side,small,bit,bud,part,disc,knob,post,ball,picture,below};
 }
 function shutter(k,i,y,H,j,c,open){
  // Hinged on the outer side of the frame.
  const w=.46,a=j>0?open:-open,ci=i+j*(.53+Math.cos(open)*w/2),out=.07+Math.sin(open)*w/2;
  k.part(ci,y,out,w,H,.045,c,a);
  for(let q=0;q<4;q++)k.bit(ci,y-H/2+(q+.5)*H/4,out,w-.1,H/4-.08,.075,shade(c,.8),a);
 }
 function frame(k,i,y,w,H,c=chalk){
  for(const j of [-1,1])k.put(i+j*(w/2+.05),y,.055,.1,H+.04,.085,c);
  k.put(i,y+H/2+.07,.07,w+.3,.13,.13,c);
 }
 function pots(k,i,y,w,out){
  k.put(i,y,out,w,.17,.2,terra);
  const bloom=pick([0xf66555,0xf58ab0,0xffffff,0xffb84a]);
  for(let q=0;q<4;q++)k.bud(i+(q-1.5)*w*.24,y+.15+rand()*.05,out+(rand()-.5)*.06,.1+rand()*.05,q%2?bloom:pick([0x4d9a3f,0x3f8250]));
 }
 function window(k,i,y,H,colour){
  const tall=k.below(i,y-H/2)>2.05,shut=rand()<.14;
  if(!shut){
   k.put(i,y,-.01,.96,H,.08,rand()<.18?0xffbe75:glass(dark));
   if(rand()<.5)for(const j of [-1,1])k.small(i+j*.34,y+.02,.034,.2,H-.05,.012,0xf6e6cf);
   k.small(i,y,.045,.045,H,.045,chalk);k.small(i,y+H*.16,.045,.94,.04,.04,chalk);
  }
  frame(k,i,y,.96,H);
  k.put(i,y-H/2-.06,.1,1.32,.11,.22,chalk);
  for(const j of [-1,1])shutter(k,i,y,H,j,colour,shut?Math.PI-.04:tall?pick([.08,.08,.3,.55,.8]):.05);
  return {tall,shut};
 }
 function balcony(k,i,y,colour){
  // y is the floor of the balcony; a tall window opens onto it.
  const w=1.75,deep=.38;
  k.put(i,y-.05,deep/2,w,.11,deep+.04,chalk);
  for(const j of [-1,1]){k.put(i+j*.6,y-.18,.13,.11,.17,.26,chalk);k.part(i+j*(w/2-.03),y+.86,deep/2,deep,.045,.045,iron,Math.PI/2)}
  k.put(i,y+.86,deep-.02,w,.05,.05,iron);k.put(i,y+.1,deep-.02,w,.035,.035,iron);
  for(let q=0;q<9;q++)k.small(i+(q-4)*(w-.06)/8,y+.45,deep-.02,.022,.8,.022,iron);
  for(const j of [-1,1])for(const o of [.13,.26])k.small(i+j*(w/2-.03),y+.45,o,.022,.8,.022,iron);
  if(rand()<.7)pots(k,i+pick([-.4,.4]),y+.62,.72,deep-.12);
 }
 // Half circle of wedge stones over an opening.
 function arch(k,i,y,r,fill,c=chalk){
  k.disc(i,y,-.006,r,.08,fill);
  for(let q=0;q<7;q++){const a=(q+.5)*Math.PI/7;k.put(i+Math.cos(a)*(r+.07),y+Math.sin(a)*(r+.07),.045,(r+.07)*.44,.17,q===3?.17:.12,q===3?0xffe2b0:c,a+Math.PI/2)}
 }
 function door(k,i,floor,colour){
  const w=1,H=1.86;
  k.put(i,floor+H/2,-.01,w,H,.07,shade(colour,.72));
  for(const j of [-1,1])for(const [y,h] of [[.45,.6],[1.28,.86]])k.small(i+j*.24,floor+y,.03,.36,h,.035,colour);
  arch(k,i,floor+H,w/2,glass(dark));
  for(const j of [-1,1])k.put(i+j*(w/2+.09),floor+H/2,.045,.18,H,.12,chalk);
  k.put(i,floor+.05,.14,w+.5,.1,.32,0xd9b99a);k.bud(i+.09,floor+1,.09,.035,0xffce6a);
  for(const j of [-1,1])if(rand()<.6){k.post(i+j*.86,floor+.17,.24,.15,.34,terra);k.bud(i+j*.86,floor+.52,.24,.24,pick([0x4d9a3f,0x3f8250,0x6fa347]))}
 }
 function shop(k,i,number,stripe){
  k.put(i,1.18,-.01,1.9,1.4,.07,glass(dark));
  for(const j of [-1,1])k.put(i+j*1,1.05,.05,.12,1.95,.1,navy);
  k.put(i,.33,.045,1.9,.34,.09,navy);k.put(i,2.02,.05,2.12,.13,.1,navy);k.put(i,1.18,.04,.05,1.4,.04,navy);
  k.picture('vitrine'+number%3,i,1.25,1.82,1.3,.03);
  // Goods behind the glass sill, then a sloping striped awning.
  for(let q=0;q<4;q++)k.small(i+(q-1.5)*.42,.62,.13,.36,.24,.24,pick([0xffb051,0xf66555,0x7cab4b,0xe6c07a]));
  for(let q=0;q<8;q++){const c=q%2?chalk:stripe,j=i+(q-3.5)*.27;k.part(j,2.27,.22,.27,.05,.42,c,0,.55);k.put(j,2.1,.4,.27,.16,.035,c)}
  k.put(i,2.63,.05,1.94,.4,.07,navy);k.picture('enseigne'+number,i,2.63,1.8,.337,.092);
 }
 function lantern(k,i,y){
  k.put(i,y+.2,.15,.045,.045,.3,iron);k.put(i,y+.1,.03,.12,.34,.05,iron);
  k.put(i,y-.02,.27,.19,.27,.19,0xffe08a);k.put(i,y+.15,.27,.26,.07,.26,iron);k.put(i,y-.18,.27,.13,.05,.13,iron);
 }
 function pipe(k,i,from,to){
  k.post(i,(from+to)/2,.1,.055,to-from,0x9a6b58);k.put(i,to-.02,.1,.2,.17,.18,0x9a6b58);
  for(let y=from+.5;y<to-.3;y+=1.5)k.put(i,y,.09,.16,.05,.16,0x7d5548);
 }
 // Climbing bougainvillea, thin enough to run past.
 function flowers(k,i,from,H){
  k.post(i,from+H*.25,.05,.025,H*.5,0x7a5340);k.picture('fleurs',i,from+H*.58,H*.9,1.25,.05,Math.PI/2);
  for(let q=0;q<7;q++)k.bud(i+Math.sin(q*2.4)*.4,from+H*(.4+q*.09),.05,.07+rand()*.05,q%3?0xf0609a:0x4d8a3f);
 }
 return {kit,window,balcony,arch,door,shop,lantern,pipe,flowers,pots,shade};
}
