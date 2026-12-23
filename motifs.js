// Flat pictures laid on walls and ground: signs, posters, worn plaster, manholes. One texture, one draw call.
import * as T from './three.module.min.js';
import {cel} from './cel.js';
const W=2048,H=1024,cells={};
const ink='#2b2f4e',cream='#fff3d9',red='#e4573d',teal='#24857f',gold='#ffce6a';
function paint(g){
 let seed=9241;const r=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const cell=(name,x,y,w,h,draw)=>{cells[name]=[x+2,y+2,w-4,h-4];g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y);draw(w,h);g.restore()};
 const text=(t,x,y,size,color,wide,font='Georgia,serif',style='bold')=>{g.font=`${style} ${size}px ${font}`;g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;g.fillText(t,x,y,wide)};
 const blob=(x,y,a,b,n=14,rough=.3)=>{g.beginPath();for(let i=0;i<n;i++){const t=i/n*6.283,k=1-rough/2+r()*rough;g.lineTo(x+Math.cos(t)*a*k,y+Math.sin(t)*b*k)}g.closePath()};
 // Shop signs.
 [['BOULANGERIE',teal,cream],['CAFÉ DU PORT',red,cream],['GLACES',cream,red],['POISSONNERIE','#2f5f9c',cream],['ÉPICERIE','#4f7a3a',cream],['FLEURISTE',cream,'#8a3f78']].forEach(([t,back,front],i)=>
  cell('enseigne'+i,(i%2)*512,(i>>1)*96,512,96,(w,h)=>{g.fillStyle=back;g.fillRect(0,0,w,h);g.strokeStyle=front;g.lineWidth=4;g.strokeRect(9,9,w-18,h-18);text(t,w/2,h/2+3,56,front,w-60)}));
 // Enamel street plates.
 ['RUE DES TOITS','MONTÉE DU BELVÉDÈRE','RUELLE DU LINGE','PASSAGE DU MARCHÉ'].forEach((t,i)=>
  cell('plaque'+i,i*256,288,256,96,(w,h)=>{g.fillStyle='#24488c';g.fillRect(0,0,w,h);g.strokeStyle=cream;g.lineWidth=5;g.strokeRect(8,8,w-16,h-16);text(t,w/2,h/2+2,30,cream,w-40,'Arial,sans-serif')}));
 // Posters, one of them torn.
 const sheet=(name,i,back,draw)=>cell(name,i*204,384,204,272,(w,h)=>{g.fillStyle=back;g.fillRect(6,6,w-12,h-12);g.save();g.beginPath();g.rect(6,6,w-12,h-12);g.clip();draw(w,h);g.restore();g.fillStyle='#ffffff30';g.fillRect(6,h*.33,w-12,3);g.fillRect(w*.5,6,3,h-12)});
 sheet('affiche0',0,'#f7c65a',(w,h)=>{g.fillStyle=red;g.beginPath();g.arc(w/2,110,58,0,7);g.fill();g.fillStyle='#24857f';g.beginPath();g.moveTo(0,190);for(let x=0;x<=w;x+=8)g.lineTo(x,165+Math.sin(x*.07)*13);g.lineTo(w,h);g.lineTo(0,h);g.fill();text('RÉGATE',w/2,222,40,cream,w-30)});
 sheet('affiche1',1,'#3b3f78',(w,h)=>{g.fillStyle='#f0709a';for(let i=0;i<9;i++){g.save();g.translate(w/2,105);g.rotate(i*.698);g.fillRect(-7,20,14,58);g.restore()}g.fillStyle=gold;g.beginPath();g.arc(w/2,105,27,0,7);g.fill();text('BAL',w/2,200,52,cream,w-30);text('SAMEDI SOIR',w/2,242,22,gold,w-30)});
 sheet('affiche2',2,cream,(w,h)=>{g.fillStyle='#ff5425';for(const y of [60,105]){g.beginPath();g.moveTo(35,y+48);g.lineTo(w/2,y);g.lineTo(w-35,y+48);g.lineTo(w-35,y+76);g.lineTo(w/2,y+28);g.lineTo(35,y+76);g.fill()}text('FLOW',w/2,222,54,ink,w-30,'Arial,sans-serif','italic 900')});
 sheet('affiche3',3,'#8fd0c4',(w,h)=>{g.fillStyle=cream;g.beginPath();g.moveTo(w/2-34,120);g.lineTo(w/2+34,120);g.lineTo(w/2,215);g.fill();g.fillStyle='#f58aa0';g.beginPath();g.arc(w/2,92,38,0,7);g.fill();g.fillStyle='#8a5236';g.beginPath();g.arc(w/2-28,112,24,0,7);g.arc(w/2+28,112,24,0,7);g.fill();text('GELATO',w/2,240,34,ink,w-30)});
 cell('affiche4',816,384,204,272,(w,h)=>{g.fillStyle='#e9dcc4';g.beginPath();g.moveTo(8,8);g.lineTo(w-10,14);for(let y=30;y<h-60;y+=22)g.lineTo(w-18-r()*50,y);for(let x=w-60;x>8;x-=24)g.lineTo(x,h-70+r()*50);g.closePath();g.fill();g.fillStyle='#5aa7d6';g.fillRect(24,34,92,64);g.fillStyle=ink;for(let i=0;i<4;i++)g.fillRect(24,116+i*17,60+r()*30,7)});
 // Worn plaster with bricks showing.
 for(let k=0;k<3;k++)cell('enduit'+k,k*256,656,256,184,(w,h)=>{
  g.fillStyle='#fff0d2';blob(w/2,h/2,w*.47,h*.45,18,.34);g.fill();g.save();blob(w/2+3,h/2+5,w*.41,h*.38,18,.3);g.fillStyle='#a56a50';g.fill();g.clip();
  for(let j=0;j<9;j++)for(let i=-1;i<7;i++){g.fillStyle=['#d08360','#c4704f','#dd9670','#b9664a'][Math.floor(r()*4)];g.fillRect(i*44+(j%2)*22+2,j*21+2,40,17)}g.restore()});
 // Tags.
 cell('tag0',768,656,256,184,(w,h)=>{g.lineCap=g.lineJoin='round';for(const [c,l] of [[ink,30],['#ff5a7a',17]]){g.strokeStyle=c;g.lineWidth=l;g.beginPath();g.moveTo(30,125);g.bezierCurveTo(35,10,85,30,60,130);g.bezierCurveTo(100,60,120,50,112,122);g.bezierCurveTo(150,30,175,60,150,125);g.bezierCurveTo(190,150,235,110,222,50);g.stroke()}});
 cell('tag1',1024,656,256,184,(w,h)=>{g.lineCap='round';text('oh là !',w/2,h/2,74,'#2f8f9c',w-20,'Georgia,serif','italic bold');g.strokeStyle='#2f8f9c';g.lineWidth=9;g.beginPath();g.moveTo(40,h-36);g.quadraticCurveTo(130,h-14,220,h-48);g.stroke()});
 // Ground: manhole, drain, cracks, dead leaves, hopscotch.
 cell('regard',0,840,184,184,(w)=>{const c=w/2;g.fillStyle='#8d7a78';g.beginPath();g.arc(c,c,88,0,7);g.fill();g.fillStyle='#5b5870';g.beginPath();g.arc(c,c,78,0,7);g.fill();g.strokeStyle='#85839a';g.lineWidth=5;for(const q of [66,30]){g.beginPath();g.arc(c,c,q,0,7);g.stroke()}for(let i=0;i<12;i++){g.save();g.translate(c,c);g.rotate(i*.5236);g.fillStyle='#85839a';g.fillRect(-4,36,8,24);g.restore()}g.fillStyle='#2f2f48';for(const x of [-14,14]){g.beginPath();g.arc(c+x,c,6,0,7);g.fill()}});
 cell('grille',184,840,184,184,(w)=>{g.fillStyle='#8d7a78';g.fillRect(8,30,w-16,w-60);g.fillStyle='#4c4a62';g.fillRect(18,40,w-36,w-80);g.fillStyle='#20203a';for(let i=0;i<8;i++)g.fillRect(27+i*17,48,9,w-96)});
 cell('fente',368,840,256,184,(w,h)=>{g.strokeStyle='#8f6652';g.lineCap='round';const go=(x,y,a,l)=>{for(let i=0;i<l;i++){g.lineWidth=1+l*.32-i*.3;g.beginPath();g.moveTo(x,y);a+=(r()-.5)*.9;x+=Math.cos(a)*17;y+=Math.sin(a)*17;g.lineTo(x,y);g.stroke();if(r()<.25&&l>5)go(x,y,a+(r()<.5?-1:1),4)}};go(20,h*.5,0,12)});
 cell('feuilles',624,840,200,184,(w,h)=>{for(let i=0;i<30;i++){g.save();g.translate(20+r()*(w-40),20+r()*(h-40));g.rotate(r()*6);g.fillStyle=['#d98a3a','#b9702f','#8f9a45','#e6b04f'][i%4];g.beginPath();g.ellipse(0,0,11,5,0,0,7);g.fill();g.restore()}});
 cell('marelle',824,840,400,184,(w,h)=>{g.strokeStyle='#fffaf0';g.lineWidth=5;g.lineCap='round';const q=54,c=h/2;let x=8,n=1;for(const two of [0,0,1,0,1,0]){for(const y of two?[c-q,c]:[c-q/2]){g.strokeRect(x,y,q,q);text(n++,x+q/2,y+q/2+2,34,'#fffaf0',q,'Arial,sans-serif')}x+=q}g.beginPath();g.arc(x+2,c,q*.62,-1.57,1.57);g.stroke()});
 // Shop windows: a warm room, shelves and goods.
 for(let k=0;k<3;k++)cell('vitrine'+k,1280+k*256,656,256,184,(w,h)=>{
  const back=g.createLinearGradient(0,0,0,h);back.addColorStop(0,'#ffd98f');back.addColorStop(1,'#b8704f');g.fillStyle=back;g.fillRect(0,0,w,h);
  g.fillStyle='#fff4cf';for(const x of [50,128,206]){g.beginPath();g.arc(x,24,13,0,7);g.fill();g.fillRect(x-1.5,0,3,14)}
  const set=[['#8a4a35','#e0a050','#f0c878','#c47a3a'],['#3f5a78','#e4573d','#fff3d9','#ffce6a'],['#5a4a78','#7cab4b','#f66555','#ffb84a']][k];
  for(const y of [92,142]){g.fillStyle=set[0];g.fillRect(8,y,w-16,8);for(let x=18;x<w-26;){const l=12+r()*20,t=14+r()*24;g.fillStyle=set[1+Math.floor(r()*3)];k===0||r()<.4?(g.beginPath(),g.ellipse(x+l/2,y-t*.4,l/2,t*.42,0,0,7),g.fill()):g.fillRect(x,y-t,l,t);x+=l+4}}
  g.fillStyle=set[0];g.fillRect(0,h-24,w,24);
  g.fillStyle='#ffffff38';for(const x of [30,150]){g.beginPath();g.moveTo(x+46,0);g.lineTo(x+74,0);g.lineTo(x+20,h);g.lineTo(x-8,h);g.fill()}});
 // Bougainvillea, drawn lying down.
 cell('fleurs',1624,840,424,184,(w,h)=>{for(let i=0;i<520;i++){const t=Math.pow(r(),.8),x=12+t*(w-26),y=h/2+Math.sin(t*9)*16+(r()-.5)*(26+t*(h-66)),leaf=r()<.2;g.save();g.translate(x,y);g.rotate(r()*6);g.fillStyle=leaf?['#3f7d43','#5a9a48'][i%2]:['#d9387f','#f0609a','#e8488f','#ff8fc0','#c22f78'][i%5];for(let q=0;q<3;q++){g.rotate(2.094);g.beginPath();g.ellipse(4.5,0,6.5,4,0,0,7);g.fill()}g.restore()}});
 // Weeds, ivy and a mural.
 for(let k=0;k<2;k++)cell('herbe'+k,1224+k*200,840,200,100,(w,h)=>{for(let i=0;i<34;i++){const x=16+r()*(w-32),t=(h-14)*(.3+r()*.7)*(1-Math.abs(x/w-.5)),a=(r()-.5)*30;g.fillStyle=['#4f8a3a','#6fa347','#3f7446'][i%3];g.beginPath();g.moveTo(x-5,h);g.quadraticCurveTo(x+a*.2,h-t*.6,x+a,h-t);g.quadraticCurveTo(x+a*.3+4,h-t*.5,x+5,h);g.fill()}});
 cell('lierre',1024,0,384,656,(w,h)=>{for(let i=0;i<430;i++){const t=r(),y=h-12-t*(h-40),wide=(1-t*.72)*w*.42,x=w/2+Math.sin(t*7)*28+(r()-.5)*2*wide;g.save();g.translate(Math.max(16,Math.min(w-16,x)),y);g.rotate(r()*6);g.fillStyle=['#3f7d43','#4f9448','#2f6640','#6aa84c'][i%4];g.beginPath();g.moveTo(0,-15);g.quadraticCurveTo(17,-8,10,8);g.quadraticCurveTo(0,17,-10,8);g.quadraticCurveTo(-17,-8,0,-15);g.fill();g.restore()}});
 cell('fresque',1408,0,640,440,(w,h)=>{g.fillStyle='#ffd18a';g.fillRect(8,8,w-16,h-16);g.save();g.beginPath();g.rect(8,8,w-16,h-16);g.clip();g.fillStyle='#ff7a4d';g.beginPath();g.arc(w*.68,190,92,0,7);g.fill();
  [['#8fd0c4',250,18,.018],['#2f9a9c',300,22,.022],['#245f8c',360,16,.03]].forEach(([c,y,a,f],k)=>{g.fillStyle=c;g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=10)g.lineTo(x,y+Math.sin(x*f+k*2)*a);g.lineTo(w,h);g.fill()});
  g.fillStyle=cream;g.beginPath();g.moveTo(150,262);g.lineTo(290,262);g.lineTo(262,296);g.lineTo(176,296);g.fill();g.beginPath();g.moveTo(222,90);g.lineTo(222,250);g.lineTo(140,250);g.fill();g.fillStyle=red;g.beginPath();g.moveTo(232,116);g.lineTo(232,250);g.lineTo(296,250);g.fill();
  g.strokeStyle=ink;g.lineWidth=6;g.lineCap='round';for(const [x,y] of [[400,90],[460,64],[350,58]]){g.beginPath();g.arc(x-14,y,14,3.5,6);g.arc(x+14,y,14,3.4,5.9);g.stroke()}g.restore()});
 for(let i=0;i<2;i++)cell('cargo'+i,1408+i*320,440,320,216,(w,h)=>{text(i?'MISTRAL':'FLOW',w/2,82,i?66:96,'#fff3d9dd',w-24,'Arial,sans-serif','italic 900');g.fillStyle='#fff3d9dd';g.fillRect(24,136,w-48,9);text(i?'MSTU 208 417 3':'FLWU 061 185 2',w/2,176,26,'#fff3d9dd',w-40,'Arial,sans-serif')});
}
// Pictures are collected first, then become one mesh.
export function pictures(scene){
 const c=document.createElement('canvas');c.width=W;c.height=H;paint(c.getContext('2d'));
 const pos=[],nor=[],uv=[],ids=[];
 // "right" and "up" are half sides, in world axes.
 function quad(name,x,y,z,right,up,n){
  const [a,b,w,h]=cells[name],o=pos.length/3;
  for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   pos.push(x+right[0]*i+up[0]*j,y+right[1]*i+up[1]*j,z+right[2]*i+up[2]*j);nor.push(...n);uv.push((a+(i+1)/2*w)/W,1-(b+(1-j)/2*h)/H);
  }
  ids.push(o,o+1,o+2,o,o+2,o+3);
 }
 return {
  // On a wall whose outside is (ox,os), level with the ground plan.
  wall(name,x,y,s,w,h,ox,os,turn=0){
   const a=Math.cos(turn),b=Math.sin(turn),rx=-os,rz=-ox;
   quad(name,x,y,-s,[rx*a*w/2,b*w/2,rz*a*w/2],[-rx*b*h/2,a*h/2,-rz*b*h/2],[ox,0,-os]);
  },
  ground(name,x,y,s,w,h,turn=0){
   const a=Math.cos(turn),b=Math.sin(turn);quad(name,x,y,-s,[a*w/2,0,-b*w/2],[-b*h/2,0,-a*h/2],[0,1,0]);
  },
  finish(){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   const m=cel({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2},{ground:true}),mesh=new T.Mesh(g,m);
   mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;scene.add(mesh);return mesh;
  }
 };
}
// Small rounded paving stones, on a tile of four metres.
export function cobbles(g,w,rand){
 const rows=20,q=w/rows,tones=['#cfb097','#bf9f8c','#dcc0a2','#b3948a','#d3b8a4','#c7a68c'];
 g.fillStyle='#8b6a60';g.fillRect(0,0,w,w);
 for(let j=0;j<rows;j++){
  const n=12+j%3,cuts=Array.from({length:n},(_,i)=>(i+(rand()-.5)*.34+(j%2)*.5)*w/n);
  for(let i=0;i<n;i++){
   const x=cuts[i],e=i+1<n?cuts[i+1]:cuts[0]+w,l=e-x-4,h=q-4;
   for(const o of [0,-w]){
    const c=q*.3,shape=(x,y,l,h)=>{g.beginPath();g.moveTo(x+c,y);g.arcTo(x+l,y,x+l,y+h,c);g.arcTo(x+l,y+h,x,y+h,c);g.arcTo(x,y+h,x,y,c);g.arcTo(x,y,x+l,y,c);g.fill()};
    if(!o)g.tone=tones[Math.floor(rand()*tones.length)];
    g.fillStyle=g.tone;shape(x+o+2,j*q+2,l,h);g.fillStyle='#fff3dc4d';shape(x+o+5,j*q+4,l-9,h*.36);
   }
  }
 }
}
// Plan of the ground, 60 m wide: distance to the walls, puddles, paved zone, distance to small obstacles.
export function groundPlan(objects,puddles,zone){
 const n=512,data=new Uint8Array(n*n*4),low=objects.filter(o=>!o.y&&o.kind!=='gate'&&o.kind!=='rail'&&o.look!=='terrasse'),big=low.filter(o=>o.kind==='tower'||o.kind==='stairs'),small=low.filter(o=>!big.includes(o));
 const away=(list,x,s,best)=>{for(const o of list){const a=Math.abs(x-o.x)-o.w/2,b=Math.abs(s-o.s)-o.d/2;if(a>best||b>best)continue;best=Math.min(best,Math.hypot(Math.max(a,0),Math.max(b,0)))}return best};
 for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k+=4){
  const x=(i+.5)*60/n-30,s=30-(j+.5)*60/n;let wet=0;
  for(const [px,ps,r,l=1] of puddles){const d=Math.hypot((x-px),(s-ps)/l)/r;if(d<1.4)wet=Math.max(wet,1.4-d)}
  data[k]=away(big,x,s,3)*85;data[k+1]=wet/1.4*255;data[k+2]=Math.max(0,Math.min(255,127.5+zone(x,s)*64));data[k+3]=away(small,x,s,1.5)*170;
 }
 const t=new T.DataTexture(data,n,n);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;
}
