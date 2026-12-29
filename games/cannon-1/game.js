// ASFlingo game page. Board = physics.js, layout = config.js (Back Office designer), looks = draw.js.
{
const B=BOARD,D=LDRAW,SCREENS=LINGO.boards(),{W,H,R}=B;
const HOLE=LART.hole,STG=LART.stage,HX=D.HEX;
const FEES=[10,25,50,100,200,500],SPORTS=Object.keys(LINGO.SPORTS);
const topOf=L=>Math.max(0,...L.filter(m=>typeof m=='number'));
// the board in play. Every sport has its own screen, so all of this changes together in setBoard()
let C,SRC,N,SW,MULT,GOLD,POT,ROUND,GROUND,GPRICE,TOP,GTOP,TARGETS,HASJP,HASCARD,slotFlash;
function setBoard(sport){
  ({cfg:C,src:SRC}=SCREENS[sport]);B.setup(C);N=B.SLOTS;SW=B.SW;({MULT,GOLD,POT,ROUND,GROUND,GPRICE}=C);TOP=topOf(MULT);GTOP=topOf(GOLD);slotFlash=new Array(N).fill(0);
  TARGETS=B.ITEMS.map((o,i)=>o.kind=='target'?i:-1).filter(i=>i>=0);HASJP=TARGETS.length>0&&MULT.includes('JP');HASCARD=B.ITEMS.some(o=>o.kind=='card');
}
setBoard(SPORTS[0]);
const $=id=>document.getElementById(id);
const cv=$('cv'),cx=cv.getContext('2d'),fx=$('fx'),fc=fx.getContext('2d'),BG=document.createElement('canvas');

/* ---------- state ---------- */
let S={bal:5000,bonus:0,xp:0,lvl:1,fee:3,sport:'basketball',mode:'normal',left:ROUND,gfee:250,pot:POT.BASE,free:0,cards:0,packs:0,lit:[],rounds:{}};
// a round belongs to its sport: leaving for another sport parks it, coming back resumes it
const ROUNDKEYS=['mode','left','gfee','pot','free','cards','lit','sig'],fresh=()=>({mode:'normal',left:ROUND,gfee:250,pot:POT.BASE,free:0,cards:0,lit:[],sig:''});
const park=()=>{S.rounds[S.sport]=Object.fromEntries(ROUNDKEYS.map(k=>[k,S[k]]))};
function fixRound(){
  const f=fresh();for(const k of ['left','gfee','free','cards'])if(!(S[k]>=0))S[k]=f[k];if(S.mode!='golden')S.mode='normal';if(!(S.pot>0))S.pot=POT.BASE;if(S.free>S.left)S.free=0;S.cards=Math.min(S.cards,C.CARDS-1);
  // lit targets belong to one layout: forget them when the board changed
  const sig=TARGETS.join()+'|'+C.NAME;if(S.sig!==sig||!Array.isArray(S.lit))S.lit=[];S.sig=sig;S.lit=S.lit.filter(i=>TARGETS.includes(i));
  $('tcfg').textContent=(SRC=='link'?'SHARED LAYOUT: ':'TEST LAYOUT: ')+C.NAME;$('tcfg').style.display=SRC=='default'?'none':'block';
}
let nextSport=null,swap=0;
function pickSport(s){if(s==S.sport){nextSport=null;return ui()}nextSport=s;if(flying())ui();else switchSport()}
function switchSport(){
  const s=nextSport;nextSport=null;if(!s||s==S.sport)return;
  park();S.sport=s;setBoard(s);Object.assign(S,fresh(),S.rounds[s]);fixRound();
  balls.length=floats.length=sparks.length=party.length=0;offerOpen=false;$('offer').classList.remove('on');boost=goldMode()?1:0;swap=1;paintBG();ui();if(started)say(LINGO.SPORTS[s].name.toUpperCase());
  if(started&&S.left<=0)openOffer();
}
let offerOpen=false,boost=0,lastBump=0;const floats=[],sparks=[];
ASFCoins.load('../../shared/img/coin.webp');
const balls=[],coins=[],bills=[];
let shownB=S.bonus,shownC=S.bal,t=0,recoil=0,flash=0,started=false,shake=0;
const flying=()=>balls.filter(b=>!b.done).length,shots=()=>balls.filter(b=>!b.done&&!b.kid).length;
const goldNext=()=>S.mode=='golden'?S.left>0:S.left==1;
const goldMode=()=>S.mode=='golden'||offerOpen||goldNext()||balls.some(b=>b.gold&&!b.done);
// stake a ball pays on; a Golden Round costs GPRICE x stake per ball but pays on the plain stake
const curFee=()=>S.mode=='golden'?S.gfee:FEES[S.fee];
const jpReady=()=>HASJP&&TARGETS.every(i=>S.lit.includes(i));

/* ---------- audio ---------- */
const SFX=['tick','pop','whoosh','impact','kaching','coins','chime','flutter','sparkle','click','lock','vanish'];
let ac=null,master,sfxG,musG,buf={},muted=false,lastTick=0;
async function load(n,p){try{const r=await fetch(p);buf[n]=await ac.decodeAudioData(await r.arrayBuffer())}catch(e){}}
function initAudio(){
  if(ac)return ac.resume();
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  ac=new AC();master=ac.createGain();master.connect(ac.destination);
  sfxG=ac.createGain();sfxG.gain.value=.75;
  // soft bus: takes the edge off the top end and evens out moments when many sounds overlap
  const lpf=ac.createBiquadFilter(),cmp=ac.createDynamicsCompressor();lpf.type='lowpass';lpf.frequency.value=5200;lpf.Q.value=.4;cmp.threshold.value=-22;cmp.ratio.value=5;cmp.attack.value=.004;cmp.release.value=.18;sfxG.connect(lpf);lpf.connect(cmp);cmp.connect(master);
  musG=ac.createGain();musG.gain.value=.14;musG.connect(master);
  SFX.forEach(n=>load(n,'../../shared/sfx/soft/'+n+'.mp3'));
  load('music','../../shared/music.mp3?v=2').then(()=>{if(!buf.music)return;const s=ac.createBufferSource();s.buffer=buf.music;s.loop=true;s.connect(musG);s.start()});
  setMute(muted);
}
// pitch steps stay in the key of the music
const PENTA=[.75,.84375,1,1.125,1.25,1.5,1.6875,2],inKey=r=>PENTA.reduce((a,b)=>Math.abs(b-r)<Math.abs(a-r)?b:a);
function play(n,vol=1,rate=1){if(!ac||!buf[n])return;rate=inKey(rate);const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[n];s.playbackRate.value=rate;g.gain.value=vol;s.connect(g);g.connect(sfxG);s.start()}
const ICON={on:'<svg viewBox="0 0 24 24" fill="none" stroke="#ffd34d" stroke-width="2"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#ffd34d"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>',off:'<svg viewBox="0 0 24 24" fill="none" stroke="#8ea2d4" stroke-width="2"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#8ea2d4"/><path d="M17 9l5 6M22 9l-5 6"/></svg>'};
function setMute(m){muted=m;try{localStorage.setItem('asf_mute',m?'1':'0')}catch(e){}if(master)master.gain.value=m?0:1;$('snd').innerHTML=(m?ICON.off:ICON.on)+(m?'OFF':'ON');$('snd').setAttribute('aria-pressed',m);$('snd').setAttribute('aria-label',m?'Sound off':'Sound on')}
setMute((()=>{try{return localStorage.getItem('asf_mute')==='1'}catch(e){return false}})());

// the card pack bar; its count belongs to the round of each sport, so it follows S
const K=ASFCards({get need(){return C.CARDS},state:()=>S,play:(n,v,r)=>play(n,v,r),save:()=>save()});

/* ---------- ui ---------- */
const money=c=>'$'+(c/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}),short=D.short;
function ui(){
  const gold=goldNext()||offerOpen,f=curFee(),golden=S.mode=='golden';
  $('fee').textContent=short(FEES[S.fee]);$('maxv').textContent=short(Math.round(f*(gold?GTOP:TOP)));
  const label=S.left<=0?'NEXT »':S.free>0&&!golden?'FREE »':'FIRE »';$('fire').textContent=label;$('thumb').textContent=label.replace(' »','');
  $('ballsL').textContent=golden?'GOLDEN ROUND':'BALLS LEFT';$('ballsC').classList.toggle('gold',gold);
  const n=Math.max(golden?GROUND:ROUND,S.left);$('balls').textContent=S.left+'/'+n;
  $('dots').innerHTML=n>10?'':Array.from({length:Math.min(n,10)},(_,i)=>`<i class="${golden||i==0?'g':S.sport}${i<S.left?'':' off'}"></i>`).join('');
  $('plL').textContent=HASJP?'JACKPOT':gold?'GOLD TOP PRIZE':'TOP PRIZE';$('plV').textContent=money(Math.round(f*(HASJP?C.JP:gold?GTOP:TOP)));
  const pips=(k,m,txt)=>(m<=8?Array.from({length:m},(_,i)=>`<i class="${i<k?'on':''}"></i>`).join(''):'')+`<b>${txt}</b>`;
  if(HASCARD)K.ui();
  else{$('prL').textContent='LEVEL '+S.lvl;$('prP').innerHTML=pips(Math.floor(S.xp/(S.lvl*100)*5),5,S.xp+' XP')}
  $('info').classList.toggle('on',HASJP);$('info').classList.toggle('ready',jpReady());
  if(HASJP)$('inA').textContent=jpReady()?'ALL TARGETS LIT':S.lit.length+'/'+TARGETS.length+' TARGETS LIT';
  const need=S.lvl*100;$('lvl').textContent='LVL '+S.lvl;$('xpt').textContent=S.xp+'/'+need;$('fill').style.width=Math.min(100,S.xp/need*100)+'%';
  const on=nextSport||S.sport;for(const el of [$('sports'),$('sport0')])el.innerHTML=SPORTS.map(s=>`<button data-s="${s}" aria-pressed="${s==on}"><i class="${s}"></i><span>${LINGO.SPORTS[s].name}</span></button>`).join('');
  $('scrN').textContent=SCREENS[on].cfg.NAME;
  save();
}
function save(){park();try{localStorage.setItem('asf_cannon1',JSON.stringify(S))}catch(e){}}

/* ---------- layout ---------- */
let scale=1,dpr=1;
function paintBG(){BG.width=cv.width;BG.height=cv.height;const c=BG.getContext('2d');ASFStage.base(c,scale);D.surface(c,B,S.sport,ASFStage.X);D.rail(c,B)}
function resize(){
  dpr=Math.min(2,window.devicePixelRatio||1);const vw=innerWidth,vh=innerHeight,ar=STG[0]/STG[1];
  const w=Math.min(vw,vh*ar),h=w/ar,tall=vh-h>150,gut=(vw-w)/2,st=$('stage').style;
  const y=tall?Math.max(0,(vh-h)*.32):(vh-h)/2;st.setProperty('--u',w/100+'px');ASFStage.use(cv);const e=ASFStage.wide(w,h,vw,true,W,dpr)/* the board keeps its own layout: no side panels */;st.width=w+2*e+'px';st.height=h+'px';st.left=gut-e+'px';st.top=y+'px';
  const k=w/STG[0],bx=HOLE[0]*k-1,by=HOLE[1]*k-1,bw=HOLE[2]*k+2+2*e,bh=HOLE[3]*k+2;
  Object.assign(cv.style,{left:bx+'px',top:by+'px',width:bw+'px',height:bh+'px'});cv.width=Math.round(bw*dpr);cv.height=Math.round(bh*dpr);scale=cv.width/(W+2*ASFStage.X);
  const th=$('thumb').style,small=w<760;
  if(small&&tall){const s=Math.min(130,vh-y-h-24);Object.assign(th,{display:'grid',width:s+'px',height:s+'px',left:(vw-s)/2+'px',top:y+h+(vh-y-h-s)*.4+'px',fontSize:s*.26+'px'})}
  else if(small&&gut-e>66){const s=Math.min(96,gut-14);Object.assign(th,{display:'grid',width:s+'px',height:s+'px',left:vw-gut+(gut-s)/2+'px',top:vh-s-18+'px',fontSize:s*.26+'px'})}
  else th.display='none';
  fx.width=vw*dpr;fx.height=vh*dpr;fx.style.width=vw+'px';fx.style.height=vh+'px';paintBG();
}
addEventListener('resize',resize);
function toScreen(x,y){return ASFStage.toScreen(x,y,W,H)}

/* ---------- play ---------- */
function fire(){
  if(!started)return;
  initAudio();
  if(offerOpen||nextSport)return;
  if(S.left<=0){if(!flying())openOffer();return}
  if(shots()>=3||K.isOpen())return;
  const golden=S.mode=='golden',f=curFee();
  if(!golden&&S.free>0)S.free--;
  else if(!golden){
    if(S.bonus+S.bal<f){if(!balls.length)$('out').style.display='flex';return}
    const fromB=Math.min(S.bonus,f);S.bonus-=fromB;S.bal-=f-fromB;
  }
  const gold=goldNext();S.left--;S.pot=Math.round((S.pot+POT.ADD)*1000)/1000;
  balls.push(B.spawn(t,{fee:f,sport:S.sport,gold,trail:[],done:0,mul:1}));
  if(gold){play('sparkle',.6);play('chime',.4,1.2)}
  if(goldNext()&&!golden)setTimeout(()=>{play('chime',.5);play('sparkle',.4)},500);
  recoil=1;flash=1;play('whoosh',.7,1.1);play('impact',.35,1.25);
  S.xp+=10;checkLvl();ui();
}
function checkLvl(){const need=S.lvl*100;if(S.xp>=need){S.xp-=need;S.lvl++;floatTxt(W/2,118,'LEVEL '+S.lvl,HX.gold);play('chime',.6);setTimeout(()=>play('sparkle',.5),250)}}
function onPeg(p,v){p.f=1;const now=performance.now();if(now-lastTick>55&&v>80){lastTick=now;play('tick',.14+Math.min(.16,v/4000),PENTA[1+Math.floor(Math.random()*5)])}}
const PL={[HX.gold]:'gold',[HX.green]:'green',[HX.purple]:'purple'};
function floatTxt(x,y,txt,col){floats.push({x:Math.max(90,Math.min(W-90,x)),y:Math.max(100,y),txt,col,t0:t})}
function spark(x,y,col,n){for(let i=0;i<n;i++){const a=Math.random()*6.3,s=60+Math.random()*220;sparks.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:.35+Math.random()*.3,t:0,col})}}
function onItem(b,o,i,first){
  o.f=1;const now=performance.now(),bump=o.kind=='bump';
  if(now-lastBump>60){lastBump=now;play('pop',bump?.7:.5,bump?.9+Math.random()*.2:1.25+Math.random()*.2);if(bump)play('impact',.18,1.5)}
  spark(b.x,b.y,HX[o.color],bump?10:5);
  if(!first||bump)return;
  if(o.kind=='ball'&&o.rest>0){delete b.got[i];return}  // still resting: this ball may come back for it
  const top=o.y-o.r-14,[sx,sy]=toScreen(o.x,o.y);
  if(o.kind=='pot'||o.kind=='cash'){
    const win=Math.round(b.fee*(o.kind=='pot'?S.pot:o.v));if(o.kind=='pot')S.pot=POT.BASE;if(win>0){S.bonus+=win;S.xp+=5;
    coinsHome(sx,sy,win,o.kind=='pot'?8:5);spark(o.x,o.y,HX.gold,o.kind=='pot'?26:12);play(o.kind=='pot'?'kaching':'coins',.55)}
  }else if(o.kind=='ball'){
    // the ball splits in two right here, then the item rests before it can work again
    const room=Math.min(o.v,24-balls.length);for(let q=0;q<room;q++)balls.push(Object.assign(B.split(b),{trail:[]}));o.rest=C.COOL;
    floatTxt(o.x,top,'+'+o.v+(o.v==1?' BALL':' BALLS'),HX.green);spark(b.x,b.y,HX.green,26);play('chime',.6,1.1);play('pop',.6,1.3);setTimeout(()=>play('sparkle',.4),150);
  }else if(o.kind=='mult'){
    b.mul*=o.v;floatTxt(o.x,top,'×'+o.v+' PRIZE',HX.purple);play('sparkle',.6);play('chime',.4,1.3);
  }else if(o.kind=='target'){
    if(!S.lit.includes(i)){S.lit.push(i);const r=jpReady();floatTxt(o.x,top,r?'JACKPOT OPEN!':'TARGET LIT!',HX.green);spark(o.x,o.y,HX.green,24);play('lock',.7);play('chime',.6,1+.15*S.lit.length);if(r){play('sparkle',.7);shake=1}}
  }else if(o.kind=='card'){
    play('flutter',.5);K.collect([[sx,sy,o.r*ASFStage.px(W)]]);
  }
  checkLvl();ui();
}
function say(txt){ASFStage.say(txt)}
// money goes home as coins, no amount popups
function coinsHome(x,y,win,n){ASFCoins.fly(x,y,win,{target:$('bonus'),n,size:Math.max(8,innerWidth*.0095),spread:Math.max(16,innerWidth*.02),onHome:()=>{const now=performance.now();if(now-lastTick>80){lastTick=now;play('tick',.22,1.5+Math.random()*.5)}}})}
const nudge=el=>{el.classList.remove('a2b-hit');void el.offsetWidth;el.classList.add('a2b-hit')};
// small celebration on the chute itself. lv 0 = tiny win, 1 = small, 2 = good, 3 = big, 4 = top prize or jackpot
const party=[];
function celebrate(k,lv,col){
  const x=k*SW+SW/2,y=B.SLOT_TOP;party.push({x,y,lv,col,t:0,d:.55+lv*.22});spark(x,y,col,6+lv*9);
  if(lv>=2)for(let i=0;i<14*(lv-1);i++){const a=-Math.PI/2+(Math.random()-.5)*1.3,s=220+Math.random()*(180+lv*70);sparks.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:.8+Math.random()*.6,t:0,col:[col,'#ffffff',HX.gold,HX.cyan][i%4],conf:3+Math.random()*3,rot:Math.random()*6})}
}
function land(b){
  b.done=1;b.fade=1;
  const k=B.slotOf(b),L=b.gold?GOLD:MULT,m0=L[k];const x=k*SW+SW/2,[sx,sy]=toScreen(x,B.SLOT_TOP+16);
  if(m0==='B2'){
    slotFlash[k]=1;S.left+=2;if(S.mode!='golden')S.free+=2;celebrate(k,1,HX.green);nudge($('ballsC'));play('chime',.7);play('pop',.6);setTimeout(()=>play('sparkle',.5),200);
  }else if(m0==='JP'&&jpReady()){
    const win=Math.round(b.fee*C.JP);S.lit=[];S.bonus+=win;S.xp+=120;slotFlash[k]=1;celebrate(k,4,HX.gold);coinsHome(sx,sy,win,36);say('JACKPOT!');shake=1.2;rain(50);
    play('impact',.8);play('kaching',.9);[350,800].forEach((d,i)=>setTimeout(()=>{play('kaching',.6,1+i*.1);play('coins',.7)},d));setTimeout(()=>play('flutter',.7),400);
  }else if(m0==='JP'){
    slotFlash[k]=.25;floatTxt(x,B.SLOT_TOP-26,'LIGHT '+(TARGETS.length-S.lit.length)+' MORE','#c5d2ee');play('lock',.5,.8);
  }else if(m0===0){play('vanish',.4)}
  else{
    const m=m0*b.mul,win=Math.round(b.fee*m),lv=m>=TOP||m>=GTOP?4:m>=3?3:m>=1?2:m>=.5?1:0;S.bonus+=win;
    slotFlash[k]=.4+lv*.15;celebrate(k,lv,HX[D.cupColor(m,b.gold?GTOP:TOP)]);coinsHome(sx,sy,win,[2,4,8,15,28][lv]);S.xp+=[2,4,10,40,80][lv];
    if(lv>=2){play('kaching',.45+lv*.1);setTimeout(()=>play('coins',.55),60)}else{play('pop',.55,1+lv*.15);play('coins',.22,1.2)}
    if(lv>=3)setTimeout(()=>play('sparkle',.6),250);
    if(lv==4){shake=.6;rain(26);setTimeout(()=>play('impact',.5),120);setTimeout(()=>play('kaching',.7,1.15),650)}
  }
  checkLvl();ui();
  if(S.left<=0&&!flying())setTimeout(()=>{if(S.left<=0&&!flying())openOffer()},1500);
  else if(S.bal+S.bonus<FEES[0]&&S.free<=0&&S.mode!='golden')setTimeout(()=>{if(!flying())$('out').style.display='flex'},1600);
}
function openOffer(){
  if(offerOpen||K.busy()||K.pending())return void(offerOpen||setTimeout(()=>{if(S.left<=0&&!flying())openOffer()},600));offerOpen=true;S.mode='normal';S.lit=[];
  const f=FEES[S.fee],price=Math.round(f*GPRICE*GROUND);
  $('oTxt').textContent='Every chute just went up. Golden Round: '+GROUND+' gold balls, top prize '+short(Math.round(f*GTOP))+'.';
  $('buyG').textContent='GOLDEN ROUND · '+money(price);$('buyG').disabled=S.bal+S.bonus<price;
  $('newR').textContent='No thanks, new round of '+ROUND+' balls';
  $('offer').classList.add('on');play('chime',.6);setTimeout(()=>play('sparkle',.5),600);ui();
}
function closeOffer(){offerOpen=false;$('offer').classList.remove('on');ui()}

/* ---------- fx: coins + bills ---------- */
function burst(x,y,n,home){
  const pb=$('bcoin').getBoundingClientRect();
  for(let i=0;i<n;i++){const a=-Math.PI/2+(Math.random()-.5)*2.2,s=280+Math.random()*480;
    coins.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:0,r:8+Math.random()*6,spin:Math.random()*6,home:home&&i%2==0,tx:pb.left+pb.width/2,ty:pb.top+pb.height/2,delay:.45+Math.random()*.35})}
}
function rain(n){for(let i=0;i<n;i++)bills.push({x:Math.random()*innerWidth,y:-40-Math.random()*innerHeight*.6,vy:120+Math.random()*120,rot:Math.random()*6,vr:(Math.random()-.5)*5,sw:Math.random()*6,t:0})}
function drawCoin(c,x,y,r,sx){
  c.save();c.translate(x,y);c.scale(sx,1);
  const g=c.createRadialGradient(-r*.3,-r*.35,r*.1,0,0,r);g.addColorStop(0,'#fff6c4');g.addColorStop(.4,'#ffd34d');g.addColorStop(1,'#c98a0b');
  c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,7);c.fill();c.strokeStyle='#a86d05';c.lineWidth=r*.14;c.beginPath();c.arc(0,0,r*.72,0,7);c.stroke();
  c.fillStyle='#8a5600';c.font=`700 ${r*1.1}px Oswald`;c.textAlign='center';c.textBaseline='middle';c.fillText('$',0,r*.06);c.restore();
}
function fxFrame(dt){
  fc.setTransform(dpr,0,0,dpr,0,0);fc.clearRect(0,0,innerWidth,innerHeight);
  for(let i=bills.length-1;i>=0;i--){const b=bills[i];b.t+=dt;b.y+=b.vy*dt;b.rot+=b.vr*dt;const x=b.x+Math.sin(b.t*3+b.sw)*22;
    fc.save();fc.translate(x,b.y);fc.rotate(b.rot);fc.scale(1,Math.abs(Math.cos(b.t*4+b.sw))*.7+.3);
    fc.fillStyle='#2f9e4a';fc.fillRect(-22,-12,44,24);fc.strokeStyle='#bff0c8';fc.lineWidth=2;fc.strokeRect(-19,-9,38,18);
    fc.fillStyle='#d9ffe2';fc.font='700 14px Oswald';fc.textAlign='center';fc.textBaseline='middle';fc.fillText('$',0,1);fc.restore();
    if(b.y>innerHeight+40)bills.splice(i,1)}
  for(let i=coins.length-1;i>=0;i--){const c=coins[i];c.t+=dt;c.spin+=dt*9;
    if(c.home&&c.t>c.delay){const k=Math.min(1,(c.t-c.delay)/.45),e=k*k;c.x+=(c.tx-c.x)*e*.5;c.y+=(c.ty-c.y)*e*.5;if(k>=1||Math.hypot(c.tx-c.x,c.ty-c.y)<8){coins.splice(i,1);if(Math.random()<.4)play('tick',.15,1.8);continue}}
    else{c.vy+=1400*dt;c.x+=c.vx*dt;c.y+=c.vy*dt}
    const al=c.home?1:Math.max(0,1-c.t/1.3);if(al<=0||c.y>innerHeight+30){coins.splice(i,1);continue}
    fc.globalAlpha=al;drawCoin(fc,c.x,c.y,c.r,Math.max(.15,Math.abs(Math.cos(c.spin))));fc.globalAlpha=1}
  ASFCoins.frame(fc,dt);K.frame(fc,dt);
}

/* ---------- drawing ---------- */
function chuteState(k){
  const lo=MULT[k],hi=GOLD[k],m=typeof lo!='number'||typeof hi!='number'?(boost>=.5?hi:lo):boost>=1?hi:boost<=0?lo:Math.round((lo+(hi-lo)*boost)*10)/10;
  return {color:m==='JP'&&!jpReady()?'white':D.cupColor(m,boost>=.5?GTOP:TOP),label:m==='B2'?'+2 BALLS':m==='JP'?'JACKPOT':m===0?'NO WIN':short(Math.round(curFee()*m)),lock:m==='JP'&&!jpReady(),jp:m==='JP'&&jpReady(),f:slotFlash[k],t};
}
function trail(c,b){
  const T=b.trail,n=T.length;if(n<2)return;const col=b.mul>1?'207,139,255':b.sport=='soccer'&&!b.gold?'70,205,255':'255,190,60';
  c.save();c.globalCompositeOperation='lighter';c.lineCap='round';const a0=b.fade??1;
  for(let i=1;i<n;i++){const k=i/n;c.strokeStyle=`rgba(${col},${.5*k*k*a0})`;c.lineWidth=R*1.7*k;c.beginPath();c.moveTo(...T[i-1]);c.lineTo(...T[i]);c.stroke();c.strokeStyle=`rgba(255,245,215,${.55*k*k*a0})`;c.lineWidth=R*.5*k;c.stroke()}
  c.restore();
}
function draw(dt){
  const c=cx;c.setTransform(1,0,0,1,0,0);c.drawImage(BG,0,0);
  const sh=shake>0?Math.sin(t*70)*5*shake:0;ASFStage.base(c,scale,sh);
  const ax=B.cannonX(t);c.setLineDash([3,10]);c.strokeStyle='#ffe08a77';c.lineWidth=2.5;c.beginPath();c.moveTo(ax,B.CY+48);c.lineTo(ax,B.ROW_Y-14);c.stroke();c.setLineDash([]);
  for(const p of B.pegs){D.peg(c,p);if(p.f>0)p.f=Math.max(0,p.f-dt*2.2)}
  let tn=0;B.ITEMS.forEach((o,i)=>{const lit=o.kind=='target'&&S.lit.includes(i);if(o.kind=='target')tn++;D.item(c,o,{t,money:v=>short(Math.round(curFee()*v)),pot:short(Math.round(curFee()*S.pot)),n:tn,lit,rest:o.rest>0?o.rest/C.COOL:0});if(o.f>0)o.f=Math.max(0,o.f-dt*3)});
  const cs=Array.from({length:N},(_,k)=>chuteState(k));cs.forEach((q,k)=>D.chute(c,B,k,'back',q));
  for(const b of balls)trail(c,b);
  for(const b of balls){c.save();c.globalAlpha=b.fade??1;
    if(b.gold||b.mul>1){const g=c.createRadialGradient(b.x,b.y,R*.6,b.x,b.y,R*2.1),h=b.mul>1?HX.purple:HX.gold;g.addColorStop(0,h+'aa');g.addColorStop(1,h+'00');c.fillStyle=g;c.beginPath();c.arc(b.x,b.y,R*2.1,0,7);c.fill()}
    c.fillStyle='rgba(0,0,10,.4)';c.beginPath();c.arc(b.x+3,b.y+6,R,0,7);c.fill();
    D.part(c,b.gold?'gold':b.sport,b.x,b.y,b.gold?R*2.2:b.sport=='football'?R*2.7:R*2.16,b.a);
    if(b.mul>1&&!b.done)D.txt(c,'×'+b.mul,b.x,b.y-R-13,16,'#fff',{glow:HX.purple});c.restore()}
  // light column + rings over a chute that just paid
  c.save();c.globalCompositeOperation='lighter';for(let i=party.length-1;i>=0;i--){const q=party[i];q.t+=dt;const u=q.t/q.d;if(u>=1){party.splice(i,1);continue}
    const h=50+q.lv*48,a=(1-u)*(.35+q.lv*.12),g=c.createLinearGradient(0,q.y+10,0,q.y-h);g.addColorStop(0,q.col);g.addColorStop(1,q.col+'00');c.globalAlpha=a;c.fillStyle=g;c.beginPath();c.moveTo(q.x-SW*.36,q.y+10);c.lineTo(q.x+SW*.36,q.y+10);c.lineTo(q.x+SW*.46,q.y-h);c.lineTo(q.x-SW*.46,q.y-h);c.fill();
    for(let r=0;r<=Math.min(2,q.lv);r++){const v=u*1.5-r*.22;if(v<=0||v>=1)continue;c.globalAlpha=(1-v)*.9;c.strokeStyle=q.col;c.lineWidth=3*(1-v)+.5;c.beginPath();c.ellipse(q.x,q.y+2-v*(14+q.lv*12),SW*(.3+v*.35),7+v*9,0,0,7);c.stroke()}}c.restore();
  cs.forEach((q,k)=>{D.chute(c,B,k,'front',q);if(slotFlash[k]>0)slotFlash[k]=Math.max(0,slotFlash[k]-dt*1.1)});
  c.save();c.globalCompositeOperation='lighter';for(let i=sparks.length-1;i>=0;i--){const s=sparks[i];s.t+=dt;if(s.t>s.l){sparks.splice(i,1);continue}s.vy+=500*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;c.globalAlpha=1-s.t/s.l;if(s.conf){s.vx*=1-dt*2;s.vy*=1-dt*1.5;s.rot+=dt*9;c.save();c.globalCompositeOperation='source-over';c.translate(s.x,s.y);c.rotate(s.rot);c.scale(1,Math.cos(s.rot*1.7));c.fillStyle=s.col;c.fillRect(-s.conf,-s.conf*.6,s.conf*2,s.conf*1.2);c.restore();continue}c.strokeStyle=s.col;c.lineWidth=2.2;c.beginPath();c.moveTo(s.x,s.y);c.lineTo(s.x-s.vx*.03,s.y-s.vy*.03);c.stroke()}c.restore();
  // cannon
  const ry=recoil*9;if(goldNext()){const g=c.createRadialGradient(ax,B.CY+10,8,ax,B.CY+10,74);g.addColorStop(0,'rgba(255,211,77,.65)');g.addColorStop(1,'rgba(255,211,77,0)');c.fillStyle=g;c.beginPath();c.arc(ax,B.CY+10,74,0,7);c.fill()}
  D.part(c,'cannon',ax,B.CY+3-ry,76);
  if(flash>0){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=flash;const g=c.createRadialGradient(ax,B.CY+48,1,ax,B.CY+48,42);g.addColorStop(0,'#fff');g.addColorStop(.35,'#ffc04d');g.addColorStop(1,'#ffc04d00');c.fillStyle=g;c.beginPath();c.arc(ax,B.CY+48,42,0,7);c.fill();c.restore()}
  if(goldMode()){c.strokeStyle=`rgba(255,211,77,${.5+.3*Math.sin(t*7)})`;c.lineWidth=5;c.strokeRect(2,2,W-4,H-4)}
  if(swap>0){swap=Math.max(0,swap-dt*2.6);c.fillStyle=`rgba(3,11,36,${swap})`;c.fillRect(-ASFStage.X,0,W+2*ASFStage.X,H)}
  for(let i=floats.length-1;i>=0;i--){const f=floats[i],age=t-f.t0;if(age>1.4){floats.splice(i,1);continue}
    c.save();c.globalAlpha=Math.min(1,(1.4-age)*2);const sc=1+Math.max(0,.25-age)*1.4;c.translate(f.x,f.y-age*34);c.scale(sc,sc);ASFStage.tag(c,f.txt,0,0,19,f.col,PL[f.col]||'cyan');c.restore()}
}

/* ---------- loop ---------- */
let last=performance.now(),acc=0;
function step(dt){
  t+=dt;acc+=dt;for(const o of B.ITEMS)if(o.rest>0&&(o.rest-=dt)<=0){o.rest=0;o.f=1;if(started)play('chime',.25,1.5)}
  {const tg=goldMode()?1:0;if(boost!==tg){const nb=tg>boost?Math.min(1,boost+dt/1.1):Math.max(0,boost-dt*3);if(tg>boost&&Math.floor(nb*12)!==Math.floor(boost*12))play('tick',.4,1+nb);boost=nb}}
  recoil=Math.max(0,recoil-dt*5);flash=Math.max(0,flash-dt*6);shake=Math.max(0,shake-dt*2);
  while(acc>=B.DT){for(const b of balls)if(B.step(b,onPeg,(o,i,f)=>{if(!b.done)onItem(b,o,i,f)})&&!b.done)land(b);acc-=B.DT}
  for(let i=balls.length-1;i>=0;i--){const b=balls[i];b.trail.push([b.x,b.y]);if(b.trail.length>18)b.trail.shift();if(b.done){b.fade-=dt*2;if(b.fade<=0)balls.splice(i,1)}}
}
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;step(dt);
  for(const k of ['bonus','bal']){const cur=k=='bonus'?shownB:shownC,tg=S[k]-(k=='bonus'?ASFCoins.held:0),d=tg-cur;if(d){const n=Math.abs(d)<2?tg:cur+Math.sign(d)*Math.max(1,Math.abs(d)*dt*6);if(k=='bonus')shownB=n;else shownC=n;$(k).textContent=money(Math.round(n))}}
  if(nextSport&&!flying()&&!K.busy())switchSport();
  if(started&&K.pending()&&!flying()&&!ASFCoins.flying.length&&!offerOpen)K.open();
  $('fire').disabled=$('thumb').disabled=shots()>=3||!!nextSport;
  draw(dt);fxFrame(dt);requestAnimationFrame(frame);
}

/* ---------- events ---------- */
$('fire').onclick=$('thumb').onclick=fire;cv.addEventListener('pointerdown',fire);
addEventListener('keydown',e=>{if((e.code=='Space'||e.code=='Enter')&&started&&!e.target.closest?.('button:not(#fire):not(#thumb),a')){e.preventDefault();if(!e.repeat&&!$('menu').classList.contains('on'))fire()}});
$('minus').onclick=()=>{initAudio();if(S.fee>0){S.fee--;play('click',.6);ui()}};
$('plus').onclick=()=>{initAudio();if(S.fee<FEES.length-1){S.fee++;play('click',.6);ui()}};
$('sports').onclick=$('sport0').onclick=e=>{const b=e.target.closest('button');if(!b)return;initAudio();play('lock',.5);pickSport(b.dataset.s)};
$('snd').onclick=()=>{initAudio();setMute(!muted)};
$('play').onclick=()=>{initAudio();started=true;$('start').style.display='none';play('impact',.5);setTimeout(()=>play('sparkle',.4),200)};
$('refill').onclick=()=>{S.bal=5000;S.fee=Math.min(S.fee,3);$('out').style.display='none';play('kaching',.6);ui()};
$('buyG').onclick=()=>{const f=FEES[S.fee],price=Math.round(f*GPRICE*GROUND);if(S.bal+S.bonus<price)return;const fromB=Math.min(S.bonus,price);S.bonus-=fromB;S.bal-=price-fromB;S.mode='golden';S.gfee=f;S.left=GROUND;S.free=0;play('kaching',.7);play('impact',.4);closeOffer()};
$('gear').onclick=()=>{initAudio();play('click',.6);$('menu').classList.add('on')};
$('closeM').onclick=()=>{play('click',.6);$('menu').classList.remove('on')};
$('newR').onclick=()=>{S.mode='normal';S.left=ROUND;S.free=0;play('click',.6);closeOffer()};

async function start(d){
  try{const ls=JSON.parse(localStorage.getItem('asf_cannon1')||'null');if(ls)Object.assign(S,ls)}catch(e){}
  if(d&&d.S)Object.assign(S,d.S);
  for(const [k,v] of [['bal',5000],['bonus',0],['packs',0]])if(!(S[k]>=0))S[k]=v;
  if(!SPORTS.includes(S.sport))S.sport=SPORTS[0];if(!S.rounds||typeof S.rounds!='object')S.rounds={};setBoard(S.sport);fixRound();boost=goldMode()?1:0;
  shownB=S.bonus;shownC=S.bal;$('bal').textContent=money(S.bal);$('bonus').textContent=money(S.bonus);
  resize();ui();await Promise.all([D.load('../../shared/img/'),document.fonts?.load?.('20px "Russo One"')]).catch(()=>{});paintBG();
  if(S.left<=0)setTimeout(openOffer,400);
  last=performance.now();requestAnimationFrame(frame);
}
window.claude?.hot?.snapshot?.(()=>({S}));
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
}
