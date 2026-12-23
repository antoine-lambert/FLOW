// Café terraces, the ice-cream cart and what is served on them. Food models by Kenney (CC0).
import * as T from './three.module.min.js';
import {models,data} from './objets.js';
import {terraces} from './foule.js';
const chalk=0xfff3d9,navy=0x283757,iron=0x2d3a4e,wood=0xc98148;
const made=new Map();let view;
export function food(name){
 if(made.has(name))return made.get(name);
 view??=new DataView(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer);
 const [first,n]=models[name],pos=new Float32Array(n*3),col=new Float32Array(n*3),c=new T.Color();
 for(let i=0;i<n;i++){const o=(first+i)*9;for(let k=0;k<3;k++)pos[i*3+k]=view.getInt16(o+k*2,true)/10000;c.setRGB(view.getUint8(o+6)/255,view.getUint8(o+7)/255,view.getUint8(o+8)/255,T.SRGBColorSpace).toArray(col,i*3)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(col,3));g.computeVertexNormals();made.set(name,g);return g;
}
// One eighth of a parasol, seen from above and from below.
const wedge=(()=>{const g=new T.ConeGeometry(1,1,1,1,true,-Math.PI/8,Math.PI/4).toNonIndexed(),p=[...g.attributes.position.array],n=p.length;for(let i=0;i<n;i+=9)for(const j of [0,2,1])p.push(p[i+j*3],p[i+j*3+1]-.012,p[i+j*3+2]);const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(p,3));o.computeVertexNormals();return o})();
export function dressTerraces({box,pole,shape,serve,rand,pick,art}){
 function chair(x,y,s,way,c){
  // "way" points from the chair to its table, along x.
  pole(x,y+.45,s,.42,.045,.42,c);
  for(const a of [-1,1])for(const b of [-1,1])box(x+a*.15,y+.22,s+b*.15,.03,.44,.03,iron,a*.09,b*.09);
  for(const b of [-1,1])box(x-way*.2,y+.66,s+b*.17,.03,.44,.03,iron,way*.1);
  box(x-way*.22,y+.83,s,.035,.15,.39,c,way*.1);box(x-way*.21,y+.65,s,.03,.07,.36,c,way*.1);
 }
 for(const [i,[x,s,y,shaded]] of terraces.entries()){
  const c=[0xe4573d,0x2b8f8c,0xffb84a][(i>>1)%3];
  pole(x,y+.74,s,.72,.035,.72,chalk);pole(x,y+.38,s,.06,.7,.06,iron);pole(x,y+.025,s,.4,.05,.4,iron);
  chair(x-.78,y,s,1,c);chair(x+.78,y,s,-1,c);
  for(const k of [-1,1])serve(food(pick(['cafe','vin','cocktail','glace','coupe','cafe'])),x+k*.2,y+.758,s+(rand()-.5)*.24,.46,rand()*6);
  serve(food(pick(['croissant','bouteille','croissant'])),x+(rand()-.5)*.1,y+.758,s+pick([-.2,.2]),.42,rand()*6);
  if(!shaded)continue;
  pole(x,y+1.45,s+.42,.05,2.6,.05,chalk);pole(x,y+.06,s+.42,.42,.12,.42,navy);
  for(let q=0;q<8;q++)shape(wedge,x,y+2.5,s+.42,1.5,.5,1.5,q%2?chalk:c,0,0,q*Math.PI/4);
 }
}
// Gelato cart: it opens towards the west.
export function cart({box,pole,shape,serve,art},b){
 const {s}=b,x=b.x-.42;
 box(x,.62,s,.72,.7,1.6,0xf7a8b8);box(x,.99,s,.84,.05,1.72,chalk);box(x-.37,.62,s,.02,.42,1.36,chalk);
 for(const k of [-1,1]){pole(x-.12,.34,s+k*.86,.62,.07,.62,navy,0,Math.PI/2);pole(x-.12,.34,s+k*.88,.2,.09,.2,0xffce6a,0,Math.PI/2);for(const j of [-1,1])pole(x+j*.32,1.5,s+k*.78,.045,1.02,.045,chalk)}
 for(let q=0;q<9;q++){const c=q%2?chalk:0xe4573d;box(x,2.07,s+(q-4)*.2,1.12,.05,.2,c,.12);box(x-.55,1.93,s+(q-4)*.2,.035,.16,.2,c)}
 for(let q=0;q<5;q++){pole(x-.02,1.03,s+(q-2)*.27,.22,.05,.22,[0xf58aa0,0xfff0c8,0x8a5236,0xa8d8b0,0xffb84a][q])}
 serve(food('coupe'),x-.27,1.015,s-.66,.6,1);serve(food('glace'),x-.28,1.015,s-.4,.7,2);serve(food('glace'),x-.28,1.015,s+.62,.7,4);
 art?.wall('enseigne2',x-.385,.64,s,1.3,.27,-1,0);
}
