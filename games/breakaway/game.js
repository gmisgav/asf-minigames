// ASF Breakaway: a one-on-one chicken game for basketball or soccer. Camera behind your player; at each of
// STEPS defenders you pick a lane. The defender's covered lanes are planned when the run starts (BRM.plan),
// so the reveal after the run shows exactly what was open. Free play: Bonus Cash, no bets.
{
const CFG=BRM.load(),STEPS=CFG.STEPS,W=1152,H=640;
const $=id=>document.getElementById(id);
const cv=$('cv'),cx=cv.getContext('2d'),fx=$('fx'),fc=fx.getContext('2d'),lc=$('led').getContext('2d');
const img=s=>{const i=new Image();i.src=s;return i};
const logo=img('../../shared/img/logo.png'),ATL=img('../../shared/img/breakaway.webp?v=2612211610');
const BG={bb:img('../../shared/img/bb_court.jpg?v=2612211610'),sc:img('../../shared/img/sc_pitch.jpg?v=2612211610')};
let MAP=null;fetch('../../shared/img/breakaway.json?v=2612211610').then(r=>r.json()).then(m=>MAP=m).catch(()=>{});
ASFCoins.load('../../shared/img/coin.webp');
const money=c=>'$'+(c/100).toFixed(2),short=c=>c%100==0?'$'+c/100:'$'+(c/100).toFixed(2);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=u=>{u=clamp(u,0,1);return 1-Math.pow(1-u,3)},eio=u=>{u=clamp(u,0,1);return u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2};
const today=()=>new Date().toISOString().slice(0,10);
const pot=()=>S.run?S.run.pot:0,topPrize=d=>BRM.top(CFG,d==null?S.diff:d);
// whole-cent amounts each lane adds to the pot at this step (shown on the floor before you pick)
const addsFor=(st,p)=>BRM.adds(CFG,S.diff,st,p).map(v=>Math.max(1,Math.round(v)));
// sport look: vanishing point (hoop / goal) in the background photo, words, finish move
const SP={
  bb:{name:'BASKETBALL',short:'HOOPS',vx:.5,vy:.36,fin:'SLAM DUNK!',stop:'STOLEN!',beat:['CROSSOVER!','SPIN MOVE!','CROSSOVER!'],finTag:'DUNK'},
  sc:{name:'SOCCER',short:'SOCCER',vx:.5,vy:.47,fin:'GOAL!',stop:'TACKLED!',beat:['SKILLS!','NUTMEG!','SKILLS!'],finTag:'GOAL'},
};

/* ---------- state ---------- */
let S={bal:0,runs:CFG.RUNS,day:today(),diff:0,sport:'bb',run:null};
let phase='idle',t=0,ledFlash=0,started=false,shown=0,shake=0;
// run: {k, plan:[[covered lanes]...]}; anim: current animation; reveal: what you missed after the run
let anim=null,reveal=null,lastPick=-1,flash=null;
const floats=[],bills=[];
const ATT={x:W/2,lane:1,ph:0},DEF={on:false};
const AY=H+64,AH=318,DY=372,DH=168,FARY=300,FARH=78;      // attacker ground/height, defender engaged and far
const LA=[-210,0,210],LD=[-118,0,118];                     // lane offsets at attacker depth / defender depth

/* ---------- audio ---------- */
const SFX=['tick','pop','whoosh','impact','kaching','coins','chime','flutter','sparkle','click','lock','vanish'];
let ac=null,master,sfxG,musG,buf={},muted=false;
async function load(n,p){try{const r=await fetch(p);buf[n]=await ac.decodeAudioData(await r.arrayBuffer())}catch(e){}}
function initAudio(){
  if(ac){if(ac.state=='suspended')ac.resume();return}
  try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  master=ac.createGain();master.connect(ac.destination);master.gain.value=muted?0:1;
  sfxG=ac.createGain();sfxG.connect(master);musG=ac.createGain();musG.gain.value=.14;musG.connect(master);
  SFX.forEach(n=>load(n,'../../shared/sfx/'+n+'.mp3'));
  load('music','../../shared/music.mp3?v=2').then(()=>{if(!buf.music)return;const s=ac.createBufferSource();s.buffer=buf.music;s.loop=true;s.connect(musG);s.start()});
}
function play(n,vol=1,rate=1){if(!ac||!buf[n])return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[n];s.playbackRate.value=rate;g.gain.value=vol;s.connect(g);g.connect(sfxG);s.start()}
const ICON={on:'<svg viewBox="0 0 24 24" fill="#ffd34d"><path d="M4 9h4l5-4v14l-5-4H4zM16 8a5 5 0 0 1 0 8M18.5 5.5a8.5 8.5 0 0 1 0 13" stroke="#ffd34d" stroke-width="2" fill-rule="evenodd"/></svg>',off:'<svg viewBox="0 0 24 24" fill="#8ea2d4"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9l6 6M22 9l-6 6" stroke="#8ea2d4" stroke-width="2"/></svg>'};
function setMute(m){muted=m;try{localStorage.setItem('asf_mute',m?'1':'0')}catch(e){}if(master)master.gain.value=m?0:1;$('snd').innerHTML=(m?ICON.off:ICON.on)+(m?'OFF':'ON');$('snd').setAttribute('aria-pressed',m);$('snd').setAttribute('aria-label',m?'Sound off':'Sound on')}

/* ---------- ui ---------- */
function ui(){
  const D=CFG.DIFF[S.diff],live=!!S.run;
  if(S.day!==today()){S.day=today();S.runs=CFG.RUNS}
  $('runs').textContent=S.runs;$('perDay').textContent=$('perDay2').textContent=CFG.RUNS;
  $('diff').textContent=D.name;$('diff').style.color=D.col;$('diff').disabled=live;
  $('sport').textContent=(S.sport=='bb'?'🏀 ':'⚽ ')+SP[S.sport].short;$('sport').disabled=live;
  $('go').classList.toggle('off',live);$('lanes').classList.toggle('on',live);
  $('go').disabled=!(phase=='idle'||phase=='end');
  document.querySelectorAll('#lanes button').forEach(b=>b.disabled=phase!='choose');
  const can=live&&S.run.k>0&&phase=='choose';$('cash').disabled=!can;
  $('cashv').textContent=live&&S.run.k>0?money(pot()):money(0);
  $('diffs').innerHTML=CFG.DIFF.map((d,i)=>`<button data-d="${i}" aria-pressed="${i==S.diff}" style="color:${d.col}" ${live?'disabled':''}><b>${d.name}</b><small>UP TO ${short(topPrize(i))}</small></button>`).join('');
  $('sports').innerHTML=['bb','sc'].map(s=>`<button data-s="${s}" aria-pressed="${s==S.sport}" style="color:#ffd34d" ${live?'disabled':''}><b>${s=='bb'?'🏀 BASKETBALL':'⚽ SOCCER'}</b></button>`).join('');
  $('dnote').textContent='Beat one defender '+Math.round(100*BRM.s(CFG,S.diff))+'% · all six '+(100*BRM.reach(CFG,S.diff,STEPS)).toFixed(BRM.reach(CFG,S.diff,STEPS)<.01?2:1)+'%';
  save();
}
function save(){try{localStorage.setItem('asf_breakaway',JSON.stringify({...S,run:null}))}catch(e){}}

/* ---------- layout ---------- */
let scale=1,dpr=1,band=26,tabH=30;
function resize(){
  dpr=Math.min(2,window.devicePixelRatio||1);
  const vw=innerWidth,vh=innerHeight;
  band=Math.round(Math.max(14,Math.min(30,Math.min(vw,vh)*.045)));tabH=Math.round(Math.max(24,Math.min(46,vh*.07)));
  const bar=Math.round(Math.max(48,Math.min(66,vh*.135))),gap=Math.round(band*.25),top=band+Math.round(tabH*1.22)+4;
  let w=vw-2*band-24,h=vh-top-band-gap-bar-10;if(w*H/W>h)w=h*W/H;h=w*H/W;
  const st=document.documentElement.style;st.setProperty('--bar',bar+'px');st.setProperty('--gap',(band+gap)+'px');st.setProperty('--top',top+'px');
  const bw=Math.min(vw-8,Math.max(w+2*band+band*1.2,Math.min(vw-8,760))),br=$('bar');br.style.width=bw+'px';
  br.className=bw<660?'s1 s2':bw<900?'s1':'';
  cv.style.width=w+'px';cv.style.height=h+'px';cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);scale=cv.width/W;
  for(const c of [fx,$('led')]){c.width=vw*dpr;c.height=vh*dpr;c.style.width=vw+'px';c.style.height=vh+'px'}
}
addEventListener('resize',resize);new ResizeObserver(()=>resize()).observe(document.documentElement);
function toScreen(x,y){const r=cv.getBoundingClientRect();return [r.left+x*r.width/W,r.top+y*r.height/H]}

/* ---------- drawing helpers ---------- */
function rr(c,x,y,w,h,r){c.beginPath();c.roundRect?c.roundRect(x,y,w,h,r):c.rect(x,y,w,h)}
// draw an atlas frame with its body's ground point at (x,gy); h = on-screen height of a standing frame (320 px stored)
function spr(c,n,x,gy,h,o={}){
  const f=MAP&&MAP[n];if(!f||!ATL.naturalWidth)return;const k=h/320,w=f.w*k,hh=f.h*k;
  c.save();c.translate(x,gy);if(o.rot)c.rotate(o.rot);if(o.alpha!=null)c.globalAlpha=o.alpha;if(o.flip)c.scale(-1,1);
  if(o.shadow!==false){c.save();c.globalAlpha*=.38;c.fillStyle='#000';c.beginPath();c.ellipse(0,0,w*.32,Math.max(4,h*.035),0,0,7);c.fill();c.restore()}
  if(o.glow){c.shadowColor=o.glow;c.shadowBlur=24}
  c.drawImage(ATL,f.x,f.y,f.w,f.h,-f.gx*k,-f.gy*k,w,hh);c.restore();
}
function text(c,s,x,y,size,fill,stroke='#020a24'){c.font=`italic ${size}px "Russo One"`;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=size*.18;c.strokeStyle=stroke;c.strokeText(s,x,y);c.fillStyle=fill;c.fillText(s,x,y)}
function gold(c,y0,y1){const g=c.createLinearGradient(0,y0,0,y1);g.addColorStop(0,'#fff6c4');g.addColorStop(.5,'#ffd34d');g.addColorStop(1,'#d68f0a');return g}
// background photo, zoomed toward the hoop / goal as you get closer
function drawBG(c,z){
  const im=BG[S.sport],sp=SP[S.sport];if(!im.naturalWidth){c.fillStyle='#0a1a40';c.fillRect(0,0,W,H);return}
  const iw=im.naturalWidth,ih=im.naturalHeight,s0=Math.max(W/iw,H/ih),s=s0*z;
  const vpx=W/2,vpy=sp.vy*ih*s0+(H-ih*s0)/2;
  c.drawImage(im,vpx-sp.vx*iw*s,vpy-sp.vy*ih*s,iw*s,ih*s);
  const v=c.createRadialGradient(W/2,H*.55,H*.35,W/2,H*.55,W*.75);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(2,8,30,.55)');c.fillStyle=v;c.fillRect(0,0,W,H);
}
const zoomAt=k=>1+k*.085;

/* ---------- play ---------- */
function startRun(){
  if(S.day!==today()){S.day=today();S.runs=CFG.RUNS}
  if(S.runs<=0){$('out').style.display='flex';return}
  S.runs--;S.run={k:0,got:[],pot:Math.round(BRM.P0(CFG)),plan:BRM.plan(CFG,S.diff)};S.run.adds=addsFor(S.run.plan[0],S.run.pot);reveal=null;lastPick=-1;ATT.x=W/2;ATT.lane=1;
  play('whoosh',.5,.9);play('kaching',.35,1.4);intro();
}
// the next defender jogs in from deep and sets up in front of you
function intro(){phase='intro';anim={kind:'intro',t0:t,dur:.7};DEF.on=true;play('tick',.4,.8);ui()}
function pick(l){
  if(phase!='choose'||!S.run)return;initAudio();
  const k1=S.run.k+1,cov=S.run.plan[k1-1].cov,ok=!cov.includes(l),show=cov.includes(l)?l:cov[Math.floor(Math.random()*cov.length)];
  lastPick=l;flash={st:S.run.plan[k1-1],adds:S.run.adds,lane:l,t0:t+.5};phase='move';anim={kind:'move',t0:t,dur:1.25,lane:l,ok,show,k1,hit:false};
  play('whoosh',.7,1.1);play('click',.4);ui();
}
function moveDone(a){
  if(!a.ok){fail(a);return}
  const v=S.run.adds[a.lane];S.run.got.push(v);S.run.pot+=v;S.run.k=a.k1;if(a.k1<STEPS)S.run.adds=addsFor(S.run.plan[a.k1],S.run.pot);play('pop',.6,1.1);play('chime',.45,1+a.k1*.06);
  floats.push({x:W/2,y:200,txt:SP[S.sport].beat[a.lane],col:'#fff',t0:t,size:40});
  floats.push({x:W/2,y:250,txt:'+'+short(v)+'  ·  POT '+short(pot()),col:'#ffd34d',t0:t+.08,size:32});
  ledFlash=Math.max(ledFlash,.45);
  if(a.k1>=STEPS){finish();return}
  intro();
}
// what you missed: from step `from` on, take the biggest OPEN lane every time, starting from pot p
function missed(plan,from,p,first){
  const rows=[];for(let k=from;k<=STEPS;k++){const st=plan[k-1],adds=k==from&&first?first:addsFor(st,p);
    let best=-1;for(let l=0;l<3;l++)if(!st.cov.includes(l)&&(best<0||adds[l]>adds[best]))best=l;rows.push({st,adds,best});p+=adds[best]}
  return {rows,bestPot:p};
}
function fail(a){
  phase='end';const k=S.run.k,lost=pot();play('impact',.95);setTimeout(()=>play('vanish',.5),250);shake=14;
  banner(SP[S.sport].stop,k>0?'Lost '+money(lost):'No prize this time',true);
  reveal={why:'fail',from:a.k1,plan:S.run.plan,got:S.run.got,lane:a.lane,k,adds:S.run.adds,...missed(S.run.plan,a.k1,S.run.pot,S.run.adds)};S.run=null;ledFlash=0;
  setTimeout(()=>{if(phase=='end'&&S.runs<=0)$('out').style.display='flex'},2600);ui();
}
function cashOut(){
  if(!S.run||phase!='choose'||S.run.k<1)return;
  const k=S.run.k,win=pot(),m=win/CFG.BASE;S.bal+=win;
  const [sx,sy]=toScreen(W/2,AY-AH*.6);burst(sx,sy,m>=5?60:30);ASFCoins.a2b(sx,sy-40,win,{target:$('bal'),delay:.15,big:m>=10});if(m>=5)rain(m>=20?60:30);
  play('kaching',.8);setTimeout(()=>play('coins',.6),80);if(m>=3)setTimeout(()=>play('sparkle',.6),300);
  banner(m>=10?'BIG WIN!':'PRIZE TAKEN!','+'+money(win)+' BONUS CASH');ledFlash=1;
  reveal={why:'cash',from:k+1,plan:S.run.plan,got:S.run.got,k,...(k<STEPS?missed(S.run.plan,k+1,S.run.pot,S.run.adds):{rows:[],bestPot:win})};S.run=null;phase='end';DEF.on=true;anim={kind:'hold',t0:t,dur:0};ui();
}
function finish(){
  phase='finish';anim={kind:'finish',t0:t,dur:2.1,paid:false};play('whoosh',.8,.8);ui();
}
function finishPay(){
  const win=pot();S.bal+=win;
  const [sx,sy]=toScreen(W/2,H*.38);burst(sx,sy,90);ASFCoins.a2b(sx,sy,win,{target:$('bal'),delay:.6,big:true});rain(80);
  play('impact',.7);play('kaching',.9);play('chime',.7);setTimeout(()=>play('coins',.7),100);setTimeout(()=>play('sparkle',.7),300);setTimeout(()=>play('flutter',.6),500);
  banner(SP[S.sport].fin,'+'+money(win)+' BONUS CASH');ledFlash=1;shake=10;
  reveal={why:'done',from:STEPS+1,plan:S.run.plan,got:S.run.got,k:STEPS,rows:[],bestPot:win};S.run=null;
  setTimeout(()=>{phase='end';ui();if(S.runs<=0)$('out').style.display='flex'},1400);
}
function banner(txt,amt,red){$('bTxt').textContent=txt;$('bTxt').className=red?'red':'';$('bAmt').textContent=amt||'';$('bAmt').className=red?'lose':'';const b=$('banner');b.classList.remove('on');void b.offsetWidth;b.classList.add('on')}
function go(){if(!started)return;initAudio();if(phase=='idle'||phase=='end')startRun()}

/* ---------- fx overlay ---------- */
function burst(x,y,n){ASFCoins.spray(x,y,n,{onHome:()=>{if(Math.random()<.35)play('tick',.15,1.8)}})}
function rain(n){for(let i=0;i<n;i++)bills.push({x:Math.random()*innerWidth,y:-40-Math.random()*innerHeight*.6,vy:120+Math.random()*120,rot:Math.random()*6,vr:(Math.random()-.5)*5,sw:Math.random()*6,t:0})}
function fxFrame(dt){
  fc.setTransform(dpr,0,0,dpr,0,0);fc.clearRect(0,0,innerWidth,innerHeight);
  for(let i=bills.length-1;i>=0;i--){const b=bills[i];b.t+=dt;b.y+=b.vy*dt;b.rot+=b.vr*dt;const x=b.x+Math.sin(b.t*3+b.sw)*22;
    fc.save();fc.translate(x,b.y);fc.rotate(b.rot);fc.scale(1,Math.abs(Math.cos(b.t*4+b.sw))*.7+.3);fc.fillStyle='#2f9e4a';fc.fillRect(-22,-12,44,24);fc.strokeStyle='#bff0c8';fc.lineWidth=2;fc.strokeRect(-19,-9,38,18);
    fc.fillStyle='#d9ffe2';fc.font='700 14px Oswald';fc.textAlign='center';fc.textBaseline='middle';fc.fillText('$',0,1);fc.restore();if(b.y>innerHeight+40)bills.splice(i,1)}
  ASFCoins.frame(fc,dt);
}

/* ---------- scene ---------- */
const P=()=>S.sport;
// a soccer ball / basketball drawn for the shot and the steal
function ball(c,x,y,r,spin){
  c.save();c.translate(x,y);c.rotate(spin||0);
  if(P()=='bb'){const g=c.createRadialGradient(-r*.3,-r*.35,r*.1,0,0,r);g.addColorStop(0,'#ffb067');g.addColorStop(1,'#b2470c');c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,7);c.fill();
    c.strokeStyle='rgba(30,10,0,.8)';c.lineWidth=Math.max(1,r*.09);c.beginPath();c.moveTo(-r,0);c.lineTo(r,0);c.moveTo(0,-r);c.lineTo(0,r);c.stroke();c.beginPath();c.arc(-r*1.35,0,r*1.05,-.8,.8);c.stroke();c.beginPath();c.arc(r*1.35,0,r*1.05,Math.PI-.8,Math.PI+.8);c.stroke()}
  else{const g=c.createRadialGradient(-r*.3,-r*.35,r*.1,0,0,r);g.addColorStop(0,'#fff');g.addColorStop(1,'#b9c1d6');c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,7);c.fill();
    c.fillStyle='#141a2a';c.beginPath();for(let i=0;i<5;i++){const a=-Math.PI/2+i*Math.PI*2/5;c.lineTo(Math.cos(a)*r*.38,Math.sin(a)*r*.38)}c.fill();
    for(let i=0;i<5;i++){const a=-Math.PI/2+i*Math.PI*2/5;c.beginPath();c.arc(Math.cos(a)*r*.92,Math.sin(a)*r*.92,r*.2,0,7);c.fill()}}
  c.restore();
}
// floor arrows you tap to choose
// the three choices as glowing spots on the floor at the defender's feet: LEFT, MIDDLE (straight ahead), RIGHT
function drawLanes(c){
  if(phase!='choose')return;
  for(let l=0;l<3;l++){
    const x=W/2+LD[l]*1.5,y=DY+8,a=.7+.3*Math.sin(t*5+l*1.3);
    c.save();c.globalAlpha=a;c.shadowColor='#ffd34d';c.shadowBlur=18;
    c.fillStyle='rgba(245,184,33,.32)';c.beginPath();c.ellipse(x,y,78,19,0,0,7);c.fill();
    c.lineWidth=3;c.strokeStyle='#ffd34d';c.stroke();c.shadowBlur=0;
    // chevron pointing the way you go
    c.translate(x,y-34);c.rotate([-.9,0,.9][l]);c.fillStyle='#ffd34d';
    for(let i=0;i<2;i++){const yy=-i*14-((t*28)%14);c.beginPath();c.moveTo(-16,yy+7);c.lineTo(0,yy-8);c.lineTo(16,yy+7);c.lineTo(10,yy+10);c.lineTo(0,yy+1);c.lineTo(-10,yy+10);c.closePath();c.fill()}
    c.restore();
    text(c,'+'+short(S.run.adds[l]),x,y+1,24,gold(c,y-12,y+12));
    text(c,['◀ LEFT','▲ MIDDLE','RIGHT ▶'][l],x,y+34,16,'#fff');
  }
}
function drawTruth(c,st,adds,pickL,al=1){
  for(let l=0;l<3;l++){const x=W/2+LD[l]*1.5,y=DY+8,open=!st.cov.includes(l),pk=l==pickL;
    c.save();c.globalAlpha=.88*al;c.fillStyle=open?'rgba(53,193,90,.6)':'rgba(226,39,58,.6)';c.beginPath();c.ellipse(x,y,78,19,0,0,7);c.fill();
    c.lineWidth=pk?4.5:2.5;c.strokeStyle=pk?'#fff':open?'#7dffa0':'#ff8a9a';c.stroke();c.globalAlpha=al;
    text(c,'+'+short(adds[l]),x,y+1,pk?26:21,open?(pk?'#ffd34d':'#d9ffe2'):'#ffc2cb');
    if(!open){c.strokeStyle='#ff5a78';c.lineWidth=3;c.beginPath();c.moveTo(x-40,y+1);c.lineTo(x+40,y+1);c.stroke()}
    text(c,open?(pk?'YOUR MOVE':'OPEN'):'BLOCKED',x,y+34,16,open?'#7dffa0':'#ff8a9a');c.restore()}
}
function drawLadder(c){
  const x0=W-196,w=180,rh=46,y1=H-150,run=S.run||reveal,got=S.run?S.run.got:reveal?reveal.got:[],cur=got.length,failK=reveal&&reveal.why=='fail'?reveal.from:0;
  for(let k=1;k<=STEPS;k++){const y=y1-(k-1)*(rh+6),done=run&&k<=cur,next=S.run&&k==cur+1,lost=failK&&(k<=cur||k==failK);
    c.save();if(next){c.shadowColor='#ffd34d';c.shadowBlur=14+6*Math.sin(t*5)}
    rr(c,x0,y-rh/2,w,rh,12);c.fillStyle=next?'#f5b821':lost?'rgba(120,20,30,.8)':done?'#1f58c8':'rgba(3,11,36,.82)';c.fill();c.shadowBlur=0;
    c.lineWidth=2;c.strokeStyle=next?'#fff3b0':done?'#8fc0ff':'rgba(255,255,255,.22)';c.stroke();
    c.font='600 14px Oswald';c.textAlign='left';c.textBaseline='middle';c.fillStyle=next?'#1a1300':'#cfe0ff';c.fillText(k==STEPS?SP[P()].finTag:'DEF '+k,x0+12,y+1);
    c.textAlign='right';
    if(done){c.font='italic 20px "Russo One"';c.fillStyle='#fff';c.fillText('+'+short(got[k-1]),x0+w-12,y+1)}
    else if(next){c.font='600 13px Oswald';c.fillStyle='#1a1300';c.fillText('PICK A LANE',x0+w-12,y+1)}
    else if(lost&&k==failK){c.font='700 13px Oswald';c.fillStyle='#ffc2cb';c.fillText(SP[P()].stop,x0+w-12,y+1)}
    else{c.font='italic 18px "Russo One"';c.fillStyle='rgba(255,255,255,.35)';c.fillText('?',x0+w-12,y+1)}
    c.restore()}
  c.font='600 13px Oswald';c.textAlign='center';c.fillStyle='#cfe0ff';c.fillText('BIGGER AMOUNT = RISKIER LANE',x0+w/2,y1-(STEPS-1)*(rh+6)-rh/2-14);
}
function drawReveal(c){
  if(!reveal||phase=='finish')return;const r=reveal,from=r.from,n=STEPS-from+1;
  const w=n<=0?360:Math.min(W-240,n*116+40),x0=(W-196-16)/2-w/2+8,y0=18,h=166;
  c.save();rr(c,x0,y0,w,h,16);c.fillStyle='rgba(3,11,36,.9)';c.fill();c.lineWidth=2.5;c.strokeStyle=r.why=='fail'?'#e2273a':'#f5b821';c.stroke();
  const ttl=r.why=='done'?'PERFECT RUN!':'WHAT YOU MISSED  ·  BEST POT '+short(r.bestPot);text(c,ttl,x0+w/2,y0+24,22,gold(c,y0+12,y0+36));
  if(n<=0){c.font='600 16px Oswald';c.fillStyle='#cfe0ff';c.textAlign='center';c.fillText('You beat all '+STEPS+' defenders.',x0+w/2,y0+70);c.restore();return}
  for(let i=0;i<n;i++){const k=from+i,row=r.rows[i],st=row.st,cx0=x0+20+i*116,cy=y0+44,me=k==from&&r.why=='fail';
    rr(c,cx0,cy,106,112,10);c.fillStyle=me?'rgba(120,20,30,.55)':'rgba(18,58,138,.55)';c.fill();c.strokeStyle='rgba(255,255,255,.2)';c.lineWidth=1.5;c.stroke();
    c.font='600 12px Oswald';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#cfe0ff';c.fillText(k==STEPS?SP[P()].finTag+' · DEF '+k:'DEFENDER '+k,cx0+53,cy+13);
    for(let l=0;l<3;l++){const open=!st.cov.includes(l),by=cy+26+l*27;rr(c,cx0+6,by,94,23,6);c.fillStyle=open?'#1f8a43':'#a3182b';c.fill();
      if(me&&l==r.lane||!me&&l==row.best){c.lineWidth=2.5;c.strokeStyle=me?'#fff':'#ffd34d';c.stroke()}
      c.fillStyle='#fff';c.font='700 12px Oswald';c.textAlign='left';c.fillText('LMR'[l],cx0+13,by+12);
      c.textAlign='right';c.font='italic 14px "Russo One"';c.fillStyle=open?'#ffd34d':'#ffc2cb';c.fillText('+'+short(row.adds[l]),cx0+93,by+12);
      if(!open){const tw=c.measureText('+'+short(row.adds[l])).width;c.strokeStyle='#ffc2cb';c.lineWidth=2;c.beginPath();c.moveTo(cx0+93-tw,by+12);c.lineTo(cx0+93,by+12);c.stroke()}}}
  c.restore();
}
function draw(dt){
  const c=cx;c.setTransform(scale,0,0,scale,0,0);
  if(shake>.3){shake*=Math.pow(.004,dt);c.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake)}
  const k=S.run?S.run.k:reveal?reveal.k:0,a=anim,u=a?clamp((t-a.t0)/(a.dur||1),0,1):1;
  // camera: zoom toward the hoop / goal with every defender beaten
  let z=zoomAt(Math.min(k,STEPS));
  if(a&&a.kind=='move'&&a.ok)z=zoomAt(a.k1-1)+(zoomAt(a.k1)-zoomAt(a.k1-1))*eio((u-.35)/.65);
  if(a&&a.kind=='finish')z=zoomAt(STEPS)*(1+.35*eio(u));
  drawBG(c,z);
  {const D=CFG.DIFF[S.diff],txt=SP[P()].name+'  ·  '+D.name+'  ·  UP TO '+short(topPrize());c.font='16px "Russo One"';const w=c.measureText(txt).width+28;
    if(!reveal||phase=='choose'||phase=='intro'||phase=='move'){rr(c,W/2-w/2-98,6,w,27,13);c.fillStyle='rgba(3,11,36,.85)';c.fill();c.lineWidth=2;c.strokeStyle=D.col;c.stroke();c.fillStyle=D.col;c.textAlign='center';c.textBaseline='middle';c.fillText(txt,W/2-98,19.5)}}
  drawLadder(c);
  // ---------- defender ----------
  let dx=W/2,dy=DY,dh=DH,dfr=P()+'_def0',dal=1,drot=0;
  if(a&&a.kind=='intro'){const e=ease(u);dy=FARY+(DY-FARY)*e;dh=FARH+(DH-FARH)*e;dal=clamp(u*3,0,1);if(u>=1){phase='choose';anim=null;ui()}}
  if(a&&a.kind=='move'){
    const cm=ease((u-.3)/.25);                                    // the defender commits to a lane
    dy=DY+18*ease(u/.45);dh=DH+14*ease(u/.45);
    if(u>.3){dfr=P()+'_def'+(a.show==0?1:a.show==2?2:3);dx=W/2+LD[a.show]*cm*(a.show==1?0:1)}
    if(a.ok&&u>.55){const v=ease((u-.55)/.45);dfr=P()+'_def4';dx=W/2+LD[a.show]*(a.show==1?0:1)+(a.lane<a.show||a.show==1&&a.lane==0?1:-1)*0+(dx-W/2)*v*1.6;
      dy=DY+18+150*v;dh=DH+14+110*v;dal=1-v}                     // beaten: he falls and slides past the camera
  }
  if(phase=='end'&&reveal&&reveal.why=='fail'){dfr=P()+'_def'+(reveal.lane==0?1:reveal.lane==2?2:3);dx=W/2+LD[reveal.lane]*(reveal.lane==1?0:1);dy=DY+18;dh=DH+14}
  const showDef=DEF.on&&(phase=='intro'||phase=='choose'||phase=='move'||phase=='end'&&reveal&&reveal.why!='done');
  if(phase=='end'&&reveal&&reveal.why=='cash'&&reveal.from<=STEPS){} // keep the next defender standing
  if(phase=='end'&&reveal&&reveal.why=='fail'){}
  // ---------- attacker ----------
  let ax=W/2,afr=P()+'_att'+(Math.floor(t*6)%2),ay=AY,ah=AH,arot=0;
  if(phase=='choose'||phase=='intro'){afr=P()+'_att'+(Math.floor(t*3)%2);ay=AY+Math.sin(t*6)*2}
  if(a&&a.kind=='move'){
    const sh=ease((u-.22)/.4);afr=P()+'_att'+(Math.floor(t*9)%2);
    if(u>.25&&u<.8)afr=P()+'_att'+(a.lane==0?2:a.lane==2?3:Math.floor(t*9)%2);
    ax=W/2+LA[a.lane]*sh*(a.ok?1-ease((u-.75)/.25)*.9:1);
    if(a.lane==1&&u>.3&&u<.7)ay=AY-26*Math.sin((u-.3)/.4*Math.PI);
    if(!a.ok&&u>.5){afr=P()+'_att5';arot=P()=='sc'?0:(a.lane==2?.25:-.25)*ease((u-.5)/.4);ay=AY+10*ease((u-.5)/.4);
      if(!a.hit){a.hit=true;play('impact',.8,1.1);shake=16}}
    if(a.ok&&u>.55&&!a.hit){a.hit=true;play('whoosh',.5,1.6)}
    if(u>=1){anim=null;moveDone(a)}
  }
  if(phase=='end'&&reveal&&reveal.why=='fail'){afr=P()+'_att5';ax=W/2+LA[reveal.lane];arot=P()=='sc'?0:reveal.lane==2?.25:-.25;ay=AY+10}
  if(a&&a.kind=='finish'){
    if(P()=='bb'){const v=eio(u);afr=P()+'_att'+(u<.25?Math.floor(t*9)%2:4);ax=W/2;ay=AY-(AY-250)*v-Math.sin(v*Math.PI)*90;ah=AH*(1-.55*v)}
    else{afr=P()+'_att'+(u<.3?Math.floor(t*9)%2:4)}
    if(u>.62&&!a.paid){a.paid=true;finishPay()}
    if(u>=1&&phase=='finish')anim={kind:'hold',t0:t,dur:0};
  }
  if(phase=='end'&&reveal&&reveal.why=='done'){afr=P()+(P()=='bb'?'_att4':'_att4');if(P()=='bb'){ax=W/2;ay=250;ah=AH*.45}}
  // ---------- draw back to front ----------
  if(showDef){spr(c,dfr,dx,dy,dh,{alpha:dal,rot:drot})}
  if(phase=='end'&&reveal&&reveal.why=='fail')drawTruth(c,reveal.plan[reveal.from-1],reveal.adds,reveal.lane);
  else if(flash&&t>flash.t0&&t<flash.t0+1.3)drawTruth(c,flash.st,flash.adds,flash.lane,clamp(Math.min((t-flash.t0)*5,(flash.t0+1.3-t)*3),0,1));
  drawLanes(c);
  spr(c,afr,ax,ay,ah,{rot:arot});
  // soccer shot: the ball flies into the goal
  if(a&&a.kind=='finish'&&P()=='sc'&&u>.3){const v=ease((u-.3)/.45),sp=SP.sc,vy=sp.vy*H+8;const bx=W/2+20+(0-20)*v,by=AY-30+(vy-(AY-30))*v-Math.sin(v*Math.PI)*120;ball(c,bx,by,22*(1-.75*v),t*14)}
  if(a&&a.kind=='finish'&&u>.6){const vy=SP[P()].vy*H,fl=clamp(1-(u-.6)/.4,0,1);c.save();c.globalCompositeOperation='lighter';const g=c.createRadialGradient(W/2,vy,0,W/2,vy,220);g.addColorStop(0,`rgba(255,226,122,${.8*fl})`);g.addColorStop(1,'rgba(255,226,122,0)');c.fillStyle=g;c.fillRect(0,0,W,H);c.restore()}
  if(phase=='choose'){const txt=(S.run.k?'POT ':'STARTING POT ')+short(pot())+'  ·  PICK A LANE';text(c,txt,W/2,DY-DH-30,24,'#fff')}
  if(phase=='end'&&reveal&&reveal.why=='fail'){c.save();c.globalAlpha=.18;c.fillStyle='#e2273a';c.fillRect(0,0,W,H);c.restore()}
  drawReveal(c);
  if(phase=='idle'||phase=='end'&&!reveal){text(c,'PRESS PLAY',W/2-98,H*.5,36,gold(c,H*.5-18,H*.5+18))}
  for(let i=floats.length-1;i>=0;i--){const f=floats[i],age=t-f.t0;if(age<0)continue;if(age>1.2){floats.splice(i,1);continue}
    c.save();c.globalAlpha=Math.min(1,(1.2-age)*2.5);c.translate(f.x,f.y-age*50);const s=1+.25*Math.max(0,.2-age)/.2;c.scale(s,s);text(c,f.txt,0,0,f.size||26,f.col);c.restore()}
}

/* ---------- loop ---------- */
let last=performance.now();
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;ledFlash=Math.max(0,ledFlash-dt*.6);
  {const tgt=S.bal-ASFCoins.held;if(shown!==tgt){const d=tgt-shown;shown=Math.abs(d)<2?tgt:shown+Math.sign(d)*Math.max(1,Math.abs(d)*dt*6);$('bal').textContent=money(Math.round(shown))}}
  draw(dt);
  lc.setTransform(dpr,0,0,dpr,0,0);lc.clearRect(0,0,innerWidth,innerHeight);
  ASFFrame.draw(lc,{board:cv.getBoundingClientRect(),bar:$('bar').getBoundingClientRect(),band,tabH,logo,title:'Breakaway',t,gold:!!(S.run&&S.run.k>=STEPS-2),flash:ledFlash});
  fxFrame(dt);requestAnimationFrame(frame);
}

/* ---------- events ---------- */
function laneAt(e){const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;if(y<200||x>W-200)return -1;return x<W/2-90?0:x>W/2+90?2:1}
$('go').onclick=go;
cv.addEventListener('pointerdown',e=>{if(phase=='choose'){const l=laneAt(e);if(l>=0)pick(l)}else if(phase=='idle'||phase=='end')go()});
$('lanes').onclick=e=>{const b=e.target.closest('button');if(b)pick(+b.dataset.l)};
addEventListener('keydown',e=>{if(!started)return;const m={ArrowLeft:0,ArrowUp:1,ArrowRight:2}[e.code];
  if(m!=null&&phase=='choose'){e.preventDefault();pick(m)}else if(e.code=='Space'){e.preventDefault();go()}else if(e.code=='Enter'||e.code=='KeyC'){e.preventDefault();cashOut()}});
$('cash').onclick=cashOut;
$('diff').onclick=()=>{initAudio();if(S.run)return;S.diff=(S.diff+1)%CFG.DIFF.length;reveal=null;play('lock',.5);ui()};
$('sport').onclick=()=>{initAudio();if(S.run)return;S.sport=S.sport=='bb'?'sc':'bb';reveal=null;play('lock',.5);ui()};
$('diffs').onclick=e=>{const b=e.target.closest('button');if(!b||S.run)return;S.diff=+b.dataset.d;reveal=null;play('lock',.5);ui()};
$('sports').onclick=e=>{const b=e.target.closest('button');if(!b||S.run)return;S.sport=b.dataset.s;reveal=null;play('lock',.5);ui()};
$('snd').onclick=()=>{initAudio();setMute(!muted)};
$('gear').onclick=()=>{initAudio();play('click',.6);$('menu').classList.add('on')};
$('closeM').onclick=()=>{play('click',.6);$('menu').classList.remove('on')};
const begin=sp=>{initAudio();S.sport=sp;started=true;$('start').style.display='none';play('impact',.5);setTimeout(()=>play('sparkle',.4),200);ui()};
$('playB').onclick=()=>begin('bb');$('playS').onclick=()=>begin('sc');
$('refill').onclick=()=>{S.runs=CFG.RUNS;$('out').style.display='none';play('kaching',.6);ui()};

function start(){
  try{const ls=JSON.parse(localStorage.getItem('asf_breakaway')||'null');if(ls)Object.assign(S,ls)}catch(e){}
  S.run=null;if(!(S.bal>=0))S.bal=0;if(!(S.runs>=0))S.runs=CFG.RUNS;if(!S.day)S.day=today();if(!(S.diff>=0&&S.diff<CFG.DIFF.length))S.diff=0;if(!SP[S.sport])S.sport='bb';
  shown=S.bal;$('bal').textContent=money(S.bal);$('tcfg').style.display=CFG.custom?'block':'none';
  setMute((()=>{try{return localStorage.getItem('asf_mute')==='1'}catch(e){return false}})());resize();ui();requestAnimationFrame(frame);
}
start();
}
