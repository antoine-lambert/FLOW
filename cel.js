import * as T from './three.module.min.js';
import {grid,sunPlan} from './lumiere.js';
// Anime look: three flat light bands, blue-violet shade and coloured ink lines.
// Ink is an inside-out copy of a shape, pushed out along its normals. It travels in the same
// geometry as the shape, marked by a negative vertex colour, so it costs no extra draw call.
const ramp=new T.DataTexture(Uint8Array.from({length:128},(_,i)=>i<65?0:i<80?118:255),128,1,T.RedFormat);
ramp.minFilter=ramp.magFilter=T.LinearFilter;ramp.needsUpdate=true;
const push=`float far=max(.6,-mvPosition.z);
 mvPosition.xyz+=normalize(normalMatrix*objectNormal)*length(objectNormal)*min(.0021*far,.004*pow(far,.62));
 gl_Position=projectionMatrix*mvPosition;`;
export const sunWay=new T.Vector3(sunPlan[0],sunPlan[2],-sunPlan[1]);
// Brush marks: red for wide patches, green for strokes, blue for drips.
function brushes(){
 const w=512,c=document.createElement('canvas');c.width=c.height=w;const g=c.getContext('2d');let seed=4711;const r=()=>(seed=(seed*16807)%2147483647)/2147483647;
 g.fillStyle='rgb(128,128,40)';g.fillRect(0,0,w,w);
 const dab=(color,x,y,a,b,turn)=>{g.fillStyle=color;for(const i of [-w,0,w])for(const j of [-w,0,w]){g.beginPath();g.ellipse(x+i,y+j,a,b,turn,0,7);g.fill()}};
 g.globalCompositeOperation='lighter';
 for(let i=0;i<70;i++)dab('rgba(60,0,0,.16)',r()*w,r()*w,30+r()*70,20+r()*50,r()*3);
 for(let i=0;i<520;i++)dab('rgba(0,90,0,.2)',r()*w,r()*w,10+r()*34,1.5+r()*4,-.5+r()*.5);
 for(let i=0;i<130;i++)dab('rgba(0,0,120,.24)',r()*w,r()*w,1.5+r()*5,20+r()*90,0);
 g.globalCompositeOperation='multiply';
 for(let i=0;i<70;i++)dab('rgba(150,255,255,.2)',r()*w,r()*w,30+r()*70,20+r()*50,r()*3);
 for(let i=0;i<520;i++)dab('rgba(255,150,255,.24)',r()*w,r()*w,10+r()*34,1.5+r()*4,-.5+r()*.5);
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t;
}
// Values shared by every surface: time, baked light, and the runner's own shadow.
export const light={time:{value:0},brush:{value:null},volume:{value:null},baked:{value:0},heroMap:{value:null},heroMatrix:{value:new T.Matrix4()},toSun:{value:sunWay.clone().normalize()}};
export function bakedLight(data){
 const [w,h,d]=grid.cells,t=new T.Data3DTexture(data,w,h,d);t.format=T.RGBAFormat;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;light.volume.value=t;light.baked.value=1;
}
const f=n=>n.toFixed(4);
// Colours above 1 in blue are marks: +2 for window panes, +4 for water.
// "street" ({plan,stones}) paves the floor: slabs, cobbles, kerbs, grime and puddles.
export function cel(options,{ground=false,rim=false,wind=false,street=null}={}){
 light.brush.value??=brushes();
 const m=new T.MeshToonMaterial({gradientMap:ramp,...options});
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,light);if(street)Object.assign(shader.uniforms,{plan:{value:street.plan},stones:{value:street.stones}});
  shader.vertexShader='uniform float time;varying float vInk;varying vec3 vWorld,vNrm;\n'+(wind?'attribute float sway;\n':'')+shader.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\n'+(wind?`float gust=.6+.4*sin(time*.6+position.x*.13);
   transformed.x+=sway*gust*(sin(time*1.8+position.x*.6+position.z*.4)+.35*sin(time*5.1+position.x*2.3+position.y*2.));
   transformed.z+=sway*gust*(.6*sin(time*1.5+position.x*.4)+.35*sin(time*4.3+position.z*2.1));`:''))
   .replace('#include <project_vertex>',`#include <project_vertex>
   #ifdef USE_INSTANCING
    mat4 where=modelMatrix*instanceMatrix;
   #else
    mat4 where=modelMatrix;
   #endif
   vInk=0.;vWorld=(where*vec4(transformed,1.)).xyz;vNrm=normalize(mat3(where)*objectNormal);
   #ifdef USE_COLOR
   if(color.r<0.){vInk=1.;${push}}
   #endif`);
  shader.fragmentShader=`${street?'uniform sampler2D plan,stones;':''}uniform float time,baked;uniform sampler2D brush,heroMap;uniform highp sampler3D volume;uniform mat4 heroMatrix;uniform vec3 toSun;
  varying float vInk;varying vec3 vWorld,vNrm;\n`+shader.fragmentShader
   .replace('void main() {',`// Four samples blended by position, nine up close where thin shadows would look jagged.
   float stillShade(sampler2D m,vec2 size,float bias,vec4 c){
    c.xyz/=c.w;c.z+=bias;if(c.x<.001||c.y<.001||c.x>.999||c.y>.999||c.z>1.)return 1.;
    vec2 p=c.xy*size-.5,k=fract(p);
    if(vViewPosition.z<13.){
     vec2 q=c.xy*size,j=fract(q),o=(floor(q)+.5)/size,t=1./size;float sum=0.;
     for(int a=-1;a<2;a++)for(int b=-1;b<2;b++)sum+=texture2DCompare(m,o+vec2(a,b)*t,c.z)*(a<0?1.-j.x:a>0?j.x:1.)*(b<0?1.-j.y:b>0?j.y:1.);
     return smoothstep(.12,.88,sum*.25);
    }
    p=(floor(p)+.5)/size;vec2 e=1./size;k=smoothstep(0.,1.,k);
    return mix(mix(texture2DCompare(m,p,c.z),texture2DCompare(m,p+vec2(e.x,0.),c.z),k.x),mix(texture2DCompare(m,p+vec2(0.,e.y),c.z),texture2DCompare(m,p+e,c.z),k.x),k.y);}
   float heroShade(){
    vec3 h=(heroMatrix*vec4(vWorld+vNrm*.012,1.)).xyz;if(h.x<.01||h.y<.01||h.x>.99||h.y>.99||h.z>1.)return 1.;
    float s=0.;for(int i=0;i<5;i++){vec2 o=i==0?vec2(0.):vec2(i<3?-1.:1.,i%2==0?-1.:1.);s+=step(h.z-.0012,unpackRGBAToDepth(texture2D(heroMap,h.xy+o*.0022)));}
    return s*.2;}
   void main() {`)
   .replace('#include <color_fragment>',`float pane=0.,wet=0.;
   #ifdef USE_COLOR
   vec3 tint=vColor;if(tint.b>3.5){wet=1.;tint.b-=4.;}else if(tint.b>1.5){pane=1.;tint.b-=2.;}
   diffuseColor.rgb*=tint;
   #endif
   ${ground?`vec3 facing=abs(vNrm);vec2 at=facing.y>.6?vWorld.xz:facing.x>facing.z?vWorld.zy:vWorld.xy;
   vec3 wide=texture2D(brush,at*.11).rgb,fine=texture2D(brush,at*.47+.37).rgb;
   ${street?`vec4 site=texture2D(plan,vWorld.xz/60.+.5);float far0=site.r*3.,soft0=fwidth(far0)+.006,zone=(site.b-.5)*4.,blur0=fwidth(zone)+.006;
   float paved=smoothstep(0.,blur0,zone)*smoothstep(.8,.8+soft0,far0);
   diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(stones,vWorld.xz*.25).rgb,paved);
   // Kerb stones around the houses and along the edge of the paving, with a dark joint.
   float edge1=min(abs(zone)+step(far0,.8)*9.,abs(far0-.8)+step(zone,0.)*9.),line1=fwidth(edge1)+.004;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.8,.63),1.-smoothstep(.075,.075+line1,edge1));
   diffuseColor.rgb*=1.-.45*smoothstep(.07-line1,.075,edge1)*(1.-smoothstep(.09,.09+line1,edge1));
   float dirt=max(exp(-far0*4.5),exp(-site.a*1.5*6.)*.8);
   diffuseColor.rgb*=1.-dirt*(.2+.42*wide.g);
   float pool=smoothstep(.36,.5,site.g+(texture2D(brush,vWorld.xz*.23).r-.5)*1.5+(fine.r-.5)*.5)*smoothstep(.02,.2,site.g);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.5,.47,.55),pool);wet=step(.8,pool);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.19,.27),wet*.75);`:''}
   if(pane+wet<.5&&vInk<.5){
    float tone=1.+(wide.r-.5)*.34+(fine.g-.5)*.3;
    if(facing.y<.6)tone-=smoothstep(.2,.62,fine.b)*.13;
    diffuseColor.rgb*=tone*mix(vec3(.95,.98,1.07),vec3(1.05,1.,.94),smoothstep(.35,.65,wide.r));
   }`:''}`)
   .replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]*;/,'if(receiveShadow&&dot(geometryNormal,directLight.direction)>0.)directLight.color*=stillShade(directionalShadowMap[i],directionalLightShadow.shadowMapSize,directionalLightShadow.shadowBias,vDirectionalShadowCoord[i])*heroShade();')+`
   if(baked>.5){
    vec3 cell=(vWorld+vNrm*.32-vec3(${grid.from.map(f)}))/vec3(${grid.cells.map(c=>f(c*grid.step))});
    vec4 near=texture(volume,clamp(cell,0.,1.));near.rgb*=near.rgb;
    vec3 rim0=smoothstep(vec3(0.),vec3(.02),cell)*(1.-smoothstep(vec3(.98),vec3(1.),cell));float inside0=rim0.x*rim0.z*(1.-smoothstep(.95,1.,cell.y));
    irradiance*=mix(vec3(1.),mix(vec3(.26,.26,.36),vec3(1.04),smoothstep(.1,1.,near.a)),inside0);
    irradiance+=near.rgb*${ground?'1.05':'1.25'}*inside0;
   }`)
   .replace('#include <opaque_fragment>',`
   ${ground?'':'float edge0=0.;'}
   ${rim?`vec3 toEye=normalize(vViewPosition);
   float edge=1.-clamp(dot(normal,toEye),0.,1.);
   float lit=dot(normal,normalize(mat3(viewMatrix)*toSun));
   outgoingLight+=(diffuseColor.rgb*.55+vec3(.05,.045,.035))*smoothstep(.6,.66,edge)*smoothstep(.12,.2,lit);`:''}
   if(pane+wet>.5&&vInk<.5){
    // Glass and water mirror a painted sky and catch the sun.
    vec3 n0=normalize(vNrm),eye0=normalize(cameraPosition-vWorld);
    if(wet>.5){vec2 r=texture2D(brush,vWorld.xz*.35+time*vec2(.02,.013)).rg+texture2D(brush,vWorld.xz*.8-time*vec2(.03,.01)).rg-1.;n0=normalize(n0+vec3(r.x,0.,r.y)*${street?'.1':'.45'});}
    vec3 back=reflect(-eye0,n0);
    float cloud=smoothstep(.5,.62,texture2D(brush,back.xz/(abs(back.y)+.35)*.13+vWorld.xz*.004).r);
    vec3 sky0=mix(vec3(.5,.68,.84),vec3(.1,.33,.7),smoothstep(-.1,.7,back.y));sky0=mix(sky0,vec3(.95,.95,1.),cloud*${street?'.2':'.55'});
    ${street?'sky0*=vec3(.42,.55,.72);':''}
    float slant=pow(1.-max(dot(n0,eye0),0.),3.);
    outgoingLight=mix(outgoingLight,sky0,wet>.5?${street?'.2+.55*slant':'.12+.6*slant'}:.14+.62*slant);
    outgoingLight+=vec3(1.,.86,.6)*(wet>.5?smoothstep(.93,.99,dot(back,toSun))*3.:smoothstep(.975,.992,dot(back,toSun))*5.);
   }
   if(vInk>.5)outgoingLight=abs(diffuseColor.rgb)*vec3(.16,.13,.24)+vec3(.006,.006,.022);
   #include <opaque_fragment>`)
   .replace('#include <fog_fragment>',`#ifdef USE_FOG
   vec3 ray=normalize(vWorld-cameraPosition);float thick=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
   gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogColor,vec3(1.,.8,.55),.75*pow(max(dot(ray,toSun),0.),4.)),thick);
   #endif`);
 };
 m.customProgramCacheKey=()=>'cel'+ground+rim+wind+!!street;
 return m;
}
// The shadow map must ignore the ink.
export const celDepth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
celDepth.onBeforeCompile=shader=>{
 shader.vertexShader='attribute vec3 color;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n if(color.r<0.)gl_Position=vec4(0.,0.,-9.,1.);');
};
// Inside-out copy of a coloured geometry. "outward(position,normal)" gives the direction to push.
export function inkOf(g,outward){
 const h=g.clone(),n=h.attributes.normal,c=h.attributes.color,count=n.count,v=new T.Vector3();
 for(let i=0;i<count;i++){
  if(outward){outward(i,v);n.setXYZ(i,v.x,v.y,v.z)}
  c.setXYZ(i,-Math.max(.001,c.getX(i)),-c.getY(i),-(c.getZ(i)%2));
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
 c+=vec3(.62,.46,.2)*exp(-3.6*d);c=mix(c,vec3(9.,7.4,4.6),1.-smoothstep(.05,.056,d));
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
