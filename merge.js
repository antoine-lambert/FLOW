import {BufferGeometry,BufferAttribute} from './three.module.min.js';
export function mergeGeometries(parts){
 const g=new BufferGeometry(),count=parts.reduce((s,p)=>s+p.attributes.position.count,0);
 for(let k of ['position','normal','color',...(parts.some(p=>p.attributes.sway)?['sway']:[])]){
  const wide=k==='sway'?1:3,a=new Float32Array(count*wide);
  let ofs=0;
  for(let p of parts){const v=p.attributes[k]?.array;if(v)a.set(v,ofs);ofs+=p.attributes.position.count*wide}
  g.setAttribute(k,new BufferAttribute(a,wide));
 }
 const ids=[];let offset=0;
 for(let p of parts){
  if(p.index)for(let i of p.index.array)ids.push(i+offset);
  else for(let i=0;i<p.attributes.position.count;i++)ids.push(i+offset);
  offset+=p.attributes.position.count;
 }
 g.setIndex(ids);return g;
}
