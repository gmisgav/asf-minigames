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
const S=window.ASFStage={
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
    st.width=w+'px';st.height=h+'px';st.left=gut+'px';st.top=y+'px';st.setProperty('--u',w/100+'px');
    const k=w/SG[0],bw=HOLE[2]*k+2,bh=HOLE[3]*k+2;
    Object.assign(cv.style,{left:HOLE[0]*k-1+'px',top:HOLE[1]*k-1+'px',width:bw+'px',height:bh+'px'});cv.width=Math.round(bw*dpr);cv.height=Math.round(bh*dpr);
    fx.width=vw*dpr;fx.height=vh*dpr;fx.style.width=vw+'px';fx.style.height=vh+'px';
    mode=small?(tall?'tall':gut>62?'side':'small'):'';document.documentElement.dataset.m=mode;
    pad.style.top=y+h+6+'px';if(mode=='side'){const s=ts=Math.min(92,gut-20);Object.assign(thumb.style,{width:s+'px',height:s+'px',left:vw-gut+(gut-s)/2+'px',top:vh-s-16+'px'})}
    memo={};return {scale:cv.width/O.W,dpr};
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
  cover(c,im,W,H,dx=0){if(!im.naturalWidth){c.fillStyle='#050d2c';c.fillRect(0,0,W,H);return}const k=Math.max(W/im.naturalWidth,H/im.naturalHeight)*(dx?1.02:1),w=im.naturalWidth*k,h=im.naturalHeight*k;c.drawImage(im,(W-w)/2+dx,(H-h)/2,w,h)},
  load(...cols){cols.forEach(sheet)}
};
})();
