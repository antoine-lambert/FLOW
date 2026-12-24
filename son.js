// All the sound of the game, made by code: impacts, air, town and an adaptive tune.
import {objects,inside} from './arena.js';
import {topOf} from './niveau.js';
import {shown,slaps} from './figures.js';
const clamp=x=>Math.max(0,Math.min(1,x)),ramp=(x,a,b)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},TAU=Math.PI*2;
const looks={tuile:'tile',gravier:'gravel',jardin:'grass',passerelle:'metal',conteneur:'metal',echafaudage:'wood'};
const props={wall:'stone',rail:'metal',bench:'wood',gate:'metal',pool:'stone',garden:'stone'};
// What the runner stands on.
export function groundAt(x,s,floor){
 for(const o of objects)if(o.kind==='tower'&&Math.abs(topOf(o,x)-floor)<.12&&inside(x,s,o))return looks[o.look]??'stone';
 return 'stone';
}
// ---- Samples, computed once -------------------------------------------------
let seed=9;const noise=()=>{seed=(seed*16807)%2147483647;return seed/1073741823.5-1};
function filter(fc,q,rate){
 const g=Math.tan(Math.PI*Math.min(fc,rate*.45)/rate),k=1/q,a=1/(1+g*(g+k));let l=0,b=0;
 return x=>{const h=(x-l-(g+k)*b)*a,m=g*h+b,o=g*m+l;b=g*h+m;l=g*m+o;return {low:o,band:m*k,high:h}};
}
// thump [Hz, decay, gain], band [Hz, q, decay, gain], tick gain, rings [[Hz, decay, gain]…], grains count
const floors={
 stone:{thump:[92,.034,.75],band:[1500,.8,.028,.5],tick:.2},
 tile:{thump:[125,.028,.6],band:[2500,1.5,.03,.45],tick:.28,rings:[[1130,.045,.13],[1870,.03,.09]]},
 gravel:{thump:[84,.03,.5],band:[1900,.7,.04,.25],grains:20},
 grass:{thump:[74,.045,.6],band:[850,.6,.055,.5],swish:.12},
 metal:{thump:[112,.05,.6],band:[2100,1,.02,.35],tick:.16,rings:[[287,.2,.2],[463,.15,.15],[811,.1,.09],[1370,.07,.05]]},
 wood:{thump:[150,.04,.6],band:[1100,1,.02,.35],tick:.1,rings:[[236,.06,.3],[415,.045,.18]]}
};
function hit(rate,{thump,band,tick=0,rings=[],grains=0,swish=0},spread=1){
 const n=Math.floor(rate*.42),out=new Float32Array(n),body=filter(band[0]*spread,band[1],rate),air=filter(3800,.7,rate),bits=[];
 for(let i=0;i<grains;i++)bits.push([.004+.1*Math.abs(noise()),.0015+.003*Math.abs(noise()),.25+.45*Math.abs(noise()),filter(2600+2600*Math.abs(noise()),2.5,rate)]);
 // Heel, then the ball of the foot.
 for(const [at,k] of [[0,1],[.042*spread,.38]])for(let i=Math.floor(at*rate);i<n;i++){
  const t=i/rate-at,x=noise();
  out[i]+=k*(thump[2]*Math.sin(TAU*thump[0]*spread*(t+.012*(1-Math.exp(-t/.014))))*Math.exp(-t/thump[1])*Math.min(1,t/.0012)+band[3]*body(x).band*Math.exp(-t/band[2])*2+tick*air(x).high*Math.exp(-t/.004)+swish*air(x).high*Math.sin(Math.PI*clamp(t/.12))
   +rings.reduce((v,[f,d,g])=>v+g*Math.sin(TAU*f*spread*t)*Math.exp(-t/d),0));
 }
 for(const [at,d,g,f] of bits)for(let i=Math.floor(at*rate),e=Math.min(n,i+rate*.02);i<e;i++)out[i]+=f(noise()).band*g*Math.exp(-(i/rate-at)/d)*2;
 return out;
}
// Noise swept through a band: air, cloth, breath, wings.
const swept=(rate,len,q,freq,level)=>{
 const n=Math.floor(len*rate),out=new Float32Array(n);let f=filter(freq(0),q,rate);
 for(let i=0;i<n;i++){if(i%64===0){const g=freq(i/n),old=f;f=filter(g,q,rate);f(old(0).band*.5)}out[i]=f(noise()).band*level(i/n)*2}
 return out;
};
const hump=u=>Math.sin(Math.PI*clamp(u))**2;
const rest=()=>new Promise(done=>setTimeout(done,12));
async function samples(){
 const rate=32000,bank={},put=(name,data)=>{const b=new AudioBuffer({length:data.length,sampleRate:rate});b.copyToChannel(data,0);(bank[name]??=[]).push(b)};
 for(const [name,f] of Object.entries(floors))for(const k of [1,.93,1.08]){put(name,hit(rate,f,k));await rest()}
 put('thud',hit(rate,{thump:[58,.075,1],band:[420,.7,.05,.5]}));
 for(const k of [1,1.1])put('slap',hit(rate,{thump:[170,.022,.5],band:[1250,.9,.02,.8],tick:.3},k));
 put('ring',hit(rate,{thump:[140,.03,.3],band:[2400,1,.01,.2],rings:[[354,.3,.24],[617,.24,.18],[1093,.16,.1],[1721,.1,.05]]}));
 put('whoosh',swept(rate,.5,1.1,u=>380+950*hump(u),hump));
 put('scrape',swept(rate,.55,.7,u=>1500-700*u,u=>ramp(u,0,.1)*(1-u)));
 put('roll',swept(rate,.4,.7,u=>520-160*u,u=>hump(u)*(.7+.3*Math.sin(u*31))));
 put('in',swept(rate,.26,1.6,u=>1500+500*u,u=>hump(u)*.8));put('out',swept(rate,.3,1.3,u=>1150-450*u,u=>hump(u**.7)));
 put('wings',swept(rate,.9,.8,()=>900,u=>(1-u)*Math.max(0,Math.sin(u*TAU*10))**3));
 await rest();
 // A small crowd: clapping hands under a few voices.
 {const n=rate*1.7|0,out=new Float32Array(n);
  for(let v=0;v<9;v++){const f0=190+230*Math.abs(noise()),a=filter(760+160*noise(),4,rate),b=filter(1250+200*noise(),5,rate),late=.22*Math.abs(noise()),vib=5+2*noise();let ph=0;
   for(let i=late*rate|0;i<n;i++){const t=i/rate-late,u=t/1.35;if(u>1)break;ph+=f0*(1+.28*Math.sin(Math.PI*Math.min(1,u*1.3))+.012*Math.sin(TAU*vib*t))/rate;const x=2*(ph%1)-1+.25*noise();out[i]+=(a(x).band+.7*b(x).band)*hump(Math.min(1,u))*.13}}
  await rest();for(let c=0;c<170;c++){const at=rate*(.05+1.45*Math.abs(noise()))|0,g=.1+.14*Math.abs(noise()),f=filter(1100+900*Math.abs(noise()),1.2,rate);for(let i=0;i<rate*.02;i++)if(at+i<n)out[at+i]+=f(noise()).band*g*Math.exp(-i/rate/.004)*2*Math.min(1,2*(1-at/n))}
  put('cheer',out)}
 await rest();
 const long=swept(rate,3.2,.5,()=>700,()=>1),k=Math.floor(rate*.2),n=long.length-k;for(let i=0;i<k;i++)long[i]=long[i]*Math.sqrt(i/k)+long[n+i]*Math.sqrt(1-i/k);put('wind',long.slice(0,n));
 await rest();
 // Cicadas: a fast rattle that swells and fades.
 const song=new Float32Array(rate*4),f=filter(5200,3,rate);for(let i=0;i<song.length;i++){const t=i/rate;song[i]=f(noise()).band*(.35+.65*Math.max(0,Math.sin(TAU*86*t))**2)*(.55+.45*Math.sin(TAU*t*1.25))*Math.sin(Math.PI*t/4)**.6}put('cicada',song);
 return bank;
}
// ---- Tune: eight bars rendered once into layers that play together -----------
const tempo=116,beat=60/tempo,bars=8,rateOf=32000,frames=Math.round(bars*4*beat*rateOf),tail=rateOf*2,hz=m=>440*2**((m-69)/12);
const bass=[41,43,40,45,41,43,45,36],chords=[[57,60,64,67],[59,62,64,67],[55,59,62,67],[55,60,64,71],[57,60,64,67],[59,62,64,67],[55,60,64,71],[55,60,64,67]];
const air=[[[0,72,.75],[1,76,.5],[1.5,79,1.5],[3.5,76,.5]],[[0,74,1.5],[2,71,.5],[2.5,74,1.5]],[[0,71,.75],[1,74,.5],[1.5,76,1.5],[3.5,74,.5]],[[0,72,2],[2.5,69,.5],[3,71,.5],[3.5,72,.5]],
 [[0,72,.75],[1,76,.5],[1.5,79,1.5],[3.5,76,.5]],[[0,74,.75],[1,76,.5],[1.5,79,1],[3,83,.5],[3.5,81,.5]],[[0,81,2],[2.5,79,.5],[3,76,1]],[[0,79,1.5],[2,76,.5],[2.5,74,1.5]]];
const layers={
 pad(k){k.each((bar,at)=>{for(const m of chords[bar])for(const d of [-7,7])k.note(m,at,4*beat+.1,{type:'sawtooth',gain:.05,cut:950,attack:.22,release:.5,detune:d,pan:d/10});
  for(const b of [0,1.5,3])for(const m of chords[bar])k.note(m+12,at+b*beat,.5,{type:'sine',gain:.055,attack:.004,decay:.32,pan:.15})})},
 bass(k){k.each((bar,at)=>{for(const [b,o,l] of [[0,0,.7],[.75,0,.3],[1.5,12,.35],[2,0,.45],[2.75,7,.3],[3.5,12,.3]])k.note(bass[bar]+o,at+b*beat,l*beat,{type:'sawtooth',gain:.3,cut:760,q:2,attack:.004,release:.05})})},
 perc(k){k.each((bar,at)=>{for(let i=0;i<16;i++)k.hiss(at+(i+(i%2?.12:0))*beat/4,i%4===2?.05:.022,i%4===2?.13:.055,i%4===2?7500:9000);for(const b of [.75,2.5])k.note(88,at+b*beat,.03,{type:'triangle',gain:.09,decay:.03})})},
 beat(k){k.each((bar,at)=>{for(let b=0;b<4;b++){k.kick(at+b*beat);if(b%2){k.hiss(at+b*beat,.11,.34,1500);k.hiss(at+b*beat+.012,.07,.2,2300)}}})},
 pluck(k){k.each((bar,at)=>{const c=chords[bar];[0,1.5,2.25,3,3.5].forEach((b,i)=>{for(const m of c.slice(1))k.note(m+12,at+b*beat,.09,{type:'sawtooth',gain:.06,cut:2600,decay:.07,pan:i%2?.5:-.5})});[0,2,1,3,2,1,3,2].forEach((n,i)=>k.note(c[n]+12,at+i*beat/2,.2,{type:'triangle',gain:.1,decay:.15,pan:i%2?-.35:.35}))})},
 lead(k){k.each((bar,at)=>{for(const [b,m,l] of air[bar])for(const d of [-5,5])k.note(m,at+b*beat,l*beat,{type:'sawtooth',gain:.085,cut:2400,attack:.02,release:.16,detune:d,pan:d/20})})},
 // Only ablaze: open hats between the beats, a running arpeggio and a clap that answers.
 hype(k){k.each((bar,at)=>{const c=chords[bar];for(let b=0;b<4;b++)k.hiss(at+(b+.5)*beat,.16,.12,7000);for(const b of [.75,2.75,3.5])k.hiss(at+b*beat,.09,.16,1700);
  for(let i=0;i<16;i++)k.note(c[[0,1,2,3,2,1,3,2][i%8]]+(i%4===3?24:12),at+i*beat/4,.07,{type:'sawtooth',gain:.075,cut:3200,decay:.06,pan:i%2?-.4:.4});
  for(const b of [0,1.5,3])k.note(bass[bar]+12,at+b*beat,.2,{type:'sawtooth',gain:.12,cut:900,decay:.12})})}
};
async function render(name){
 const wide=!['bass','perc','beat'].includes(name),ctx=new OfflineAudioContext(wide?2:1,frames+tail,rateOf),out=ctx.createGain();out.connect(ctx.destination);
 if(['pad','pluck','lead','hype'].includes(name)){
  const room=ctx.createConvolver(),b=ctx.createBuffer(2,rateOf*1.5,rateOf),wet=ctx.createGain();for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=noise()*Math.exp(-i/rateOf/.32)}
  room.buffer=b;wet.gain.value=.35;out.connect(room).connect(wet).connect(ctx.destination);
 }
 const hissing=ctx.createBuffer(1,rateOf,rateOf);{const d=hissing.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=noise()}
 const sides={},side=v=>{if(!sides[v]){sides[v]=ctx.createStereoPanner();sides[v].pan.value=v;sides[v].connect(out)}return sides[v]};
 const kit={
  each(f){for(let i=0;i<bars;i++)f(i,i*4*beat)},
  note(m,at,len,{type,gain,cut,q=.7,attack=.003,decay=0,release=.04,detune=0,pan=0}){
   const o=ctx.createOscillator(),g=ctx.createGain(),v=g.gain;o.type=type;o.frequency.value=hz(m);o.detune.value=detune;
   v.setValueAtTime(0,at);v.linearRampToValueAtTime(gain,at+attack);let end;
   if(decay){v.setTargetAtTime(0,at+attack,decay);end=at+attack+decay*7}else{v.setValueAtTime(gain,Math.max(at+attack,at+len-release));v.linearRampToValueAtTime(0,end=Math.max(at+attack,at+len-release)+release)}
   let last=g;if(cut){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;f.Q.value=q;if(type==='sawtooth'&&attack<.01){f.frequency.setValueAtTime(cut*2.4,at);f.frequency.setTargetAtTime(cut,at,.05)}o.connect(f).connect(g)}else o.connect(g);
   last.connect(pan&&wide?side(pan):out);o.start(at);o.stop(end+.02);
  },
  hiss(at,len,gain,cut){const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=hissing;f.type=cut>4000?'highpass':'bandpass';f.frequency.value=cut;f.Q.value=.8;g.gain.setValueAtTime(gain,at);g.gain.setTargetAtTime(0,at,len/3);s.connect(f).connect(g).connect(out);s.start(at,(at*7.3)%.8,len*2)},
  kick(at){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(145,at);o.frequency.setTargetAtTime(47,at,.028);g.gain.setValueAtTime(.62,at);g.gain.setTargetAtTime(0,at+.03,.075);o.connect(g).connect(out);o.start(at);o.stop(at+.6)}
 };
 layers[name](kit);
 const full=await ctx.startRendering(),kept=new AudioBuffer({numberOfChannels:full.numberOfChannels,length:frames,sampleRate:rateOf});
 // What rings after the last bar is laid over the first one, so that the loop has no seam.
 for(let c=0;c<full.numberOfChannels;c++){const d=full.getChannelData(c);for(let i=0;i<tail;i++)d[i]+=d[frames+i];kept.copyToChannel(d.subarray(0,frames),c)}
 return kept;
}
// ---- Live mix ---------------------------------------------------------------
export function makeSound(){
 let ctx,bank,ready,hum,flown=0,effects,town,music,tone,master,wind,windTone,cicada,mix={},on=true,tune=true,tick=0,cues=[],turn=0,breath=0,call=3,quiet=null,origin=0,hot=false,fell=0;
 try{const s=JSON.parse(localStorage.getItem('flow-son')||'{}');on=s.on!==false;tune=s.tune!==false}catch{}
 const keep=()=>{try{localStorage.setItem('flow-son',JSON.stringify({on,tune}))}catch{}};
 const to=(param,v,time=.1)=>param.setTargetAtTime(v,ctx.currentTime,time);
 const loop=(buffer,out,at=0)=>{const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buffer;s.loop=true;g.gain.value=0;s.connect(g).connect(out);s.start(at);return g};
 // Prepared soon after loading, in small pieces, so that the first touch does not freeze the picture.
 const prepare=()=>ready??=(async()=>{
  bank=await samples();const made={};for(const n of Object.keys(layers)){await rest();made[n]=await render(n)}
  return made;
 })();
 if(on&&typeof OfflineAudioContext!=='undefined')setTimeout(()=>prepare().catch(()=>{}),700);
 function build(){
  ctx=new AudioContext({latencyHint:'interactive'});
  const node=v=>{const g=ctx.createGain();g.gain.value=v;return g},limit=ctx.createDynamicsCompressor();
  limit.threshold.value=-12;limit.ratio.value=8;limit.attack.value=.002;limit.release.value=.16;
  // The limiter lets the first milliseconds through: round them off instead of clipping.
  const soft=ctx.createWaveShaper(),curve=new Float32Array(1025);for(let i=0;i<1025;i++){const x=i/512-1,a=Math.abs(x);curve[i]=Math.sign(x)*(a<.55?a:.55+.4*Math.tanh((a-.55)/.4))}soft.curve=curve;
  master=node(.62);master.connect(limit).connect(soft).connect(ctx.destination);
  effects=node(1);effects.connect(master);town=node(1);town.connect(master);
  tone=ctx.createBiquadFilter();tone.frequency.value=600;music=node(tune?.5:0);tone.connect(music).connect(master);
  windTone=ctx.createBiquadFilter();windTone.frequency.value=500;windTone.connect(town);
  hum=node(0);{const tone0=ctx.createBiquadFilter();tone0.frequency.value=520;tone0.connect(hum).connect(town);for(const f of [87,131.5]){const o=ctx.createOscillator();o.type='sawtooth';o.frequency.value=f;o.connect(tone0);o.start()}}
  prepare().then(made=>{
   wind=loop(bank.wind[0],windTone);cicada=loop(bank.cicada[0],town);
   const at=origin=ctx.currentTime+.1;for(const n in made)mix[n]=loop(made[n],tone,at);
  }).catch(()=>{});
 }
 const live=()=>on&&ctx&&ctx.state==='running'&&bank;
 function play(name,gain,pitch=1,pan=0,out=effects){
  const list=bank[name],s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=list[turn++%list.length];s.playbackRate.value=pitch*(.96+.08*Math.random());g.gain.value=gain;
  let end=s.connect(g);if(pan){const p=ctx.createStereoPanner();p.pan.value=pan;end=g.connect(p)}end.connect(out);s.start();
 }
 // Notes of the interface belong to the key of the tune.
 function bell(m,gain=.1,after=0,len=.22,type='triangle'){
  const at=ctx.currentTime+after;for(const [k,v] of [[1,1],[2,.28],[3.01,.1]]){const o=ctx.createOscillator(),g=ctx.createGain();o.type=k===1?type:'sine';o.frequency.value=hz(m)*k;g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(gain*v,at+.004);g.gain.setTargetAtTime(0,at+.004,len/k);o.connect(g).connect(effects);o.start(at);o.stop(at+len*7)}
 }
 // Figures play with the band: their notes wait for the next sixteenth and come from the chord of the bar.
 const slot=()=>{if(!origin||!tune)return 0;const g=beat/4,x=(ctx.currentTime-origin)/g;return Math.max(0,(Math.ceil(x-.12)-x)*g)};
 const chord=after=>chords[origin?Math.floor(Math.max(0,ctx.currentTime+after-origin)/(4*beat)+.01)%bars:0];
 function stab(notes,after,gain){const at=ctx.currentTime+after,f=ctx.createBiquadFilter(),g=ctx.createGain();f.frequency.setValueAtTime(4200,at);f.frequency.setTargetAtTime(700,at,.07);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(gain,at+.004);g.gain.setTargetAtTime(0,at+.03,.09);f.connect(g).connect(effects);for(const m of notes)for(const d of [-8,8]){const o=ctx.createOscillator();o.type='sawtooth';o.frequency.value=hz(m);o.detune.value=d;o.connect(f);o.start(at);o.stop(at+.7)}}
 const scale=[69,72,74,76,79,81,84,86,88,91,93,96],guard=f=>(...a)=>{if(live())try{f(...a)}catch{}};
 const api={
  get on(){return on},get tune(){return tune},
  unlock(){if(!on)return;try{ctx||build();if(ctx.state==='suspended'&&!document.hidden)ctx.resume().catch(()=>{})}catch{}},
  toggle(){on=!on;keep();if(on)api.unlock();else ctx?.suspend().catch(()=>{});return on},
  toggleTune(){tune=!tune;keep();api.unlock();if(ctx)to(music.gain,tune?.5:0,.15);return tune},
  sleep(hidden){if(ctx&&on)(hidden?ctx.suspend():ctx.resume()).catch(()=>{})},
  step:guard((ground,pace,side)=>{play(ground,.12+.3*pace,.86+.1*pace,side*.14);play('thud',.05+.17*pace,1.35)}),
  // Contacts are cued on the progress of the move.
  move:guard((name,p,ground)=>{
   const a=p.action,type=a.type,what=a.target?props[a.target.kind]??looks[a.target.look]??'stone':'stone',heavy=['air','flip','sideflip','twist','gainer','dropflip','leap','drop'].includes(type);
   play(ground,.34,.86);play('whoosh',heavy?.4:.2,heavy?.8:1.15);cues=[];
   const hands=()=>{for(const [i,u] of slaps(shown(a)).entries()){const s=i%2?.16:-.16;cues.push([u,()=>{play('slap',.42,1,s);play(what,.2,1.25,s);if(a.target?.kind==='rail')play('ring',.3,1,s)}])}};
   const foot=(u,g=.34,m=what)=>cues.push([u,()=>play(m,g,1)]);
   const over=()=>{hands();if(shown(a)==='step')foot(.28)};
   // Steps on a wall beside the run, or on the face of a tall one.
   if(a.steps)for(const [i,u] of a.steps.entries())cues.push([u,()=>{play('stone',.5,1.05,i%2?.12:-.12);play('thud',.34,1.3)}]);
   const face=()=>{hands();for(const u of a.figure==='dyno'?[.18,.57]:[.18,.35])foot(u,.42);if(a.figure==='dyno')cues.push([.38,()=>play('whoosh',.3,1.1)],[.49,()=>{play('slap',.5);play(what,.24,1.2)}]);foot(.84,.28)};
   if(a.figure&&type==='climb')face();else ({pop:()=>{foot(.18,.46);over()},kong:over,speed:over,lazy:over,dash:over,step:over,climb:()=>{hands();foot(.42,.24);foot(.52,.2);foot(.8,.28)},slide:()=>cues.push([.16,()=>play('scrape',.4)]),
     drop:()=>cues.push([.54,()=>{play('thud',.75);play('roll',.6)}]),gainer:()=>cues.push([.4,()=>play('whoosh',.3,1.25)]),dropflip:()=>cues.push([.4,()=>play('whoosh',.3,1.2)]),
     flip:()=>cues.push([.4,()=>play('whoosh',.28,1.3)]),sideflip:()=>cues.push([.4,()=>play('whoosh',.28,1.3)]),twist:()=>cues.push([.35,()=>play('whoosh',.32,1.35)])})[type]?.();
   cues.sort((x,y)=>x[0]-y[0]);
  }),
  land:guard((ground,force)=>{if(api.flew)tick=0;play(ground,.3+.4*force,.9);play(ground,.22+.25*force,1,.12);play('thud',.25+.8*force,1-.25*force);if(force>.55)play('out',.12+.25*force,.85,.05)}),
  trip:guard(()=>{play('scrape',.5,1.2);play('thud',.7);play('out',.4,.8)}),
  crash:guard(ground=>{play('thud',1,.8);play(ground,.6,.75);play('scrape',.6,.8);play('out',.6,.7);play('slap',.4,.8)}),
  wings:guard(()=>{if(ctx.currentTime<flown)return;flown=ctx.currentTime+1.4;play('wings',.3,1,Math.random()-.5,town)}),
  grade:guard((grade,n)=>{
   const good=grade==='parfait'||grade==='bien';
   if(good){const top=grade==='parfait',at=slot(),c=chord(at),i=Math.min(n,7),up=k=>c[k%4]+12*(1+Math.floor(k/4));bell(up(i),top?.13:.08,at,.2);if(top){bell(up(i+2),.1,at+beat/4,.3);stab(c.slice(1).map(m=>m+(hot?12:0)),at,.045)}play('thud',top?.4:.22,1.5)}
   else{bell(52,.13,0,.09,'square');bell(51,.1,.06,.12,'square')}
  }),
  surge:guard(()=>{play('whoosh',.6,.6);play('whoosh',.4,1.5);[57,64,69,76].forEach((m,i)=>bell(m,.11,i*.045,.35))}),
  // The tune opens up with the state, and falls behind a door for a second when it is lost.
  fire:guard(on=>{hot=on;tick=0;if(on){play('whoosh',.7,.55);const at=slot(),c=chord(at);stab([c[0]-12,...c,c[1]+12],at,.075);[0,1,2,3,4].forEach(k=>bell(c[k%4]+12*(1+(k>>2)),.1,at+k*beat/4,.4));play('cheer',.42,1,.15,town)}else{fell=1.1;[64,60,57,52].forEach((m,i)=>bell(m,.09,i*.07,.18))}}),
  // Where we are in the beat: 1 on it, 0 just before the next.
  get pulse(){return origin&&ctx.state==='running'?1-((ctx.currentTime-origin)/beat%1+1)%1:0},
  // Each turn climbs the chord; a great landing brings the drums back at once.
  turn:guard(n=>{const at=slot(),c=chord(at);play('whoosh',.45,1.1+.18*n);for(const k of [n-1,n,n+1])bell(c[k%4]+12*(1+(k>>2)),.13,at+(k-n+1)*beat/8,.25)}),
  cheer:guard(n=>play('cheer',.2+.09*n,1,.1,town)),
  beep:guard(last=>bell(last?81:69,.13,0,last?.4:.14)),
  pick:guard(()=>bell(76,.07,0,.12)),
  gate:guard(n=>{bell(n%2?76:79,.08,0,.16,'sine');bell(n%2?84:88,.09,.09,.3,'sine')}),
  finish:guard(won=>(won?[69,72,76,81,84,88]:[72,76,79]).forEach((m,i)=>bell(m,.12,i*.1,.55))),
  reset(){cues=[];breath=0;hot=false;fell=0},
  // Menus put the tune behind a door.
  hush(value){
   if(!ctx||quiet===value)return;quiet=value;to(town.gain,value?.25:1,.2);if(value)to(tone.frequency,420,.15);tick=0;
  },
  update(dt,p,{flow,hunt=0}){
   if(!live())return;
   to(hum.gain,.005*Math.sign(hunt)+.085*hunt*hunt,.12);
   const a=p.action,speed=clamp((a?a.entry:p.v)/7.6);
   if(!a&&cues.length)cues=[];while(a&&cues.length&&a.t/a.duration>=cues[0][0])cues.shift()[1]();
   // Breath follows effort, one phase in, one phase out.
   if(!a&&speed>.6&&(breath+=dt)>.62){breath=0;api.inhale=!api.inhale;play(api.inhale?'in':'out',.035+.05*(speed-.6)/.4)}
   if((call-=dt)<0){call=4+Math.random()*8;const pan=Math.random()*1.6-.8,base=100+Math.random()*7,n=2+Math.floor(Math.random()*3);
    for(let i=0;i<n;i++){const o=ctx.createOscillator(),g=ctx.createGain(),w=ctx.createStereoPanner(),at=ctx.currentTime+i*.13;w.pan.value=pan;o.frequency.setValueAtTime(hz(base),at);o.frequency.exponentialRampToValueAtTime(hz(base+4),at+.03);o.frequency.exponentialRampToValueAtTime(hz(base-5),at+.09);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(.022,at+.015);g.gain.linearRampToValueAtTime(0,at+.1);o.connect(g).connect(w).connect(town);o.start(at);o.stop(at+.12)}}
   if(hot&&!a&&(api.next=(api.next??5)-dt)<0){api.next=6+3*Math.random();play('cheer',.24,1,Math.random()-.5,town)}
   fell-=dt;if((tick-=dt)>0)return;tick=.1;
   const high=clamp(p.floor/11),feel=flow;
   if(!mix.pad)return;
   to(wind.gain,.01+.03*high+.09*speed**2.2*(a?1.35:1),.15);to(windTone.frequency,350+1500*speed**1.5+300*high,.15);to(cicada.gain,.2*(1-.75*high),.6);
   to(tone.frequency,fell>0?480:p.started?2200+13000*ramp(speed+feel*.5,.2,1):900,fell>0?.05:.35);
   const levels={pad:1.35-.3*feel,bass:p.started?.5+.25*ramp(speed,.2,.8):0,perc:2.6*ramp(speed,.25,.75),beat:.55*Math.max(ramp(feel,.08,.3),p.started?.55*ramp(speed,.3,.8):0),pluck:2.1*ramp(feel,.28,.5),lead:hot?2:1.9*ramp(feel,.6,.82),hype:hot?1.5:0};if(hot){levels.beat=.75;levels.pluck=2.1}if(fell>0)levels.beat=.1;
   const flying=a?.type==='air';if(flying){levels.beat=0;levels.perc*=.35;levels.bass*=.25;levels.hype*=.5}
   for(const n in levels)to(mix[n].gain,levels[n],flying?.05:api.flew?.015:.45);api.flew=flying;
  }
 };
 return api;
}
