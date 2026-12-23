// Depth-buffered scan conversion for embedded browsers without WebGL2.
import * as T from './three.module.min.js';
export function software(canvas){
 const ctx=canvas.getContext('2d',{alpha:false}),mat=new T.Matrix4(),vp=new T.Matrix4(),frustum=new T.Frustum();
 const normalMatrix=new T.Matrix3(),n=new T.Vector3(),cache=new WeakMap(),sun=new T.Vector3(12,14,-23).normalize();
 let W,H,buf,col,zbuf,f,sky,mask,mark=0,quality=1;
 const byte=n=>Math.min(255,Math.round(255*Math.pow(Math.max(0,n),.455)));
 const rgb=(r,g,b)=>255<<24|b<<16|g<<8|r;
 function setSize(w,h){
  const k=Math.min(1,Math.sqrt(700000/(w*h)))*quality;
  W=canvas.width=Math.round(w*k);H=canvas.height=Math.round(h*k);
  buf=ctx.createImageData(W,H);col=new Uint32Array(buf.data.buffer);zbuf=new Float32Array(W*H);
  sky=new Uint32Array(W*H);mask=new Uint8Array(W*H);
 }
 const point=new T.Vector3(),glow=new T.Vector3(.157,.176,-1).normalize();
 function background(cam){
  point.copy(glow).transformDirection(cam.matrixWorldInverse);
  const sx=W*.5-point.x*f/point.z,sy=H*.5+point.y*f/point.z;
  const horizon=H*.5+f*cam.matrixWorld.elements[6]/cam.matrixWorld.elements[5];
  const rad=f*.055;
  for(let y=0;y<H;y++){
   const h=Math.min(1,Math.max(0,(horizon-y)/(.55*f)));
   const R=255-Math.floor(178*h*h),G=183-105*h,B=133+14*h;
   const offset=y*W;
   sky.fill(rgb(R,G|0,B|0),offset,offset+W);
   if(point.z>-.4||Math.abs(y-sy)>f*.76)continue;
   const y2=(sy-y)**2;
   for(let x=Math.max(0,Math.floor(sx-f*.76)),l=Math.min(W,sx+f*.76);x<l;x++){
    const d=(x-sx)**2+y2;
    if(d<rad*rad)sky[offset+x]=rgb(255,251,211);
    else{
     const k=1/(1+d/(f*f*.039));
     sky[offset+x]=rgb(Math.min(255,R+k*84)|0,Math.min(243,G+k*90)|0,Math.min(220,B+k*28)|0);
    }
   }
  }
 }
 function tri(x0,y0,d0,x1,y1,d1,x2,y2,d2,c){
  if(y1<y0){let a=x1;x1=x0;x0=a;a=y1;y1=y0;y0=a;a=d1;d1=d0;d0=a}
  if(y2<y0){let a=x2;x2=x0;x0=a;a=y2;y2=y0;y0=a;a=d2;d2=d0;d0=a}
  if(y2<y1){let a=x2;x2=x1;x1=a;a=y2;y2=y1;y1=a;a=d2;d2=d1;d1=a}
  const top=Math.max(0,Math.ceil(y0)),bottom=Math.min(H,Math.ceil(y2));
  if(top>=bottom)return;
  const dx=(x2-x0)/(y2-y0),dd=(d2-d0)/(y2-y0),dz=(d1-d0-dd*(y1-y0))/(x1-x0-dx*(y1-y0));
  for(let j=0;j<2;j++){
   const a=j?Math.max(top,Math.ceil(y1)):top,b=j?bottom:Math.min(bottom,Math.ceil(y1));if(a>=b)continue;
   const ex=j?(x2-x1)/(y2-y1):(x1-x0)/(y1-y0);
   let X=x0+dx*(a-y0),D=d0+dd*(a-y0),B=x1+ex*(a-y1);
   for(let y=a;y<b;y++,X+=dx,D+=dd,B+=ex){
    const l=Math.max(0,Math.ceil(Math.min(X,B))),r=Math.min(W,Math.ceil(Math.max(X,B)));
    let z=D+dz*(l-X);
    for(let i=y*W+l,end=y*W+r;i<end;i++,z+=dz)if(z>zbuf[i]){zbuf[i]=z;col[i]=c;mask[i]=mark}
   }
  }
 }
 function paint(x0,y0,z0,x1,y1,z1,x2,y2,z2,c){
  if(z0<.12||z1<.12||z2<.12){
   if(z0<.12&&z1<.12&&z2<.12)return;
   const abc=[[x0,y0,z0],[x1,y1,z1],[x2,y2,z2]],out=[];
   for(let j=0;j<3;j++){
    const a=abc[j],b=abc[(j+1)%3];if(a[2]>=.12)out.push(a);
    if((a[2]<.12)!=(b[2]<.12)){
     const k=(.12-a[2])/(b[2]-a[2]);out.push([a[0]+k*(b[0]-a[0]),a[1]+k*(b[1]-a[1]),.12]);
    }
   }
   for(let i=2;i<out.length;i++)paint(...out[0],...out[i-1],...out[i],c);
   return;
  }
  z0=1/z0;z1=1/z1;z2=1/z2;
  x0=W*.5+x0*z0;y0=H*.5-y0*z0;x1=W*.5+x1*z1;y1=H*.5-y1*z1;x2=W*.5+x2*z2;y2=H*.5-y2*z2;
  if((x1-x0)*(y2-y0)-(y1-y0)*(x2-x0)>-.075)return;
  if((x0<0&&x1<0&&x2<0)||(x0>W&&x1>W&&x2>W)||(y0<0&&y1<0&&y2<0)||(y0>H&&y1>H&&y2>H))return;
  tri(x0,y0,z0,x1,y1,z1,x2,y2,z2,c);
 }
 function draw(obj,cam,shade=false){
  const geo=obj.geometry,pos=geo.attributes.position.array,cs=geo.attributes.color?.array,ids=geo.index?.array;
  const isStatic=!!cs,material=obj.material;mark=material.isMeshToonMaterial&&!shade?1:0;
  if(!cache.has(geo)){
   let count=(ids?.length||pos.length)/3;
   cache.set(geo,{coords:new Float32Array(pos.length),palette:new Int32Array(count)});
  }
  const {coords:v,palette}=cache.get(geo);
  mat.multiplyMatrices(cam.matrixWorldInverse,obj.matrixWorld);const m=mat.elements;
  if(!isStatic)normalMatrix.getNormalMatrix(obj.matrixWorld);
  const surface=material.map?.repeat.x>1,contact=material.transparent;
  for(let i=0;i<pos.length;i+=3){
   let x=pos[i],y=pos[i+1],z=pos[i+2];
   v[i]=(m[0]*x+m[4]*y+m[8]*z+m[12])*f;
   v[i+1]=(m[1]*x+m[5]*y+m[9]*z+m[13])*f;
   v[i+2]=-(m[2]*x+m[6]*y+m[10]*z+m[14]);
  }
  const count=ids?ids.length:pos.length/3,normal=geo.attributes.normal.array;
  const projectShadow=rgb(116,88,107);
  const xF=.5*W,yF=.5*H;
  for(let i=0;i<count;i+=3){
   const a=ids?ids[i]*3:i*3,b=ids?ids[i+1]*3:a+3,c=ids?ids[i+2]*3:b+3;
   const z0=v[a+2],z1=v[b+2],z2=v[c+2],dist=(z0+z1+z2)/3;
   if(z0<0&&z1<0&&z2<0)continue;
   if(z0>.12&&z1>.12&&z2>.12){
    const l=v[a]/z0,m=v[b]/z1,r=v[c]/z2;
    if((l< -xF&&m< -xF&&r< -xF)||(l>xF&&m>xF&&r>xF))continue;
    const t=v[a+1]/z0,h=v[b+1]/z1,bottom=v[c+1]/z2;
    if((t< -yF&&h< -yF&&bottom< -yF)||(t>yF&&h>yF&&bottom>yF))continue;
    const area=(m-l)*(bottom-t)-(h-t)*(r-l);
    if(area<(isStatic&&dist>26?.7:.09))continue;
    if(shade){tri(l+xF,yF-t,1/z0,m+xF,yF-h,1/z1,r+xF,yF-bottom,1/z2,projectShadow);continue}
   }
   if(dist>100&&Math.abs(v[a]-v[b])+Math.abs(v[a+1]-v[b+1])<f*1.9)continue;
   let color=palette[i/3];
   if(!color||!isStatic){
    n.fromArray(normal,a);if(!isStatic)n.applyMatrix3(normalMatrix).normalize();
    const nd=n.dot(sun),base=material.color;
    const red=cs?cs[a]:base.r,green=cs?cs[a+1]:base.g,blue=cs?cs[a+2]:base.b;
    const l=Math.max(0,nd);
    if(mark){
     const glow=l*l*l;
     color=rgb(byte(red*(.4+l*1.52)+.004+glow*.19),byte(green*(.38+l*1.26)+.004+glow*.061),byte(blue*(.49+l*.7)+.009+glow*.023));
    }else{
     color=rgb(byte(red*(.49+1.14*l)+.025),byte(green*(.398+.718*l)+.019),byte(blue*(.55+.28*l)+.046));
    }
    if(surface)color=rgb(231,177,142);if(contact)continue;
    if(material.isMeshBasicMaterial)color=rgb(255,188,140);
    palette[i/3]=color;
   }
   if(shade)color=projectShadow;else if(!isStatic&&material.isMeshBasicMaterial)color=rgb(255,87,27);else if(dist>8){
    const a=1-Math.exp(-.00024*(dist-8)**2);
    color=rgb(((color&255)*(1-a)+252*a)|0,(((color>>8)&255)*(1-a)+165*a)|0,(((color>>16)&255)*(1-a)+134*a)|0);
   }
   paint(v[a],v[a+1],z0,v[b],v[b+1],z1,v[c],v[c+1],z2,color);
  }
 }
 const shadowMatrix=new T.Matrix4(),project=new T.Matrix4(),saved=new T.Matrix4();
 return {shadowMap:{},setPixelRatio(){},setQuality(value){quality=value},setSize,render(scene,cam){
  scene.updateMatrixWorld();cam.updateMatrixWorld();
  vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);frustum.setFromProjectionMatrix(vp);
  f=H*.5*cam.projectionMatrix.elements[5];background(cam);col.set(sky);zbuf.fill(0);mask.fill(0);
  let shadow=scene.children.find(o=>o.material?.transparent);
  scene.traverseVisible(o=>{
   if(o.geometry?.attributes.color&&o.geometry.boundingSphere&&o.geometry.boundingSphere.center.z<cam.position.z-86&&o.geometry.boundingSphere.radius<30)return;
   if(!o.isMesh||o.material.isShaderMaterial||o.material.transparent||!frustum.intersectsObject(o))return;
   draw(o,cam);
   if((shadow?.visible&&o.material.isMeshToonMaterial)||(o.userData.project&&o.geometry.boundingSphere.center.distanceToSquared(cam.position)<1500)){
    const y=o.userData.project?.014:shadow.position.y;
    project.set(1,-.857,0,.857*y,0,0,0,y,0,1.643,1,-1.643*y,0,0,0,1);
    saved.copy(o.matrixWorld);o.matrixWorld.premultiply(project);
    draw(o,cam,true);o.matrixWorld.copy(saved);
   }
  });
  const ink=rgb(22,18,37);
  for(let i=W+1;i<mask.length-W-1;i++)if(mask[i]){
   if(!mask[i-1])col[i-1]=ink;if(!mask[i+1])col[i+1]=ink;
   if(!mask[i-W])col[i-W]=ink;if(!mask[i+W])col[i+W]=ink;
   if(zbuf[i]-zbuf[i+1]>.012||zbuf[i]-zbuf[i+W]>.012)col[i]=ink;
  }
  ctx.putImageData(buf,0,0);
 }};
}
