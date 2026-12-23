import * as T from './three.module.min.js';
// Anime look: three flat light bands, blue-violet shade and coloured ink lines.
// Ink is an inside-out copy of a shape, pushed out along its normals. It travels in the same
// geometry as the shape, marked by a negative vertex colour, so it costs no extra draw call.
const ramp=new T.DataTexture(Uint8Array.from({length:128},(_,i)=>i<65?0:i<80?118:255),128,1,T.RedFormat);
ramp.minFilter=ramp.magFilter=T.LinearFilter;ramp.needsUpdate=true;
const push=`float far=max(.6,-mvPosition.z);
 mvPosition.xyz+=normalize(normalMatrix*objectNormal)*length(objectNormal)*min(.0021*far,.004*pow(far,.62));
 gl_Position=projectionMatrix*mvPosition;`;
export function cel(options,{ground=false,rim=false}={}){
 const m=new T.MeshToonMaterial({gradientMap:ramp,...options});
 m.onBeforeCompile=shader=>{
  shader.vertexShader='varying float vInk;varying float vUp;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   vInk=0.;vUp=(modelMatrix*vec4(transformed,1.)).y;
   #ifdef USE_COLOR
   if(color.r<0.){vInk=1.;${push}}
   #endif`);
  shader.fragmentShader='varying float vInk;varying float vUp;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   ${ground?'outgoingLight*=mix(vec3(.74,.76,.93),vec3(1.),smoothstep(-.2,1.5,vUp));':''}
   ${rim?`vec3 toEye=normalize(vViewPosition);
   float edge=1.-clamp(dot(normal,toEye),0.,1.);
   float lit=dot(normal,normalize(mat3(viewMatrix)*vec3(.63,.53,-.96)));
   outgoingLight+=(diffuseColor.rgb*.55+vec3(.05,.045,.035))*smoothstep(.6,.66,edge)*smoothstep(.12,.2,lit);`:''}
   if(vInk>.5)outgoingLight=abs(diffuseColor.rgb)*vec3(.16,.13,.24)+vec3(.006,.006,.022);
   #include <opaque_fragment>`);
 };
 m.customProgramCacheKey=()=>'cel'+ground+rim;
 return m;
}
// The shadow map must ignore the ink.
export const celDepth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
celDepth.onBeforeCompile=shader=>{
 shader.vertexShader='attribute vec3 color;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n if(color.r<0.)gl_Position=vec4(0.,0.,-9.,1.);');
};
// Ink around a mesh whose geometry changes every frame.
export const contour=new T.MeshBasicMaterial({color:0x14122b,side:T.BackSide});
contour.onBeforeCompile=shader=>{
 shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
  vec3 objectNormal=normal;${push}`);
};
// Inside-out copy of a coloured geometry. "outward(position,normal)" gives the direction to push.
export function inkOf(g,outward){
 const h=g.clone(),n=h.attributes.normal,c=h.attributes.color,count=n.count,v=new T.Vector3();
 for(let i=0;i<count;i++){
  if(outward){outward(i,v);n.setXYZ(i,v.x,v.y,v.z)}
  c.setXYZ(i,-Math.max(.001,c.getX(i)),-c.getY(i),-c.getZ(i));
 }
 const ids=h.index?[...h.index.array]:Array.from({length:count},(_,i)=>i);
 h.setIndex(ids.reverse());return h;
}
const hex=c=>{const k=new T.Color(c);return `vec3(${k.r.toFixed(4)},${k.g.toFixed(4)},${k.b.toFixed(4)})`};
// Painted cumulus: flat undersides, three tones shifted toward the sun.
function clouds(rand){
 const W=2048,H=512,canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;const g=canvas.getContext('2d');
 const tall=1.75; // the sky map has fewer pixels per degree across than up
 const heap=(x,y,size,flat)=>{
  const puffs=[];
  for(let i=0;i<15;i++){
   const k=i/14*2-1,top=(1-k*k)*flat;
   puffs.push([x+k*size,y-top*tall*size*(.25+rand()*.5),size*(.13+.2*(1-k*k)+rand()*.09)]);
  }
  g.save();g.beginPath();g.rect(0,0,W,y+size*.06);g.clip();
  for(const [color,shift,scale] of [['#8fa9dc',0,1],['#c9d8f5',.045,.93],['#ffffff',.1,.8]]){
   g.fillStyle=color;
   for(const dx of [-W,0,W])for(const [a,b,r] of puffs){g.beginPath();g.ellipse(a+dx+shift*size*.55,b-shift*tall*size,r*scale,r*scale*tall,0,0,7);g.fill()}
  }
  g.restore();
 };
 g.globalAlpha=.5;g.fillStyle='#fff';
 for(let i=0;i<16;i++){const x=rand()*W,y=30+rand()*150,w=90+rand()*230;g.beginPath();g.ellipse(x,y,w,2+rand()*4,-.05,0,7);g.fill()}
 g.globalAlpha=1;
 for(let i=0;i<24;i++)heap(i*W/24+rand()*50,466+rand()*20,20+rand()*26,.6);
 for(let i=0;i<9;i++)heap(i*W/9+rand()*150,385+rand()*55,42+rand()*42,.8);
 for(let i=0;i<4;i++)heap(i*W/4+120+rand()*260,285+rand()*60,74+rand()*34,.75);
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;t.minFilter=T.LinearFilter;t.generateMipmaps=false;return t;
}
export const haze=0xc4e0f2;
export function celSky(rand,sun){
 return new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{clouds:{value:clouds(rand)},sun:{value:sun.clone().normalize()}},
 vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 v;uniform sampler2D clouds;uniform vec3 sun;void main(){vec3 n=normalize(v);float a=max(0.,n.y);
 vec3 c=mix(${hex(haze)},${hex(0x74c2f0)},smoothstep(0.,.16,a));
 c=mix(c,${hex(0x2f86dc)},smoothstep(.12,.42,a));c=mix(c,${hex(0x1c57b4)},smoothstep(.4,.9,a));
 float d=length(n-sun);
 c+=vec3(.5,.42,.25)*exp(-5.*d);c=mix(c,vec3(1.,.98,.86),.35*(1.-smoothstep(.115,.12,d)));c=mix(c,vec3(1.),1.-smoothstep(.066,.069,d));
 vec4 k=texture2D(clouds,vec2(atan(n.x,-n.z)*.15915494+.5,min(1.,a/.78)));
 c=mix(c,k.rgb,k.a*smoothstep(0.,.03,a)*(1.-smoothstep(.7,.78,a)));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`});
}
// Clean stone slabs, four by four, each with its own tint and a few brush marks.
export function slabs(g,w,rand){
 const n=4,q=w/n,tones=['#f4d9b6','#f0d0aa','#f7dfc0','#eccaa4','#f3d5b4'];
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
  g.fillStyle=tones[Math.floor(rand()*tones.length)];g.fillRect(i*q,j*q,q,q);
  g.save();g.beginPath();g.rect(i*q,j*q,q,q);g.clip();
  for(let k=0;k<5;k++){g.fillStyle=rand()<.5?'#ffffff2e':'#c98f6a26';g.beginPath();g.ellipse((i+rand())*q,(j+rand())*q,q*(.12+rand()*.3),q*(.015+rand()*.03),-.5,0,7);g.fill()}
  g.restore();
  g.fillStyle='#fff6e2b0';g.fillRect(i*q+2,j*q+2,q-3,2);g.fillStyle='#a9785e';g.fillRect(i*q,j*q,q,2);g.fillRect(i*q,j*q,2,q);
 }
}
