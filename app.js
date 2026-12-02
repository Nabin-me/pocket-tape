import {createGrooveAudio} from './audio.js';
const $=s=>document.querySelector(s), tracks=['KICK','SNARE','HATS','CHORD'], colors=['#ea784a','#deae62','#8fa68a','#899abd'];
const grooves=[
['lofi','Lofi Midnight',84,.38,.44,.68,['X.......x..x....','....X.......X...','X.x.X.x.X.xxX.x.','X......x..X.....']],
['phonk','Drift Phonk',145,.11,.24,.92,['X.....X.X..x..X.','....X.......X...','X.X.X.XXX.X.XXX.','X..x..X...X..x..']],
['synthwave','Synthwave',112,.06,.14,.83,['X...X...X...X...','....X.......X...','..X...X...X...X.','X...x...X...x...']],
['boom','Boom Bap',94,.55,.37,.77,['X..x....X.X.....','....X......xX...','X.x.X.x.X.x.X.xx','X.....x...X.....']]
];
const fxs=[['tape','Tape stop','Z'],['stutter','Stutter','X'],['sweep','Low-pass','C'],['drop','Vinyl drop','V']];
const keynotes='ASDF', fxkeys='ZXCV';
function starter(i){let [style,name,bpm,swing,vinyl,filter,pattern]=grooves[i];return {style,bpm,swing,vinyl,filter,steps:pattern.map(s=>Array.from(s,c=>c==='X'?1:c==='x'?.55:0))}}
let current=0,state=starter(0),playing=false,step=-1,edit=false,loader=0,noticeTimer=0;const pBtns=[],rows=[],numbers=[],voices=[],pads=[],knobs={};
const engine=createGrooveAudio({onStep:i=>{if(playing)drawStep(i)}});
function note(v){$('#notice').textContent=v;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#notice').textContent='SPACE / TRANSPORT',2800)}
function loadShare(){try{const h=new URLSearchParams(location.hash.slice(1)),str=h.get('p');if(!str||str.length>1500)return;let a=JSON.parse(atob(str.replace(/-/g,'+').replace(/_/g,'/')));if(a.v!==1||!Number.isInteger(a.i)||!grooves[a.i]||!Array.isArray(a.t)||a.t.length!==4||a.t.some(x=>typeof x!=='string'||!(/^[012]{16}$/).test(x))||![a.b,a.s,a.n,a.f].every(Number.isFinite)||a.b<45||a.b>220||[a.s,a.n,a.f].some(x=>x<0||x>1))return;current=a.i;state={...starter(current),bpm:Math.round(a.b),swing:a.s,vinyl:a.n,filter:a.f,steps:a.t.map(x=>[...x].map(c=>[0,.55,1][+c]))};edit=true}catch{}}
loadShare();
function refresh(){engine.update(state);pBtns.forEach((b,i)=>{b.classList.toggle('sel',i===current);b.setAttribute('aria-pressed',String(i===current))});$('#song').textContent=grooves[current][1]+(edit?' *':'');$('#bpm').value=state.bpm;rows.forEach((r,j)=>r.forEach((b,i)=>{let on=!!state.steps[j][i];b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))}));for(const [k,{d,input,o}] of Object.entries(knobs)){input.value=Math.round(state[k]*100);o.value=input.value+'%';d.style.transform='rotate('+(-135+270*state[k])+'deg)'}}
function transport(){ $('#playText').textContent=playing?'STOP':'PLAY';$('#playIcon').textContent=playing?'■':'▶';$('#play').setAttribute('aria-label',playing?'Stop playback':'Play pattern');$('#play').setAttribute('aria-pressed',String(playing));$('#status').textContent=playing?'RUNNING':'READY';$('#monitor').textContent=playing?'● LIVE OUT':'● STANDBY';}
function drawStep(n){if(step>=0){numbers[step]?.classList.remove('now');rows.forEach(r=>r[step]?.classList.remove('current'))}step=n;if(n>=0){numbers[n]?.classList.add('now');rows.forEach(r=>r[n]?.classList.add('current'))}$('#counter').textContent=String(Math.max(0,n)+1).padStart(2,'0')+' / 16'}
function stop(){releaseAll();loader++;playing=false;engine.stop();drawStep(-1);transport()}
async function start(){const own=++loader;playing=true;transport();try{await engine.start(state)}catch{if(own===loader){stop();note('AUDIO UNAVAILABLE')}}}
function select(i){if(playing)stop();current=i;state=starter(i);edit=false;refresh();start()}
function toggle(){if(playing)stop();else start()}
$('#play').onclick=toggle;
grooves.forEach((g,i)=>{const b=document.createElement('button');b.className='preset';b.textContent=g[1];b.title='Play '+g[1];b.onclick=()=>select(i);pBtns.push(b);$('#presets').append(b)});
for(const [key,name] of [['swing','SWING'],['vinyl','VINYL'],['filter','FILTER']]){
 let l=document.createElement('label');l.className='knob-wrap';l.innerHTML='<span class="dial"></span><span class="knob-label">'+name+' <output></output></span><input type="range" min="0" max="100" aria-label="'+name+'">';$('#knobs').append(l);
 let d=l.querySelector('.dial'),input=l.querySelector('input'),o=l.querySelector('output');knobs[key]={d,input,o};let origin=null;
 function val(v){state[key]=Math.max(0,Math.min(100,Math.round(v)))/100;edit=true;refresh()}
 input.oninput=()=>val(+input.value);input.onpointerdown=e=>{e.preventDefault();input.focus({preventScroll:true});input.setPointerCapture(e.pointerId);origin={x:e.clientX,y:e.clientY,v:state[key]*100}};
 input.onpointermove=e=>{if(origin)val(origin.v+(e.clientX-origin.x+origin.y-e.clientY)*.8)};input.onpointerup=input.onpointercancel=()=>origin=null;
}
$('#bpm').onchange=e=>{let v=+e.target.value;if(Number.isFinite(v)&&e.target.value)state.bpm=Math.min(220,Math.max(45,Math.round(v)));edit=true;refresh()};
const sq=$('#seq');
function bank(n){sq.classList.toggle('second',n===1);$('#halfA').setAttribute('aria-pressed',String(n===0));$('#halfB').setAttribute('aria-pressed',String(n===1))}
$('#halfA').onclick=()=>bank(0);$('#halfB').onclick=()=>bank(1);let ticks=document.createElement('div');ticks.className='seqrow';ticks.innerHTML='<span></span>';for(let i=0;i<16;i++){let x=document.createElement('span');x.className='stepnum';x.textContent=i+1;ticks.append(x);numbers.push(x)}sq.append(ticks);
let voiceTimers=[];
function jam(i){engine.hit(i);let b=voices[i];clearTimeout(voiceTimers[i]);b.classList.add('hit');voiceTimers[i]=setTimeout(()=>b.classList.remove('hit'),100)}
function keyboardButton(b,fn){b.addEventListener('click',e=>{if(e.detail===0)fn()})}
tracks.forEach((name,j)=>{let r=document.createElement('div');r.className='seqrow';r.style.setProperty('--voice',colors[j]);let v=document.createElement('button');v.className='voice';v.textContent=name;v.setAttribute('aria-label','Jam '+name+' ('+keynotes[j]+')');v.title='Jam '+name+' / '+keynotes[j];v.onpointerdown=e=>{if(e.button===0){e.preventDefault();jam(j)}};keyboardButton(v,()=>jam(j));voices.push(v);r.append(v);rows[j]=[];for(let i=0;i<16;i++){let b=document.createElement('button');b.className='cell';b.setAttribute('aria-label',name+' step '+(i+1));b.onclick=()=>{state.steps[j][i]=state.steps[j][i]?0:1;edit=true;refresh()};r.append(b);rows[j].push(b)}sq.append(r)});
const held=new Map();
function fx(i,source,on){let set=held.get(i)||new Set();let was=set.size>0;if(on)set.add(source);else set.delete(source);held.set(i,set);if(was===(set.size>0))return;engine.fx(fxs[i][0],!!set.size);pads[i].classList.toggle('held',!!set.size);pads[i].setAttribute('aria-pressed',String(!!set.size))}
fxs.forEach(([id,name,k],i)=>{let b=document.createElement('button');b.className='fx';b.setAttribute('aria-label','Hold '+name+' ('+k+')');b.setAttribute('aria-pressed','false');b.innerHTML='<b>'+name+'</b><span class="key">'+k+'</span>';b.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();b.setPointerCapture(e.pointerId);fx(i,e.pointerId,true)};b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>fx(i,e.pointerId,false);b.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();fx(i,'access',true)}};b.onkeyup=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();fx(i,'access',false)}};b.onblur=()=>fx(i,'access',false);pads.push(b);$('#fx').append(b)});
document.addEventListener('keydown',e=>{if(e.target instanceof HTMLInputElement||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;let k=e.key.toUpperCase();if(k===' ' && !(e.target instanceof HTMLButtonElement)){e.preventDefault();toggle()}else if(k.length===1&&keynotes.includes(k)){e.preventDefault();jam(keynotes.indexOf(k))}else if(k.length===1&&fxkeys.includes(k)){e.preventDefault();fx(fxkeys.indexOf(k),'kbd',true)}});
window.addEventListener('keyup',e=>{let k=e.key.toUpperCase();if(k.length===1&&fxkeys.includes(k))fx(fxkeys.indexOf(k),'kbd',false)});
function releaseAll(){for(let [i,s] of held)for(let src of [...s])fx(i,src,false)}
window.addEventListener('blur',releaseAll);document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseAll()});
$('#wav').onclick=async()=>{let b=$('#wav');if(b.disabled)return;b.disabled=true;note('RENDERING LOOP…');try{let snap=structuredClone(state),blob=await engine.exportWav(snap);if(!(blob instanceof Blob)||blob.size<48)throw Error('no audio');let a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download='spool-'+snap.style+'-'+snap.bpm+'bpm.wav';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),15000);note('WAV LOOP EXPORTED')}catch{note('WAV EXPORT FAILED')}finally{b.disabled=false}};
$('#share').onclick=async()=>{let j={v:1,i:current,b:state.bpm,s:state.swing,n:state.vinyl,f:state.filter,t:state.steps.map(r=>r.map(x=>x===0?'0':x<.9?'1':'2').join(''))};let url=new URL(location.href);url.hash='p='+btoa(JSON.stringify(j)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');try{history.replaceState(null,'',url)}catch{}try{await navigator.clipboard.writeText(url.href);note('PATTERN LINK COPIED')}catch{let input=document.createElement('textarea');input.value=url.href;document.body.append(input);input.select();let ok=false;try{ok=document.execCommand('copy')}catch{}input.remove();note(ok?'PATTERN LINK COPIED':'COPY THE ADDRESS BAR')}};
const scope=$('#scope'),ctx=scope.getContext('2d'),data=new Uint8Array(256);
function paint(){let w=Math.max(1,Math.round(scope.clientWidth)),h=Math.max(1,Math.round(scope.clientHeight));if(scope.width!==w||scope.height!==h){scope.width=w;scope.height=h}ctx.clearRect(0,0,w,h);ctx.lineWidth=1;ctx.strokeStyle='#6f8262';ctx.beginPath();for(let i=0;i<=16;i++){let x=Math.round(i*w/16)+.5;ctx.moveTo(x,h*.44);ctx.lineTo(x,h*.56)}ctx.stroke();data.fill(128);engine.scope(data);ctx.strokeStyle='#253e2b';ctx.lineWidth=1.6;ctx.beginPath();for(let i=0;i<data.length;i++){let x=i*w/(data.length-1),y=h/2+(data[i]-128)*h/150;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke();requestAnimationFrame(paint)}
refresh();transport();requestAnimationFrame(paint);
