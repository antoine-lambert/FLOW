import {BufferGeometry,BufferAttribute} from './three.module.min.js';
export function mergeGeometries(parts){
 const g=new BufferGeometry(),count=parts.reduce((s,p)=>s+p.attributes.position.count,0);
 for(let k of ['position','normal','color']){
  const a=new Float32Array(count*3);
  let ofs=0;
  for(let p of parts){const v=p.attributes[k].array;a.set(v,ofs);ofs+=v.length}
  g.setAttribute(k,new BufferAttribute(a,3));
 }
 const ids=[];let offset=0;
 for(let p of parts){
  if(p.index)for(let i of p.index.array)ids.push(i+offset);
  else for(let i=0;i<p.attributes.position.count;i++)ids.push(i+offset);
  offset+=p.attributes.position.count;
 }
 g.setIndex(ids);return g;
}
