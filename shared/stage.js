// ASF stage: the ASFlingo frame (steel, neon, trophy panel, button plate) around any mini game.
// mount() moves the page's #cv, #banner, #bar and action buttons onto the frame; resize() fits it to the screen and
// returns the canvas scale; tick() keeps labels, glow and the phone buttons in step. plate() draws the shared steel panels.
(function(){
const SG=[2400,1501],HOLE=[130,187,2140,1111],B='../../shared/img/',$=id=>document.getElementById(id);
const el=(t,a={},h='')=>{const e=document.createElement(t);for(const k in a)e.setAttribute(k,a[k]);e.innerHTML=h;return e};
let O,cv,fx,glow,thumb,pad,mir=[],memo={},n=0,mode='',ts=0;
const sheets={},joined=new Map();
function sheet(col){if(!sheets[col]){sheets[col]=new Image();sheets[col].src=B+'mg/plates_'+col+'.webp?v=1'}return sheets[col]}
for(const c of ['gold','green','red','cyan','purple'])sheet(c);
const CORNER={strip:[62,60],hex:[108,109],tag:[36,40],panel:[62,62],tile:[44,60]};
// Wide screens: the frame is cut in two flat places and grows between its corners, and the game gets X extra units of
// court on each side (world x runs from -X to W+X), so nothing is stretched and no empty strips are left beside the stage.
document.head.append(el('style',{},`html[data-w] #frame{visibility:hidden}#frameW{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none}html[data-w] #frameW{display:block}
html[data-w] #glow{left:calc(var(--u)*3.6);right:calc(var(--u)*3.6)}
html[data-w] #title{left:calc(var(--u)*31 + var(--e));right:calc(var(--u)*31 + var(--e))}
html[data-w] #info{left:calc(var(--u)*29 + var(--e));right:calc(var(--u)*29 + var(--e))}
html[data-w] #pl{left:calc(var(--u)*12.8);width:calc(var(--u)*17.4 + var(--e));align-items:center}
html[data-w] #pr{left:calc(var(--u)*72 + var(--e)*1.5);width:calc(var(--u)*20)}
html[data-w] #hud,html[data-w] #stage #bar{left:calc(var(--u)*3.4);right:calc(var(--u)*25.8)}
html[data-w] #fire,html[data-w] #stage [data-plate]{left:calc(var(--u)*74.75 + var(--e)*2);width:calc(var(--u)*21.6)}`));
// iOS reports the new size and notch margins only when a turn of the screen ends, after 'resize': measure again
{const again=()=>[80,350,800].forEach(t=>setTimeout(()=>dispatchEvent(new Event('resize')),t));addEventListener('resize',e=>e.isTrusted&&again());addEventListener('load',again)}
// phones: the buttons in the bar are low, so a tap just beside one counts for the nearest
addEventListener('pointerup',e=>{const t=e.target;if(innerHeight>520||!document.documentElement.dataset.w||!(t===document.body||t===document.documentElement||['stage','bar','hud','frameW','glow'].includes(t.id)))return;
  let best=16,hit;for(const b of document.querySelectorAll('#bar button,#bar a,#hud button,#hud a,#fire,#cash,[data-plate],[data-plate] button')){if(b.disabled||!b.offsetWidth||(b.dataset.plate!==undefined&&!b.matches('button')))continue;const r=b.getBoundingClientRect(),d=Math.hypot(Math.max(r.left-e.clientX,0,e.clientX-r.right),Math.max(r.top-e.clientY,0,e.clientY-r.bottom));if(d<best){best=d;hit=b}}
  hit&&hit.click()});
let fw,probe,X=0;const CUT=[540,40,1740,24];
function growFrame(w,h,e,dpr,out){
  const im=$('frame');if(!fw){fw=el('canvas',{id:'frameW'});im.before(fw)}
  const go=()=>{const o=Math.round(out*dpr);fw.style.left=-o/dpr+'px';fw.style.width=`calc(100% + ${2*o/dpr}px)`;fw.width=Math.round((w+2*e)*dpr)+2*o;fw.height=Math.round(h*dpr);const c=fw.getContext('2d'),k=w/SG[0]*dpr,E=e*dpr,nk=im.naturalWidth/SG[0],[a,aw,b,bw]=CUT;c.imageSmoothingQuality='high';
    // source column, its width, target width
    let x=o;for(const [sx,sw,tw] of [[0,a,a*k],[a,aw,aw*k+E],[a+aw,b-a-aw,(b-a-aw)*k],[b,bw,bw*k+E],[b+bw,SG[0]-b-bw,(SG[0]-b-bw)*k]]){const x0=Math.round(x),x1=Math.round(x+=tw);c.drawImage(im,sx*nk,0,sw*nk,im.naturalHeight,x0,0,x1-x0,fw.height)}
    // the strip beside the stage (round corners, notch): the stadium goes on, mirrored and out of focus
    if(o){const t=el('canvas'),n=Math.min(70,out/w*SG[0])*nk,C=t.getContext('2d');t.width=10;t.height=60;c.save();
      for(const d of [0,1]){C.setTransform(1,0,0,1,0,0);C.drawImage(im,d?im.naturalWidth-n:0,0,n,im.naturalHeight,0,0,10,60);C.fillStyle='rgba(3,11,36,.35)';C.fillRect(0,0,10,60);
        const v=Math.round(9*dpr),q=el('canvas'),Q=q.getContext('2d');q.width=o+v;q.height=fw.height;Q.imageSmoothingQuality='high';   // v: soft overlap with the stage
        if(d)Q.setTransform(-1,0,0,1,o+v,0);Q.save();Q.setTransform(-1,0,0,1,o+v,0);Q.drawImage(t,.5,.5,9,59,0,0,o+v,fw.height);Q.restore();
        const f=Q.createLinearGradient(o-v*.4,0,o+v,0);f.addColorStop(0,'#000');f.addColorStop(1,'#0000');Q.globalCompositeOperation='destination-in';Q.fillStyle=f;Q.fillRect(0,0,o+v,fw.height);c.setTransform(1,0,0,1,0,0);c.drawImage(q,d?fw.width-o-v:0,0)}c.restore()}};
  im.complete&&im.naturalWidth?go():im.addEventListener('load',go,{once:true});
}
const S=window.ASFStage={
  get X(){return X},
  // extra room in css px on each side of a stage w wide; W = the game's own width
  wide(w,h,vw,tall,W,dpr){
    if(!probe){probe=el('div',{style:'position:fixed;visibility:hidden;padding:0 env(safe-area-inset-right) 0 env(safe-area-inset-left)'});document.body.append(probe)}
    const q=getComputedStyle(probe),safe=Math.max(parseFloat(q.paddingLeft)||0,parseFloat(q.paddingRight)||0);
    let e=tall?0:Math.min(w*.22,(vw-w)/2-safe*.5);if(e<6)e=0;const r=document.documentElement;if(e)r.dataset.w=1;else delete r.dataset.w;
    $('stage').style.setProperty('--e',e+'px');X=e/((HOLE[2]*w/SG[0]+2)/W);if(e){const g=(vw-w)/2-e;growFrame(w,h,e,dpr,g<90?Math.max(0,g):0)}return e},
  // canvas transform and pointer maths that know about the extra room
  base(c,s,sx=0){c.setTransform(s,0,0,s,(X+sx)*s,0)},
  px(W){return cv.getBoundingClientRect().width/(W+2*X)},
  toScreen(x,y,W,H){const r=cv.getBoundingClientRect();return [r.left+(x+X)*r.width/(W+2*X),r.top+y*r.height/H]},
  toWorld(ev,W,H){const r=cv.getBoundingClientRect();return [(ev.clientX-r.left)*(W+2*X)/r.width-X,(ev.clientY-r.top)*H/r.height]},
  use(canvas){cv=canvas},
  mount(o){
    O=o;cv=$('cv');fx=$('fx');const st=el('div',{id:'stage'});document.body.prepend(st);
    st.append(cv,glow=el('div',{id:'glow'}),el('img',{id:'frame',src:B+'lingo/frame.webp?v=1',alt:''}),
      el('div',{class:'p',id:'title'},`<img src="${B}logo.png" alt="ASF"><b class="ital gt">${o.title}</b>`),
      el('div',{class:'p',id:'pl'},'<span class="ital" id="plL"></span><span class="ital gt" id="plV"></span>'),
      el('div',{class:'p',id:'pr'},'<span class="ital" id="prL"></span><span id="prV"></span>'),$('bar'),$('banner'));
    $('title').style.setProperty('--ts',Math.min(3,25/o.title.length));
    for(const id of ['act','go','lanes'])if($(id)){$(id).dataset.plate='';st.append($(id))}
    document.fonts?.ready.then(()=>S.snug());$('app')?.remove();$('led')?.remove();
    document.body.append(thumb=el('button',{id:'thumb','aria-hidden':'true',tabindex:'-1'}),pad=el('div',{id:'pad'}));
    // phone, upright: big copies of the wallets and buttons under the stage
    const info=el('div',{class:'inf'});pad.append(info);
    document.querySelectorAll('#bar .wal').forEach(w=>{const c=el('div',{class:w.className});info.append(c);mir.push({s:w,c,wal:1})});
    for(const q of o.pad||['#act'])document.querySelectorAll(q).forEach(b=>{const c=el('button',{tabindex:'-1','aria-hidden':'true'});c.onclick=()=>b.click();pad.append(c);mir.push({s:b,c})});
    thumb.onclick=()=>S.primary()?.click();
    addEventListener('resize',o.resize);new ResizeObserver(()=>o.resize()).observe(document.documentElement);
  },
  // where won money flies to: the big copy of the wallet when the phone is upright
  wallet(b){if(mode!='tall')return b;const m=mir.find(m=>m.wal&&m.s.contains(b));return m?.c.querySelector('b')||b},
  primary(){return [$('act'),$('go')].find(b=>b&&!b.classList.contains('off'))},
  resize(){
    const dpr=Math.min(2,window.devicePixelRatio||1),vw=innerWidth,vh=innerHeight,ar=SG[0]/SG[1],w=Math.min(vw,vh*ar),h=w/ar,gut=(vw-w)/2;
    const tall=vh-h>190,small=w<760,y=tall?Math.min((vh-h)*.3,Math.max(0,(vh-h-(small?330:0))*.5)):(vh-h)/2,st=$('stage').style;
    st.setProperty('--u',w/100+'px');const e=S.wide(w,h,vw,tall,O.W,dpr);st.width=w+2*e+'px';st.height=h+'px';st.left=gut-e+'px';st.top=y+'px';
    const k=w/SG[0],bw=HOLE[2]*k+2+2*e,bh=HOLE[3]*k+2;
    Object.assign(cv.style,{left:HOLE[0]*k-1+'px',top:HOLE[1]*k-1+'px',width:bw+'px',height:bh+'px'});cv.width=Math.round(bw*dpr);cv.height=Math.round(bh*dpr);
    fx.width=vw*dpr;fx.height=vh*dpr;fx.style.width=vw+'px';fx.style.height=vh+'px';
    mode=small?(tall?'tall':gut-e>62?'side':'small'):'';document.documentElement.dataset.m=mode;
    pad.style.top=y+h+6+'px';if(mode=='side'){const s=ts=Math.min(92,gut-20);Object.assign(thumb.style,{width:s+'px',height:s+'px',left:vw-gut+(gut-s)/2+'px',top:vh-s-16+'px'})}
    memo={};return {scale:cv.width/(O.W+2*X),dpr};
  },
  set(id,html){if(memo[id]!==html){memo[id]=html;$(id).innerHTML=html}},
  left(l,v){S.set('plL',l);S.set('plV',v);S.snug()},
  right(l,v){S.set('prL',l);S.set('prV',v);S.snug()},
  // labels in the two top corners stay clear of the slanted frame: too long a text gets a smaller size (in u, so it follows the screen)
  snug(){const u=$('stage').clientWidth/100;if(!u)return;for(const [id,max,fs] of [['plL',13.2,1.45],['plV',13,2.35],['prL',14,1.4]]){const x=$(id);if(!x)continue;x.style.fontSize='';const w=x.offsetWidth/u;if(w>max)x.style.fontSize=`calc(var(--u)*${(fs*max/w).toFixed(3)})`}},
  pips:(n,N)=>'<span class="pip">'+Array.from({length:N},(_,i)=>`<i class="${i<n?'on':''}"></i>`).join('')+`<b>${n}/${N}</b></span>`,
  tick(o={}){
    glow.style.opacity=Math.max(o.gold?.55+.25*Math.sin((o.t||0)*5):0,o.flash||0).toFixed(2);
    if(n++%4)return;
    for(const id of ['act','go']){const b=$(id);if(b&&memo[id]!==b.textContent){memo[id]=b.textContent;b.style.setProperty('--fs',Math.min(3.5,18.5/(.66*Math.max(4,b.textContent.length))).toFixed(2))}}
    const p=S.primary();if(mode=='side'){thumb.style.display=p?'grid':'none';if(p){const s=p.textContent.replace(/[›»]/g,'').replace('·','').trim();if(thumb.textContent!=s){thumb.textContent=s;thumb.style.fontSize=ts*Math.min(.24,1.05/Math.max(...s.split(/\s+/).map(x=>x.length)))+'px'}thumb.disabled=p.disabled;thumb.className=p.className}}else thumb.style.display='none';
    if(mode=='tall')for(const m of mir){const off=m.s.classList.contains('off')||(m.s.parentElement.id=='lanes'&&!m.s.parentElement.classList.contains('on'));
      const key=m.s.innerHTML+m.s.className+m.s.disabled+off;if(m.k===key)continue;m.k=key;m.c.innerHTML=m.s.innerHTML.replace(/ id="[^"]*"/g,'');m.c.className=(m.wal?m.s.className:'k '+m.s.className+' '+(m.s.id||'lane'));m.c.disabled=!!m.s.disabled;m.c.style.display=off?'none':''}
  },
  // every pop-up message sits on one hanging steel sign: title, line below, neon by mood (gold, green, red, cyan)
  say(txt,amt='',col='gold'){
    const b=$('banner'),T=$('bTxt'),A=$('bAmt');let s=$('sign');
    if(!s){s=el('canvas',{id:'sign','aria-hidden':'true'});b.prepend(s);b.addEventListener('animationend',()=>b.classList.remove('on'))}
    T.textContent=txt;T.className=col;if(A){A.textContent=amt||'';A.className=col}
    b.dataset.n=amt?2:1;b.style.setProperty('--fit',1);const w=b.offsetWidth,h=b.offsetHeight;b.style.setProperty('--fit',Math.min(1,w*.8/Math.max(T.offsetWidth,A?A.offsetWidth:0)).toFixed(3));
    const d=Math.min(2,devicePixelRatio||1);s.width=w*d;s.height=h*d;const c=s.getContext('2d');c.scale(d,d);
    const paint=()=>{c.fillStyle='#050d22';c.fillRect(w*.05,h*.14,w*.9,h*.72);S.plate(c,'strip',col,w/2,h/2,w,h,h/170*1.15)};const im=sheet(col);im.naturalWidth?paint():im.addEventListener('load',paint,{once:true});
    b.classList.remove('on');void b.offsetWidth;b.classList.add('on');
  },
  // small steel label for messages that rise from a spot on the board
  tag(c,txt,x,y,size,col='#ffd34d',plate='gold'){
    c.save();c.font=`italic ${size}px "Russo One"`;c.textAlign='center';c.textBaseline='middle';const w=c.measureText(txt).width+size*2;
    c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=10;c.shadowOffsetY=4;S.plate(c,'tag',plate,x,y,w,size*2.1,size*2.1/129);c.shadowColor='transparent';c.fillStyle=col;c.fillText(txt,x,y+size*.05);c.restore();
  },
  // steel plate with a neon line, stretched without distorting its corners; (x,y) is the centre
  plate(c,name,col,x,y,w,h,k){
    const im=sheet(col),A=window.MGART.plates[name];if(!im.naturalWidth)return;const [sx,sy,sw,sh]=A,[cw,ch]=CORNER[name];
    x-=w/2;y-=h/2;if(!k&&Math.abs(w/h/(sw/sh)-1)<.06){c.drawImage(im,sx,sy,sw,sh,x,y,w,h);return}
    k=k||Math.min(h/sh,w/sw*2.2,1);
    // the nine pieces are joined once on whole pixels and kept, so the glass shows no seams between them
    const m=c.getTransform(),q=Math.max(.2,Math.hypot(m.a,m.b)),W=Math.max(1,Math.round(w*q)),H=Math.max(1,Math.round(h*q)),key=[name,col,W,H,k.toFixed(3)].join();let p=joined.get(key);
    if(!p){p=document.createElement('canvas');p.width=W;p.height=H;const g=p.getContext('2d'),a=Math.round(Math.min(cw*k,w/2)*q),b=Math.round(Math.min(ch*k,h/2)*q),X=[0,a,W-a],Y=[0,b,H-b],DW=[a,W-2*a,a],DH=[b,H-2*b,b],SX=[sx,sx+cw,sx+sw-cw],SY=[sy,sy+ch,sy+sh-ch],UW=[cw,sw-2*cw,cw],UH=[ch,sh-2*ch,ch];
      for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(DW[i]>0&&DH[j]>0)g.drawImage(im,SX[i],SY[j],UW[i],UH[j],X[i],Y[j],DW[i],DH[j]);
      if(joined.size>160)joined.clear();joined.set(key,p)}
    c.drawImage(p,x,y,w,h);
  },
  cover(c,im,W,H,dx=0){const V=W+2*X;if(!im.naturalWidth){c.fillStyle='#050d2c';c.fillRect(-X,0,V,H);return}const k=Math.max(V/im.naturalWidth,H/im.naturalHeight)*(dx?1.02:1),w=im.naturalWidth*k,h=im.naturalHeight*k;c.drawImage(im,(W-w)/2+dx,(H-h)/2,w,h)},
  load(...cols){cols.forEach(sheet)}
};
})();
