/* NEON APEX — procedural audio engine (no external audio files required). */
(()=>{"use strict";
 let ctx=null,master=null,engine=null,music=null,musicTimer=0,musicStep=0,volume=.35,unlocked=false;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function ensure(){
  if(ctx)return ctx;
  const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;
  ctx=new C();master=ctx.createGain();master.gain.value=volume;master.connect(ctx.destination);return ctx;
 }
 async function unlock(){const c=ensure();if(!c)return false;try{if(c.state==="suspended")await c.resume();unlocked=c.state==="running";}catch{}return unlocked;}
 function tone(freq,duration,wave="sine",gain=.12,endFreq=null,delay=0){
  const c=ensure();if(!c||!unlocked)return;
  const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+delay;
  o.type=wave;o.frequency.setValueAtTime(Math.max(30,freq),t);
  if(endFreq)o.frequency.exponentialRampToValueAtTime(Math.max(30,endFreq),t+duration);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,gain),t+.018);
  g.gain.exponentialRampToValueAtTime(.0001,t+duration);
  o.connect(g);g.connect(master);o.start(t);o.stop(t+duration+.03);
 }
 function startEngine(){
  if(engine||!unlocked)return;const c=ensure();if(!c)return;
  const osc=c.createOscillator(),sub=c.createOscillator(),filter=c.createBiquadFilter(),gain=c.createGain();
  osc.type="sawtooth";sub.type="triangle";filter.type="lowpass";filter.frequency.value=720;gain.gain.value=.0001;
  osc.connect(filter);sub.connect(filter);filter.connect(gain);gain.connect(master);osc.start();sub.start();
  engine={osc,sub,filter,gain};
 }
 function updateEngine(speed=0,throttle=false,drift=false,boost=false){
  if(!unlocked)return;startEngine();if(!engine)return;const t=ctx.currentTime,s=Math.abs(speed);
  const base=48+s*2.35+(throttle?24:0)+(boost?38:0);
  engine.osc.frequency.setTargetAtTime(clamp(base,48,310),t,.08);
  engine.sub.frequency.setTargetAtTime(clamp(base*.5,28,155),t,.1);
  engine.filter.frequency.setTargetAtTime(clamp(420+s*16+(boost?1100:0),420,3200),t,.12);
  engine.gain.gain.setTargetAtTime(clamp(.018+s*.00055+(throttle?.025:0)+(boost?.035:0),.018,.12),t,.1);
 }
 function stopEngine(){if(!engine)return;try{engine.gain.gain.setTargetAtTime(.0001,ctx.currentTime,.12);engine.osc.stop(ctx.currentTime+.5);engine.sub.stop(ctx.currentTime+.5);}catch{}engine=null;}
 function sfx(name="item"){
  if(!unlocked)return;
  const sounds={
   boost:[[180,.12,"sawtooth",.1,640],[520,.2,"triangle",.09,120]],
   drift:[[820,.1,"triangle",.055,420],[430,.16,"sine",.04,180]],
   hit:[[115,.22,"sawtooth",.12,45],[78,.16,"triangle",.06,48]],
   item:[[420,.08,"square",.05,700],[760,.16,"sine",.06,520]],
   jump:[[220,.18,"triangle",.07,720]],
   countdown:[[690,.09,"square",.045,610]],
   go:[[420,.11,"sawtooth",.07,880],[880,.22,"triangle",.075,1320]],
   checkpoint:[[540,.08,"triangle",.045,780],[820,.11,"sine",.035,980]],
   trap:[[270,.12,"square",.06,170],[145,.19,"sawtooth",.045,85]],
   win:[[520,.18,"triangle",.07,780],[660,.2,"triangle",.07,990],[880,.34,"sine",.08,1180]],
   lose:[[240,.3,"sine",.07,120],[170,.36,"triangle",.06,85]],
   pickup:[[440,.1,"sine",.055,680],[700,.14,"sine",.06,980]]
  };
  (sounds[name]||sounds.item).forEach((a,i)=>tone(a[0],a[1],a[2],a[3],a[4],i*.075));
 }
 function startMusic(){
  if(music||!unlocked||volume<=0)return;const c=ensure(),t=c.currentTime;
  const nodes=[110,164.81,220].map((f,i)=>{const o=c.createOscillator(),g=c.createGain();o.type="sine";o.frequency.value=f;g.gain.value=i===0?.018:.009;o.connect(g);g.connect(master);o.start(t);return{o,g};});
  music=nodes;
  const notes=[220,261.63,293.66,349.23,392,349.23,293.66,261.63,196,220,293.66,349.23,392,349.23,293.66,220];musicStep=0;
  musicTimer=setInterval(()=>{if(!music||!unlocked)return;const n=notes[musicStep++%notes.length];tone(n,.48,"triangle",.022,n*1.012);if(musicStep%4===0)tone(92,.11,"sine",.025,58,.04);if(musicStep%4===2)tone(184,.07,"triangle",.012,125,.02);},620);
 }
 function stopMusic(){if(musicTimer){clearInterval(musicTimer);musicTimer=0;}if(!music)return;music.forEach(n=>{try{n.g.gain.setTargetAtTime(.0001,ctx.currentTime,.3);n.o.stop(ctx.currentTime+1);}catch{}});music=null;}
 function setVolume(v){volume=clamp(Number(v)||0,0,1);if(master)master.gain.setTargetAtTime(volume,ctx.currentTime,.08);if(!volume)stopMusic();}
 window.NAAudio={unlock,startEngine,updateEngine,stopEngine,startMusic,stopMusic,sfx,setVolume,get unlocked(){return unlocked;}};
 document.addEventListener("pointerdown",unlock,{once:false,passive:true});
 document.addEventListener("keydown",unlock,{once:false});
 window.addEventListener("blur",()=>{if(engine)updateEngine(0,false,false,false);});
})();