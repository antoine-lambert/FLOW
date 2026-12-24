// Behind the roofs, seen from the south: one backdrop for each level.
const chalk=0xfff3d9,navy=0x283757,terra=0xcd6344;
export function horizon(all){({toits,port,village}[all.level.id]??port)(all)}
function toits({ink,flush,rand,pick,water,along,level,box,pole,orb,cone,tree,palm,building}){
 // The harbour lies between A and B; the upper town goes on past the finish.
 const [A,B]=level.harbour,E=along(level.flag[0])+48,mid=(A+B)/2,wide=B-A;
 // Streets of the old quarter and of the upper town; a low quay between them.
 box((A-116)/2,-1,-4,A+108,2,68,0xe9c3a0);box((B+E+20)/2,-1,-4,E-B+28,2,68,0xe9c3a0);box(mid,-1,-14,wide+4,2,48,0xe3c7ad);
 box(mid,.2,9.6,wide+4,.4,.8,chalk);for(let x=A+4;x<B-2;x+=6)pole(x,.75,9.4,.3,.7,.3,navy);
 flush(false);
 ink([.1,.9,1.6]);
 for(const [from,to] of [[-40,A-2],[B+5,E]])for(let x=from;x<to;x+=11.6){building(x,17+rand()*2,10,8,4+rand()*4.5+(x>B?3:0));flush(false)}
 ink([1,2,4]);
 for(const [from,to] of [[-60,A+8],[B-7,E+28]])for(let x=from;x<to;x+=11){building(x,36+rand()*5,9.4,9,9+rand()*7+(x>B?3:0),false);if(rand()<.5)flush(false,false)}
 flush(false,false);
 for(const [x,s,h] of [[62,29,19],[A-26,30,21],[B+34,31,24],[E-46,28,20]]){
  box(x,h*.5,s,4.6,h,4.6,0xd58462);for(const j of [h-4,h-.35,h+.21])box(x,j,s,5,.25,5,0xffd5a5);
  for(const n of [-1,1])box(x+n*.87,h-2,s-2.32,1.01,2.38,.17,navy);
  cone(x,h+2.31,s,3.43,4.1,0x5b4558);pole(x,h+4.98,s,.09,1.38,.09,navy);
 }
 flush(false,false);
 // Trees along the streets.
 for(let x=-30;x<E;x+=8.7){if(x>A-4&&x<B+4){if(rand()<.55)palm(x,.1,8.2,5+rand()*1.6)}else if(rand()<.6)tree(x,0,10.8,1.5);if(rand()<.4)flush(false)}
 flush(false);
 ink([.3,.6,2]);
 // Boats at their moorings.
 for(let i=0;i<40;i++){
  const near=i<wide/7,x=near?A+4+i*7+rand()*2:A-22+rand()*(wide+50),s=near?14+rand()*3:24+rand()*70,k=near?1:1.3,c=pick([0xffffff,0x2f6f9a,0xe4573d,0xf4efe6]);
  box(x,-.35,s,1.7*k,.9*k,5.2*k,c);box(x,-.35,s-3*k,1.1*k,.8*k,1.1*k,c);box(x,.35*k,s+.5,1.1*k,.55*k,2*k,chalk);
  if(rand()<.75){pole(x,4.2*k,s-.4,.09,8.2*k,.09,chalk);if(rand()<.45)cone(x+.04,4.6*k,s+.9,1.1*k,6*k,pick([chalk,0xffc7a1,0xff8a5c]),.12)}
 }
 flush(false,false);
 // Lighthouse at the end of the jetty, then the sea and the hills.
 box(B-26,-.6,74,90,2.2,3,0xb9aea6);box(B-8,5,74,2.6,10,2.6,chalk);box(B-8,6,74,2.7,2,2.7,0xe4573d);box(B-8,10.6,74,1.8,1.4,1.8,0xffce6a);cone(B-8,12,74,1.6,1.5,0xe4573d);
 ink(null);
 box(220,-1.6,330,1000,1,600,water(level.mood.sea));
 for(let i=0;i<260;i++)box(A-12+rand()*(wide+30),-1.07,20+rand()*150,.6+rand()*3.4,.02,.18,0xaff1ef);
 flush(false,false);
 for(let i=0;i<20;i++)orb(-120+i*37,-9,330+rand()*90,120,52+44*rand(),70,pick([0x648ea1,0x679398,0x839fa1]));
 flush(false,false);
}
// The hill behind the village: its houses climb it in rows, up to a church, between olive trees; far mountains in the mist.
function village({ink,flush,rand,pick,along,level,box,pole,orb,cone,tree,building}){
 const E=along(level.flag[0])+60;
 box(E/2-30,-1,-4,E+90,2,60,0xe2c0a0);
 for(let k=0;k<5;k++)box(E/2-30,k*2.6-1.6,31+k*13,E+260,3.4,15,[0x8fa36a,0x7f9a6c,0x7b9478,0x7a908a,0x7c8f9c][k]);
 flush(false);
 ink([.1,.9,1.6]);
 for(let x=-40;x<E;x+=12.4){building(x,18+rand()*2,10,8,5+rand()*4.5);flush(false)}
 ink([1,2,4]);
 // Fewer houses higher up, gathered around the church.
 for(let k=1;k<4;k++)for(let x=-70;x<E+50;x+=10.8){const near=1-Math.min(1,Math.abs(x-E*.55)/(E*.5));if(rand()<.9-k*.22+near*.3)building(x+rand()*3,30+k*13,9.4,9,8+k*3.4+rand()*4+near*k*2.4,false);if(rand()<.4)flush(false,false)}
 flush(false,false);
 for(const [x,s,h] of [[E*.55,70,42],[E*.2,46,25],[E*.86,48,27]]){
  box(x,h/2,s,5.4,h,5.4,0xe3a27c);for(const j of [h-6,h-.3,h+.3])box(x,j,s,6,.3,6,0xffe6c0);
  for(const n of [-1,1])box(x+n*1.05,h-3,s-2.75,1.1,3,.17,navy);
  cone(x,h+3,s,4,5.4,0xc05a3c);pole(x,h+6.4,s,.12,1.8,.12,navy);
 }
 box(E*.55+9,15,71,14,30,9,0xf0c39c);for(const k of [-1,1])box(E*.55+9,31.4,71+k*2.4,14.6,.5,5.6,0xce6741,0,k*.4);
 flush(false,false);
 // Cypresses and olive trees.
 for(let x=-36;x<E;x+=7.9){if(rand()<.62)tree(x,0,11.4,1.4+rand()*.3);if(rand()<.4)flush(false)}
 flush(false);
 for(let i=0;i<70;i++){const k=1+Math.floor(rand()*4),x=-60+rand()*(E+90),h=5+rand()*4;cone(x,k*2.6+h/2,24+k*13,1.1,h,pick([0x3d6b4e,0x2f5c4a,0x4a7a52]))}
 flush(false,false);ink(null);
 for(let k=0;k<3;k++){for(let i=0;i<19;i++)orb(-190+i*42,-14+k*6,170+k*110+rand()*30,120,44+k*34+30*rand(),60,[0x86a5a0,0x9db0b8,0xc3bcc0][k]);flush(false,false)}
}
// Docks: a quay, the basin with its ships and cranes, the town on the far shore.
function port({ink,flush,rand,pick,water,level,box,pole,orb,cone,palm,building}){
 box(220,-1,2,540,2,22,0xd9b49c);box(220,.2,12.6,540,.4,.8,chalk);for(let x=-34;x<486;x+=6)pole(x,.75,12.2,.32,.7,.32,navy);
 flush(false);
 ink([.3,.6,2]);
 // Freighters along the quay, containers on deck.
 const paint=[0xe4573d,0x2b8f8c,0xf0a93b,0x4a6fb5,0xf4efe6];
 for(const [x,L,hull] of [[22,58,0x2f5f8f],[118,66,0x2a6f6c],[214,52,0x35507f],[304,62,0x3a4468],[392,56,0x2f5f8f]]){
  const s=25;box(x,.8,s,L,5,10,hull);box(x+L/2+1.6,1.7,s,3.6,3.2,7,hull);box(x,-1.2,s,L+.2,1,10.2,0x8a3428);box(x,3.4,s,L+.3,.25,10.3,chalk);
  box(x-L/2+5,8,s,7,9.4,8,chalk);box(x-L/2+5,11.4,s-4.05,6,1.1,.2,navy);box(x-L/2+4.4,14.2,s,2.6,3.2,2.6,pick(paint));
  for(let i=0;i<Math.floor((L-18)/6.3);i++)for(let k=0,n=1+Math.floor(rand()*3);k<n;k++)box(x-L/2+15+i*6.3,4.8+k*2.45,s,6,2.4,7.4,pick(paint));
  flush(false,false);
 }
 // Gantry cranes, their jib over the water.
 for(const [x,h] of [[-14,25],[70,28],[88,24],[168,29],[258,26],[344,28],[362,24],[428,27]]){
  const c=pick([0xe4573d,0x2b7f9c,0xf0a93b]);
  for(const i of [-1,1]){for(const j of [-1,1])box(x+i*3.4,h/2,14.6+j*2.6,.7,h,.7,c);box(x+i*3.4,h*.45,14.6,.5,.5,5.6,c)}
  box(x,h*.45,12,7.4,.6,.6,c);box(x,h,14.6,8,1.1,6.4,c);box(x,h+1,26,1.5,1.2,44,c);box(x,h+5.5,14.6,.8,10,.8,c);box(x,h+5.6,28,.22,.22,29,navy,0,-.31);box(x,h-.4,31,2.4,1.5,2.4,chalk);pole(x,h-6,31,.09,10,.09,navy);
  flush(false,false);
 }
 // Fishing boats, buoys, then the old town and its bell towers across the basin.
 for(let i=0;i<26;i++){const x=-20+i*19+rand()*9,s=42+rand()*24,c=pick(paint);box(x,-.3,s,5.4,1.2,1.9,c);box(x+.6,1,s,2,1.5,1.3,chalk);pole(x-1,2.8,s,.1,4.6,.1,navy)}
 flush(false,false);
 ink([1,2,4]);
 for(let x=-150;x<590;x+=10.6){building(x,96+rand()*6,9.6,9,5+rand()*7,false);if(rand()<.4)building(x+4,108+rand()*8,9.6,9,12+rand()*9,false);if(rand()<.4)flush(false,false)}
 for(const [x,h] of [[40,31],[190,36],[330,30],[450,34]]){box(x,h/2,104,5,h,5,0xc97862);box(x,h-4,104,5.6,.3,5.6,0xffd5a5);box(x,h,104,5.6,.4,5.6,0xffd5a5);cone(x,h+2.6,104,3.9,5,0x5b4558)}
 flush(false,false);
 // Lighthouse at the end of the course.
 box(468,-.5,40,16,3,12,0xb9aea6);pole(468,11,40,5,20,5,chalk);pole(468,8,40,5.1,3.4,5.1,0xe4573d);pole(468,16,40,4.6,3.4,4.6,0xe4573d);pole(468,22.2,40,3.4,2.6,3.4,0xffe08a);cone(468,24.7,40,2.7,2.6,0xe4573d);
 flush(false,false);ink(null);
 box(220,-2.2,330,1200,1,700,water(level.mood.sea));
 for(let i=0;i<380;i++)box(-60+rand()*600,-1.66,17+rand()*75,.8+rand()*4,.02,.2,i%3?0xffb088:0xffe0b0);
 flush(false,false);
 for(let i=0;i<21;i++)orb(-150+i*38,-9,330+rand()*90,120,56+50*rand(),70,pick([0x7d6a9e,0x8f7098,0x6a6496]));
 flush(false,false);
}
