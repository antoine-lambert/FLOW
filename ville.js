// Scenery of the old town: façades, roofs, containers, scaffolding and the staircase.
import {cityObjects,summit} from './quartier.js';
import {surface} from './city.js';
const chalk=0xfff3d9,navy=0x283757,orange=0xff5425,terra=0xcd6344,sea=0x286070;
const towers=cityObjects.filter(o=>o.kind==='tower'||o.kind==='stairs');
export function dressCity({box,pole,orb,tree,palm,flush,rand,pick,trees,glass,wave}){
 const walls=[0xffbd88,0xffe0b4,0xeb9c7e,0xffcf98,0xf08f79,0xf7d9b0],shutters=[0x399894,0x3d7680,0x6a87a9,0x478b9c,0x4f8a62];
 const covered=(x,s,y)=>towers.some(o=>Math.abs(x-o.x)<o.w/2&&Math.abs(s-o.s)<o.d/2&&y>o.y&&y<o.y+o.h);
 // The four sides of a block; "put" draws on one of them, i running along it.
 function sides(b,draw){
  for(const onX of [true,false])for(const n of [-1,1]){
   const L=onX?b.d:b.w;
   const at=(i,out)=>onX?[b.x+n*(b.w/2+out),b.s+i]:[b.x+i,b.s+n*(b.d/2+out)];
   const put=(i,y,out,len,H,thick,c,tilt=0)=>{const [x,s]=at(i,out);onX?box(x,y,s,thick,H,len,c,0,tilt):box(x,y,s,len,H,thick,c,tilt)};
   draw({L,at,put,n,onX,free:(i,y)=>!covered(...at(i,.3),y)});
  }
 }
 // Orange edge and chevrons wherever the runner can climb.
 function marks(b,{L,at,put,free}){
  const top=b.y+b.h,used=[],n=Math.max(1,Math.round(L/2.7)),pitch=L/n;
  for(let k=0;k<n;k++){
   const i=(k+.5)*pitch-L/2;
   // Reached from the floor below, or by a jump across an alley.
   const rise=[.9,2.4].map(d=>top-surface(...at(i,d),top-1)).find(r=>r>=1.7&&r<=2.75);
   if(!rise||!free(i,top-.3)||covered(...at(i,-.7),top+.3))continue;
   put(i,top-.15,.016,pitch,.17,.03,orange);
   if(k%2===0||n<3){used.push(i);for(const j of [-1,1])for(const q of [0,.23])put(i+j*.225,top-rise+1.15+q,.02,.58,.096,.03,chalk,-j*.58)}
  }
  return used;
 }
 function rim(b,c=chalk){
  const y=b.y+b.h-.03;
  for(const k of [-1,1]){box(b.x,y,b.s+k*(b.d/2-.09),b.w+.08,.075,.26,c);box(b.x+k*(b.w/2-.09),y,b.s,.26,.075,b.d+.08,c)}
 }
 function house(b){
  const wall=walls[b.id%walls.length],shutter=shutters[b.id%shutters.length],top=b.y+b.h;
  box(b.x,b.y+b.h/2,b.s,b.w,b.h-.01,b.d,wall);
  if(!b.y)box(b.x,.16,b.s,b.w+.05,.32,b.d+.05,0xb98a78);
  sides(b,side=>{
   const {L,put,free}=side,used=marks(b,side),n=Math.floor((L-.6)/2.7);
   const open=(i,y)=>free(i-.8,y)&&free(i+.8,y),clear=i=>used.every(u=>Math.abs(u-i)>1.6);
   for(let k=0;k<n;k++){
    const i=(k-(n-1)/2)*2.7;
    const shop=!b.y&&b.h>3&&open(i,1.2);
    if(shop&&clear(i)){
     if((k+b.id)%3===0){put(i,1.08,.03,1.02,2.16,.08,shutter);put(i,2.2,.05,1.3,.14,.16,chalk);put(i+.32,1.05,.09,.07,.07,.05,0xffce6a)}
     else if((k+b.id)%3===1){
      put(i,1.22,.02,1.9,1.5,.07,glass(0x394765));put(i,.44,.05,2.1,.14,.2,chalk);
      for(let j=0;j<7;j++){put(i+(j-3)*.31,2.42,.25,.31,.06,.5,j%2?chalk:b.id%2?0xf66c45:0x24968c);put(i+(j-3)*.31,2.3,.49,.31,.2,.04,j%2?chalk:b.id%2?0xf66c45:0x24968c)}
     }else{put(i,1.55,.02,.9,1.1,.08,glass(0x394765));for(const j of [-1,1])put(i+j*.68,1.55,.03,.4,1.14,.1,shutter)}
    }
    const from=b.y?.5:2.75,room=b.h-.35-from,rows=Math.max(1,Math.round(room/2.4)),span=room/rows,H=Math.min(1.6,span-.4);
    if(b.h>3)for(let r=0;r<rows;r++){
     const y=b.y+from+(r+.5)*span;if(!open(i,y-H/2)||!open(i,y+H/2)||used.some(u=>Math.abs(u-i)<1.5&&top-y<2.4))continue;
     put(i,y,.02,.95,H,.08,rand()<.18?0xffbe75:glass(0x394765));put(i,y,.07,.05,H,.04,0xffd5ac);
     for(const j of [-1,1])put(i+j*.74,y,.03,.44,H+.04,.1,shutter);
     put(i,y-H/2-.07,.07,1.4,.12,.22,chalk);
     if(H>1.2&&rand()<.4){put(i,y-H/2+.06,.22,.95,.22,.28,terra);for(const j of [-.3,0,.3]){const [x,s]=side.at(i+j,.22);orb(x,y-H/2+.24,s,.34,.3,.34,pick([0x4d9a3f,0x3f8250,0xf66555]))}}
    }
   }
  });
  rim(b);roof(b);
 }
 function roof(b){
  const y=b.y+b.h,flat=(x,s,w,d,c,h=.012)=>box(x,y+h/2-.002,s,w,h,d,c);
  if(b.look==='tuile'){
   flat(b.x,b.s,b.w-.4,b.d-.4,0xd0704a);
   for(let i=-b.w/2+.55;i<b.w/2-.4;i+=.62)flat(b.x+i,b.s,.045,b.d-.42,0xb95738,.016);
   for(let k=-b.d/2+1.4;k<b.d/2-.6;k+=1.7)flat(b.x,b.s+k,b.w-.42,.05,0xe58a62,.018);
  }else if(b.look==='gravier'){
   flat(b.x,b.s,b.w-.4,b.d-.4,0xb7b6c6);
   for(let i=0;i<b.w*b.d*.35;i++)flat(b.x+(rand()-.5)*(b.w-1),b.s+(rand()-.5)*(b.d-1),.12+rand()*.4,.08+rand()*.1,rand()<.5?0xa3a2b8:0xcdccd6,.016);
  }else if(b.look==='jardin'){
   flat(b.x,b.s,b.w-.4,b.d-.4,0x86b85c);
   for(let i=0;i<b.w*b.d*.3;i++)flat(b.x+(rand()-.5)*(b.w-1),b.s+(rand()-.5)*(b.d-1),.2+rand()*.8,.1+rand()*.2,rand()<.5?0x74a850:0x9dca6c,.018);
   for(let i=-b.d/2+.6;i<b.d/2-.4;i+=.42)flat(b.x-.1,b.s+i,1.5,.34,0xd9935a,.026);
  }else if(b.look==='halle'){
   flat(b.x,b.s,b.w-.4,b.d-.4,0xe9d3b5);
   for(let i=-b.w/2+.8;i<b.w/2-.5;i+=1.6)flat(b.x+i,b.s,.7,b.d-.42,0xf1a183,.016);
  }else if(b.look==='belvedere'){
   flat(b.x,b.s,b.w-.4,b.d-.4,0xffcf98);
   for(let i=0;i<20;i++){const a=i/20*Math.PI*2;box(b.x+Math.cos(a)*1.5,y+.012,b.s+Math.sin(a)*1.5,.12,.02,.36,i%4<2?orange:chalk,0,0,a)}
  }else{
   flat(b.x,b.s,b.w-.4,b.d-.4,0xf0d0aa);
   for(let i=-b.w/2+2.1;i<b.w/2-1;i+=2.1)flat(b.x+i,b.s,.04,b.d-.42,0xb98a6c,.016);
   for(let k=-b.d/2+2.1;k<b.d/2-1;k+=2.1)flat(b.x,b.s+k,b.w-.42,.04,0xb98a6c,.016);
  }
 }
 function hall(b){
  // Low market hall: arcade openings under a painted fascia.
  box(b.x,b.y+b.h/2,b.s,b.w,b.h-.01,b.d,b.look==='belvedere'?0xffe0b4:0xf3b08c);
  if(!b.y)box(b.x,.12,b.s,b.w+.05,.24,b.d+.05,0xb98a78);
  sides(b,side=>{
   const {L,put,free}=side,used=marks(b,side),n=Math.floor(L/2.3);
   for(let k=0;k<n;k++){
    const i=(k-(n-1)/2)*2.3;if(!free(i-.6,b.y+.6)||!free(i+.6,b.y+.6)||used.some(u=>Math.abs(u-i)<1.25))continue;
    put(i,b.y+.92,.02,1.25,1.4,.06,navy);put(i,b.y+1.68,.05,1.45,.12,.14,chalk);
    for(const j of [-.36,0,.36])put(i+j,b.y+.42,.12,.3,.34,.26,pick([0xffb051,0xf66555,0x7cab4b]));
   }
  });
  rim(b);roof(b);
 }
 function container(b){
  const c=[0xe4573d,0x2b8f8c,0xf0a93b,0x4a6fb5][b.id%4],shade=[0xb93f2c,0x1f6f72,0xc98427,0x385592][b.id%4],y=b.y+b.h/2,long=b.d>b.w;
  box(b.x,y,b.s,b.w-.08,b.h-.01,b.d-.08,c);
  sides(b,side=>{
   const {L,put,free,onX}=side,end=onX!==long;
   if(end&&free(0,y)){for(const j of [-1,1]){put(j*L*.24,y,0,L*.42,b.h-.4,.05,shade);put(j*.17,y,.05,.05,b.h-.3,.05,chalk)}}
   else for(let i=-L/2+.3;i<L/2-.2;i+=.46)if(free(i,y))put(i,y,-.01,.2,b.h-.3,.06,shade);
   for(const j of [-1,1])if(free(j*(L/2-.1),y))put(j*(L/2-.06),y,-.01,.13,b.h-.02,.08,shade);
   marks(b,side);
  });
  rim(b,shade);box(b.x,b.y+b.h,b.s,b.w-.36,.012,b.d-.36,c);
  for(let i=-b.d/2+.5;i<b.d/2-.3;i+=.6)long&&box(b.x,b.y+b.h+.004,b.s+i,b.w-.4,.014,.1,shade);
 }
 function scaffold(b){
  const top=b.y+b.h;
  box(b.x,b.y+b.h/2-.05,b.s,b.w-.3,b.h-.12,b.d-.3,0x3f8f86);
  for(const i of [-1,0,1])for(const k of [-1,1])pole(b.x+i*(b.w/2-.07),b.y+b.h/2,b.s+k*(b.d/2-.07),.09,b.h,.09,0xd8dbe6);
  sides(b,side=>{for(const h of [.5,1.35])side.put(0,b.y+h,-.06,side.L,.07,.07,0xd8dbe6);marks(b,side)});
  for(let i=-b.d/2+.2;i<b.d/2;i+=.4)box(b.x,top-.035,b.s+i,b.w+.1,.07,.36,(Math.round(i/.4)&1)?0xd99a5c:0xe7b176);
 }
 function bridge(b){
  const top=b.y+b.h;
  for(let i=-b.d/2+.2;i<b.d/2;i+=.4)box(b.x,top-.04,b.s+i,b.w-.16,.08,.37,(Math.round(i/.4)&1)?0xc98148:0xdc9a5e);
  for(const k of [-1,1]){box(b.x+k*(b.w/2-.06),top-.14,b.s,.12,.3,b.d,orange);for(const j of [-1,1]){pole(b.x+k*.9,b.y/2,b.s+j*1.6,.16,b.y,.16,navy)}}
  for(const j of [-1,1])box(b.x,b.y-.1,b.s+j*1.6,2.1,.2,.2,navy);
 }
 function stairs(b){
  const n=32,run=b.d/n,step=b.h/n;
  for(let i=0;i<n;i++){
   const h=(i+.5)*step,s=b.s-b.d/2+(i+.5)*run;
   box(b.x,h/2,s,b.w-.5,h,run,0xe9c6a0);box(b.x,h-.02,s-run/2+.03,b.w-.5,.045,.07,i%8===7?orange:chalk);
  }
  const slope=Math.atan2(b.h,b.d),L=Math.hypot(b.h,b.d);
  for(const k of [-1,1]){
   const x=b.x+k*(b.w/2-.12);
   for(let i=0;i<16;i++){const h=(i+1)*b.h/16;box(x,h/2,b.s-b.d/2+(i+.5)*b.d/16,.24,h,b.d/16,0xeb9c7e)}
   box(x,b.h/2+.2,b.s,.3,.12,L,chalk,0,slope);
  }
 }
 for(const b of towers){
  ({conteneur:container,echafaudage:scaffold,passerelle:bridge,escalier:stairs,halle:hall,belvedere:hall})[b.look]?.(b)??(['conteneur','echafaudage','passerelle','escalier','halle','belvedere'].includes(b.look)||house(b));
  if(b.id%4===3)flush();
 }
 flush();
 for(const b of cityObjects.filter(o=>o.kind==='post')){
  const {x,s,y,w,d,h}=b;
  if(b.look==='palmier'||b.look==='arbre'){
   flush();
   for(const k of [-1,1]){box(x,y+.07,s+k*.5,1.12,.14,.12,chalk);box(x+k*.5,y+.07,s,.12,.14,1.12,chalk)}box(x,y+.04,s,.9,.08,.9,0x8a5a48);
   b.look==='palmier'?palm(x,y,s,4.6+rand()*1.2):tree(x,y,s,1.05);
   const obj=flush();obj.userData.project=true;trees.push({x,s,obj});
  }else if(b.look==='cheminee'){
   box(x,y+h/2,s,w,h,d,0xf3b08c);box(x,y+h,s,w+.18,.14,d+.18,chalk);for(const k of [-1,1])pole(x+k*w*.23,y+h+.27,s,.24,.42,.24,0xb65737);
  }else if(b.look==='clim'){
   box(x,y+h/2+.05,s,w,h-.1,d,0xeee7d9);for(let i=0;i<5;i++)box(x,y+.28+i*.15,s,w+.03,.06,d-.2,0x738288);pole(x,y+h+.03,s,.6,.06,.6,navy);
  }else{
   pole(x,y+h/2,s,.11,h,.11,navy);box(x,y+.12,s,.34,.24,.34,navy);box(x,y+h+.16,s,.34,.42,.34,0xffe08a);box(x,y+h+.4,s,.44,.09,.44,navy);
  }
 }
 // Washing lines and bunting across the alleys, below the jumps.
 const cloth=[0xffffff,0xf66c45,0x5aa7d6,0xffce6a,0xf3b0a0];
 flush();
 for(const [x0,x1,s,y] of [[-8,-5,-1.4,3.7],[-8,-5,3.2,3.5],[-8.4,-6,15.5,2.95],[-8.4,-6,11,3.05]]){
  box((x0+x1)/2,y,s,x1-x0,.025,.025,navy);
  wave((a,b)=>Math.max(0,y-b)*.16);
  for(let x=x0+.4;x<x1-.3;x+=.52)box(x,y-.3-(rand()*.1),s,.4,.55+rand()*.2,.03,pick(cloth));
  wave(null);
 }
 for(const [x,s0,s1,y] of [[8.5,11,19,3.9]])for(let s=s0;s<s1;s+=.5){wave((a,b)=>Math.max(0,y-.02-b)*.2);box(x+Math.sin(s*3)*.02,y-.2,s,.03,.32,.3,pick(cloth));wave(null)}
 // Crates, planters and a mural to break the long walls.
 const crate=(x,s,y=0,k=.6)=>{box(x,y+k/2,s,k,k,k,0xd99a5c);box(x,y+k/2,s,k+.03,.08,k+.03,0xa9693f)};
 crate(17.6,-19.3);crate(17.7,-18.6,0,.5);crate(-7.6,-8.3);crate(6.6,-3.4);crate(6.6,-2.7,0,.5);
 // The flag that marks the summit.
 pole(-26.3,summit.y+2,-8.3,.1,4,.1,navy);orb(-26.3,summit.y+4.05,-8.3,.22,.22,.22,0xffce6a);
 wave(a=>Math.max(0,a+26.3)*.09);
 for(let i=0;i<5;i++)box(-26.3+.2+i*.3,summit.y+3.5+Math.sin(i*1.1)*.05,-8.3,.31,.84,.04,i%2?chalk:orange);
 wave(null);flush();
}
