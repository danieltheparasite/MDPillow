const SVC='7a1e0001-5b3c-4f2a-9c1d-0a2b3c4d5e6f',CMD='7a1e0002-5b3c-4f2a-9c1d-0a2b3c4d5e6f',STA='7a1e0003-5b3c-4f2a-9c1d-0a2b3c4d5e6f';
const KEY='puff';let S={time:'06:30',on:0,max:80,ramp:1,pat:0,mode:-1,thr:25,xp:0,streak:0,last:'',done:{},onb:0};
try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)))}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const $=s=>document.querySelector(s),day=(o=0)=>new Date(Date.now()-o*864e5).toDateString();
let tab='home',step=0,cmd=null,demo=null,live={z:-1,l:[0,0,0],st:0},snoozed=false,dst=0;
const connected=()=>cmd||demo;

// ---------- link to pillow ----------
let queue=Promise.resolve();
function send(s){
  if(demo)return fake(s);
  if(cmd)queue=queue.then(()=>cmd.writeValue(new TextEncoder().encode(s))).catch(()=>toast('Send failed, try again'));
}
const secs=()=>{const d=new Date();return d.getHours()*3600+d.getMinutes()*60+d.getSeconds()};
function sync(){const[h,m]=S.time.split(':');send('N,'+secs());send(`C,${S.max},${S.ramp},${S.pat},${S.mode},${S.thr}`);send(`A,${h*60+ +m},${S.on}`)}
async function connect(){
  if(!navigator.bluetooth)return toast('Open in Chrome on Android (iPhone: Bluefy browser)');
  try{
    const dev=await navigator.bluetooth.requestDevice({filters:[{services:[SVC]}]});
    const svc=await(await dev.gatt.connect()).getPrimaryService(SVC);
    const sta=await svc.getCharacteristic(STA);
    sta.addEventListener('characteristicvaluechanged',e=>onStatus(new TextDecoder().decode(e.target.value)));
    await sta.startNotifications();
    cmd=await svc.getCharacteristic(CMD);
    dev.addEventListener('gattserverdisconnected',()=>{cmd=null;live.st=0;render()});
    clearInterval(demo);demo=null;sync();done('pair');render();
  }catch(e){toast('Could not connect. Is the pillow powered?')}
}
function startDemo(){let t=0;demo=setInterval(()=>{const z=Math.floor(t++/30)%3;onStatus(`S,${z},${[0,1,2].map(i=>i==z?62:9).join(',')},${dst}`)},200);done('pair');render()}
function fake(s){if(s==='X')dst=0;if(s==='Z')dst=2;if(s[0]==='M')toast('Demo: motor '+(+s[2]+1)+' buzzes')}
function onStatus(msg){
  const a=msg.split(',').slice(1).map(Number),was=live.st;
  live={z:a[0],l:a.slice(1,4),st:a[4]};
  if(live.st==2)snoozed=true;
  if(was&&!live.st){reward(snoozed?5:20);snoozed=false}
  if(was!=live.st)render();else paint();
}

const quests=['Put the phone away 30 minutes before bed','No caffeine after 2 pm','Dim the room lights','Do one breathing round'];
const lessons=[['🌙','How long is a typical sleep cycle?',['20 minutes','90 minutes','4 hours'],1],['⏰','What is sleep inertia?',['Grogginess after waking','Trouble falling asleep','Talking in sleep'],0],['☕','Why skip late caffeine?',['It cools you down','It stays active for hours','It causes snoring'],1],['📱','What helps before bed?',['Bright screens','Dim light','Hard exercise'],1],['📅','What keeps your body clock steady?',['Same wake time daily','Long weekend lie-ins','Late naps'],0]];
//UI
S.q||={};S.les||=[];S.nights||=[];S.fz??=1;S.goal||=2;
const win=(t,b)=>`<section class="win"><h2>${t}</h2><div class="body">${b}</div></section>`;
const btn=(t,fn,c='')=>`<button class="${c}" onclick="${fn}">${t}</button>`;
const opts=(k,l)=>`<div class="row">${l.map(([v,t])=>btn(t,`set('${k}',${v})`,S[k]==v?'sel':'')).join('')}</div>`;
const range=(k,t,a,b)=>`<label>${t}: <b>${S[k]}</b><input type="range" min="${a}" max="${b}" value="${S[k]}" onchange="set('${k}',+this.value)"></label>`;
function set(k,v){S[k]=v;save();sync();render()}
let tt;function toast(t){navigator.vibrate?.(12);$('#toast').textContent=t;clearTimeout(tt);tt=setTimeout(()=>$('#toast').textContent='',2500)}
function done(k){if(!S.done[k]){S.done[k]=1;S.xp+=10;save();toast('Step complete. +10 XP');render()}}
function go(t){tab=t;const m=$('#m');m.classList.add('in');render();setTimeout(()=>m.classList.remove('in'),600)}
function calibrate(){const p=Math.max(...live.l);if(p<10)return toast('No head detected. Rest on the pillow, then tap again.');done('fit');set('thr',Math.max(5,Math.min(80,Math.round(p*.6))))}
let ac,src,sound='',vol=.3,gain,off;
function quiet(){src&&src.stop();src=null;sound='';clearTimeout(off)}
function play(n){
  const was=sound;quiet();if(was===n)return render();
  ac||=new AudioContext();ac.resume();
  const b=ac.createBuffer(1,ac.sampleRate*8,ac.sampleRate),d=b.getChannelData(0);let l=0,p=0;
  for(let i=0;i<d.length;i++){const w=Math.random()*2-1;l=(l+.02*w)/1.02;p=.95*p+.05*w;
    d[i]=n=='White'?w*.4:n=='Pink'?p*3+w*.05:n=='Brown'?l*3:l*3*(.6+.4*Math.sin(i/ac.sampleRate*Math.PI/4))}
  src=ac.createBufferSource();src.buffer=b;src.loop=true;gain=ac.createGain();gain.gain.value=vol;src.connect(gain).connect(ac.destination);src.start();
  sound=n;off=setTimeout(()=>{quiet();render()},18e5);render()
}
let br,bt='In 4, hold 7, out 8';
function breathe(){clearInterval(br);let t=0;br=setInterval(()=>{const s=t++%19;bt=t>76?'Done. Sleep well.':s<4?'Breathe in '+(4-s):s<11?'Hold '+(11-s):'Breathe out '+(19-s);if(t>76)clearInterval(br);const e=$('#bt');if(e)e.textContent=bt},1000)}
const views={
alarm(){
  const[h,m]=S.time.split(':'),at=c=>new Date(2000,0,2,h,m-c*90-15).toTimeString().slice(0,5);
  return win('Wake me at',`<input type="time" aria-label="Wake time" value="${S.time}" onchange="set('time',this.value)">`+opts('on',[[1,'Alarm on'],[0,'Off']])+`<p>Sleep at ${at(6)} or ${at(5)} for full cycles.</p>`)+
  win('Pillow',connected()?`<div class="row zones">${['Left','Centre','Right'].map(n=>`<div><i></i><span>${n}</span></div>`).join('')}</div><div class="row">${[0,1,2].map(i=>btn('Buzz '+(i+1),`send('M,${i}');done('test')`)).join('')}</div>`+btn('Fit to my head','calibrate()','wide')+(demo?btn('Demo: ring alarm',"dst=1;go('home')",'wide'):''):btn('Connect pillow','connect()','go wide')+btn('Try the demo','startDemo()','wide'))+
  win('Vibration',range('max','Strength %',30,100)+range('ramp','Seconds per step up',1,10)+'<p>Pattern</p>'+opts('pat',[[0,'Steady'],[1,'Pulse'],[2,'Wave']])+'<p>Where (Wave uses all)</p>'+opts('mode',[[-1,'Follow me'],[0,'L'],[1,'C'],[2,'R'],[3,'All']])+range('thr','Head detection %',5,80))
},
sounds:()=>win('Sound masking',`<div class="row">${['Pink','White','Brown','Ocean'].map(n=>btn(n,`play('${n}')`,sound==n?'sel':'')).join('')}</div><input type="range" aria-label="Volume" max="1" step=".05" value="${vol}" oninput="vol=+this.value;if(gain)gain.gain.value=vol"><p>Plays from your phone and stops after 30 minutes.</p>`)+win('4-7-8 breathing',`<p class="px" id="bt">${bt}</p>`+btn('Start','breathe()','wide')),

};
function paint(){document.querySelectorAll('.zones div').forEach((d,i)=>{d.className=live.z==i?'on':'';d.firstChild.style.height=Math.min(100,live.l[i])+'%'})}
S.hide||={};S.hrs||=8;
S.nights=S.nights.map(n=>n.e?n:{e:Date.parse(n.d)+252e5,s:Date.parse(n.d)+252e5-n.h*36e5});
let sel=0;
const clock=t=>new Date(t).toTimeString().slice(0,5),dur=h=>`${Math.floor(Math.round(h*60)/60)}h ${Math.round(h*60)%60}m`;
// An earned item returns after 24 h, or once a main sleep (3 h+) ends after it
const hidden=k=>{const t=S.hide[k];return!!t&&Date.now()-t<864e5&&!S.nights.some(n=>n.e>t&&n.e-n.s>=108e5)};
function streakUp(){
  if(S.last===day())return;
  const saved=S.last===day(2)&&S.fz>0;if(saved)S.fz--;
  S.streak=S.last===day(1)||saved?S.streak+1:1;S.last=day();
  if(S.streak%7==0)S.fz=Math.min(2,S.fz+1);
}
function endSleep(){
  const h=S.night?(Date.now()-S.night)/36e5:0;
  if(h<1/6)return 0;
  if(h<=16)S.nights=[...S.nights,{s:S.night,e:Date.now()}].slice(-60);
  S.night=0;return h<=16?h:-1;
}
function reward(n){endSleep();streakUp();S.xp+=n;save();toast(`+${n} XP`);render()}
function bed(){
  S.night=Date.now();if(connected()){S.on=1;sync()}
  if(!hidden('bed')){S.hide.bed=Date.now();S.xp+=10;streakUp();toast('+10 XP. Sleep well.')}
  save();render()
}
function wake(){
  const h=endSleep();
  if(h>=3){S.xp+=20;streakUp();toast(`${dur(h)} logged. +20 XP`)}
  else{if(!h)S.night=0;toast(h<0?'Over 16 h. Add that night by hand on the Sleep tab.':h?dur(h)+' nap logged':'Sleep cancelled')}
  save();render()
}
function earn(el,k,xp){el.classList.add('bye');setTimeout(()=>{if(hidden(k))return;S.hide[k]=Date.now();S.xp+=xp;save();toast(`+${xp} XP`);render()},220)}
function answer(el,l,i){if(i!=lessons[l][3])return toast('Not quite. Try another answer.');if(!S.les.includes(l))S.les.push(l);earn(el.parentNode,'lesson',10)}
function saveNight(){
  const at=v=>{const d=new Date(day(sel));d.setHours(...v.split(':'));return+d};
  let s=at($('#from').value),e=at($('#to').value);if(s>=e)s-=864e5;
  if(e>Date.now()||e-s>576e5)return toast('Check those times');
  S.nights=[...S.nights.filter(n=>new Date(n.e).toDateString()!==day(sel)),{s,e}].sort((a,b)=>a.e-b.e);
  save();toast('Night saved');render()
}
const steps=[['pair','Connect your pillow'],['test','Test a motor'],['fit','Fit to your head']];
const task=(t,xp,fn)=>`<button class="task" onclick="${fn}"><b>${xp}</b><span>${t}</span></button>`;
const moon=(()=>{let p='';for(let y=0;y<12;y++)for(let x=0;x<12;x++){const a=(x-5.5)**2+(y-6)**2<=30,b=(x-8)**2+(y-5)**2<=20;if(a&&!b)p+=`M${x} ${y}h1v1h-1z`}
return`<svg class="moon" viewBox="0 0 16 12" shape-rendering="crispEdges" aria-hidden="true"><path d="${p}M13 1h1v1h-1zM11 8h1v1h-1zM14 5h1v1h-1z"/></svg>`})();
views.home=()=>{
  if(live.st)return win(live.st==1?'Good morning':'Snoozing',btn('I’m up',"send('X')",'go wide')+(live.st==1?btn('Snooze 5 minutes',"send('Z')",'wide'):''));
  const todo=steps.filter(s=>!S.done[s[0]]),q=quests.map((t,i)=>[t,i]).filter(([,i])=>!hidden('q'+i)),got=quests.length-q.length;
  const l=lessons.findIndex((x,i)=>!S.les.includes(i)),n=l<0?new Date().getDate()%lessons.length:l;
  return`<div class="hero">${moon}<h1>${S.night?'Sleeping':S.on?S.time:'No alarm'}</h1><p>${S.night?'Since '+clock(S.night):S.on?'Your next wake-up':'Set one on the Alarm tab'}</p>${S.night?btn('I’m awake','wake()','go wide'):btn('Going to bed'+(hidden('bed')?'':' <em>+10 XP</em>'),'bed()','go wide')}</div>`+
  (todo.length?win('Set up your pillow',todo.map(([,t])=>task(t,10,"go('alarm')")).join('')):'')+
  win('Wind down',`<progress max="${S.goal}" value="${got}" aria-label="Daily goal"></progress>`+(q.length?q.map(([t,i])=>task(t,5,`earn(this,'q${i}',5)`)).join(''):'<p>All done. These return after your next sleep.</p>')+'<p>Daily goal</p>'+opts('goal',[[1,'Light'],[2,'Steady'],[4,'Full']]))+
  (hidden('lesson')?'':win('Sleep lesson <em>+10 XP</em>',`<div><p>${lessons[n][1]}</p>${lessons[n][2].map((t,i)=>btn(t,`answer(this,${n},${i})`,'task')).join('')}</div>`))
};
views.sleep=()=>{
  const week=[6,5,4,3,2,1,0].map(i=>{const x=S.nights.filter(n=>new Date(n.e).toDateString()===day(i));return{i,x,h:x.reduce((a,n)=>a+(n.e-n.s)/36e5,0),d:new Date(day(i))}});
  const has=week.filter(w=>w.h),avg=has.reduce((a,w)=>a+w.h,0)/(has.length||1),p=week[6-sel],name=d=>d.toLocaleDateString('en',{weekday:'short'});
  return`<div class="hero">${moon}<h1>${has.length?dur(avg):'No data'}</h1><p>${has.length?`Daily average. Goal met on ${has.filter(w=>w.h>=S.hrs).length} of ${has.length} logged days.`:'Tap “Going to bed” tonight, or add a night below.'}</p></div>`+
  win('Last 7 days',`<div class="chart"><s style="bottom:calc(30px + ${S.hrs*10}px)">${S.hrs}h</s>${week.map(w=>`<button class="${w.i==sel?'on':''}" aria-label="${name(w.d)}, ${dur(w.h)}" onclick="sel=${w.i};render()"><i class="${w.h>=S.hrs?'met':''}" style="height:${Math.max(w.h?1:0,Math.round(Math.min(12,w.h)))*10}px"></i>${name(w.d)}</button>`).join('')}</div><p><b>${name(p.d)}: ${p.h?dur(p.h):'nothing logged'}</b>${p.x.map(n=>`<br>${clock(n.s)} to ${clock(n.e)}`).join('')}</p><details><summary>Add or fix this day</summary><label>Bed <input type="time" id="from" value="23:00"></label> <label>Up <input type="time" id="to" value="${S.time}"></label>${btn('Save night','saveNight()','wide')}</details>`)+
  win('Sleep goal',opts('hrs',[[7,'7 h'],[8,'8 h'],[9,'9 h']]))+
  win('Streak',`<p><b>${S.streak} days</b>, with ${S.fz} freeze${S.fz==1?'':'s'} ready. A freeze covers one missed day.</p>`)
};
const icons={home:'M4 11l8-7 8 7M7 10v10h10V10',sleep:'M5 20v-6M10 20V6M15 20v-9M20 20V9',alarm:'M12 6a7 7 0 100 14 7 7 0 000-14zM12 9v4l3 2M4 6l3-3M20 6l-3-3',sounds:'M4 10v4h4l5 5V5L8 10zM17 9q3 3 0 6'};
function render(){
  if(S.last&&S.last!==day()&&S.last!==day(1)&&!(S.last===day(2)&&S.fz))S.streak=0;
  if(live.st==1&&src)quiet();
  $('#st').textContent=S.streak;$('#xp').textContent=S.xp;$('#link').className=cmd||demo?'chip on':'chip';$('#link').textContent=cmd?'Connected':demo?'Demo':'No pillow';
  $('#m').innerHTML=views[tab]();
  $('#nav').innerHTML=[['home','Today'],['sleep','Sleep'],['alarm','Alarm'],['sounds','Sounds']].map(([k,t])=>btn(`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>${t}`,`go('${k}')`,tab==k?'sel':'')).join('');
  paint();
}
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
render();
