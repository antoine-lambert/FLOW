import {software} from './soft.js';
import * as T from './three.module.min.js';
import {makeWorld} from './world.js';
import {objects,wrap,city} from './arena.js';
import {summit} from './quartier.js';
import {sight} from './city.js';
import {start,tick,ahead as nextMove,opening,press as moves,surge,round,pack,ghostOf,gates,medals,clock,version} from './course.js';
import {makeEffects} from './effets.js';
import {makeSound,groundAt} from './son.js';
import {figures,notebook} from './book.js';
import {athlete} from './runner.js';
import {haze,light,sunWay as sunCel,bakedLight,celDepth} from './cel.js';
import {loadLight} from './lumiere.js';
import {makeImage} from './image.js';
import {makeLife} from './vie.js';
import {makeCrowd} from './foule.js';
const $=id=>document.getElementById(id);
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b)),lerp=(x,y,k)=>x+(y-x)*k,exp=(a,dt)=>1-Math.exp(-a*dt),ease=x=>clamp(x)**2*(3-2*clamp(x));
const scene=new T.Scene(),camera=new T.PerspectiveCamera(57,1,.085,465);
let renderer;
const gl=$('view').getContext('webgl2',{antialias:false,powerPreference:'high-performance'});
renderer=gl?new T.WebGLRenderer({canvas:$('view'),context:gl,antialias:true}):software($('view'));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=gl?T.BasicShadowMap:T.PCFShadowMap;
scene.fog=gl?new T.FogExp2(haze,.0085):new T.FogExp2(0xffae88,.014);
const ambient=gl?new T.HemisphereLight(0x9db0ff,0x8f86e0,1.02):new T.HemisphereLight(0xffe6ea,0xb7b7f4,1.48);scene.add(ambient);
const sun=gl?new T.DirectionalLight(0xffdca6,2.25):new T.DirectionalLight(0xffc183,3.54),sunWay=gl?sunCel:new T.Vector3(12,14,-23);
sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-19,right:19,bottom:-19,top:19,near:.1,far:90});sun.shadow.normalBias=.026;sun.shadow.bias=-.00019;
scene.add(sun,sun.target);
const environment=makeWorld(scene,!!gl,sunWay);
if(gl)stillShadows();
const before0=new Set(scene.children),pose=athlete(scene,!!gl),image=gl&&makeImage(renderer,sunWay),life=gl&&makeLife(scene,city?'ville':'place'),effects=gl&&makeEffects(scene),crowd=gl&&makeCrowd(scene);
if(gl)loadLight(city?'ville':'place').then(d=>d&&bakedLight(d)).catch(()=>{});
// The scenery never moves: its shadows are drawn once, for the whole level, at start.
function stillShadows(){
 const c=sun.shadow.camera,a=new T.Vector3(),way=sunWay.clone().normalize(),x=new T.Vector3(0,1,0).cross(way).normalize(),y=way.clone().cross(x);
 let u=0,v0=1e9,v1=-1e9;
 for(const i of [-31,31])for(const j of [-31,31])for(const h of [0,17]){a.set(i,h,j);u=Math.max(u,Math.abs(a.dot(x)));v0=Math.min(v0,a.dot(y));v1=Math.max(v1,a.dot(y))}
 const middle=y.clone().multiplyScalar((v0+v1)/2);
 sun.target.position.copy(middle);sun.position.copy(middle).addScaledVector(way,70);sun.target.updateMatrixWorld();
 Object.assign(c,{left:-u,right:u,bottom:(v0-v1)/2,top:(v1-v0)/2,near:1,far:150});c.updateProjectionMatrix();
 const wide=Math.min(3072,renderer.capabilities.maxTextureSize);sun.shadow.mapSize.set(wide,wide);sun.shadow.normalBias=.045;sun.shadow.bias=-.0003;
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 renderer.setSize(8,8,false);renderer.render(scene,camera);
}
// The runner casts a small, sharp shadow of their own.
const hero=[],heroEye=new T.OrthographicCamera(-1.7,1.7,1.7,-1.7,1,45),heroSpot=gl&&new T.WebGLRenderTarget(512,512),toUnit=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
if(gl){
 for(const o of scene.children)if(!before0.has(o))o.traverse(m=>{if(m.isSkinnedMesh){m.castShadow=false;m.layers.enable(1);hero.push(m)}});
 heroEye.layers.set(1);light.heroMap.value=heroSpot.texture;
}
function castHero(x,y,z){
 heroEye.position.copy(sunWay).normalize().multiplyScalar(14).add(tmp.set(x,y,z));heroEye.lookAt(x,y,z);heroEye.updateMatrixWorld();
 light.heroMatrix.value.copy(toUnit).multiply(heroEye.projectionMatrix).multiply(heroEye.matrixWorldInverse);
 renderer.setRenderTarget(heroSpot);renderer.setClearColor(0xffffff,1);scene.overrideMaterial=celDepth;const fog=scene.fog;scene.fog=null;
 renderer.render(scene,heroEye);scene.overrideMaterial=null;scene.fog=fog;renderer.setRenderTarget(null);
}
const tmp=new T.Vector3();
let density=1.6;
function size(){
 const w=innerWidth,h=innerHeight;camera.aspect=w/h;
 renderer.setPixelRatio(Math.min(devicePixelRatio,density,Math.sqrt(1760000/(w*h))));
 renderer.setSize(w,h,false);camera.updateProjectionMatrix();image&&image.resize();
}
size();addEventListener('resize',size);
const audio=makeSound(),unlock=audio.unlock,under=()=>groundAt(p.x,p.s,p.floor);
const buzz=v=>{try{navigator.vibrate?.(v)}catch{}};
let profile=false,sideMix=0,modern=true,slow=false;
let game,racing=false,pressed=0,queued=0,wait=-1,learnt=0,lesson=0,gap=null,record=[],ghost=null,best=null,next=null,slowly=0;
try{best=JSON.parse(localStorage.getItem('flow-course')||'null');if(best?.v!==version)best=null}catch{}
let auto=false,paused=false,p,stick=null,sx=0,sy=0,keys={},t=0,moveTime=0,camY=0,camS=0,heading=0,tilt=0,look=null,waitLook=0,anchor=0;
let saved=[];
try{saved=JSON.parse(localStorage.getItem('flow-plaza-tricks')||'[]')}catch{}
try{learnt=+localStorage.getItem('flow-appris')||0}catch{}
const seen=new Set(Array.isArray(saved)?saved.filter(id=>Object.hasOwn(figures,id)):[]);
const showEntries=notebook(seen),count=Object.keys(figures).length;
const palette={tower:'#91a1df',gate:'#fff7ed',pool:'#42e5ed',wall:'#ff845a',garden:'#93df8a',rail:'#ffdf9a',bench:'#d6aa77'};
// In the old town, the lighter the roof, the higher it is.
const roofTone=b=>'hsl('+(248-b.y*3-b.h*3)+' 45% '+(38+(b.y+b.h)*4)+'%)';
$('map').innerHTML=objects.filter(b=>b.kind!=='post').sort((a,b)=>city?(a.y+a.h)-(b.y+b.h):0).map(b=>'<rect x="'+(b.x-b.w*.5)+'" y="'+(-b.s-b.d*.5)+'" width="'+Math.max(.95,b.w)+'" height="'+Math.max(.95,b.d)+'" rx=".37" fill="'+(city&&['tower','stairs'].includes(b.kind)?roofTone(b):palette[b.kind])+'"/>').join('')+(city?'<circle cx="'+summit.x+'" cy="'+-summit.s+'" r="1.5" fill="#ff5724" stroke="#fff" stroke-width=".6"/>':'')+'<path id="sight" fill="#ffffff49" d="M0 0L-5.3 -9Q0 -11 5.3 -9Z"/><g id="cursor"><path d="M0 -4L3.1 3L0 1.8L-3.1 3Z" fill="#ff491d" stroke="#fff" stroke-width="1"/></g>';
function updateHUD(){
 $('sight').setAttribute('transform','translate('+p.x+' '+(-p.s)+') rotate('+(heading*180/Math.PI)+')');
 $('cursor').setAttribute('transform','translate('+p.x+' '+(-p.s)+') rotate('+(p.yaw*180/Math.PI)+')');
 $('move').style.opacity=t<moveTime?'1':'0';
}
// The level is part of the address, so switching reloads the page.
for(const id of ['level','other']){
 $(id).textContent=city?'Aller à la place ›':'Aller à la vieille ville ›';
 $(id).onclick=()=>{location.href=location.pathname+(city?'':'?niveau=ville')};
}
if(city){$('place').textContent='VIEILLE VILLE';$('tip').textContent='Rejoins le drapeau : stick ou AUTO';$('place').style.letterSpacing='.08em';$('kicker').innerHTML='FLOW &nbsp; / &nbsp; VIEILLE VILLE';document.title='FLOW — Vieille ville'}
$('go').textContent='Course chronométrée';
$('go').onclick=$('course').onclick=()=>{unlock();if(city)race();else location.href=location.pathname+'?niveau=ville#course'};
// The address follows the mode, so that a link to the race also works in a page already open.
const mark=hash=>history.replaceState(null,'',location.pathname+location.search+hash);
function race(){racing=true;mark('#course');reset()}
function free(){racing=false;mark('');reset()}
addEventListener('hashchange',()=>{if(location.hash==='#course'&&city)race()});
let top=false;
function badge(){$('meters').textContent=seen.size+' / '+count}
function renderControls(){
 $('compare').hidden=!profile;$('version').hidden=city;
 $('profile').setAttribute('aria-pressed',String(profile));
 $('profile').lastChild.textContent=profile?'Retour':'Profil';
 $('version').textContent=modern?'Rejouer en V4':'Rejouer en V5';
 $('speed').textContent=slow?'× 0,35':'× 1';
 $('speed').setAttribute('aria-pressed',String(slow));
 $('speed').setAttribute('aria-label',slow?'Vitesse normale':'Activer le ralenti');
}
function setAuto(value){
 if(value&&racing){free()}
 auto=value;$('auto').setAttribute('aria-pressed',String(auto));$('auto').querySelector('span').textContent=auto?'STOP':'AUTO';
 $('profile').hidden=!auto;
 if(auto)waitLook=0;
 else {profile=false;slow=false}
 renderControls();

}
$('profile').onclick=()=>{
 profile=!profile;waitLook=0;tilt=0;slow=false;renderControls();
};
function replay(version){
 const pace=slow;
 modern=version;reset();setAuto(true);profile=true;slow=pace;
 heading=-1.42;sideMix=1;renderControls();
}
$('version').onclick=()=>replay(!modern);
$('speed').onclick=()=>{slow=!slow;renderControls()};
function release(){
 stick=look=null;sx=sy=0;keys={};$('nub').style.transform='';
}
function reset(){
 game=start(modern||racing,racing);p=game.p;record=[];pressed=queued=0;finger=null;wait=racing?1.95:-1;$('count').textContent='';lesson=0;audio.reset();slowly=0;ghost=racing&&best?ghostOf(best.frames):null;effects&&effects.clear();release();setAuto(false);paused=false;sideMix=heading=camY=camS=moveTime=tilt=waitLook=0;
 $('hud').hidden=false;$('veil').hidden=true;$('tip').style.opacity=1;$('level').hidden=$('go').hidden=racing;top=false;
 $('race').hidden=$('way').hidden=!racing;$('clock').hidden=$('auto').hidden=racing;$('quit').hidden=!racing;$('course').hidden=racing;$('again').hidden=$('resume').hidden=false;$('title').textContent='PAUSE';$('resume').textContent='Reprendre';
 if(racing){$('time').textContent='0:00,00';$('split').textContent=best?'Record '+clock(best.time):'Or '+clock(medals[0][1]);$('tip').textContent='Prépare-toi'}
 badge();updateHUD();
}
function pause(){
 if(!$('book').hidden){closeBook();return}
 if(game.race?.done){race();return}
 paused=!paused;release();
 $('hud').hidden=paused;$('veil').hidden=!paused;
 if(paused){
  $('info').innerHTML=racing?'Passe les colonnes de lumière dans l’ordre, par le chemin que tu veux. <b>Touche FLOW</b> quand l’anneau se ferme : figure rapide. <b>Glisse FLOW vers le haut</b> juste avant : salto risqué, qui remplit bien plus la jauge. <b>ÉLAN</b> en dépense la moitié : tu files et tu franchis les passages aux flèches dorées.':city?'Grimpe jusqu’au drapeau du belvédère, à 11 mètres. Les bords orange et les chevrons montrent où tu peux monter. Cours vers le bord d’un toit pour sauter ; au petit trot, tu te laisses descendre. Touche FLOW quand l’anneau au sol se ferme pour gagner de la vitesse. AUTO fait le tour complet du quartier.':(modern?'V5 · ':'V4 · ')+'Cours librement au stick. Glisse sur le décor pour orienter la caméra.<br><br>AUTO explore la place. Touche Profil pour comparer la V4 et la V5 au ralenti. Reprends le stick pour choisir ta direction.<br><br>Ouvre FIGURES pour voir les gestes et leurs conditions. Tes découvertes sont conservées au redémarrage.';
 }
}
function closeBook(){
 $('book').hidden=true;$('hud').hidden=false;paused=false;release();
}
$('clock').onclick=()=>{
 paused=true;release();$('hud').hidden=true;$('book').hidden=false;
 $('filter').value='live';$('query').value='';showEntries();
};
$('close').onclick=closeBook;
$('book').onclick=e=>{if(e.target===$('book'))closeBook()};
$('pause').onclick=pause;$('restart').onclick=()=>{if(profile)replay(modern);else reset()};$('resume').onclick=pause;$('again').onclick=reset;
const soundNames=()=>{$('sound').textContent=audio.on?'Son activé':'Son désactivé';$('tune').textContent=audio.tune?'Musique activée':'Musique coupée';$('tune').hidden=!audio.on};soundNames();
$('sound').onclick=()=>{audio.toggle();soundNames()};$('tune').onclick=()=>{audio.toggleTune();soundNames()};
$('auto').onclick=()=>{unlock();setAuto(!auto)};$('quit').onclick=free;
// One press per image: a second one waits for the next.
function act(kind,age=0){if(paused||auto||wait>0)return;const code=kind|Math.min(30,Math.round(age/10))<<2;if(pressed)queued=code;else pressed=code}
// A touch is a tap unless it slides up within a tenth of a second.
let finger=null;
const settleTap=()=>{if(finger){const f=finger;finger=null;act(moves.tap,performance.now()-f.at)}};
$('act').onpointerdown=e=>{e.preventDefault();unlock();if(finger)settleTap();const f=finger={id:e.pointerId,y:e.clientY,at:performance.now()};try{$('act').setPointerCapture(e.pointerId)}catch{}$('act').classList.add('hit');setTimeout(()=>$('act').classList.remove('hit'),90);setTimeout(()=>{if(finger===f&&!f.moving)settleTap();else if(finger===f)setTimeout(()=>finger===f&&settleTap(),70)},100)};
$('act').onpointermove=e=>{if(finger?.id!==e.pointerId)return;const up=finger.y-e.clientY;if(up>5)finger.moving=true;if(up>17){finger=null;act(moves.bold)}};
$('act').onpointerup=e=>{if(finger?.id===e.pointerId)settleTap()};$('act').onpointercancel=()=>finger=null;
$('surge').onpointerdown=e=>{e.preventDefault();unlock();act(moves.surge)};
// Three short lessons, one at a time, the first time only.
const lessons=['Touche FLOW quand l’anneau se ferme','Flèches jaunes : glisse FLOW vers le haut pour un salto','Jauge à moitié pleine : touche ÉLAN'];
function teach(){
 if(auto||!p.started||wait>0)return;
 const due=p.bold||p.action?false:learnt===0?!!next&&next.eta<1.4:learnt===1?!!next?.bold&&next.eta<1.5:learnt===2?game.flow>=surge.cost:false;
 if(due)lesson=t+1.2;const show=t<lesson;
 if(show)$('tip').textContent=lessons[learnt];$('tip').style.opacity=show&&t>=moveTime?1:0;
}
function learn(n){if(learnt!==n)return;learnt=n+1;lesson=0;try{localStorage.setItem('flow-appris',learnt)}catch{}}
const words={parfait:['PARFAIT','#ffd75a'],bien:['BIEN','#ffffff'],tot:['TROP TÔT','#ff8a6b'],tard:['TROP TARD','#ff8a6b']};
function praise(grade){
 const o=$('grade'),[word,color]=words[grade],n=game.combo+(p.action?0:1);
 o.textContent=word+(grade==='parfait'&&n>1?' ×'+n:'');o.style.color=color;o.classList.remove('on');void o.offsetWidth;o.classList.add('on');
 audio.grade(grade,n-1);if(grade==='parfait')slowly=.14;
 buzz(grade==='parfait'?18:grade==='bien'?8:[35,30,45]);
}
function finish(){
 const time=game.race.t,old=best?.time,won=medals.find(m=>time<=m[1]),record0=!old||time<old;
 if(record0){best={v:version,time,splits:game.race.splits,frames:record.join(';')};try{localStorage.setItem('flow-course',JSON.stringify(best))}catch{}}
 const aim=[...medals].reverse().find(m=>time>m[1]);
 paused=true;release();$('hud').hidden=true;$('veil').hidden=false;$('title').textContent=clock(time);$('resume').textContent='Rejouer';$('again').hidden=true;
 $('info').innerHTML=(won?'<b>Médaille : '+won[0]+'</b>':'<b>Course terminée</b>')+(old?'<br>'+(record0?'Nouveau record, '+(old-time).toFixed(2).replace('.',',')+' s de mieux':'À '+(time-old).toFixed(2).replace('.',',')+' s de ton record'):'')+'<br>'+game.exact+(game.exact>1?' parfaits':' parfait')+' sur '+game.moves+' figures · '+game.bolds+(game.bolds>1?' saltos risqués':' salto risqué')+' · '+game.surges+(game.surges>1?' élans':' élan')+(aim?'<br>Prochaine médaille : '+aim[0]+' en '+clock(aim[1]):'')+(record0?'<br>Ton fantôme courra avec toi.':'');
 audio.finish(!!won);
}
if(innerWidth>620&&matchMedia('(pointer:fine)').matches&&!(navigator.maxTouchPoints>0))$('tip').textContent='Flèches pour courir · Souris pour regarder · Espace : FLOW · E : salto · F : élan · T : AUTO';
function steer(e){
 const r=$('stick').getBoundingClientRect(),R=r.width*.335;
 let x=(e.clientX-r.left-r.width/2)/R,y=(r.top+r.height/2-e.clientY)/R;
 let d=Math.max(1,Math.hypot(x,y));sx=clamp(x/d,-1,1);sy=clamp(y/d,-1,1);
 if(Math.hypot(sx,sy)>.13&&auto)setAuto(false);
 $('nub').style.transform='translate('+sx*R+'px,'+(-sy*R)+'px)';
}
$('stick').onpointerdown=e=>{
 if(paused||stick!==null||e.button!==0)return;
 unlock();anchor=heading;stick=e.pointerId;$('stick').setPointerCapture(e.pointerId);steer(e);
};
$('stick').onpointermove=e=>{if(e.pointerId===stick)steer(e)};
for(let event of ['pointerup','pointercancel','lostpointercapture'])$('stick').addEventListener(event,e=>{if(e.pointerId===stick){stick=null;sx=sy=0;$('nub').style.transform=''}});
$('view').onpointerdown=e=>{
 if(paused||look||e.button!==0)return;
 look={id:e.pointerId,x:e.clientX,y:e.clientY};$('view').setPointerCapture(e.pointerId);
};
$('view').onpointermove=e=>{
 if(e.pointerId!==look?.id)return;
 const a=(e.clientX-look.x)*3.95/Math.max(360,innerWidth);
 heading+=a;anchor+=a;tilt=clamp(tilt+(e.clientY-look.y)*.007,-.85,2.1);
 look.x=e.clientX;look.y=e.clientY;waitLook=1.3;
};
$('view').onlostpointercapture=()=>look=null;
addEventListener('keydown',e=>{
 if(!$('book').hidden){if(e.code==='Escape')closeBook();return}
 if(['Space','ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.code))e.preventDefault();
 if(e.repeat)return;unlock();
 if(e.code==='Escape'||e.code==='KeyP')return pause();
 if(e.code==='KeyR')return reset();
 if(paused)return;
 if(e.code==='Space'){act(moves.tap);return}
 if(e.code==='KeyE'){act(moves.bold);return}
 if(e.code==='KeyF'){act(moves.surge);return}
 if(e.code==='KeyT'){setAuto(!auto);return}
 if(/^(Arrow|Key[WAZQSD])/.test(e.code)){
  if(!Object.keys(keys).length)anchor=heading;
  setAuto(false);keys[e.key.toLowerCase()]=true;
 }
});
addEventListener('keyup',e=>{delete keys[e.key.toLowerCase()]});
addEventListener('blur',release);
document.addEventListener('visibilitychange',()=>{audio.sleep(document.hidden);if(document.hidden&&!paused&&p.started)pause()});
function step(dt,frame){
 t+=dt;
 // Three, two, one: the clock starts with the word, not with the runner.
 if(wait>0){
  const was=Math.ceil(wait/.65);wait-=dt;const n=Math.ceil(wait/.65);
  if(n!==was||wait+dt>=1.95-1e-6){$('count').textContent=n>0?n:'GO';audio.beep(n<=0)}
  if(wait>0)return;
  p.started=true;$('tip').style.opacity=0;setTimeout(()=>{if(wait<=0)$('count').textContent=''},450);
 }
 let a=Number(!!(keys.arrowright||keys.d))-Number(!!(keys.arrowleft||keys.q||keys.a))||sx;
 let b=Number(!!(keys.arrowup||keys.z||keys.w))-Number(!!(keys.arrowdown||keys.s))||sy;
 const drive=round.drive(clamp((Math.hypot(a,b)-.095)*1.12)),dir=round.dir(anchor+Math.atan2(a,b));
 if(!p.started&&(drive>.01||auto)){p.started=true;$('tip').style.opacity=0;$('level').hidden=$('go').hidden=true}
 const old=p.phase;
 if(racing&&frame&&!game.race.done&&p.started)record.push(pack(frame.steps,frame.delta,drive,dir,pressed));
 const bold=p.bold,{begin,end,grade,gate,finish:over,trip,surge:burst}=tick(game,dt,drive,dir,auto,pressed);pressed=queued;queued=0;
 if(burst){audio.surge();buzz(30);learn(2);$('move').textContent='Élan';moveTime=t+.9}
 if(grade){praise(grade);if(grade==='parfait'||grade==='bien')learn(0)}
 if(begin&&bold&&!p.bold)learn(1);
 if(trip)audio.trip();
 if(gate&&!over){audio.gate(gate);const d=best&&game.race.t-best.splits[gate-1];$('split').textContent=gate+' / '+gates.length+(best?'  '+(d<0?'−':'+')+Math.abs(d).toFixed(2).replace('.',','):'');$('split').style.color=best?d<0?'#8df0a8':'#ff9d85':'#ffbe80'}
 if(over){const ended=game;setTimeout(()=>{if(game===ended)finish()},650)}
 if(begin){
  $('move').textContent=figures[begin][0];moveTime=t+Math.max(1,p.action.duration+.25);audio.move(begin,p,under());
  // A perfect take-off into a big jump hangs for a moment.
  if(game.kick===1&&['leap','drop','dropflip','twist','gainer','arm'].includes(begin))slowly=.34;
 }
 if(end){
  if(!seen.has(end)){seen.add(end);badge();try{localStorage.setItem('flow-plaza-tricks',JSON.stringify([...seen]))}catch{}}
  const big={drop:.35,dropflip:1,flip:.75,sideflip:.75,twist:.8,gainer:.8,leap:.8,soft:.6,climb:.1,arm:.1,slide:.1}[end]??.4;audio.land(under(),big);if(!auto&&big>.7)buzz(14);
  life&&life.puff(p.x,p.floor,p.s,end==='climb'?.3:.95);
 }else if(!p.action&&Math.floor(old/Math.PI)!==Math.floor(p.phase/Math.PI)){audio.step(under(),clamp(p.v/8),Math.floor(p.phase/Math.PI)%2?1:-1);if(life&&p.v>3)life.puff(p.x,p.floor,p.s,.25+p.v*.02,Math.sin(p.yaw)*2,Math.cos(p.yaw)*2)}
 if(city&&!top&&!p.action&&p.floor>=summit.y-.1){top=true;$('move').textContent='Belvédère atteint';moveTime=t+2.4;audio.summit()}
 waitLook=Math.max(0,waitLook-dt);
 sideMix=lerp(sideMix,profile?1:0,exp(5.3,dt));
 if(!look&&!waitLook&&auto)heading+=wrap(p.yaw-1.42*sideMix-heading)*exp(6.6,dt);
 // Both thumbs are busy while running: the view follows, and the stick stays relative to it.
 if(!look&&!waitLook&&!auto&&drive&&p.v>1.3){const a=Math.sin(p.yaw-heading)*Math.min(1,p.v/6)*1.35*dt;heading+=a;anchor+=a}
 if(!look&&!waitLook&&!auto&&!drive&&p.v>1.3)heading+=wrap(p.yaw-heading)*exp(3.2,dt);
}
// Move the shadow map by whole texels, otherwise every shadow edge shimmers while running.
const sunX=new T.Vector3(0,1,0).cross(sunWay).normalize(),sunY=sunWay.clone().cross(sunX).normalize(),texel=38/1024;
let hudTurn=false;
function aimSun(x,z,y=0){
 const at=sun.target.position.set(x,y,z);
 for(const axis of [sunX,sunY]){const d=at.dot(axis);at.addScaledVector(axis,Math.round(d/texel)*texel-d)}
 sun.position.copy(at).add(sunWay);
}
let climbCam=0,near=1;
function draw(dt){
 const y=pose(p,t);
 const portrait=clamp((1.35-camera.aspect)*1.15),speed=clamp((p.action?p.action.entry:p.v)/7.95);
 const impact=Math.sin(p.land*Math.PI),arc=p.action?Math.sin(Math.PI*clamp(p.action.t/p.action.duration))**2:0;
 let targetY=p.floor;
 if(p.action){
  const b=p.action.b,k=clamp(p.action.t/p.action.duration);
  if(b.type==='climb')targetY=b.y+b.h*ease(k*1.25);
  else if(b.down)targetY=b.y-b.h*ease((k-.13)*1.28);
  else targetY=b.y+Math.max(0,y-.95-b.y)*.4+(p.action.type==='leap'?p.action.fall*ease(k)*.8:0);
 }
 camY=lerp(camY,targetY,exp(10,dt));camS=lerp(camS,speed,exp(4,dt));
 camera.fov=53+portrait*11+camS*5+arc-sideMix*3;camera.updateProjectionMatrix();
 let height=2.31+portrait*.4+camS*.28-impact*.047+tilt-sideMix*.59;
 const distance=3.93+portrait*.6+camS*.26+arc*.17+sideMix*(1.16+portrait*1.35);
 const shoulder=(1-portrait*.72)*(1.07+camS*.13+arc*.29)*(1-sideMix);
 const dx=Math.sin(heading),ds=Math.cos(heading);
 const cx=p.x-dx*distance+ds*shoulder,cs=p.s-ds*distance-dx*shoulder;
 let cy=camY+height+.013*Math.cos(p.phase*2)*speed,ex=cx,es=cs;
 if(city){
  // Rise above roofs that hide the runner, then come closer if that is not enough.
  const eye=camY+1.35;let best=0,most=-1;
  for(let up=0;up<=3.2;up+=.4){const k=sight(p.x,p.s,eye,cx,cs,cy+up)-up*.09;if(k>most+.02){most=k;best=up}}
  climbCam=lerp(climbCam,best,exp(5,dt));cy+=climbCam;
  const k=sight(p.x,p.s,eye,cx,cs,cy);near=Math.min(k,lerp(near,k,exp(3.5,dt)));near=Math.max(near,.16);
  ex=lerp(p.x,cx,near);es=lerp(p.s,cs,near);cy=lerp(eye,cy,near);
 }
 camera.position.set(ex,cy,-es);
 const ahead=1.94-sideMix*1.53,lead=sideMix*(1.08-portrait*.52);
 camera.lookAt(p.x+dx*ahead-ds*shoulder*.24+Math.sin(p.yaw)*lead,camY+1.01+portrait*.11+arc*.045,-p.s-ds*ahead-dx*shoulder*.24-Math.cos(p.yaw)*lead);
 camera.rotateZ(-.026*p.turn);
 if(!gl)aimSun(p.x,-p.s,city?Math.round(camY):0);
 audio.update(dt,p,{flow:game.flow,auto,racing,slow:slowly>0||profile&&slow});
 environment(p,t,camera);
 next=auto?null:nextMove(p);
 gap=!auto&&game.flow>=surge.cost?opening(p):null;
 $('bold').style.opacity=next?.bold&&next.eta<1.2?1:0;$('surge').className=p.boost>0?'on':game.flow>=surge.cost?gap?'ready now':'ready':'';$('surge').hidden=auto;teach();
 const nearby=$('near'),soon=next&&next.eta<1.05;nearby.style.opacity=soon?1:0;if(soon){nearby.style.transform='scale('+(.74+Math.max(0,next.eta)*1.1)+')';nearby.style.stroke=next.eta<.13?'#ffd75a':'#fff'}
 $('flow').style.opacity=game.flow>.01||racing?1:0;$('flow').firstChild.style.transform='scaleX('+game.flow+')';$('flow').lastChild.textContent='×'+(1+Math.floor(game.flow*3.99));
 if(racing){
  $('time').textContent=clock(game.race.t);const g=gates[Math.min(game.race.next,gates.length-1)],up=Math.round(g[2]-p.floor);
  $('way').firstChild.style.transform='rotate('+(Math.atan2(g[0]-p.x,g[1]-p.s)-heading)*57.3+'deg)';$('way').lastChild.textContent=Math.round(Math.hypot(g[0]-p.x,g[1]-p.s))+' m'+(up>1?' ↑':up<-1?' ↓':'');
 }
 if(gl){
  effects.update({p,y,t,dt,camera,next,race:game.race,flow:game.flow,ghostRunner:ghost&&game.race.on&&!ghost.g.race.done?ghost.to(game.race.t):null});
  crowd.update(p,t,dt,camera);
  light.time.value=t;if(life.update(p,t,dt,camera))audio.wings();
  castHero(p.x,y,-p.s);
  image?image.render(scene,camera,clamp((p.v-6.8)/2.2)*(1-sideMix)*(p.boost>0?1.15:.8)):renderer.render(scene,camera);
 }else renderer.render(scene,camera);if(hudTurn=!hudTurn)updateHUD();
}
reset();
if(location.hash==="#profil")replay(true);
if(location.hash==='#course'&&city)race();
let last=performance.now(),frames=0,total=0,before=0,prior=0,settled=false;
function setDensity(d){density=d;if(!gl)renderer.setQuality(.48+.32*d);size()}
function frame(now){
 requestAnimationFrame(frame);
 if(!p.started&&!auto&&!sx&&!sy&&!Object.keys(keys).length&&wait<=0&&now-last<42)return;
 let raw=(now-last)/1000,delta=clamp(raw,0,.1);last=now;
 audio.hush(paused);
 if(paused)return;
 if(profile&&slow)delta*=.35;
 // A perfect press holds time for an instant.
 if(slowly>0){slowly-=raw;delta*=.55}
 delta=round.delta(delta);
 // Split the frame evenly so that every image advances by exactly its own time.
 const steps=Math.max(1,Math.round(delta*120));
 for(let i=0;i<steps&&delta;i++)step(delta/steps,i?null:{steps,delta});
 draw(delta);
 if(raw<.35&&p.started&&!settled){
  frames++;total+=raw;
  if(frames>=40){
   // Below about 46 images per second, try fewer pixels; undo it if that was not the limit.
   if(before&&total>before*.93){settled=true;setDensity(prior)}
   else if(total>(gl?.86:1.35)&&density<=.81&&image?.rich){image.simple()}
   else if(total>(gl?.86:1.35)&&density>.81){before=total;prior=density;setDensity(Math.max(.8,density*.8))}
   else before=0;
   frames=total=0;
  }
 }
}
requestAnimationFrame(frame);
