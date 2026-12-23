import * as T from './three.module.min.js';
// The scene is drawn in high range, then light spills around bright areas, the sun casts
// shafts between the buildings, and the colours are graded like a painted film frame.
const vertexShader='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pass=(uniforms,fragmentShader)=>new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,depthTest:false,depthWrite:false,toneMapped:false});
export function makeImage(renderer,sunWay){
 const gl=renderer.getContext();
 if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))return null;
 const target=(samples=0,depthBuffer=false)=>new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples,depthBuffer});
 const main=target(4,true),down=[target(),target(),target(),target()],up=[target(),target(),target()];
 const eye=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2)),stage=new T.Scene();quad.frustumCulled=false;stage.add(quad);
 const texel=()=>({value:new T.Vector2()}),tex=()=>({value:null});
 const bright=pass({map:tex(),texel:texel()},`varying vec2 vUv;uniform sampler2D map;uniform vec2 texel;
  void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,i%2==0?-1.:1.);c+=min(texture2D(map,vUv+o*texel).rgb,vec3(9.));}c*=.25;
  float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.95,1.9,l),1.);}`);
 const small=pass({map:tex(),texel:texel()},`varying vec2 vUv;uniform sampler2D map;uniform vec2 texel;
  void main(){vec3 c=texture2D(map,vUv).rgb*.2;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,i%2==0?-1.:1.);c+=texture2D(map,vUv+o*texel*1.3).rgb*.2;}gl_FragColor=vec4(c,1.);}`);
 const large=pass({map:tex(),wide:tex(),texel:texel()},`varying vec2 vUv;uniform sampler2D map,wide;uniform vec2 texel;
  void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,i%2==0?-1.:1.);c+=texture2D(wide,vUv+o*texel*.7).rgb*.25;}gl_FragColor=vec4(texture2D(map,vUv).rgb+c*.85,1.);}`);
 const final=pass({map:tex(),glow:tex(),source:tex(),sun:{value:new T.Vector3()},rush:{value:0},rich:{value:1},ratio:{value:1},fire:{value:0},punch:{value:0},beat:{value:0},time:{value:0}},`varying vec2 vUv;uniform sampler2D map,glow,source;uniform vec3 sun;uniform float rush,rich,ratio,fire,punch,beat,time;
  void main(){vec2 out0=vUv-.5;float far=dot(out0,out0);
  vec3 c=texture2D(map,vUv).rgb;
  // Speed stretches the edges of the frame only.
  float pull=rush*smoothstep(.16,.5,far);
  if(pull>.01){for(int i=1;i<5;i++)c+=texture2D(map,vUv-out0*pull*.016*float(i)).rgb;c*=.2;}
  // A figure hits the frame: colours part for an instant towards the edges.
  if(punch>.02){vec2 o=out0*far*punch*.07;c.r=mix(c.r,texture2D(map,vUv-o).r,.8);c.b=mix(c.b,texture2D(map,vUv+o).b,.8);}
  if(rich>.5){
   c+=texture2D(glow,vUv).rgb*.13;
   if(sun.z>.01){
    vec2 way=(sun.xy-vUv)/14.;vec2 q=vUv;float w=1.;vec3 rays=vec3(0.);
    q+=way*fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5);
    for(int i=0;i<13;i++){rays+=texture2D(source,q).rgb*w;w*=.9;q+=way;}
    c+=min(rays*.045,vec3(.6))*sun.z*vec3(1.,.82,.56);
   }
  }
  // Grade: soft shoulder, violet in the shadows, gold in the lights.
  c*=1.2;
  float l=dot(c,vec3(.25,.62,.13));
  c=mix(vec3(l),c,1.13+.2*fire);
  if(fire>.01){
   // Ablaze: drawn speed lines above and below, and a warm rim that breathes with the beat.
   float row=floor(vUv.y*96.),h=fract(sin(row*91.73)*4375.5),x=fract(vUv.x*(.3+.35*h)+time*(1.1+1.3*h)+h*7.);
   float dash=step(.7,h)*smoothstep(0.,.015,x)*smoothstep(.1+.22*h,.02,x)*smoothstep(.24,.48,abs(out0.y));
   c+=(vec3(1.,.74,.4)*dash*.5+vec3(1.,.34,.12)*far*(.3+.22*beat))*fire;
  }
  c*=1.+.13*punch;
  c+=vec3(.012,.0,.034)*(1.-smoothstep(0.,.3,l));
  c*=mix(vec3(.95,.98,1.07),vec3(1.05,1.005,.93),smoothstep(.08,.75,l));
  c=max(c,0.);vec3 high=.62+.38*(1.-exp(-(c-.62)/.38*.8));c=mix(c,high,step(.62,c));
  c*=1.-far*.42;
  c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(.41666))-.055,step(.0031308,c));
  c=mix(c,c*c*(3.-2.*c),.3);
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(41.3,289.1)))*45758.5)-.5)/255.;
  gl_FragColor=vec4(c,1.);}`);
 const blit=(material,to)=>{quad.material=material;renderer.setRenderTarget(to);renderer.render(stage,eye)};
 const look=new T.Vector3(),spot=new T.Vector3(),size=new T.Vector2();let rich=true;
 return {
  resize(){
   renderer.getDrawingBufferSize(size);main.setSize(size.x,size.y);
   for(let i=0;i<4;i++){const k=4*2**i,w=Math.max(2,Math.round(size.x/k)),h=Math.max(2,Math.round(size.y/k));down[i].setSize(w,h);up[i]?.setSize(w,h)}
  },
  // Weaker phones keep the light and the grade, without the glow.
  simple(){rich=false},
  get rich(){return rich},
  render(scene,camera,rush,mood){
   renderer.setRenderTarget(main);renderer.render(scene,camera);
   const auto=renderer.shadowMap.enabled;
   if(rich){
    bright.uniforms.map.value=main.texture;bright.uniforms.texel.value.set(1/size.x,1/size.y);blit(bright,down[0]);
    for(let i=1;i<4;i++){small.uniforms.map.value=down[i-1].texture;small.uniforms.texel.value.set(1/down[i-1].width,1/down[i-1].height);blit(small,down[i])}
    let wide=down[3];
    for(let i=2;i>=0;i--){large.uniforms.map.value=down[i].texture;large.uniforms.wide.value=wide.texture;large.uniforms.texel.value.set(1/wide.width,1/wide.height);blit(large,up[i]);wide=up[i]}
   }
   const u=final.uniforms;u.map.value=main.texture;u.glow.value=up[0].texture;u.source.value=down[1].texture;u.rush.value=rush;for(const k in mood)u[k].value=mood[k];u.rich.value=rich?1:0;
   camera.getWorldDirection(look);spot.copy(sunWay).normalize();const face=look.dot(spot);
   spot.multiplyScalar(100).add(camera.position).project(camera);
   u.sun.value.set(spot.x*.5+.5,spot.y*.5+.5,Math.max(0,Math.min(1,(face-.35)*2.2,(1.5-(spot.y*.5+.5))*4)));
   blit(final,null);
  }
 };
}
