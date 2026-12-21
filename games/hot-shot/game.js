// ASF Hot Shot: swipe up to shoot. Real 3D ball physics (physics.js) drawn through a slightly tilted camera.
// One miss ends the run; the score reaches Bonus Cash tiers (math.js). Free play, no bets.
{
const CFG=HSM.load(),W=1152,H=640,P=HSP;
const $=id=>document.getElementById(id);
const cv=$('cv'),cx=cv.getContext('2d'),fx=$('fx'),fc=fx.getContext('2d'),lc=$('led').getContext('2d');
const img=s=>{const i=new Image();i.src=s;return i};
const logo=img('../../shared/img/logo.png'),BG=img('../../shared/img/hs_arena.jpg?v=1'),BALL=img('../../shared/img/hs_ball.webp?v=1');
ASFCoins.load('../../shared/img/coin.webp');
const money=c=>'$'+(c/100).toFixed(2),short=c=>c%100==0?'$'+c/100:'$'+(c/100).toFixed(2);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=u=>{u=clamp(u,0,1);return 1-Math.pow(1-u,3)};
const today=()=>new Date().toISOString().slice(0,10);

/* ---------- camera: perspective scale by depth plus a small tilt so the rim is seen from just above ---------- */
const F=920,Z0=2.4,CY=433,K=60;
function proj(x,h,z){const s=F/(z+Z0);return {x:W/2+x*s,y:CY-(h-P.H0)*s-(z-P.D)*K,s}}
const LREF=270;                    // swipe length (world px) of a perfect-power shot

/* ---------- state ---------- */
let S={bal:0,runs:CFG.RUNS,day:today(),best:0};
let run=null,phase='idle',t=0,T=0,ledFlash=0,started=false,shown=0,shake=0,net=0,end=null,hint=0;
let ball=null,drag=null,trail=[],fadeIn=1,nextAt=0;
const hp={cx:0,A:0,w:0,ph:0},hoop={x:0},tw={from:0,to:0,t0:-9};
const floats=[],bills=[],sparks=[];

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
  if(S.day!==today()){S.day=today();S.runs=CFG.RUNS}
  $('runs').textContent=S.runs;$('best').textContent=S.best;$('perDay').textContent=$('perDay2').textContent=CFG.RUNS;
  $('go').disabled=!!run;$('go').textContent=run?'SWIPE UP':'PLAY ›';
  $('tiers').innerHTML=CFG.TIERS.map(([s,c])=>`<span>${s} POINTS</span><b>${short(c)}</b>`).join('');
  try{localStorage.setItem('asf_hotshot',JSON.stringify(S))}catch(e){}
}

/* ---------- layout ---------- */
let scale=1,dpr=1,band=26,tabH=30;
function resize(){
  dpr=Math.min(2,window.devicePixelRatio||1);
  const vw=innerWidth,vh=innerHeight;
  band=Math.round(Math.max(14,Math.min(30,Math.min(vw,vh)*.045)));tabH=Math.round(Math.max(24,Math.min(46,vh*.07)));
  const bar=Math.round(Math.max(48,Math.min(66,vh*.135))),gap=Math.round(band*.25),top=band+Math.round(tabH*1.22)+4;
  let w=vw-2*band-24,h=vh-top-band-gap-bar-10;if(w*H/W>h)w=h*W/H;h=w*H/W;
  const st=document.documentElement.style;st.setProperty('--bar',bar+'px');st.setProperty('--gap',(band+gap)+'px');st.setProperty('--top',top+'px');
  const bw=Math.min(vw-8,Math.max(w+2*band+band*1.2,Math.min(vw-8,700))),br=$('bar');br.style.width=bw+'px';
  br.className=bw<620?'s1 s2':bw<820?'s1':'';
  cv.style.width=w+'px';cv.style.height=h+'px';cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);scale=cv.width/W;
  for(const c of [fx,$('led')]){c.width=vw*dpr;c.height=vh*dpr;c.style.width=vw+'px';c.style.height=vh+'px'}
}
addEventListener('resize',resize);new ResizeObserver(()=>resize()).observe(document.documentElement);
function toScreen(x,y){const r=cv.getBoundingClientRect();return [r.left+x*r.width/W,r.top+y*r.height/H]}
function toWorld(e){const r=cv.getBoundingClientRect();return [(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height]}

/* ---------- run flow ---------- */
function startRun(){
  if(S.day!==today()){S.day=today();S.runs=CFG.RUNS}
  if(S.runs<=0){$('out').style.display='flex';return}
  S.runs--;run={score:0,streak:0,shots:0,tier:0};end=null;hint=1;newShot(true);play('kaching',.35,1.4);ui();
}
function newShot(first){
  const h=HSM.hoop(run?run.score:0);tw.from=hoop.x;tw.to=h.cx;tw.t0=t;Object.assign(hp,h,{cx:hoop.x,A:0});hp.next=h;
  ball=null;fadeIn=0;phase='ready';trail.length=0;if(!first)play('tick',.3,1.3);
}
function shoot(dx,dy){
  const p=clamp(-dy/LREF,.55,1.6),xt=(dx/-dy)*1.6,a=HSM.assist(run.score);
  const pe=1+(p-1)*a.p,want=P.hoopX(hp,T+P.D/(P.VZ*pe)),xa=xt+(want-xt)*a.x;
  ball=P.launch(pe,xa);phase='flight';hint=0;run.shots++;play('whoosh',.7,1.15);
}
function onScore(){
  const sw=ball.swish;run.streak=sw?run.streak+1:0;const pts=HSM.points(sw,run.streak,CFG);run.score+=pts;net=1;
  const c=proj(hoop.x,P.HR,P.D);
  floats.push({x:c.x,y:c.y-70,txt:sw?(run.streak>=CFG.FIRE?'ON FIRE! +'+pts:'SWISH! +'+pts):(ball.board&&!ball.rim?'BANK! +'+pts:'+'+pts),col:sw?'#ffd34d':'#fff',t0:t,size:sw?40:32});
  play('chime',.55,1+Math.min(.5,run.score*.015));if(sw)play('sparkle',.5);
  if(run.streak==CFG.FIRE){play('flutter',.5);ledFlash=1}
  for(let i=0;i<(sw?26:14);i++)sparks.push({x:c.x+(Math.random()-.5)*c.s*.3,y:c.y+10,vx:(Math.random()-.5)*260,vy:-80-Math.random()*220,life:.6+Math.random()*.5,t:0,col:run.streak>=CFG.FIRE?'#ff8a2a':'#ffd34d'});
  const tierNow=CFG.TIERS.filter(([s])=>run.score>=s).length;
  if(tierNow>run.tier){run.tier=tierNow;const v=CFG.TIERS[tierNow-1][1];floats.push({x:W/2,y:200,txt:'PRIZE '+short(v)+' LOCKED',col:'#7dffa0',t0:t+.25,size:30});play('kaching',.5,1.2);ledFlash=Math.max(ledFlash,.6)}
  if(run.score>S.best){S.best=run.score}
  ui();
}
function miss(){
  phase='over';const sc=run.score,win=HSM.prize(CFG,sc),nx=HSM.next(CFG,sc);play('vanish',.6);
  if(win>0){S.bal+=win;const [sx,sy]=toScreen(W/2,H*.45);ASFCoins.spray(sx,sy,30,{size:.7});ASFCoins.a2b(sx,sy,win,{target:$('bal'),delay:.5,big:win>=200});play('kaching',.8);setTimeout(()=>play('coins',.6),100);ledFlash=1}
  else play('impact',.6,.8);
  banner(win>0?'NICE RUN!':'MISSED!',win>0?'+'+money(win)+' BONUS CASH':sc+' POINTS',!win);
  end={score:sc,win,next:nx,t0:t};run=null;ui();
  if(S.runs<=0)setTimeout(()=>{if(!run)$('out').style.display='flex'},2600);
}
function banner(txt,amt,red){$('bTxt').textContent=txt;$('bTxt').className=red?'red':'';$('bAmt').textContent=amt||'';$('bAmt').className=red?'lose':'';const b=$('banner');b.classList.remove('on');void b.offsetWidth;b.classList.add('on')}
function go(){if(!started)return;initAudio();if(!run)startRun()}

/* ---------- physics tick ---------- */
function tick(dt){
  T+=dt;
  // hoop: glide to its new spot between shots, then slide if this level moves
  if(phase!='flight'){const u=ease((t-tw.t0)/.45);hp.cx=tw.from+(tw.to-tw.from)*u;if(u>=1&&hp.next&&hp.next.A){Object.assign(hp,hp.next,{cx:tw.to});T=0;hp.next=null}}
  hoop.x=P.hoopX(hp,T);
  if(phase=='ready'||phase=='idle'||phase=='over')fadeIn=Math.min(1,fadeIn+dt*4);
  if(!ball||phase=='ready'||phase=='idle')return;if(phase=='over'){if(ball.h>-1){ball.vh-=P.G*dt;ball.x+=ball.vx*dt;ball.h+=ball.vh*dt;ball.z+=ball.vz*dt;ball.spin+=dt*4}return}
  const n=10;for(let i=0;i<n;i++){hoop.x=P.hoopX(hp,T-dt+dt*(i+1)/n);const ev=P.step(ball,hoop,dt/n);
    if(ev=='rim')play('impact',.3,1.8);else if(ev=='board')play('pop',.5,.7);else if(ev=='score'){phase='scored';onScore()}}
  trail.push({x:ball.x,h:ball.h,z:ball.z});if(trail.length>9)trail.shift();
  if(phase=='scored'&&ball.h<P.HR-.75&&!nextAt)nextAt=t+.25;
  if(nextAt&&t>nextAt){nextAt=0;newShot(false)}
  if(phase=='flight'&&(ball.h<.5&&ball.vh<0&&ball.z>.6||ball.t>3.5||ball.z>P.boardZ()+1.2||Math.abs(ball.x)>3)){miss()}
}

/* ---------- fx overlay ---------- */
function rain(n){for(let i=0;i<n;i++)bills.push({x:Math.random()*innerWidth,y:-40-Math.random()*innerHeight*.6,vy:120+Math.random()*120,rot:Math.random()*6,vr:(Math.random()-.5)*5,sw:Math.random()*6,t:0})}
function fxFrame(dt){
  fc.setTransform(dpr,0,0,dpr,0,0);fc.clearRect(0,0,innerWidth,innerHeight);
  for(let i=bills.length-1;i>=0;i--){const b=bills[i];b.t+=dt;b.y+=b.vy*dt;b.rot+=b.vr*dt;const x=b.x+Math.sin(b.t*3+b.sw)*22;
    fc.save();fc.translate(x,b.y);fc.rotate(b.rot);fc.scale(1,Math.abs(Math.cos(b.t*4+b.sw))*.7+.3);fc.fillStyle='#2f9e4a';fc.fillRect(-22,-12,44,24);fc.strokeStyle='#bff0c8';fc.lineWidth=2;fc.strokeRect(-19,-9,38,18);
    fc.fillStyle='#d9ffe2';fc.font='700 14px Oswald';fc.textAlign='center';fc.textBaseline='middle';fc.fillText('$',0,1);fc.restore();if(b.y>innerHeight+40)bills.splice(i,1)}
  ASFCoins.frame(fc,dt);
}

/* ---------- drawing ---------- */
function rr(c,x,y,w,h,r){c.beginPath();c.roundRect?c.roundRect(x,y,w,h,r):c.rect(x,y,w,h)}
function text(c,s,x,y,size,fill,stroke='#020a24',font='"Russo One"',italic=true){c.font=`${italic?'italic ':''}${size}px ${font}`;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=size*.18;c.strokeStyle=stroke;c.strokeText(s,x,y);c.fillStyle=fill;c.fillText(s,x,y)}
function gold(c,y0,y1){const g=c.createLinearGradient(0,y0,0,y1);g.addColorStop(0,'#fff6c4');g.addColorStop(.5,'#ffd34d');g.addColorStop(1,'#d68f0a');return g}
function drawBG(c){
  if(BG.naturalWidth){const s=Math.max(W/BG.naturalWidth,H/BG.naturalHeight)*1.04,w=BG.naturalWidth*s,h=BG.naturalHeight*s;c.drawImage(BG,W/2-w/2,H-h+20,w,h)}else{c.fillStyle='#0a1a40';c.fillRect(0,0,W,H)}
  const v=c.createRadialGradient(W/2,H*.42,H*.25,W/2,H*.5,W*.7);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(2,8,30,.6)');c.fillStyle=v;c.fillRect(0,0,W,H);
}
function drawBoard(c){
  const B=P.BOARD,bz=P.boardZ(),tl=proj(hoop.x-B.w/2,P.HR+B.above,bz),br=proj(hoop.x+B.w/2,P.HR-B.below,bz),s=tl.s,lw=s/186;
  // support arm from above
  c.fillStyle='#1b2333';c.fillRect(tl.x+(br.x-tl.x)*.3,0,10*lw,tl.y);c.fillRect(br.x-(br.x-tl.x)*.3-10*lw,0,10*lw,tl.y);
  c.save();c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=18;
  rr(c,tl.x,tl.y,br.x-tl.x,br.y-tl.y,6*lw);const g=c.createLinearGradient(tl.x,tl.y,br.x,br.y);g.addColorStop(0,'rgba(210,228,255,.30)');g.addColorStop(.5,'rgba(160,190,240,.14)');g.addColorStop(1,'rgba(210,228,255,.26)');c.fillStyle=g;c.fill();c.restore();
  c.lineWidth=7*lw;c.strokeStyle='#123a8a';c.stroke();c.lineWidth=2.5*lw;c.strokeStyle='#f5b821';rr(c,tl.x+5*lw,tl.y+5*lw,br.x-tl.x-10*lw,br.y-tl.y-10*lw,4*lw);c.stroke();
  // glare
  c.save();c.globalAlpha=.18;c.fillStyle='#fff';c.beginPath();c.moveTo(tl.x+(br.x-tl.x)*.55,tl.y+6*lw);c.lineTo(tl.x+(br.x-tl.x)*.72,tl.y+6*lw);c.lineTo(tl.x+(br.x-tl.x)*.5,br.y-6*lw);c.lineTo(tl.x+(br.x-tl.x)*.33,br.y-6*lw);c.fill();c.restore();
  // shooter's square above the rim
  const sq0=proj(hoop.x-.295,P.HR+.48,bz),sq1=proj(hoop.x+.295,P.HR+.06,bz);c.lineWidth=5*lw;c.strokeStyle='#fff';c.strokeRect(sq0.x,sq0.y,sq1.x-sq0.x,sq1.y-sq0.y);
  if(logo.naturalWidth){const lw2=(br.x-tl.x)*.22,lh=lw2*logo.naturalHeight/logo.naturalWidth;c.globalAlpha=.9;c.drawImage(logo,(tl.x+br.x)/2-lw2/2,tl.y+9*lw,lw2,lh);c.globalAlpha=1}
  // bracket to the rim
  const rb=proj(hoop.x,P.HR,P.D+P.R),bb=proj(hoop.x,P.HR,bz);c.fillStyle='#2a2f3a';c.fillRect(rb.x-14*lw,bb.y-6*lw,28*lw,rb.y-bb.y+10*lw);
}
// rim ellipse and net (back = far half, front = near half)
function rimGeom(){const c=proj(hoop.x,P.HR,P.D);return {cx:c.x,cy:c.y,rw:P.R*c.s,rh:P.R*K,s:c.s}}
function netPts(g){
  const N=14,L=.46*g.s,rings=[],sway=net*Math.sin(t*22)*.08;
  for(let r=0;r<4;r++){const u=r/3,sc=1-.38*u-net*.12*Math.sin(Math.PI*u),y=g.cy+L*u*(1+net*.18),pts=[];
    for(let i=0;i<N;i++){const a=(i+(r%2)*.5)/N*Math.PI*2;pts.push({x:g.cx+g.rw*sc*Math.cos(a)+sway*g.rw*u,y:y+g.rh*sc*Math.sin(a),far:Math.sin(a)<0})}rings.push(pts)}
  return rings;
}
function drawNet(c,g,front){
  const R=netPts(g),N=R[0].length;c.lineWidth=Math.max(1,1.6*g.s/200);c.strokeStyle=front?'rgba(255,255,255,.92)':'rgba(220,226,240,.55)';c.beginPath();
  for(let r=0;r<3;r++)for(let i=0;i<N;i++){const a=R[r][i],b1=R[r+1][i],b2=R[r+1][(i+(r%2?1:N-1))%N];
    for(const b of [b1,b2])if((a.far&&b.far)!=front||(!a.far&&!b.far)==front){if(front==(!a.far||!b.far)){c.moveTo(a.x,a.y);c.lineTo(b.x,b.y)}}}
  c.stroke();
}
function drawRim(c,g,front){
  c.save();c.lineCap='round';c.lineWidth=Math.max(3,7*g.s/200);
  const gr=c.createLinearGradient(g.cx-g.rw,0,g.cx+g.rw,0);gr.addColorStop(0,'#b33a0e');gr.addColorStop(.45,'#ff7a2a');gr.addColorStop(.6,'#ffb070');gr.addColorStop(1,'#a8320b');
  c.strokeStyle=front?gr:'#8a2c0a';c.beginPath();c.ellipse(g.cx,g.cy,g.rw,g.rh,0,front?0:Math.PI,front?Math.PI:Math.PI*2);c.stroke();c.restore();
}
function drawBall(c){
  let x=0,h=P.H0,z=0,rot=0,al=1;
  if(ball){x=ball.x;h=ball.h;z=ball.z;rot=ball.spin}else{h=P.H0+Math.sin(t*3)*.015;al=fadeIn;
    if(drag){const d=Math.min(1,Math.max(0,(drag.y0-drag.y)/LREF));h-=d*.05}}
  const p=proj(x,h,z),r=P.BR*p.s;
  // trail
  if(ball&&phase!='idle')trail.forEach((q,i)=>{const pp=proj(q.x,q.h,q.z);c.globalAlpha=(i/trail.length)*.22;c.fillStyle=run&&run.streak>=CFG.FIRE?'#ff7a1a':'#ffd34d';c.beginPath();c.arc(pp.x,pp.y,P.BR*pp.s*(.5+.5*i/trail.length),0,7);c.fill()});
  c.globalAlpha=al;
  if(run&&run.streak>=CFG.FIRE){c.save();c.globalCompositeOperation='lighter';const g=c.createRadialGradient(p.x,p.y,r*.6,p.x,p.y,r*2.2);g.addColorStop(0,'rgba(255,140,30,.8)');g.addColorStop(1,'rgba(255,60,0,0)');c.fillStyle=g;c.beginPath();c.arc(p.x,p.y,r*2.2,0,7);c.fill();c.restore()}
  if(!ball){c.save();c.globalAlpha=.35*al;c.fillStyle='#000';c.beginPath();c.ellipse(p.x,p.y+r*1.05,r*.9,r*.22,0,0,7);c.fill();c.restore()}
  if(BALL.naturalWidth){c.save();c.translate(p.x,p.y);c.rotate(rot);c.drawImage(BALL,-r,-r,2*r,2*r);c.restore()}
  else{c.fillStyle='#d4661c';c.beginPath();c.arc(p.x,p.y,r,0,7);c.fill()}
  c.globalAlpha=1;
  return {p,r};
}
function drawHUD(c){
  const sc=run?run.score:end?end.score:0;
  const HX=118;rr(c,HX-92,18,184,150,16);c.fillStyle='rgba(3,11,36,.72)';c.fill();c.lineWidth=2;c.strokeStyle='rgba(245,184,33,.6)';c.stroke();
  text(c,String(sc),HX,66,64,gold(c,38,94));text(c,'POINTS',HX,106,14,'#cfe0ff','#020a24','Oswald',false);
  // fire meter
  if(run){const st=Math.min(CFG.FIRE,run.streak),on=run.streak>=CFG.FIRE;
    for(let i=0;i<CFG.FIRE;i++){c.beginPath();c.arc(HX-24+i*24,128,7,0,7);c.fillStyle=i<st?(on?'#ff7a1a':'#ffd34d'):'rgba(255,255,255,.18)';c.fill()}
    text(c,on?'ON FIRE · x2':'SWISH STREAK',HX,150,on?16:12,on?'#ff9a4a':'#8ea2d4','#020a24',on?'"Russo One"':'Oswald',on)}
  // prize tiers
  const x0=W-178,w=164,rh=30,n=CFG.TIERS.length,y1=H-42;
  c.font='600 12px Oswald';c.textAlign='center';c.fillStyle='#cfe0ff';c.fillText('SCORE · BONUS CASH',x0+w/2,y1-(n-1)*(rh+4)-rh/2-12);
  CFG.TIERS.forEach(([s,v],i)=>{const y=y1-i*(rh+4),got=sc>=s,nx=!got&&(i==0||sc>=CFG.TIERS[i-1][0]);
    c.save();if(nx&&run){c.shadowColor='#ffd34d';c.shadowBlur=10+5*Math.sin(t*5)}
    rr(c,x0,y-rh/2,w,rh,9);c.fillStyle=got?'#1f8a43':nx?'rgba(245,184,33,.9)':'rgba(3,11,36,.8)';c.fill();c.shadowBlur=0;c.lineWidth=1.5;c.strokeStyle=got?'#7dffa0':nx?'#fff3b0':'rgba(255,255,255,.18)';c.stroke();
    c.font='600 13px Oswald';c.textAlign='left';c.textBaseline='middle';c.fillStyle=nx?'#1a1300':'#dfe8ff';c.fillText(s+' PTS',x0+10,y+1);
    c.font='italic 16px "Russo One"';c.textAlign='right';c.fillStyle=nx?'#1a1300':got?'#fff':'#ffd34d';c.fillText(short(v),x0+w-10,y+1);c.restore()});
}
function drawEnd(c){
  if(!end||run)return;const u=ease((t-end.t0-.4)/.4);if(u<=0)return;
  const w=430,h=150,x=W/2-w/2-60,y=H*.55-h/2+(1-u)*20;c.save();c.globalAlpha=u;
  rr(c,x,y,w,h,16);c.fillStyle='rgba(3,11,36,.9)';c.fill();c.lineWidth=2.5;c.strokeStyle=end.win?'#f5b821':'#e2273a';c.stroke();
  text(c,'RUN OVER · '+end.score+' POINTS',x+w/2,y+28,22,gold(c,y+16,y+40));
  c.font='600 16px Oswald';c.textAlign='center';c.fillStyle='#dfe8ff';
  c.fillText(end.win?'You won '+money(end.win)+' Bonus Cash':'No prize this time',x+w/2,y+64);
  if(end.next){const need=end.next[0]-end.score;c.fillStyle='#ffd34d';c.fillText('So close: '+need+' more point'+(need>1?'s':'')+' would have paid '+short(end.next[1]),x+w/2,y+92)}
  c.fillStyle='#8ea2d4';c.font='600 14px Oswald';c.fillText('Best '+S.best+' · press PLAY for another run',x+w/2,y+122);c.restore();
}
function draw(dt){
  const c=cx;c.setTransform(scale,0,0,scale,0,0);
  if(shake>.3){shake*=Math.pow(.004,dt);c.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake)}
  drawBG(c);drawBoard(c);
  const g=rimGeom();drawRim(c,g,false);drawNet(c,g,false);
  const behind=ball&&(ball.z>P.D-.03||ball.inNet);
  if(behind)drawBall(c);
  drawNet(c,g,true);drawRim(c,g,true);
  net=Math.max(0,net-dt*1.6);
  if(!behind&&(ball||phase=='ready'||phase=='idle'||phase=='over'))drawBall(c);
  // sparks
  for(let i=sparks.length-1;i>=0;i--){const s=sparks[i];s.t+=dt;s.vy+=500*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;if(s.t>s.life){sparks.splice(i,1);continue}c.globalAlpha=1-s.t/s.life;c.fillStyle=s.col;c.beginPath();c.arc(s.x,s.y,3,0,7);c.fill()}c.globalAlpha=1;
  drawHUD(c);
  // swipe hint
  if(phase=='ready'&&hint&&!drag){const b=proj(0,P.H0,0),k=(t*1.1)%1;c.save();c.globalAlpha=Math.sin(k*Math.PI);
    c.strokeStyle='#ffd34d';c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(b.x+70,b.y+20);c.lineTo(b.x+70,b.y+20-160*k);c.stroke();
    c.fillStyle='#ffd34d';c.beginPath();c.moveTo(b.x+58,b.y+8-160*k);c.lineTo(b.x+70,b.y-10-160*k);c.lineTo(b.x+82,b.y+8-160*k);c.fill();c.restore();
    text(c,'SWIPE UP TO SHOOT',b.x,b.y-82,22,'#fff')}
  if(drag){c.save();c.strokeStyle='rgba(255,211,77,.5)';c.setLineDash([6,8]);c.lineWidth=3;c.beginPath();c.moveTo(drag.x0,drag.y0);c.lineTo(drag.x,drag.y);c.stroke();c.restore()}
  if(phase=='idle')text(c,'PRESS PLAY',W/2-60,H*.55,36,gold(c,H*.55-18,H*.55+18));
  drawEnd(c);
  for(let i=floats.length-1;i>=0;i--){const f=floats[i],age=t-f.t0;if(age<0)continue;if(age>1.3){floats.splice(i,1);continue}
    c.save();c.globalAlpha=Math.min(1,(1.3-age)*2.5);c.translate(f.x,f.y-age*50);const k=1+.3*Math.max(0,.2-age)/.2;c.scale(k,k);text(c,f.txt,0,0,f.size||26,f.col);c.restore()}
}

/* ---------- loop ---------- */
let last=performance.now();
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;ledFlash=Math.max(0,ledFlash-dt*.6);
  {const tgt=S.bal-ASFCoins.held;if(shown!==tgt){const d=tgt-shown;shown=Math.abs(d)<2?tgt:shown+Math.sign(d)*Math.max(1,Math.abs(d)*dt*6);$('bal').textContent=money(Math.round(shown))}}
  tick(dt);draw(dt);
  lc.setTransform(dpr,0,0,dpr,0,0);lc.clearRect(0,0,innerWidth,innerHeight);
  ASFFrame.draw(lc,{board:cv.getBoundingClientRect(),bar:$('bar').getBoundingClientRect(),band,tabH,logo,title:'Hot Shot',t,gold:!!(run&&run.streak>=CFG.FIRE),flash:ledFlash});
  fxFrame(dt);requestAnimationFrame(frame);
}

/* ---------- input: swipe up from anywhere in the lower part of the court ---------- */
cv.addEventListener('pointerdown',e=>{
  if(!started)return;initAudio();
  if(!run&&phase!='flight'){go();return}
  if(phase!='ready'||fadeIn<.6)return;const [x,y]=toWorld(e);if(y<H*.35)return;
  drag={x0:x,y0:y,x,y,id:e.pointerId};cv.setPointerCapture(e.pointerId);
});
cv.addEventListener('pointermove',e=>{if(!drag)return;const [x,y]=toWorld(e);drag.x=x;drag.y=y});
const release=e=>{if(!drag)return;const d=drag;drag=null;const dx=d.x-d.x0,dy=d.y-d.y0;if(dy<-35&&phase=='ready')shoot(dx,dy)};
cv.addEventListener('pointerup',release);cv.addEventListener('pointercancel',()=>drag=null);
addEventListener('keydown',e=>{if(!started)return;if(e.code=='Space'||e.code=='Enter'){e.preventDefault();if(!run)go();else if(phase=='ready')shoot(0,-LREF)}});
$('go').onclick=go;
$('snd').onclick=()=>{initAudio();setMute(!muted)};
$('gear').onclick=()=>{initAudio();play('click',.6);$('menu').classList.add('on')};
$('closeM').onclick=()=>{play('click',.6);$('menu').classList.remove('on')};
$('play').onclick=()=>{initAudio();started=true;$('start').style.display='none';play('impact',.5);setTimeout(()=>play('sparkle',.4),200);startRun()};
$('refill').onclick=()=>{S.runs=CFG.RUNS;$('out').style.display='none';play('kaching',.6);ui()};

function start(){
  try{const ls=JSON.parse(localStorage.getItem('asf_hotshot')||'null');if(ls)Object.assign(S,ls)}catch(e){}
  if(!(S.bal>=0))S.bal=0;if(!(S.runs>=0))S.runs=CFG.RUNS;if(!S.day)S.day=today();if(!(S.best>=0))S.best=0;
  shown=S.bal;$('bal').textContent=money(S.bal);$('tcfg').style.display=CFG.custom?'block':'none';
  setMute((()=>{try{return localStorage.getItem('asf_mute')==='1'}catch(e){return false}})());resize();ui();requestAnimationFrame(frame);
}
// test hook (debug only): window.__hs.shoot(dx,dy)
window.__hs={shoot:(dx,dy)=>{if(phase=='ready')shoot(dx,dy)},state:()=>({phase,score:run?run.score:null,end,hx:hoop.x})};
start();
}
