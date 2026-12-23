// Shared by the game and by outils/cuire.mjs.
import {level} from './niveau.js';
// Direction of the sun on the plan (x east, s north, y up), and the grid of the baked light: a strip around the roofs.
export const sunPlan=level.mood.sun,grid=level.grid;
// Reads a baked level: a gzipped grid, one channel after the other, stored as differences.
export async function loadLight(){
 if(typeof DecompressionStream==='undefined')return null;
 const answer=await fetch(new URL('lumiere-'+level.id+'.bin',import.meta.url));if(!answer.ok)return null;
 const flat=new Uint8Array(await new Response(answer.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 const count=flat.length/4,data=new Uint8Array(flat.length);
 for(let e=0,o=0;e<4;e++)for(let n=0,v=0;n<count;n++)data[n*4+e]=v=v+flat[o++]&255;
 return data;
}
