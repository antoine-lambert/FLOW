// "Les toits": a level in one line, seen from the side. The runner goes east along s = 0.
// Raised decks make the upper way; the roofs below them make the lower one.
// Lengths added inside some roofs after the first sketch, so that long moves have room: [from, metres].
const added=[[100,1.5],[108.5,1.5],[120,4],[156,4],[163,2],[170,2],[206.5,1.5],[214.5,1.5],[221,1.5]];
export const along=x=>added.reduce((v,[at,more])=>x>at?v+more:v,x);
const blocks=[],props=[],posts=[];
const roof=(a,b,top,look,y=0)=>blocks.push([a,b,-1.3,6.5,y,top,look]);
const deck=(a,b,top)=>blocks.push([a,b,-1.3,1.9,top-.18,top,'passerelle']);
const cargo=(a,b,n)=>{for(let i=0;i<n;i++)blocks.push([a,b,-1.3,1.5+(i%2)*.1,i*2.4,(i+1)*2.4,'conteneur'])};
const size={wall:[.62,2.9,.75],rail:[.18,2.9,.75],bench:[.7,2.9,.75],garden:[1.05,2.9,.75],pool:[2.4,3.2,.6],gate:[1.05,3.3,.45]};
const put=(y,list)=>{for(const [x,kind] of list)props.push([x,size[kind][2],kind,size[kind][0],size[kind][1],y])};
const extra=(y,list)=>{for(const [x,s,look] of list){const [w,d,h]={cheminee:[.9,.9,1.6],clim:[1.2,.9,1.1],terrasse:[2.1,1,1],arbre:[.5,.5,3],palmier:[.5,.5,3]}[look];posts.push([x,s,w,d,y,h,look])}};
// The old quarter.
roof(-20,31,4.2,'gravier');put(4.2,[[15,'wall'],[25,'rail']]);extra(4.2,[[-3,4.6,'terrasse'],[7,5.4,'cheminee'],[20,4.8,'clim'],[-9,4.6,'arbre']]);
roof(34,58,3.9,'tuile');put(3.9,[[44,'gate'],[53,'bench']]);extra(3.9,[[38,5.2,'cheminee'],[49,5.2,'cheminee']]);
roof(61.4,92,4.4,'jardin');put(4.4,[[70.5,'garden'],[80,'gate']]);extra(4.4,[[66,4.6,'arbre'],[75.5,4.4,'terrasse'],[86,4.8,'arbre']]);
// First fork.
roof(92,133,4.4,'tuile');deck(90,102,7.1);deck(105.4,118,7.1);
put(4.4,[[96.5,'wall'],[104.5,'rail'],[113,'gate'],[122.5,'wall']]);put(7.1,[[112,'bench']]);extra(4.4,[[99,5.3,'cheminee'],[109,4.8,'clim'],[127,5.2,'cheminee']]);
// The harbour.
cargo(136.6,149,2);put(4.8,[[143.5,'rail']]);
cargo(149,161,1);cargo(161,173,1);put(2.4,[[159.5,'wall'],[167,'bench']]);
cargo(173,185.5,2);put(4.8,[[180.5,'garden']]);
// Second fork, and a gap that only a surge crosses.
roof(189,240,4.5,'place');deck(198,209,7.2);deck(212.4,223,7.2);deck(229,240,7.2);
put(4.5,[[202,'gate'],[210.7,'rail'],[219,'garden'],[231.5,'gate']]);put(7.2,[[217.6,'wall']]);extra(4.5,[[194,4.4,'terrasse'],[206,4.8,'palmier'],[215,4.4,'terrasse'],[225,4.8,'palmier'],[235,4.6,'clim']]);
// The upper town.
roof(240,262,7.2,'tuile');put(7.2,[[251.5,'wall']]);extra(7.2,[[245,5.3,'cheminee'],[257,5.2,'cheminee']]);
roof(265.2,284,7.8,'gravier');put(7.8,[[275,'gate']]);extra(7.8,[[270,4.7,'clim'],[280,5.2,'cheminee']]);
roof(284,304,10.2,'belvedere');put(10.2,[[295,'pool']]);extra(10.2,[[288.5,4.6,'terrasse']]);
roof(308,345,7,'jardin');extra(7,[[314,4.8,'arbre'],[330,4.4,'terrasse'],[336,4.8,'arbre']]);
export const lineObjects=[
 ...blocks.map(([a,b,c,d,y,top,look])=>({x:(along(a)+along(b))/2,s:(c+d)/2,w:along(b)-along(a),d:d-c,y,h:top-y,kind:'tower',look})),
 ...props.map(([x,s,kind,w,d,y])=>({x:along(x),s,w,d,y,kind,h:{wall:.98,rail:1.12,bench:.53,gate:2.52,pool:.12,garden:.78}[kind],look:kind})),
 ...posts.map(([x,s,w,d,y,h,look])=>({x:along(x),s,w,d,y,h,kind:'post',look}))
].map((o,id)=>({id,...o}));
// Obstacles and edges where the figure is a somersault; everywhere else it is the plain one.
export const saltos=[25,53,102,118,133,149,159.5,180.5,209,240,262,295,304].map(along);
// Times are taken here; the last one is the finish.
export const marks=[[58,0,3.9],[118,0,4.4],[173,0,2.4],[240,0,7.2],[319,0,7]].map(([x,s,y])=>[along(x),s,y]);
export const lineTables=posts.filter(p=>p[6]==='terrasse').map(([x,s,,,y])=>[along(x),s,y,1]);
