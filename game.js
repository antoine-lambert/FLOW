import * as T from './three.module.min.js';
import {makeWorld} from './world.js';
import {airs,level,levels,following} from './niveau.js';
import {makeDrone} from './drone.js';
import {early,late,aloft,unwind,cost,start,tick,ahead as nextMove,opening,press as moves,surge,round,pack,ghostOf,gates,medals,clock,version} from './course.js';
import {height} from './motion.js';
import {shown,slaps} from './figures.js';
import {pictos} from './pictos.js';
import {makeEffects} from './effets.js';
import {makeSound,groundAt} from './son.js';
import {athlete} from './runner.js';
import {haze,light,sunWay,bakedLight,celDepth} from './cel.js';
import {loadLight} from './lumiere.js';
import {makeImage} from './image.js';
import {makeLife} from './vie.js';
import {makeCrowd} from './foule.js';
const $=id=>document.getElementById(id);
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b)),lerp=(x,y,k)=>x+(y-x)*k,exp=(a,dt)=>1-Math.exp(-a*dt),ease=x=>clamp(x)**2*(3-2*clamp(x));
const scene=new T.Scene(),camera=new T.PerspectiveCamera(57,1,.085,465);
const gl=$('view').getContext('webgl2',{antialias:false,powerPreference:'high-performance'});
if(!gl){$('tip').textContent='Ce navigateur ne sait pas afficher la 3D (WebGL 2)';throw Error('WebGL 2 absent')}
const renderer=new T.WebGLRenderer({canvas:$('view'),context:gl,antialias:true});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.BasicShadowMap;
scene.fog=new T.FogExp2(haze,.0085);
scene.add(new T.HemisphereLight(...level.mood.shade));
const sun=new T.DirectionalLight(...level.mood.lamp);
sun.castShadow=true;
scene.add(sun,sun.target);
const environment=makeWorld(scene,sunWay);
stillShadows();
const before0=new Set(scene.children),pose=athlete(scene),image=makeImage(renderer,sunWay),life=makeLife(scene),effects=makeEffects(scene),crowd=makeCrowd(scene),drone=makeDrone(scene);
loadLight().then(d=>d&&bakedLight(d)).catch(()=>{});
// The scenery never moves: a window of shadows follows the camera and is drawn again every few metres.
var shadowAt;
function stillShadows(at=0,first=true){
 const c=sun.shadow.camera,a=new T.Vector3(),way=sunWay.clone().normalize(),x=new T.Vector3(0,1,0).cross(way).normalize(),y=way.clone().cross(x);
 let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;shadowAt=at;
 for(const i of [at-24,at+24])for(const j of [-10,5])for(const h of [0,17]){a.set(i,h,j);u0=Math.min(u0,a.dot(x));u1=Math.max(u1,a.dot(x));v0=Math.min(v0,a.dot(y));v1=Math.max(v1,a.dot(y))}
 const wide=Math.min(2560,renderer.capabilities.maxTextureSize),u=(u1-u0)/2,snap=(v,size)=>Math.round(v*wide/size)*size/wide;
 const middle=y.clone().multiplyScalar(snap((v0+v1)/2,v1-v0)).addScaledVector(x,snap((u0+u1)/2,2*u));
 sun.target.position.copy(middle);sun.position.copy(middle).addScaledVector(way,70);sun.target.updateMatrixWorld();
 Object.assign(c,{left:-u,right:u,bottom:(v0-v1)/2,top:(v1-v0)/2,near:1,far:150});c.updateProjectionMatrix();
sun.shadow.mapSize.set(wide,wide);sun.shadow.normalBias=.045;sun.shadow.bias=-.0003;
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;if(!first)return;
 renderer.setSize(8,8,false);renderer.render(scene,camera);
}
// The runner casts a small, sharp shadow of their own.
const hero=[],heroEye=new T.OrthographicCamera(-1.7,1.7,1.7,-1.7,1,45),heroSpot=new T.WebGLRenderTarget(512,512),toUnit=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
for(const o of scene.children)if(!before0.has(o))o.traverse(m=>{if(m.isSkinnedMesh){m.castShadow=false;m.layers.enable(1);hero.push(m)}});
 heroEye.layers.set(1);light.heroMap.value=heroSpot.texture;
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
let game,pressed=0,queued=0,wait=-1,learnt=0,record=[],ghost=null,best=null,next=null;
const slot='flow-'+level.id,lessonSlot='flow-appris-saut';let ready=false,lastMove=0;
try{best=JSON.parse(localStorage.getItem(slot)||'null');if(best?.v!==version)best=null}catch{}
let paused=false,p,t=0,camY=0;
try{learnt=+localStorage.getItem(lessonSlot)||0}catch{}
$('place').textContent=level.name.toUpperCase();$('kicker').textContent='FLOW / '+level.name.toUpperCase();document.title='FLOW — '+level.name;
// The level is part of the address, so switching reloads the page.
for(const id of ['level','other']){$(id).textContent=(id==='level'?'Niveau '+(levels.indexOf(following)+1)+' : ':'')+following.name+' ›';$(id).onclick=()=>{location.href=location.pathname+'?niveau='+following.id}}
function reset(){
 game=start(true);p=game.p;record=[];pressed=queued=0;swipe=null;wait=ready?1.3:99;$('count').textContent='';audio.reset();fire=punch=dip=joy=0;held=null;for(const o of ['turns','grade','blaze'])$(o).classList.remove('on');document.body.classList.remove('hot');ghost=best?ghostOf(best.frames):null;effects.clear();paused=false;camY=0;
 $('hud').hidden=false;$('veil').hidden=true;$('tip').style.opacity=1;$('level').hidden=ready;$('again').hidden=false;$('title').textContent='PAUSE';$('resume').textContent='Reprendre';
 $('time').textContent='0:00,00';$('split').textContent=best?'Record '+clock(best.time):'Or '+clock(medals[0][1]);$('tip').textContent=ready?'Prépare-toi':'Touche l’écran pour partir';
}
function pause(){
 if(game.race?.done||game.race?.caught){reset();return}
 paused=!paused;swipe=null;
 $('hud').hidden=paused;$('veil').hidden=!paused;
 if(paused){
  $('info').innerHTML=(airs.length?'<b>Tremplin orange</b> : en l’air, garde le doigt appuyé pour enchaîner les saltos, relâche pour te déplier avant le toit. Un tour de trop, et c’est la chute. Un glissé vers le bas juste avant de toucher donne une roulade.<br>':'')+'Il court tout seul, le drone aussi. <b>Glisse vers le haut</b> : il saute aussitôt. <b>Vers le bas</b> : il glisse. Fais-le quand il entre dans le cercle : trop tôt, il retombe devant l’obstacle, trop tard, il le percute. Pile dans le cercle, c’est « Parfait ». <b>Glisse vers l’avant</b> : élan, avec une demi-jauge. Garde-la jusqu’à la <b>remplir</b> et tu es <b>en feu</b> : plus rapide, élans moins chers, jusqu’à la première faute.';
 }
}
$('pause').onclick=pause;$('restart').onclick=()=>{reset()};$('resume').onclick=pause;$('again').onclick=reset;
const soundNames=()=>{$('sound').textContent=audio.on?'Son activé':'Son désactivé';$('tune').textContent=audio.tune?'Musique activée':'Musique coupée';$('tune').hidden=!audio.on};soundNames();
$('sound').onclick=()=>{audio.toggle();soundNames()};$('tune').onclick=()=>{audio.toggleTune();soundNames()};
// One press per image: a second one waits for the next.
function act(kind,age=0){if(paused||wait>0||kind===moves.tap)return;const code=kind===moves.low?4:kind|Math.min(30,Math.round(age/10))<<2;lastMove=kind;if(pressed)queued=code;else pressed=code}
// Three short lessons, one bit per gesture already mastered.
function teach(){
 const a=aloft(p),left=a?a.duration-a.t:0,big=a?learnt&16?!(learnt&32)&&a.turn>6&&left<.75&&left>.1&&'Glisse vers le bas : roulade':holding()?unwind(a)>left-.3&&'Relâche !':a.turn<.1&&left>1&&'Garde le doigt appuyé : il tourne':next?.air&&next.eta<1.9&&!(learnt&16)&&!p.action&&'Grand saut : garde le doigt appuyé en l’air pour tourner';
 if(big){$('tip').textContent=big;$('tip').style.opacity=1;return}
 if(!p.started||wait>0||p.action||game.order){$('tip').style.opacity=!p.started&&wait>9?1:0;return}
 const now=next&&next.eta<early+.05,surgeTip=!(learnt&8)&&game.flow>=cost(game)&&'Glisse vers l’avant : élan';
 const say=next&&next.eta<1.7?next.ask==='low'?!(learnt&4)&&(now?'Glisse vers le bas !':'Attends le cercle, puis glisse vers le bas'):!(learnt&2)?now?'Saute : glisse vers le haut !':'Attends le cercle, puis glisse vers le haut':surgeTip:surgeTip;
 if(say)$('tip').textContent=say;$('tip').style.opacity=say?1:0;
}
function learn(n){learnt|=[0,1,2,8,4,16,32][n];try{localStorage.setItem(lessonSlot,learnt)}catch{}}
function praise(grade,longer){
 const o=$('grade'),n=game.combo+(p.action?0:1);audio.grade(grade,n-1);buzz(grade==='parfait'?18:grade==='bien'?8:[35,30,45]);
 // A mistake is seen, not written.
 if(grade!=='parfait')return;
 o.textContent='PARFAIT'+(n>1?' ×'+n:'')+(longer?'\nÉLAN PROLONGÉ':'');o.classList.remove('on');void o.offsetWidth;o.classList.add('on');
}
function finish(){
 const time=game.race.t,old=best?.time,won=medals.find(m=>time<=m[1]),record0=!old||time<old;
 if(record0){best={v:version,time,splits:game.race.splits,frames:record.join(';')};try{localStorage.setItem(slot,JSON.stringify(best))}catch{}}
 const aim=[...medals].reverse().find(m=>time>m[1]);
 paused=true;$('hud').hidden=true;$('veil').hidden=false;$('title').textContent=clock(time);$('resume').textContent='Rejouer';$('again').hidden=true;
 $('info').innerHTML=(won?'<b>Médaille : '+won[0]+'</b>':'<b>Course terminée</b>')+(old?'<br>'+(record0?'Nouveau record, '+(old-time).toFixed(2).replace('.',',')+' s de mieux':'À '+(time-old).toFixed(2).replace('.',',')+' s de ton record'):'')+'<br>'+game.exact+(game.exact>1?' parfaits':' parfait')+' sur '+game.moves+' figures'+(game.turns?' · '+game.turns+(game.turns>1?' tours':' tour')+' de salto':'')+' · '+game.surges+(game.surges>1?' élans':' élan')+(aim?'<br>Prochaine médaille : '+aim[0]+' en '+clock(aim[1]):'')+(record0?'<br>Ton fantôme courra avec toi.':'');
 audio.finish(!!won);
}
function lost(){
 paused=true;$('hud').hidden=true;$('veil').hidden=false;$('title').textContent='RATTRAPÉ';$('resume').textContent='Rejouer';$('again').hidden=true;
 const done=Math.min(99,Math.round(p.x/gates.at(-1)[0]*100));
 $('info').innerHTML='Le drone t’a eu à <b>'+done+' %</b> du parcours.<br>'+game.exact+(game.exact>1?' parfaits':' parfait')+' sur '+game.moves+' figures · meilleure série : '+game.most+'<br>Chaque raté le rapproche ; l’élan le sème.';
}
const begin0=()=>{ready=true;wait=1.95;$('tip').textContent='Prépare-toi';$('level').hidden=true};
// The whole screen reads one gesture at a time.
let swipe=null,held=null,key=false;
// A finger still on the screen turns the body as soon as it is in the air.
// Near the roof, a finger just put down may be asking for a roll: it gets a moment before the body turns.
const flick=a=>!key&&a.turn>0&&a.duration-a.t<1&&performance.now()-held.from<110;
const holding=()=>(held||key)&&!paused&&aloft(p)&&!flick(p.action)?128:0;
const tapNow=()=>{if(swipe){const s=swipe;swipe=null;act(moves.tap,performance.now()-s.at)}};
{
 const v=$('view');
 v.onpointerdown=e=>{e.preventDefault();unlock();if(paused)return;if(wait>9){begin0();return}held={id:e.pointerId,y:e.clientY,at:performance.now(),from:performance.now()};if(aloft(p)){swipe=null;return}if(swipe)tapNow();const s=swipe={id:e.pointerId,x:e.clientX,y:e.clientY,at:performance.now()};
  setTimeout(()=>{if(swipe===s&&!s.moving)tapNow();else if(swipe===s)setTimeout(()=>swipe===s&&tapNow(),80)},100)};
 v.onpointermove=e=>{
  // In the air, a flick down lets go and asks for a roll; the reference follows a finger that drifts.
  if(held?.id===e.pointerId){const now=performance.now();if(aloft(p)&&e.clientY-held.y>22){held=swipe=null;act(moves.low);return}held.y+=(e.clientY-held.y)*(1-Math.exp((held.at-now)/120));held.at=now}
  if(swipe?.id!==e.pointerId)return;const x=e.clientX-swipe.x,y=swipe.y-e.clientY,far=Math.max(Math.abs(x),Math.abs(y));if(far>6)swipe.moving=true;if(far<16)return;
  swipe=null;act(Math.abs(y)>=Math.abs(x)?y>0?moves.bold:moves.low:x>0?moves.surge:moves.tap)};
 v.onpointerup=e=>{if(held?.id===e.pointerId)held=null;if(swipe?.id===e.pointerId)tapNow()};v.onpointercancel=()=>swipe=held=null;
}
addEventListener('keydown',e=>{
 if(['Space','ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.code))e.preventDefault();
 if(e.repeat)return;unlock();
 if(e.code==='Escape'||e.code==='KeyP')return pause();
 if(e.code==='KeyR')return reset();
 if(paused)return;
 if(wait>9){begin0();return}
 const kind={Space:moves.bold,ArrowUp:moves.bold,KeyE:moves.bold,ArrowDown:moves.low,KeyS:moves.low,ArrowRight:moves.surge,KeyF:moves.surge}[e.code];if(kind===moves.tap||kind===moves.bold)key=true;if(kind)act(kind);
});
addEventListener('keyup',e=>{if(['Space','ArrowUp','KeyE'].includes(e.code))key=false});
addEventListener('blur',()=>{swipe=held=null;key=false});
document.addEventListener('visibilitychange',()=>{audio.sleep(document.hidden);if(document.hidden&&!paused&&p.started)pause()});
function step(dt,frame){
 t+=dt;
 // Three, two, one: the clock starts with the word, not with the runner.
 if(wait>9)return;
 if(wait>0){
  const was=Math.ceil(wait/.65);wait-=dt;const n=Math.ceil(wait/.65);
  if(n!==was||wait+dt>=(was===2?1.3:1.95)-1e-6){$('count').textContent=n>0?n:'GO';audio.beep(n<=0)}
  if(wait>0)return;
  p.started=true;$('tip').style.opacity=0;setTimeout(()=>{if(wait<=0)$('count').textContent=''},450);
  // The record starts with a whole image.
  if(!frame)return;
 }
 const drive=1,dir=round.dir(Math.PI/2);
 const old=p.phase;
 const hold=frame?finger=holding():finger;
 if(frame&&!game.race.done&&p.started)record.push(pack(frame.steps,frame.delta,drive,dir,pressed|hold));
 const {begin,end,grade,gate,finish:over,trip,surge:burst,caught,missed,order,fire:blaze,turned,air,longer}=tick(game,dt,drive,dir,(frame?pressed:0)|hold);if(frame){pressed=queued;queued=0}
 if(turned){audio.turn(turned);buzz(12+6*turned);punch=Math.max(punch,.45*calm);effects.burst(p.x,hips,-p.s,.3+.25*turned);const o=$('turns');o.textContent=turned;o.style.color=['#fff','#ffd75a','#ff7ab8'][Math.min(turned,3)-1];o.classList.remove('on');void o.offsetWidth;o.classList.add('on')}
 if(air){
  $('turns').classList.remove('on');dip=Math.max(dip,(air.rolled?.7:1.5)*calm);effects.burst(p.x,p.floor+.3,-p.s,.6+.4*air.turns);life&&life.puff(p.x,p.floor,p.s,1.3);
  if(air.turns>1){joy=1.6;audio.cheer(air.turns)}if(air.turns)learn(5);if(air.rolled&&grade!=='rate')learn(6);
 }
 if(blaze){audio.fire(blaze>0);document.body.classList.toggle('hot',blaze>0);if(blaze>0){buzz([25,40,25,40,60]);punch=calm;effects.burst(p.x,p.floor+1,-p.s,1.6);const o=$('blaze');o.classList.remove('on');void o.offsetWidth;o.classList.add('on')}}
 if(order)audio.pick();if(missed)praise('rate');if(caught){audio.trip();buzz([60,40,90]);const ended=game;setTimeout(()=>{if(game===ended)lost()},750)}
 if(burst){audio.surge();buzz([18,25,40]);learn(3);punch=calm;effects.burst(p.x-.4,p.floor+.4,-p.s,.8);if(life)for(let i=0;i<3;i++)life.puff(p.x-.3*i,p.floor,p.s,.9,2,0)}
 if(grade==='parfait'||grade==='bien'){const top=grade==='parfait';punch=Math.max(punch,(top?1:.5)*calm);effects.burst(p.x,p.floor+.9,-p.s,top?1:.45)}
 if(grade){praise(grade,longer);if(grade==='parfait'||grade==='bien')learn(lastMove)}
 if(trip){dip=Math.max(dip,(trip>1?1.7:.9)*calm);trip>1?audio.crash(under()):audio.trip();buzz(trip>1?[90,40,60]:40);if(trip>1&&life)for(let i=0;i<4;i++)life.puff(p.x+i*.5,p.floor,p.s,1,1.5,0)}
 // Each step on a wall, each palm on an obstacle: dust, a tap in the hand, and the picture gives a little.
 if(p.action?.steps)for(const u of p.action.steps){const at=u*p.action.duration;if(p.action.t>=at&&p.action.t-dt<at){buzz(12);life&&life.puff(p.x,hips-.75,p.s+.75,.55,1.5,-1)}}
 else if(p.action?.path&&!p.action.botch)for(const u of slaps(shown(p.action)).filter((v,i)=>!(i%2))){const a=p.action,at=u*a.duration;if(a.t>=at&&a.t-dt<at){buzz(14);dip=Math.max(dip,.22*calm);life&&life.puff(a.x+a.dx*a.b.s,a.b.y+a.target.h,p.s,.4,1,0)}}
 if(p.down&&p.down.t<p.down.stop&&life&&Math.floor(p.down.t*14)!==Math.floor((p.down.t-dt)*14))life.puff(p.x,p.floor,p.s,.6,1,0);
 if(gate&&!over){audio.gate(gate);const d=best&&game.race.t-best.splits[gate-1];$('split').textContent=gate+' / '+gates.length+(best?'  '+(d<-.005?'−':'+')+Math.abs(d).toFixed(2).replace('.',','):'');$('split').style.color=best?d<.005?'#8df0a8':'#ff9d85':'#ffbe80'}
 if(over){const ended=game;setTimeout(()=>{if(game===ended)finish()},650)}
 if(begin){
  audio.move(begin,p,under());
 }
 if(end){
  const big={drop:.35,dropflip:1,flip:.75,sideflip:.75,twist:.8,gainer:.8,leap:.8,soft:.6,climb:.1,arm:.1,slide:.1,air:1.25}[end]??.4;const force=['climb','arm','slide','drop'].includes(end)?big:clamp((p.fall||4)/8,1.4)*[1,1.45,.6][p.mark?p.mark>0?2:1:0];
  audio.land(under(),Math.min(1.3,force));if(force>.35)buzz(force>1?32:force>.6?20:10);dip=Math.max(dip,force*calm);
  life&&life.puff(p.x,p.floor,p.s,end==='climb'?.3:.6+.8*force);
 }else if(!p.action&&Math.floor(old/Math.PI)!==Math.floor(p.phase/Math.PI)){audio.step(under(),clamp(p.v/7.1),Math.floor(p.phase/Math.PI)%2?1:-1);if(life&&p.v>3)life.puff(p.x,p.floor,p.s,.25+p.v*.02,Math.sin(p.yaw)*2,Math.cos(p.yaw)*2)}
}
// The gesture and the figure of the coming obstacle, drawn above it; it turns gold once the gesture is made.
const spot=new T.Vector3();let told='',half=0;
function board(){
 const o=$('sign'),show=next&&!(aloft(p)&&p.action.duration-p.action.t>.5)&&next.eta<2.2&&next.left>-1.7&&!paused&&p.started;o.hidden=!show;if(!show)return;
 const k=game.order?.set||!p.action&&next.eta<=early&&next.eta>=-late,bad=!next.air&&next.eta<-late,name=next.air?'air':next.up?'deck':next.fancy&&next.alt&&!p.low?next.alt:next.now,low=next.ask==='low';
 const html='<p class="'+(bad?'bad':k?'on':'')+'"><i>'+(next.air?'●':low?'↓':'↑')+'</i><svg viewBox="0 0 48 48">'+pictos[name]+'</svg></p>';
 if(html!==told){o.innerHTML=told=html;half=o.offsetWidth/2+8}
 spot.set(next.x,next.floor+1.85,0).project(camera);
 o.style.transform='translate(-50%,-100%) translate('+clamp((spot.x+1)/2*innerWidth,half,innerWidth-half).toFixed(1)+'px,'+((1-spot.y)/2*innerHeight).toFixed(1)+'px)';
}
let camX=-99,zoom=1,lead0=0,tall=0,facing=0,hips=0,joy=0,finger=0,fire=0,punch=0,dip=0,rush=0;const sink={x:0,v:0},calm=matchMedia('(prefers-reduced-motion:reduce)').matches?.3:1;const thickness=scene.fog?.density;
// From the south: the runner on the left third, what comes next on the right.
function sideView(dt,targetY){
 const a=camera.aspect,wide=clamp((a-.55)/1.15),air=p.action&&aloft(p)?.42:p.action&&['leap','drop','dropflip'].includes(p.action.type)?.07:0;
 zoom=lerp(zoom,1+(p.boost>0?.17:0)+air,exp(aloft(p)?4:2.6,dt));
 // Ablaze the camera comes closer and lower; a figure nudges it in, a landing pushes it down.
 fire=lerp(fire,game.fire?1:0,exp(game.fire?3:5,dt));punch*=Math.exp(-dt*7);
 // A landing or a fall pushes the picture down in proportion to its force, and a damped spring brings it back.
 if(dip){sink.v+=dip*4.6;dip=0}for(let i=0,n=Math.ceil(dt*240),h=dt/n;i<n;i++){sink.v-=(sink.x*170+sink.v*15)*h;sink.x+=sink.v*h}
 rush=lerp(rush,clamp((p.v-6)/4),exp(p.boost>0?4:2.2,dt));
 const W=(11.2+wide*5)*zoom*(1-.07*fire-.03*punch),view=33+7*rush*calm,D=W/a/2/Math.tan(view/2*Math.PI/180),jump=Math.abs(p.x-camX)>9;
 // The camera has weight too: the runner pulls ahead in a surge and falls back in a stumble, then it catches up; height goes through two easings.
 lead0=lerp(lead0,p.v,exp(1.5,dt));tall=jump?targetY:lerp(tall,targetY,exp(6,dt));
 camX=jump?p.x:lerp(camX,p.x+lead0*.24,exp(4.2,dt));camY=jump?targetY:lerp(camY,tall,exp(6,dt));
 // Up a tall wall, it swings round to show the face of the wall: the corner of the house would hide the runner.
 const up=k=>k==='runup'||k==='dyno';facing=jump?0:lerp(facing,up(p.action?.figure)&&p.action.t<p.action.duration*.8||!p.action&&up(next?.now)&&next.eta<.8?1:0,exp(3.2,dt));
 const x=camX+W*(.27-.1*facing),y=camY+1.55+(1-wide)*1.2-sink.x;
 if(scene.fog)scene.fog.density=thickness*Math.min(1,15/D);
 camera.fov=view;camera.updateProjectionMatrix();camera.position.set(x-D*(.15+.05*fire+.24*facing),y+D*(.15-.06*fire),D);camera.lookAt(x,y,0);
}
function draw(dt){
 const y=hips=pose(p,t);
 let targetY=p.floor;
 if(aloft(p)){
  // Both the body and the roof below stay in the picture.
  const a=p.action,k=ease(a.t/.5),feet=a.b.y+height(a,a.t);targetY=lerp(a.b.y,a.land+(feet-a.land)*.56,k);
 }else if(p.action){
  const b=p.action.b,k=clamp(p.action.t/p.action.duration);
  if(b.type==='climb')targetY=p.action.sag?p.action.land:b.y+b.h*ease(k*1.25);
  else if(b.down)targetY=b.y-b.h*ease((k-.13)*1.28);
  else targetY=b.y+Math.max(0,y-.95-b.y)*.4+(['leap','across'].includes(p.action.type)?p.action.fall*ease(k)*.8:0);
 }
 sideView(dt,targetY);
 audio.update(dt,p,{flow:game.flow,hunt:p.started&&!paused?clamp((9-(p.x-game.hunter))/7.5,.12):0});
 environment(p,t,camera);
 next=nextMove(p,!p.low);
 {
  const all=gates.at(-1)[0],[drones,me,shade]=$('dash').children,at=(o,x)=>o.style.left=clamp(x/all)*100+'%';at(drones,Math.max(0,game.hunter));at(me,p.x);shade.hidden=!ghost;if(ghost)at(shade,ghost.g.p.x);
  $('alarm').style.opacity=.75*clamp((7.5-(p.x-game.hunter))/6)*(.65+.35*Math.sin(t*9));$('flow').className=game.flow>=cost(game)&&!(p.boost>0)&&!aloft(p)?opening(p)?'ready now':'ready':'';
 }
 teach();
 if(aloft(p)){spot.set(p.x+.2,y+1.25,-p.s).project(camera);$('turns').style.left=((spot.x+1)/2*innerWidth).toFixed(1)+'px';$('turns').style.top=((1-spot.y)/2*innerHeight).toFixed(1)+'px'}
 $('flow').firstChild.style.transform='scaleX('+game.flow+')';$('flow').lastChild.textContent='×'+(1+Math.floor(game.flow*3.99));
 $('time').textContent=clock(game.race.t);
 effects.update({p,y,t,dt,fire,camera,next,order:game.order,race:game.race,flow:game.flow,ghostRunner:ghost&&game.race.on&&!ghost.g.race.done?ghost.to(game.race.t):null});
  joy-=dt;crowd.update(p,t,dt,camera,Math.max(fire,joy>0?1:0));drone.update(p,game.hunter,t,dt,game.race.caught);
  light.time.value=t;if(life.update(p,t,dt,camera))audio.wings();
  castHero(p.x,y,-p.s);if(Math.abs(camera.position.x+3-shadowAt)>8)stillShadows(camera.position.x+3+Math.min(6,p.v),false);
  image?image.render(scene,camera,clamp((p.v-6)/1.95)*(p.boost>0?.62:.36)+.1*fire,{fire,punch,beat:audio.pulse**2,time:t%60}):renderer.render(scene,camera);board();
}
reset();
let last=performance.now(),frames=0,total=0,before=0,prior=0,settled=false;
function setDensity(d){density=d;size()}
function frame(now){
 requestAnimationFrame(frame);
 if(!p.started&&wait>9&&now-last<42)return;
 let raw=(now-last)/1000,delta=clamp(raw,0,.1);last=now;
 audio.hush(paused);
 if(paused)return;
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
   else if(total>(.86)&&density<=.81&&image?.rich){image.simple()}
   else if(total>(.86)&&density>.81){before=total;prior=density;setDensity(Math.max(.8,density*.8))}
   else before=0;
   frames=total=0;
  }
 }
}
requestAnimationFrame(frame);
