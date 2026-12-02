// Pocket deck DSP. All voices are synthesized; transport is clocked by AudioContext, not animation frames.
const clip=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v)), hz=n=>440*2**((n-69)/12);
const styles=['lofi','phonk','synthwave','boom'];
function settings(p={}) {return {steps:Array.from({length:4},(_,i)=>Array.from({length:16},(_,j)=>clip(Number(p.steps?.[i]?.[j])||0))),bpm:clip(Number(p.bpm)||90,40,240),swing:clip(Number(p.swing)||0),vinyl:clip(Number(p.vinyl)||0),filter:clip(Number.isFinite(+p.filter)?+p.filter:1),style:styles.includes(p.style)?p.style:'lofi'};}
function rng(seed){let x=seed|0||769;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};}
function gain(c,to,val=1){const n=c.createGain();n.gain.value=val;n.connect(to);return n;}
function filt(c,to,type,f,q=.7){const n=c.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;n.connect(to);return n;}
function set(p,v,t,lag=.012){p.cancelScheduledValues(t);p.setTargetAtTime(v,t,lag);}
function buf(c,seconds,seed,color){const n=Math.max(1,Math.ceil(c.sampleRate*seconds)),b=c.createBuffer(1,n,c.sampleRate),a=b.getChannelData(0),rand=rng(seed);let tail=0;
 for(let i=0;i<n;i++){const x=rand()*2-1;if(color==='vinyl'){tail*=.94;if(rand()<.00052)tail+=(rand()-.5)*2.5;a[i]=x*.045+tail;}else a[i]=x;}return b;}
function env(c,to,t,peak,attack,decay,release=.001){let n=gain(c,to,0);n.gain.setValueAtTime(.00001,t);n.gain.exponentialRampToValueAtTime(Math.max(.00002,peak),t+attack);n.gain.exponentialRampToValueAtTime(release,t+attack+decay);n.gain.linearRampToValueAtTime(0,t+attack+decay+.012);return n;}
function osc(c,to,type,t,end,freq,det=0){let o=c.createOscillator();o.type=type;o.frequency.value=freq;o.detune.value=det;o.connect(to);o.start(t);o.stop(end);o.onended=()=>o.disconnect();return o;}
function noise(g,to,t,d,offset=0,rate=1){const s=g.c.createBufferSource();s.buffer=g.white;s.loop=true;s.playbackRate.value=rate;s.connect(to);s.start(t,offset%g.white.duration);s.stop(t+d);s.onended=()=>s.disconnect();return s;}
function make(c,p){const master=c.createGain();master.gain.value=.84;
 const limiter=c.createDynamicsCompressor();limiter.threshold.value=-12;limiter.knee.value=12;limiter.ratio.value=4;limiter.attack.value=.002;limiter.release.value=.09;
 const analyser=c.createAnalyser();analyser.fftSize=1024;analyser.smoothingTimeConstant=.48;master.connect(limiter);limiter.connect(analyser);analyser.connect(c.destination);
 const out=gain(c,master),low=filt(c,out,'lowpass',18000,.70),tapeLp=filt(c,low,'lowpass',18000,.68),dry=gain(c,tapeLp);
 const input=c.createGain();input.connect(dry);
 const delayIn=gain(c,c.createGain());delayIn.disconnect();input.connect(delayIn);const delay=c.createDelay(2);delayIn.connect(delay);const fb=gain(c,delay,0);delay.connect(fb);const echo=gain(c,tapeLp,0);delay.connect(echo);
 const td=c.createDelay(3);input.connect(td);const tw=gain(c,tapeLp,0);td.connect(tw);
 const white=buf(c,1,375829,'white'),vsrc=c.createBufferSource();vsrc.buffer=buf(c,2.013,45235,'vinyl');vsrc.loop=true;const vg=gain(c,input,0);vsrc.connect(vg);vsrc.start();
 const g={c,master,input,dry,delayIn,delay,fb,echo,td,tw,tapeLp,low,analyser,white,vg,vsrc,fx:new Set()};
 delay.delayTime.value=60/p.bpm/4;apply(g,p,true);return g;}
function apply(g,p,initial=false){const t=g.c.currentTime;const cutoff=180*100**p.filter*(g.fx.has('sweep')?.072:1);
 if(initial){g.low.frequency.value=clip(cutoff,100,18500);g.vg.gain.value=.115*p.vinyl**1.8;}else{set(g.low.frequency,clip(cutoff,100,18500),t,.028);set(g.vg.gain,.115*p.vinyl**1.8,t);}if(!g.fx.has('stutter'))set(g.delay.delayTime,60/p.bpm/4,t,.03);}
const chords={lofi:[[53,57,60,64],[50,53,57,60],[55,58,62,65],[52,55,59,62]],phonk:[[72,79],[70,77],[67,74],[63,70]],synthwave:[[45,52,57,60],[41,48,52,57],[48,55,60,64],[43,50,55,59]],boom:[[51,55,58,62],[53,56,60,63],[48,51,55,58],[50,53,57,60]]};
function voice(g,track,t,vel,step,p){const c=g.c,to=g.input,ph=p.style==='phonk',wave=p.style==='synthwave',boom=p.style==='boom',dust=p.style==='lofi';if(!(vel>0))return;
 if(track===0){const len=ph?.45:wave?.34:boom?.30:.37,base=ph?40:wave?48:boom?51:44;
 let n=env(c,to,t,.92*vel,.003,len),o=osc(c,n,'sine',t,t+len+.04,base);o.frequency.setValueAtTime(base*3.8,t);o.frequency.exponentialRampToValueAtTime(base*1.22,t+.035);o.frequency.exponentialRampToValueAtTime(base,t+.14);
 let click=filt(c,env(c,to,t,.14*vel,.001,.025),'highpass',1750);noise(g,click,t,.035,step*.067);}
 if(track===1){const n=env(c,to,t,.51*vel,.002,ph?.12:boom?.21:.17),bp=filt(c,n,'highpass',ph?1100:770);const top=filt(c,bp,'lowpass',dust?5200:9600);noise(g,top,t,.29,step*.078);const body=env(c,to,t,.31*vel,.002,.11);const o=osc(c,body,'triangle',t,t+.15,177);o.frequency.exponentialRampToValueAtTime(111,t+.1);
 if(wave){const snap=env(c,to,t+.016,.19*vel,.001,.085),b=filt(c,snap,'bandpass',2290,.85);noise(g,b,t+.016,.11,.51);}}
 if(track===2){const open=step===14||step===6;const pan=c.createStereoPanner();pan.pan.value=step%4===0?-.27:.28;pan.connect(to);const len=(open?.12:.054)*(boom?1.15:1),n=env(c,pan,t,(open?.21:.19)*vel,.001,len),b=filt(c,n,'highpass',ph?7400:5500);noise(g,b,t,len+.022,step*.052);const m=env(c,pan,t,.022*vel,.001,.032);osc(c,m,'square',t,t+.05,ph?4580:3940);}
 if(track===3){const notes=chords[p.style][(step>>2)%4],spb=60/p.bpm,dur=ph?.18:(wave?.94:dust?.68:.43)*spb;
 notes.forEach((note,i)=>{const pan=c.createStereoPanner();pan.pan.value=(i-(notes.length-1)/2)*.21;pan.connect(to);const at=t+i*.0028,n=env(c,pan,at,(ph?.18:wave?.112:.115)*vel,ph?.002:wave?.017:.008,dur,.00015),f=filt(c,n,'lowpass',ph?5300:wave?2600:dust?2000:1600,.64);f.frequency.exponentialRampToValueAtTime(ph?1150:650,at+dur);const o=osc(c,f,ph?'triangle':wave?'sawtooth':'triangle',at,at+dur+.06,hz(note),(i-1)*2.3);
 if(ph){const mod=osc(c,gain(c,o.frequency,0),'sine',at,at+dur+.08,hz(note)*1.49);mod.disconnect();const depth=env(c,o.frequency,at,160*vel,.002,.125);mod.connect(depth);}
 });}
}
function applyFX(g,p,id,down){if(!['tape','stutter','sweep','drop'].includes(id)||down===g.fx.has(id))return;down?g.fx.add(id):g.fx.delete(id);let c=g.c,t=c.currentTime;
 if(id==='tape'){const a=g.td.delayTime;a.cancelScheduledValues(t);if(down){a.setValueAtTime(.001,t);a.exponentialRampToValueAtTime(.014,t+.07);a.linearRampToValueAtTime(.09,t+.21);a.linearRampToValueAtTime(.68,t+.81);g.tw.gain.cancelScheduledValues(t);g.tw.gain.setValueAtTime(0,t);g.tw.gain.linearRampToValueAtTime(1,t+.014);g.tw.gain.exponentialRampToValueAtTime(.001,t+.84);}else set(g.tw.gain,0,t,.008);}
 if(id==='stutter'){set(g.delayIn.gain,down?0:1,t,.003);set(g.fb.gain,down?.99:0,t,.002);set(g.echo.gain,down?1:0,t,.004);}
 if(id==='sweep'){const target=180*100**p.filter;g.low.frequency.cancelScheduledValues(t);g.low.frequency.setTargetAtTime(clip(down?target*.072:target,100,18500),t,down?.14:.055);}
 if(id==='drop'){if(down){const e=env(c,g.master,t,.29,.002,.19),b=filt(c,e,'bandpass',3400,.56);b.frequency.exponentialRampToValueAtTime(280,t+.16);noise(g,b,t,.22);const m=env(c,g.master,t,.28,.001,.17);const o=osc(c,m,'sine',t,t+.22,115);o.frequency.exponentialRampToValueAtTime(42,t+.13);}
 set(g.tapeLp.frequency,down?1450:18000,t,down?.014:.045);}
 set(g.dry.gain,(g.fx.has('tape')||g.fx.has('stutter'))?0:1,t,.004);}
const interval=(p,i)=>60/p.bpm/4*(1+((i&1)?-1:1)*p.swing*.49);
function scheduleNotes(g,p,i,t){for(let tr=0;tr<4;tr++)if(p.steps[tr][i])voice(g,tr,t,p.steps[tr][i]*(tr===2&&i%2?.77:1),i,p);}
function wav(buf,start,frames){const a=new ArrayBuffer(44+frames*4),v=new DataView(a);const str=(i,s)=>[...s].forEach((ch,j)=>v.setUint8(i+j,ch.charCodeAt(0)));str(0,'RIFF');v.setUint32(4,36+4*frames,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,buf.sampleRate,true);v.setUint32(28,buf.sampleRate*4,true);v.setUint16(32,4,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,frames*4,true);let pos=44;const l=buf.getChannelData(0),r=buf.getChannelData(1);for(let i=0;i<frames;i++){for(const x of [l[start+i],r[start+i]]){v.setInt16(pos,Math.round(clip(x,-1,1)*(x<0?32768:32767)),true);pos+=2;}}return new Blob([a],{type:'audio/wav'});}
export function createGrooveAudio({onStep=()=>{}}={}){
 let p=settings(),c,g,timer=null,playing=false,step=0,next=0,last=0,serial=0;const callbacks=new Set();
 function open(){if(!c){c=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});g=make(c,p);}if(c.state!=='running')c.resume().catch(()=>{});}
 function tick(){if(!playing||c.state!=='running')return;if(next<c.currentTime-.07)next=c.currentTime+.012;
 while(next<c.currentTime+.083){const i=step,t=next;scheduleNotes(g,p,i,t);const id=setTimeout(()=>{callbacks.delete(id);if(playing){last=i;onStep(i);}},Math.max(0,(t-c.currentTime)*1000));callbacks.add(id);next+=interval(p,i);step=(step+1)&15;}}
 function stop(){serial++;playing=false;clearInterval(timer);timer=null;callbacks.forEach(clearTimeout);callbacks.clear();step=0;if(g){for(const f of Array.from(g.fx))applyFX(g,p,f,false); // Detach the old graph: scheduled hits cannot leak into a rapid restart.
 const old=g,now=c.currentTime;set(old.master.gain,0,now,.006);setTimeout(()=>{old.analyser.disconnect();old.vg.disconnect();old.vsrc?.stop();},60);g=make(c,p);}}
 return {start(pattern){if(pattern)p=settings(pattern);open();apply(g,p);if(playing)return;playing=true;let token=++serial;step=0;next=c.currentTime+.018;tick();timer=setInterval(tick,19);return c.resume().then(()=>{if(token===serial)tick();});},stop,update(pattern){p=settings(pattern);if(g)apply(g,p);},hit(track){open();if(Number.isInteger(track)&&track>=0&&track<4)voice(g,track,c.currentTime+.004,.95,last,p);},fx(name,held){if(!g&&!held)return;open();applyFX(g,p,name,!!held);},scope(arr){if(g)g.analyser.getByteTimeDomainData(arr);else arr.fill(128);return arr;},async exportWav(pattern=p){let s=settings(pattern),rate=44100,bar=60/s.bpm*4,frames=Math.round(bar*rate);const oc=new OfflineAudioContext(2,frames*3+256,rate),og=make(oc,s);let at=0;for(let j=0;j<48;j++){scheduleNotes(og,s,j&15,at);at+=interval(s,j&15);}const rendered=await oc.startRendering();return wav(rendered,frames,frames);}};
}
