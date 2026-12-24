// A level is one line, seen from the side: the runner goes east along s = 0.
// ?niveau=port opens another level than the first one. Each level file only holds its own places and colours.
import {toits} from './toits.js';
import {port} from './port.js';
import {village} from './village.js';
import {atelier} from './atelier.js';
export const levels=[toits,port,village];
const wanted=typeof location!=='undefined'?/niveau=(\w+)/.exec(location.search)?.[1]:null;
// The test level opens from its address only.
export const level=[...levels,atelier].find(l=>l.id===wanted)??levels[0];
export const following=levels[(levels.indexOf(level)+1)%levels.length];
// Lengths added inside some roofs after the first sketch, so that long moves have room: [from, metres].
export const along=x=>(level.added??[]).reduce((v,[at,more])=>x>at?v+more:v,x);
const blocks=[],props=[],posts=[],springs=[],grips=[];
// Walls that stand behind the line, along the run: their face is this far from it.
export const face=.82;
const size={wall:[.62,2.9,.98],rail:[.18,2.9,1.12],bench:[.7,2.9,.53],garden:[1.05,2.9,.78],pool:[2.4,3.2,.12],gate:[1.05,3.3,2.52],block:[.5,2.9,1.5]};
const bulk={cheminee:[.9,.9,1.6],clim:[1.2,.9,1.1],terrasse:[2.1,1,1],arbre:[.5,.5,3],palmier:[.5,.5,3],glacier:[.7,1.9,1]};
level.build({
 roof:(a,b,top,look,y=0)=>blocks.push([a,b,-1.3,6.5,y,top,look]),
 // A slope, run down without any gesture: from "top" in the west to "foot" in the east.
 ramp:(a,b,top,foot,look)=>blocks.push([a,b,-1.3,6.5,0,top,look,foot]),
 // A springboard on the edge of a roof: 3 metres long, it sends the runner up at "lift" metres per second.
 spring:(b,y,lift)=>{blocks.push([b-3,b,-1.1,1.1,y,y,'tremplin',y+.8]);springs.push([b,lift])},
 deck:(a,b,top)=>blocks.push([a,b,-1.3,1.9,top-.18,top,'passerelle']),
 cargo:(a,b,n)=>{for(let i=0;i<n;i++)blocks.push([a,b,-1.3,1.5+(i%2)*.1,i*2.4,(i+1)*2.4,'conteneur'])},
 // A wall to run or step on, beside a gap: from a to b, painted where the feet land. A short one takes a single step.
 side:(a,b,mark,top,look=b-a>3?'pignon':'panneau')=>grips.push([a,b,face,face+(look==='pignon'?5.4:1.7),0,top,'side',look,mark]),
 // A cornice on a wall that faces the runner: a first hold for the hands.
 ledge:(x,y)=>grips.push([x-.16,x,-1.2,1.6,y-.16,y,'ledge','corniche']),
 // An obstacle may have its own width and height.
 put:(y,list)=>{for(const [x,kind,w=size[kind][0],h=size[kind][2]] of list)props.push([x,kind,y,w,h])},
 extra:(y,list)=>{for(const [x,s,look] of list)posts.push([x,s,y,look])}
});
export const objects=[
 ...blocks.map(([a,b,c,d,y,top,look,foot])=>({x:(along(a)+along(b))/2,s:(c+d)/2,w:along(b)-along(a),d:d-c,y,h:top-y,kind:'tower',look,foot})),
 ...props.map(([x,kind,y,w,h])=>({x:along(x),s:0,w,d:size[kind][1],y,kind,h,look:kind})),
 ...grips.map(([a,b,c,d,y,top,kind,look,mark])=>({x:(along(a)+along(b))/2,s:(c+d)/2,w:along(b)-along(a),d:d-c,y,h:top-y,kind,look,mark})),
 ...posts.map(([x,s,y,look])=>({x:along(x),s,w:bulk[look][0],d:bulk[look][1],y,h:bulk[look][2],kind:'post',look}))
].map((o,id,all)=>({id,turn:all.slice(0,id).filter(q=>q.kind===o.kind).length,...o}));
export const airs=springs.map(([x,lift])=>[along(x),lift]);
export const saltos=level.saltos.map(along);
// Times are taken here; the last one is the finish.
export const marks=level.marks.map(([x,y])=>[along(x),0,y]);
export const tables=posts.filter(p=>p[3]==='terrasse').map(([x,s,y])=>[along(x),s,y,1]);
// Height of the top of a block at x; slopes are rounded at both ends.
export function topOf(o,x){
 if(o.foot===undefined)return o.y+o.h;
 const u=Math.max(0,Math.min(1,(x-o.x)/o.w+.5)),e=.25,k=1/(1-e);
 return o.y+o.h-(o.y+o.h-o.foot)*(u<e?k*u*u/2/e:u>1-e?1-k*(1-u)**2/2/e:k*(u-e/2));
}
