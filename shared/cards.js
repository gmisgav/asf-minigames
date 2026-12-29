// ASFCards: the CARD PACK bar of ASFlingo for any mini game. CARD stars won in play fly into the bar at the top right;
// when the bar is full a pack opens with collectible cards (no cash value, so a game's odds and RTP do not change).
// const K = ASFCards({need:5, state:()=>S, play, save}); S keeps {cards, packs}. The album is shared by all the games.
//   K.collect([[x,y,size]..])  stars leave these screen points, one piece each     K.star(c,x,y,r)  draw a CARD star
//   K.pending() a full bar waits for K.open(auto)      K.busy() stars in the air or a pack on screen      K.frame(c,dt) on the fx canvas
(function(){
const dir=(document.currentScript.src.match(/^.*\//)||[''])[0],B=dir+'img/',el=(c,h='')=>{const e=document.createElement('div');e.className=c;e.innerHTML=h;return e};
const RAR=[['COMMON',62],['RARE',26],['EPIC',9],['LEGEND',3]],SPORT=['FOOTBALL','BASKETBALL','SOCCER','BASEBALL','HOCKEY'],KEY='asf_album';
const css=`#pr.cards{flex-direction:row;justify-content:flex-start;gap:calc(var(--u)*.7);left:70.6%;width:21%}
#pr.cards>img{height:calc(var(--u)*6.2);margin-top:calc(var(--u)*-.6);flex:none}
#pr.cards>div{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:calc(var(--u)*.35)}
#pr.cards #prL{font-size:calc(var(--u)*1.4)}#pr.cards #prV{width:94%;justify-content:flex-start;padding-left:.12em}#pr.cards .pip{justify-content:flex-start}
.pip i.pop{animation:pipPop .55s cubic-bezier(.2,1.7,.4,1)}@keyframes pipPop{0%{transform:skewX(-8deg) scale(1);filter:brightness(3)}40%{transform:skewX(-8deg) scale(1.6);filter:brightness(2)}100%{transform:skewX(-8deg) scale(1)}}
.pip.full i{animation:pipFull .5s infinite alternate}@keyframes pipFull{to{filter:brightness(1.5) drop-shadow(0 0 5px #ffd34d)}}
#cpk{position:fixed;inset:0;z-index:8;display:none;flex-direction:column;align-items:center;justify-content:center;gap:min(3.4vh,26px);background:radial-gradient(circle at 50% 46%,#0c2c74e8,#030a24f2 70%);overflow:hidden;--cw:min(23vw,29vh,210px);cursor:pointer}
#cpk.on{display:flex;animation:cpIn .25s}@keyframes cpIn{from{opacity:0}}#cpk.out{opacity:0;transition:opacity .3s .15s}
#cpk .ray{position:absolute;left:50%;top:46%;width:180vmax;height:180vmax;margin:-90vmax;background:repeating-conic-gradient(#ffd34d2e 0 7deg,#ffd34d00 11deg 20deg);-webkit-mask:radial-gradient(circle,#000,#0000 45%);mask:radial-gradient(circle,#000,#0000 45%);animation:cpRay 40s linear infinite}@keyframes cpRay{to{transform:rotate(360deg)}}
#cpk h2{position:relative;margin:0;font:italic min(9vw,9vh,62px)/1 'Russo One';color:#ffd34d;background:linear-gradient(180deg,#fff6c4,#ffd34d 45%,#ee9d12);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 .06em 0 #3a1f00);padding:.05em .12em;white-space:nowrap}
#cpk .rowc{position:relative;display:flex;justify-content:center;gap:calc(var(--cw)*.14);height:calc(var(--cw)*1.4)}
#cpk .pk{position:absolute;left:50%;top:50%;height:calc(var(--cw)*1.5);transform:translate(-50%,-50%);animation:cpPack 1s both}
@keyframes cpPack{0%{transform:translate(-50%,-50%) translate(30vw,-40vh) scale(.25)}45%{transform:translate(-50%,-50%) scale(1.08)}55%{transform:translate(-50%,-50%) rotate(-5deg)}65%{transform:translate(-50%,-50%) rotate(5deg)}75%{transform:translate(-50%,-50%) rotate(-4deg)}84%{transform:translate(-50%,-50%) scale(1.05);opacity:1;filter:brightness(1)}100%{transform:translate(-50%,-50%) scale(1.5);opacity:0;filter:brightness(4)}}
#cpk .cd{width:var(--cw);height:calc(var(--cw)*1.389);perspective:900px;animation:cpDeal .45s cubic-bezier(.2,1.2,.4,1) both;animation-delay:calc(.86s + var(--i)*.07s)}
@keyframes cpDeal{from{opacity:0;transform:translateX(calc((var(--m) - var(--i))*var(--cw)*1.14)) scale(.6)}}
#cpk .in{position:relative;width:100%;height:100%;transform-style:preserve-3d;transition:transform .55s cubic-bezier(.3,1.3,.5,1);transform:rotateY(180deg)}#cpk .cd.up .in{transform:none}
#cpk .in>*{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:calc(var(--cw)*.07)}
#cpk .bk{transform:rotateY(180deg);background:url(${B}card_back.webp?v=1) center/100% 100%;box-shadow:0 10px 26px #000a}
#cpk .ft{--a:#eef3ff;--b:#8a9ac0;--c:#3a4a6e;background:linear-gradient(135deg,var(--a),var(--b) 45%,var(--c));box-shadow:0 10px 26px #000a}
#cpk .r1{--a:#d5ebff;--b:#2f8bff;--c:#0b2d7a}#cpk .r2{--a:#f0d5ff;--b:#a44dff;--c:#3a0f7a}#cpk .r3{--a:#fff6c4;--b:#ffc62e;--c:#a86a00}
#cpk .cd.up .r2,#cpk .cd.up .r3{animation:cpGlow 1s infinite alternate}@keyframes cpGlow{from{box-shadow:0 0 14px var(--b)}to{box-shadow:0 0 44px var(--b)}}
#cpk .fc{position:absolute;inset:4.5%;border-radius:calc(var(--cw)*.045);overflow:hidden;display:flex;flex-direction:column;background:radial-gradient(circle at 50% 40%,var(--b),#0b2360 52%,#040d2c)}
#cpk .fc::before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(115deg,#ffffff12 0 2px,#fff0 2px 16px)}
#cpk .fc i{position:absolute;left:9%;top:7%;width:82%;aspect-ratio:1;background:url(${B}sym.webp?v=2) 0 0/600% 300%;filter:drop-shadow(0 6px 8px #0009)}
#cpk .fc b,#cpk .fc small{position:absolute;left:0;right:0;text-align:center;white-space:nowrap}
#cpk .fc b{top:70%;height:13%;display:grid;place-items:center;background:linear-gradient(180deg,var(--b),var(--c));color:#fff;font:italic calc(var(--cw)*.105)/1 'Russo One';text-shadow:0 1px 2px #0009}
#cpk .fc small{top:83%;height:17%;display:grid;place-items:center;color:#dfe8ff;font:600 calc(var(--cw)*.095)/1 Oswald;letter-spacing:.06em}
#cpk .fc::after{content:"";position:absolute;inset:-20%;background:linear-gradient(115deg,#fff0 42%,#ffffff70 50%,#fff0 58%);transform:translateX(-90%)}#cpk .cd.up .fc::after{animation:cpSheen 1s .35s both}@keyframes cpSheen{to{transform:translateX(90%)}}
#cpk .new{position:absolute;inset:auto;right:-5%;top:-4%;padding:.32em .6em;border-radius:99px;background:linear-gradient(180deg,#7dffa0,#1f9d47);color:#03200c;font:italic calc(var(--cw)*.09)/1 'Russo One';box-shadow:0 2px 8px #000a}
#cpk .big{position:relative;opacity:0;pointer-events:none;transition:opacity .25s}#cpk.done .big{opacity:1;pointer-events:auto}`;
window.ASFCards=o=>{
  document.head.append(Object.assign(document.createElement('style'),{textContent:css}));
  const S=o.state,play=o.play||(()=>{}),N=()=>Math.max(1,o.need|0),st=new Image(),fly=[],sparks=[];st.src=B+'card_star.webp?v=1';
  let pr=document.getElementById('pr'),shown=0,wait=0,open=false,tm=[],auto=false,D=0;
  if(!document.getElementById('prI')){pr.classList.add('cards');const w=document.createElement('div');w.append(...pr.childNodes);const im=Object.assign(new Image(),{id:'prI',alt:'',src:B+'lingo/cards.webp?v=1'});pr.append(im,w)}
  for(const k of ['card_back.webp?v=1'])new Image().src=B+k;
  const ov=el('');ov.id='cpk';ov.setAttribute('role','dialog');ov.setAttribute('aria-label','Card pack');document.body.append(ov);
  const s0=S();s0.cards=Math.min(Math.max(0,s0.cards|0),N()-1);s0.packs=Math.max(0,s0.packs|0);shown=s0.cards;
  const box=()=>pr.querySelector('.pip');
  function ui(pop=-1){const s=S(),k=Math.min(shown,N()),n=N(),L='CARD PACK'+(s.packs-wait>0?' · '+(s.packs-wait)+' WON':'');
    document.getElementById('prL').textContent=L;const v=document.getElementById('prV')||document.getElementById('prP');
    const h=(n<=8?Array.from({length:n},(_,i)=>`<i class="${i<k?'on':''}${i==pop?' pop':''}"></i>`).join(''):'')+`<b>${k}/${n}</b>`;
    if(v.id=='prP'){v.innerHTML=h;v.classList.toggle('full',k>=n)}else v.innerHTML=`<span class="pip${k>=n?' full':''}">${h}</span>`}
  function star(c,x,y,r,al=1){if(!st.naturalWidth)return;c.save();c.globalAlpha*=al;c.translate(x,y);
    const g=c.createRadialGradient(0,0,r*.4,0,0,r*1.6);g.addColorStop(0,'rgba(95,214,255,.75)');g.addColorStop(1,'rgba(95,214,255,0)');c.fillStyle=g;c.fillRect(-r*1.6,-r*1.6,r*3.2,r*3.2);
    c.drawImage(st,-r*1.04,-r*1.04,r*2.08,r*2.08);c.font=`600 ${r*.4}px Oswald`;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=r*.1;c.strokeStyle='#020a22';c.strokeText('CARD',0,r*.07);c.fillStyle='#fff';c.fillText('CARD',0,r*.07);c.restore()}
  const K={star,ui,img:st,pending:()=>wait>0&&!fly.length&&!open,busy:()=>open||fly.length>0,isOpen:()=>open,
    // the pieces count at once (a reload never loses one); the bar fills as each star lands
    collect(pts,delay=0){const s=S();pts.forEach(([x,y,r],i)=>{s.cards++;if(s.cards>=N()){s.cards=0;s.packs++;wait++}fly.push({x,y,r:r||20,t:-delay-i*.16})});if(pts.length){play('chime',.35,1.4);o.save&&o.save()}},
    frame(c,dt){
      for(let i=fly.length-1;i>=0;i--){const f=fly[i];f.t+=dt;
        if(f.t<0){star(c,f.x,f.y,f.r);continue}
        const p=box(),q=p&&(p.children[Math.min(shown%N(),p.children.length-1)]||p).getBoundingClientRect(),tx=q?q.left+q.width/2:0,ty=q?q.top+q.height/2:0;
        const H=.28,T=.62,u=Math.max(0,Math.min(1,(f.t-H)/T)),e=u*u*(1.6-.6*u),a=Math.min(1,f.t/H),mx=(f.x+tx)/2,my=Math.min(f.y,ty)-Math.abs(tx-f.x)*.06,k=1-e;
        const x=k*k*f.x+2*k*e*mx+e*e*tx,y=k*k*(f.y-10*Math.sin(a*1.57))+2*k*e*my+e*e*ty,r=f.r*(1+.35*Math.sin(a*1.57))*(1-.55*e);
        if(u>0)for(let j=0;j<2;j++)sparks.push({x:x+(Math.random()-.5)*r,y:y+(Math.random()-.5)*r,t:0,s:r*(.25+Math.random()*.3)});
        star(c,x,y,r);
        if(u>=1){fly.splice(i,1);if(shown>=N())shown=0;shown++;ui(shown-1);play('pop',.5,1+.08*shown);if(shown>=N()){play('sparkle',.6)}
          for(let j=0;j<10;j++)sparks.push({x:tx+(Math.random()-.5)*40,y:ty+(Math.random()-.5)*26,t:-Math.random()*.1,s:4+Math.random()*7})}}
      for(let i=sparks.length-1;i>=0;i--){const g=sparks[i];g.t+=dt;if(g.t>.4){sparks.splice(i,1);continue}if(g.t<0)continue;const z=g.s*Math.sin(g.t/.4*Math.PI);c.fillStyle='#bff1ff';c.beginPath();for(let j=0;j<8;j++){const rr=j%2?z*.2:z,a=j*Math.PI/4;c.lineTo(g.x+Math.cos(a)*rr,g.y+Math.sin(a)*rr)}c.fill()}},
    open(isAuto){
      if(open||!wait)return false;open=true;auto=!!isAuto;D=0;ov.className='on';
      let al={};try{al=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
      const n=o.size||3,cs=Array.from({length:n},()=>{let u=Math.random()*100,r=0;while(r<3&&(u-=RAR[r][1])>=0)r++;const s=Math.floor(Math.random()*5),k=s+'_'+r,nw=!al[k];al[k]=(al[k]|0)+1;return {s,r,nw}}).sort((a,b)=>a.r-b.r);
      try{localStorage.setItem(KEY,JSON.stringify(al))}catch(e){}
      ov.innerHTML=`<div class="ray"></div><h2>CARD PACK!</h2><div class="rowc" style="--m:${(n-1)/2}">`+cs.map((c,i)=>`<div class="cd" style="--i:${i}"><div class="in"><div class="bk"></div><div class="ft r${c.r}"><div class="fc"><i style="background-position:${c.s*20}% 0"></i><b>${RAR[c.r][0]}</b><small>${SPORT[c.s]}</small></div>${c.nw?'<span class="new">NEW</span>':''}</div></div></div>`).join('')+`<img class="pk" src="${B}lingo/cards.webp?v=1" alt=""></div><button class="big">COLLECT ›</button>`;
      const at=(s,f)=>tm.push(setTimeout(f,s*1000)),up=i=>{const d=ov.querySelectorAll('.cd')[i];if(!d||d.classList.contains('up'))return;d.classList.add('up');play('flutter',.5,1+.1*i);if(cs[i].r>1){play('sparkle',.6);play('impact',.35)}};
      play('whoosh',.5);at(.84,()=>{play('impact',.5,1.3);play('pop',.6,.8)});cs.forEach((c,i)=>at(1.55+i*.5,()=>up(i)));at(1.75+n*.5,()=>{D=1;ov.classList.add('done');play('chime',.5)});if(auto)at(3.4+n*.5,()=>K.close());
      K.skip=()=>{tm.forEach(clearTimeout);tm=[];cs.forEach((c,i)=>up(i));D=1;ov.classList.add('done');if(auto)at(1.6,()=>K.close())};return true},
    close(){if(!open||ov.classList.contains('out'))return;tm.forEach(clearTimeout);tm=[];play('click',.5);ov.classList.add('out');wait--;shown=wait?N():Math.min(shown>=N()?0:shown,S().cards);if(!wait)shown=S().cards;ui();setTimeout(()=>{ov.className='';ov.innerHTML='';open=false;o.onClose&&o.onClose()},430)}};
  ov.onclick=e=>{e.stopPropagation();D?K.close():K.skip()};
  addEventListener('keydown',e=>{if(open&&(e.code=='Space'||e.code=='Enter'||e.code=='Escape')){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)D?K.close():K.skip()}},true);
  ui();return K};
})();
