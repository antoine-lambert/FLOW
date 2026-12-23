// Behind the roofs, seen from the south: one backdrop for each level.
const chalk=0xfff3d9,navy=0x283757,terra=0xcd6344;
export function horizon(all){({toits,port})[all.level.id](all)}
function toits({ink,flush,rand,pick,water,along,level,...tools}){
 const [box,pole,orb,cone,tree,palm,building]=['box','pole','orb','cone','tree','palm','building'].map(k=>(x,...o)=>tools[k](along(x),...o));
 // Streets of the old quarter and of the upper town; a low quay between them.
 box(20,-1,-4,260,2,68,0xe9c3a0);box(290,-1,-4,166,2,68,0xe9c3a0);box(182,-1,-14,92,2,48,0xe3c7ad);
 box(182,.2,9.6,92,.4,.8,chalk);for(let x=147;x<220;x+=6)pole(x,.75,9.4,.3,.7,.3,navy);
 flush(false);
 ink([.1,.9,1.6]);
 for(const [from,to] of [[-40,140],[226,372]])for(let x=from;x<to;x+=11.6){building(x,17+rand()*2,10,8,4+rand()*4.5+(x>220?3:0));flush(false)}
 ink([1,2,4]);
 for(const [from,to] of [[-60,150],[214,400]])for(let x=from;x<to;x+=11){building(x,36+rand()*5,9.4,9,9+rand()*7+(x>220?3:0),false);if(rand()<.5)flush(false,false)}
 flush(false,false);
 for(const [x,s,h] of [[62,29,19],[262,31,24],[338,28,20]]){
  box(x,h*.5,s,4.6,h,4.6,0xd58462);for(const j of [h-4,h-.35,h+.21])box(x,j,s,5,.25,5,0xffd5a5);
  for(const n of [-1,1])box(x+n*.87,h-2,s-2.32,1.01,2.38,.17,navy);
  cone(x,h+2.31,s,3.43,4.1,0x5b4558);pole(x,h+4.98,s,.09,1.38,.09,navy);
 }
 flush(false,false);
 // Trees along the streets.
 for(let x=-30;x<370;x+=8.7){if(x>138&&x<226){if(rand()<.55)palm(x,.1,8.2,5+rand()*1.6)}else if(rand()<.6)tree(x,0,10.8,1.5);if(rand()<.4)flush(false)}
 flush(false);
 ink([.3,.6,2]);
 // Boats at their moorings.
 for(let i=0;i<34;i++){
  const near=i<13,x=near?146+i*5.8+rand()*2:120+rand()*130,s=near?14+rand()*3:24+rand()*70,k=near?1:1.3,c=pick([0xffffff,0x2f6f9a,0xe4573d,0xf4efe6]);
  box(x,-.35,s,1.7*k,.9*k,5.2*k,c);box(x,-.35,s-3*k,1.1*k,.8*k,1.1*k,c);box(x,.35*k,s+.5,1.1*k,.55*k,2*k,chalk);
  if(rand()<.75){pole(x,4.2*k,s-.4,.09,8.2*k,.09,chalk);if(rand()<.45)cone(x+.04,4.6*k,s+.9,1.1*k,6*k,pick([chalk,0xffc7a1,0xff8a5c]),.12)}
 }
 flush(false,false);
 // Lighthouse at the end of the jetty, then the sea and the hills.
 box(196,-.6,74,90,2.2,3,0xb9aea6);box(214,5,74,2.6,10,2.6,chalk);box(214,6,74,2.7,2,2.7,0xe4573d);box(214,10.6,74,1.8,1.4,1.8,0xffce6a);cone(214,12,74,1.6,1.5,0xe4573d);
 ink(null);
 box(170,-1.6,330,900,1,600,water(level.mood.sea));
 for(let i=0;i<260;i++)box(130+rand()*110,-1.07,20+rand()*150,.6+rand()*3.4,.02,.18,0xaff1ef);
 flush(false,false);
 for(let i=0;i<17;i++)orb(-120+i*37,-9,330+rand()*90,120,52+44*rand(),70,pick([0x648ea1,0x679398,0x839fa1]));
 flush(false,false);
}
// Docks: a quay, the basin with its ships and cranes, the town on the far shore.
function port({ink,flush,rand,pick,water,level,box,pole,orb,cone,palm,building}){
 box(165,-1,2,420,2,22,0xd9b49c);box(165,.2,12.6,420,.4,.8,chalk);for(let x=-34;x<366;x+=6)pole(x,.75,12.2,.32,.7,.32,navy);
 flush(false);
 ink([.3,.6,2]);
 // Freighters along the quay, containers on deck.
 const paint=[0xe4573d,0x2b8f8c,0xf0a93b,0x4a6fb5,0xf4efe6];
 for(const [x,L,hull] of [[22,58,0x2f5f8f],[118,66,0x2a6f6c],[214,52,0x35507f],[300,62,0x3a4468]]){
  const s=25;box(x,.8,s,L,5,10,hull);box(x+L/2+1.6,1.7,s,3.6,3.2,7,hull);box(x,-1.2,s,L+.2,1,10.2,0x8a3428);box(x,3.4,s,L+.3,.25,10.3,chalk);
  box(x-L/2+5,8,s,7,9.4,8,chalk);box(x-L/2+5,11.4,s-4.05,6,1.1,.2,navy);box(x-L/2+4.4,14.2,s,2.6,3.2,2.6,pick(paint));
  for(let i=0;i<Math.floor((L-18)/6.3);i++)for(let k=0,n=1+Math.floor(rand()*3);k<n;k++)box(x-L/2+15+i*6.3,4.8+k*2.45,s,6,2.4,7.4,pick(paint));
  flush(false,false);
 }
 // Gantry cranes, their jib over the water.
 for(const [x,h] of [[-14,25],[70,28],[88,24],[168,29],[258,26],[346,28]]){
  const c=pick([0xe4573d,0x2b7f9c,0xf0a93b]);
  for(const i of [-1,1]){for(const j of [-1,1])box(x+i*3.4,h/2,14.6+j*2.6,.7,h,.7,c);box(x+i*3.4,h*.45,14.6,.5,.5,5.6,c)}
  box(x,h*.45,12,7.4,.6,.6,c);box(x,h,14.6,8,1.1,6.4,c);box(x,h+1,26,1.5,1.2,44,c);box(x,h+5.5,14.6,.8,10,.8,c);box(x,h+5.6,28,.22,.22,29,navy,0,-.31);box(x,h-.4,31,2.4,1.5,2.4,chalk);pole(x,h-6,31,.09,10,.09,navy);
  flush(false,false);
 }
 // Fishing boats, buoys, then the old town and its bell towers across the basin.
 for(let i=0;i<20;i++){const x=-20+i*19+rand()*9,s=42+rand()*24,c=pick(paint);box(x,-.3,s,5.4,1.2,1.9,c);box(x+.6,1,s,2,1.5,1.3,chalk);pole(x-1,2.8,s,.1,4.6,.1,navy)}
 flush(false,false);
 ink([1,2,4]);
 for(let x=-150;x<480;x+=10.6){building(x,96+rand()*6,9.6,9,5+rand()*7,false);if(rand()<.4)building(x+4,108+rand()*8,9.6,9,12+rand()*9,false);if(rand()<.4)flush(false,false)}
 for(const [x,h] of [[40,31],[190,36],[330,30]]){box(x,h/2,104,5,h,5,0xc97862);box(x,h-4,104,5.6,.3,5.6,0xffd5a5);box(x,h,104,5.6,.4,5.6,0xffd5a5);cone(x,h+2.6,104,3.9,5,0x5b4558)}
 flush(false,false);
 // Lighthouse at the end of the course.
 box(372,-.5,40,16,3,12,0xb9aea6);pole(372,11,40,5,20,5,chalk);pole(372,8,40,5.1,3.4,5.1,0xe4573d);pole(372,16,40,4.6,3.4,4.6,0xe4573d);pole(372,22.2,40,3.4,2.6,3.4,0xffe08a);cone(372,24.7,40,2.7,2.6,0xe4573d);
 flush(false,false);ink(null);
 box(165,-2.2,330,1100,1,700,water(level.mood.sea));
 for(let i=0;i<320;i++)box(-60+rand()*480,-1.66,17+rand()*75,.8+rand()*4,.02,.2,i%3?0xffb088:0xffe0b0);
 flush(false,false);
 for(let i=0;i<18;i++)orb(-150+i*38,-9,330+rand()*90,120,56+50*rand(),70,pick([0x7d6a9e,0x8f7098,0x6a6496]));
 flush(false,false);
}
