// Shared by the game and by outils/cuire.mjs.
// Direction of the sun on the plan: x east, s north, y up.
export const sunPlan=[-17,-10,14.5];
// The line is long and narrow: larger cells, in a strip around the roofs.
const strip=typeof location!=='undefined'&&/niveau=toits/.test(location.search);
export const grid=strip?{from:[-22,0,-9],step:.6,cells:[612,24,26]}:{from:[-31,0,-31],step:.5,cells:[124,30,124]};
// Reads a baked level: a gzipped grid, one channel after the other, stored as differences.
export async function loadLight(level){
 if(typeof DecompressionStream==='undefined')return null;
 const answer=await fetch(new URL('lumiere-'+level+'.bin',import.meta.url));if(!answer.ok)return null;
 const flat=new Uint8Array(await new Response(answer.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 const count=flat.length/4,data=new Uint8Array(flat.length);
 for(let e=0,o=0;e<4;e++)for(let n=0,v=0;n<count;n++)data[n*4+e]=v=v+flat[o++]&255;
 return data;
}
