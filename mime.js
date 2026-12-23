import {clips,data} from './gestes.js';
import * as T from './three.module.min.js';
// Recorded moves, as local rotations of the runner's joints. A "pose" is a flat array of 15 quaternions.
const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0)),all=new Int16Array(bytes.buffer),size=60;
export const blank=()=>new Float32Array(size);
// Weighted sum of rotations, each on the short way round.
export function blend(to,from,k){
 if(k<=0)return to;
 for(let i=0;i<size;i+=4){
  const g=to[i]*from[i]+to[i+1]*from[i+1]+to[i+2]*from[i+2]+to[i+3]*from[i+3]<0?-k:k;let n=0;
  for(let j=i;j<i+4;j++){to[j]=to[j]*(1-k)+from[j]*g;n+=to[j]*to[j]}
  n=1/Math.sqrt(n||1);for(let j=i;j<i+4;j++)to[j]*=n;
 }
 return to;
}
const next=blank();
// Reads a clip at x (0 to 1) into "to"; returns the height of the hips.
export function read(name,x,to){
 const c=clips[name],f=c.loop?((x%1)+1)%1*c.n:Math.max(0,Math.min(1,x))*(c.n-1),i=Math.min(Math.floor(f),c.n-1),j=c.loop?(i+1)%c.n:Math.min(i+1,c.n-1),k=f-i,a=(c.first+i)*size,b=(c.first+j)*size;
 for(let q=0;q<size;q++){to[q]=all[a+q]/32767;next[q]=all[b+q]/32767}
 blend(to,next,k);return c.hips[i]*(1-k)+c.hips[j]*k;
}
// Moment of a clip, between two of its poses, when the hips pass a given height.
export function when(name,h,from,to){
 const {hips,n}=clips[name];let i=from;const up=hips[to]>hips[from];
 while(i<to-1&&(up?hips[i+1]<h:hips[i+1]>h))i++;
 return (i+Math.max(0,Math.min(1,(h-hips[i])/(hips[i+1]-hips[i]||1))))/(n-1);
}
const q=new T.Quaternion();
export const toward=(object,pose,joint,k)=>{if(k>0)object.quaternion.slerp(q.fromArray(pose,joint*4),k)};
