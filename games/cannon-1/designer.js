// ASFlingo Back Office: drag-and-drop board designer + RTP simulator. Draws with draw.js and simulates with physics.js, the same files the game runs.
{
const B=BOARD,L=LINGO,D=LDRAW,K=L.KINDS,$=id=>document.getElementById(id),clone=o=>JSON.parse(JSON.stringify(o));
const fmt=(x,d=3)=>isFinite(x)?x.toFixed(d):'∞',pc=x=>isFinite(x)?(100*x).toFixed(1)+'%':'∞';
const SHN={circle:'Circle',tri:'Triangle',wedge:'Corner wedge',diamond:'Diamond',bar:'Bar',hex:'Hexagon',star:'Star',dome:'Dome'};
const SP=Object.keys(L.SPORTS),spName=s=>L.SPORTS[s].name,playing=s=>L.chosen()[s]||L.home(s);
let cfg=playing(SP[0]),sel=-1,selCup=-1,hist=[],hi=-1,balls=[],drag=null,t=0;
const ed=$('ed'),cx=ed.getContext('2d'),toast=m=>{$('toast').textContent=m;clearTimeout(toast.h);toast.h=setTimeout(()=>$('toast').textContent='',5000)};

/* ---------- model ---------- */
const setup=()=>B.setup(cfg);
const PN=Object.values(L.PRESETS).map(p=>[p.NAME,JSON.stringify(L.clean(p))]);
function commit(){cfg=L.clean(cfg);if(PN.some(([n,j])=>n==cfg.NAME&&j!=JSON.stringify(cfg)))cfg.NAME='My '+cfg.NAME;setup();const s=JSON.stringify(cfg);if(hist[hi]!==s){hist=hist.slice(0,hi+1);hist.push(s);if(hist.length>120)hist.shift();hi=hist.length-1}refresh()}
function jump(d){if(hi+d<0||hi+d>=hist.length)return;hi+=d;cfg=JSON.parse(hist[hi]);sel=Math.min(sel,cfg.ITEMS.length-1);setup();refresh()}
function load(c){cfg=L.clean(clone(c));sel=selCup=-1;balls=[];commit()}
let railAt;
function refresh(){if(railAt!==cfg.PHYS.AMP){railAt=cfg.PHYS.AMP;paintBG()}railForm();forms();inspector();$('undo').disabled=hi<=0;$('redo').disabled=hi>=hist.length-1;gallery();quick()}
const mirrorRot=o=>{const r=o.shape=='wedge'?-90-o.rot:-o.rot;return ((r+180)%360+360)%360-180};
const twinOf=i=>{const o=cfg.ITEMS[i];if(!o||!$('mir').checked||Math.abs(o.x-B.W/2)<4)return -1;return cfg.ITEMS.findIndex((p,j)=>j!=i&&p.kind==o.kind&&p.shape==o.shape&&Math.abs(p.r-o.r)<1&&Math.abs(p.x+o.x-B.W)<4&&Math.abs(p.y-o.y)<4)};
function syncTwin(i,j){if(j<0)return;const o=cfg.ITEMS[i],p=cfg.ITEMS[j];Object.assign(p,{x:B.W-o.x,y:o.y,r:o.r,rot:mirrorRot(o),v:o.v,color:o.color,shape:o.shape})}
const bound=o=>{const A=B.AREA;o.r=Math.max(14,Math.min(140,o.r));o.x=Math.max(A.x0,Math.min(A.x1,o.x));o.y=Math.max(A.y0,Math.min(A.y1,o.y))};
function add(kind,x,y,o={}){if(cfg.ITEMS.length>=40)return toast('A board holds up to 40 items.');const d=K[kind],it=Object.assign({kind,shape:d.shape,x,y,r:kind=='bump'?36:kind=='card'?28:46,rot:0,v:d.v??0,color:d.color},o);bound(it);cfg.ITEMS.push(it);snapPos(it);sel=cfg.ITEMS.length-1;selCup=-1;
  commit();if(kind=='target'&&!cfg.MULT.includes('JP'))toast('Targets need a jackpot chute: click a chute and choose Jackpot.')}
function remove(){if(sel<0)return;const j=twinOf(sel);cfg.ITEMS=cfg.ITEMS.filter((_,i)=>i!=sel&&i!=j);sel=-1;commit();if(j>=0)toast('Removed the mirrored pair. Undo brings it back.')}
function free(r){for(let k=0;k<200;k++){const x=B.W/2+(k%2?1:-1)*Math.ceil(k/2)%9*56,y=300+((k*37)%5-2)*42;if(cfg.ITEMS.every(o=>Math.hypot(o.x-x,o.y-y)>o.r+r+20))return [x,y]}return [B.W/2,300]}

/* ---------- canvas ---------- */
const S=ed.width/B.W;let bg=null;
function paintBG(){bg=document.createElement('canvas');bg.width=ed.width;bg.height=ed.height;const c=bg.getContext('2d');c.scale(S,S);D.surface(c,B,$('surf').value);D.rail(c,B)}
const cupQ=(m,top)=>({color:D.cupColor(m,top),label:m==='B2'?'+2 BALLS':m==='JP'?'JACKPOT':m===0?'NO WIN':D.short(Math.round(m*100)),f:0,t});
const handle=o=>{const a=(o.rot-90)*Math.PI/180;return {rot:[o.x+Math.cos(a)*(o.r+30),o.y+Math.sin(a)*(o.r+30)],size:[o.x+(o.r+8)*.72,o.y+(o.r+8)*.72]}};
function draw(){
  const c=cx;c.setTransform(1,0,0,1,0,0);if(!bg)return;c.drawImage(bg,0,0);c.setTransform(S,0,0,S,0,0);
  for(const p of B.pegs){D.peg(c,p);if(p.f>0)p.f-=.04}
  let n=0;B.ITEMS.forEach(o=>{if(o.kind=='target')n++;D.item(c,o,{t,n,money:v=>D.short(Math.round(v*100)),pot:D.short(Math.round(cfg.POT.BASE*100))});if(o.f>0)o.f-=.05});
  const top=Math.max(0,...cfg.MULT.filter(m=>typeof m=='number'));const q=cfg.MULT.map(m=>cupQ(m,top));q.forEach((x,k)=>D.chute(c,B,k,'back',x));
  for(const b of balls)D.part(c,$('surf').value,b.x,b.y,$('surf').value=='football'?B.R*2.7:B.R*2.16,b.a);
  q.forEach((x,k)=>D.chute(c,B,k,'front',x));D.part(c,'cannon',B.cannonX(t),B.CY+3,76);
  for(const s of [-1,1]){const x=B.W/2+s*B.railHalf();c.fillStyle='#fff';c.strokeStyle='#1a1300';c.lineWidth=2;c.beginPath();c.arc(x,B.CY,9,0,7);c.fill();c.stroke();c.fillStyle='#1a1300';c.font='600 13px Oswald';c.textAlign='center';c.textBaseline='middle';c.fillText('↔',x,B.CY+1)}
  if(selCup>=0){c.strokeStyle='#ffd34d';c.lineWidth=2.5;c.strokeRect(selCup*B.SW+2,D.chuteTop(B)-3,B.SW-4,B.H-D.chuteTop(B))}
  const o=cfg.ITEMS[sel];if(o){
    if(drag&&drag.gx){c.strokeStyle='#ffd34d88';c.lineWidth=1.5;c.setLineDash([6,6]);c.beginPath();c.moveTo(B.W/2,70);c.lineTo(B.W/2,B.SLOT_TOP);c.stroke();c.setLineDash([])}
    const j=twinOf(sel);if(j>=0){const p=cfg.ITEMS[j];c.setLineDash([5,6]);c.strokeStyle='#ffd34daa';c.lineWidth=2;c.beginPath();c.arc(p.x,p.y,p.r+8,0,7);c.stroke();c.setLineDash([])}
    const h=handle(o);c.strokeStyle='#ffd34d';c.lineWidth=2;c.beginPath();c.arc(o.x,o.y,o.r+8,0,7);c.stroke();
    if(o.shape!='circle'&&o.shape!='dome'){c.beginPath();const a=(o.rot-90)*Math.PI/180;c.moveTo(o.x+Math.cos(a)*(o.r+8),o.y+Math.sin(a)*(o.r+8));c.lineTo(...h.rot);c.stroke();c.fillStyle='#ffd34d';c.beginPath();c.arc(...h.rot,9,0,7);c.fill();c.fillStyle='#1a1300';c.font='600 14px Oswald';c.textAlign='center';c.textBaseline='middle';c.fillText('↻',h.rot[0],h.rot[1])}
    c.fillStyle='#fff';c.strokeStyle='#1a1300';c.lineWidth=2;c.beginPath();c.rect(h.size[0]-7,h.size[1]-7,14,14);c.fill();c.stroke();
  }
}
let last=performance.now(),acc=0;
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;acc+=dt;while(acc>=B.DT){acc-=B.DT;for(const b of balls)if(B.step(b,p=>p.f=1,o=>o.f=1))b.end=t+.25}balls=balls.filter(b=>!b.end||t<b.end);draw();requestAnimationFrame(loop)}
const at=e=>{const r=ed.getBoundingClientRect();return [(e.clientX-r.left)*B.W/r.width,(e.clientY-r.top)*B.H/r.height]};
const pickItem=(x,y)=>{let best=-1,bd=8;B.ITEMS.forEach((o,i)=>{const d=B.dist(o,x,y).d;if(d<bd){bd=d;best=i}});return best};
function snapPos(o){let gx=false;if($('snap').checked){o.x=Math.round(o.x/4)*4;o.y=Math.round(o.y/4)*4;if(Math.abs(o.x-B.W/2)<12){o.x=B.W/2;gx=true}
  for(const p of cfg.ITEMS)if(p!==o&&Math.abs(p.y-o.y)<7){o.y=p.y;break}
  for(const p of cfg.ITEMS)if(p!==o&&Math.abs(B.W-p.x-o.x)<9&&Math.abs(p.y-o.y)<9){o.x=B.W-p.x;o.y=p.y;break}}return gx}
const onRail=(x,y,tol)=>Math.abs(y-B.CY)<tol+6&&Math.abs(Math.abs(x-B.W/2)-B.railHalf())<tol;
const setRail=a=>{cfg.PHYS.AMP=Math.max(0,Math.min(518,Math.round(a)));railAt=cfg.PHYS.AMP;setup();paintBG();railForm()};
function railForm(){$('rail').value=Math.round(cfg.PHYS.AMP/5.18);$('railT').textContent=Math.round(cfg.PHYS.AMP/5.18)+'%';$('spd').value=cfg.PHYS.PERIOD;$('spdT').textContent=cfg.PHYS.PERIOD+' s'}
$('rail').oninput=e=>setRail(e.target.value*5.18);$('spd').oninput=e=>{cfg.PHYS.PERIOD=+e.target.value;setup();railForm()};$('rail').onchange=$('spd').onchange=()=>commit();
ed.addEventListener('pointerdown',e=>{
  const [x,y]=at(e);const o=cfg.ITEMS[sel];ed.focus({preventScroll:true});
  if(o){const h=handle(o),tol=e.pointerType=='touch'?24:15;if(o.shape!='circle'&&o.shape!='dome'&&Math.hypot(x-h.rot[0],y-h.rot[1])<tol)drag={m:'rot'};else if(Math.hypot(x-h.size[0],y-h.size[1])<tol)drag={m:'size',k:o.r/Math.max(5,Math.hypot(x-o.x,y-o.y))}}
  const railEnd=onRail(x,y,e.pointerType=='touch'?30:18);if(!drag&&railEnd){sel=selCup=-1;drag={m:'rail'};inspector()}
  if(!drag){const i=pickItem(x,y);
    if(i>=0){sel=i;selCup=-1;const p=cfg.ITEMS[i];if(e.altKey){cfg.ITEMS.push(clone(p));sel=cfg.ITEMS.length-1;setup()}drag={m:'move',dx:p.x-x,dy:p.y-y}}
    else{sel=-1;selCup=y>D.chuteTop(B)?B.slotOf({x}):-1}inspector()}
  if(drag){drag.twin=twinOf(sel);ed.setPointerCapture(e.pointerId)}e.preventDefault()});
ed.addEventListener('pointermove',e=>{
  const [x,y]=at(e);if(!drag){const o=cfg.ITEMS[sel],h=o&&handle(o);ed.style.cursor=onRail(x,y,18)?'ew-resize':h&&Math.hypot(x-h.size[0],y-h.size[1])<15?'nwse-resize':h&&o.shape!='circle'&&o.shape!='dome'&&Math.hypot(x-h.rot[0],y-h.rot[1])<15?'grab':pickItem(x,y)>=0?'move':y>D.chuteTop(B)?'pointer':'default';return}
  if(drag.m=='rail'){drag.moved=1;setRail(Math.abs(x-B.W/2)-44);return}
  const o=cfg.ITEMS[sel];if(!o)return;drag.moved=1;
  if(drag.m=='move'){o.x=x+drag.dx;o.y=y+drag.dy;bound(o);drag.gx=drag.twin<0&&snapPos(o);if(drag.twin>=0&&$('snap').checked){o.x=Math.round(o.x/4)*4;o.y=Math.round(o.y/4)*4}}
  else if(drag.m=='size'){o.r=Math.round(Math.hypot(x-o.x,y-o.y)*drag.k);bound(o)}
  else{let a=Math.atan2(y-o.y,x-o.x)*180/Math.PI+90;if($('snap').checked)a=Math.round(a/15)*15;o.rot=((Math.round(a)+180)%360+360)%360-180}
  syncTwin(sel,drag.twin);setup();inspector(true)});
const endDrag=()=>{if(!drag)return;const m=drag.moved;drag=null;if(m||cfg.ITEMS.length!=JSON.parse(hist[hi]).ITEMS.length)commit()};
ed.addEventListener('pointerup',endDrag);ed.addEventListener('pointercancel',endDrag);
addEventListener('keydown',e=>{
  if(/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))return;const mod=e.metaKey||e.ctrlKey,o=cfg.ITEMS[sel];
  if(mod&&e.key.toLowerCase()=='z'){e.preventDefault();jump(e.shiftKey?1:-1);return}
  if(!o)return;const st=e.shiftKey?20:4,mv={ArrowLeft:[-st,0],ArrowRight:[st,0],ArrowUp:[0,-st],ArrowDown:[0,st]}[e.key];
  if(mv){e.preventDefault();const j=twinOf(sel);o.x+=mv[0];o.y+=mv[1];bound(o);syncTwin(sel,j);commit()}
  else if(e.key=='Delete'||e.key=='Backspace'){e.preventDefault();remove()}
  else if(mod&&e.key.toLowerCase()=='d'){e.preventDefault();dup()}
  else if(e.key=='Escape'){sel=-1;inspector()}});
function dup(){const o=cfg.ITEMS[sel];if(o)add(o.kind,o.x+30,o.y+24,{shape:o.shape,r:o.r,rot:o.rot,v:o.v,color:o.color})}

/* ---------- palette ---------- */
const icon=(cv,o,plain)=>{const c=cv.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);const k=cv.width/100;c.setTransform(k,0,0,k,0,0);D.item(c,Object.assign({x:50,y:50,r:36,rot:0,v:1},o),{plain,n:1,pot:'$0.20',money:v=>D.short(Math.round(v*100))})};
function palette(){
  const A=[['Prizes',Object.keys(K).filter(k=>k!='bump').map(k=>[K[k].name,{kind:k,shape:K[k].shape,v:K[k].v??0,color:K[k].color}])],['Repel shapes',L.SHAPES.map(s=>[SHN[s],{kind:'bump',shape:s,v:60,color:'red'}])]];
  $('pal').innerHTML=A.map(([h,xs],a)=>`<h3>${h}</h3>`+xs.map(([n],i)=>`<button data-p="${a}.${i}"><canvas width="92" height="92"></canvas>${n}</button>`).join('')).join('');
  $('pal').querySelectorAll('button').forEach(b=>{const [a,i]=b.dataset.p.split('.').map(Number),o=A[a][1][i][1];icon(b.firstChild,o);
    const r=o.kind=='bump'?36:o.kind=='card'?28:46,put=(x,y)=>add(o.kind,x,y,{shape:o.shape,color:o.color,r});let g=null;
    b.addEventListener('pointerdown',e=>{g={x:e.clientX,y:e.clientY,on:false};b.setPointerCapture(e.pointerId)});
    b.addEventListener('pointermove',e=>{if(!g)return;if(!g.on&&Math.hypot(e.clientX-g.x,e.clientY-g.y)>6){g.on=true;icon($('ghost'),o);$('ghost').style.display='block'}if(g.on){$('ghost').style.left=e.clientX+'px';$('ghost').style.top=e.clientY+'px'}});
    const end=e=>{const was=g;g=null;$('ghost').style.display='none';if(!was?.on)return;b.dataset.dragged=1;setTimeout(()=>delete b.dataset.dragged,50);if(e.type=='pointercancel')return;const [x,y]=at(e);if(x>=0&&x<=B.W&&y>=0&&y<=B.H)put(x,y);else toast('Drop the item on the board.')};
    b.addEventListener('pointerup',end);b.addEventListener('pointercancel',end);
    b.addEventListener('click',()=>{if(!b.dataset.dragged)put(...free(r))})});
}

/* ---------- inspector ---------- */
function inspector(live){
  const o=cfg.ITEMS[sel],el=$('ins');
  if(o&&live){for(const k of ['x','y','r','rot'])el.querySelectorAll(`[data-i="${k}"]`).forEach(i=>i.value=Math.round(o[k]));return}
  if(!o&&selCup>=0){const m=cfg.MULT[selCup],g=cfg.GOLD[selCup],type=m==='B2'?'B2':m==='JP'?'JP':'n';
    el.innerHTML=`<h3>Chute ${selCup+1} of ${cfg.MULT.length}</h3><label>Prize<select id="ct"><option value="n">Bonus Cash</option><option value="B2">+2 balls</option><option value="JP">Jackpot</option></select></label>`+(type=='n'?`<div class="g2"><label>Regular (× stake)<input id="cm" value="${m}" inputmode="decimal"></label><label>Gold (× stake)<input id="cg" value="${typeof g=='number'?g:0}" inputmode="decimal"></label></div>`:'');
    $('ct').value=type;const set=(m,g)=>{const idx=[selCup];if($('mir').checked)idx.push(cfg.MULT.length-1-selCup);for(const i of idx){cfg.MULT[i]=m;cfg.GOLD[i]=g}commit()};
    $('ct').onchange=e=>set(...(e.target.value=='n'?[1,3]:[e.target.value,e.target.value]));if(type=='n')$('cm').onchange=$('cg').onchange=()=>set(parseFloat($('cm').value)||0,parseFloat($('cg').value)||0);return}
  if(!o){el.innerHTML='<h3>Nothing selected</h3><p style="margin:0;color:var(--mute);font-size:14px">Drag an item from the left onto the board, or click one that is already there.<br><br>Click a prize chute at the bottom to change what it pays.<br><br>Alt + drag copies an item. Arrow keys nudge. Delete removes. Cmd/Ctrl + Z is undo.</p>';return}
  const k=K[o.kind],rw=(lab,key,a,b,st)=>`<label>${lab}<div class="rw"><input type="range" data-i="${key}" min="${a}" max="${b}" step="${st}" value="${o[key]}" aria-label="${lab}"><input data-i="${key}" value="${Math.round(o[key]*100)/100}" inputmode="decimal" aria-label="${lab} value"></div></label>`;
  const vm={ball:10,cash:20,mult:20,bump:100}[o.kind];
  el.innerHTML=`<h3>Selected item</h3><label>What it does<select id="ik">${Object.entries(K).map(([a,b])=>`<option value="${a}"${a==o.kind?' selected':''}>${b.name}</option>`).join('')}</select></label>`
    +(k.v!=null?rw({ball:'Extra balls',cash:'Bonus Cash (× stake)',mult:'Multiplies the prize by',bump:'Repel force'}[o.kind],'v',k.min,vm,k.step):'')
    +`<label>Shape</label><div class="shp">${L.SHAPES.map(s=>`<button data-s="${s}" aria-label="${SHN[s]}" title="${SHN[s]}" aria-pressed="${s==o.shape}"><canvas width="68" height="68"></canvas></button>`).join('')}</div>`
    +rw('Size','r',14,140,1)+(o.shape=='circle'||o.shape=='dome'?'':rw('Rotation','rot',-180,180,1))
    +`<label>Light colour</label><div class="sw">${L.COLORS.map(c=>`<button data-c="${c}" style="background:${D.HEX[c]}" aria-label="${c}" aria-pressed="${c==o.color}"></button>`).join('')}</div>`
    +`<div class="g2"><label>X<input data-i="x" value="${Math.round(o.x)}"></label><label>Y<input data-i="y" value="${Math.round(o.y)}"></label></div>`
    +`<div class="acts"><button id="dup">Duplicate</button><button id="mirC">Mirror copy</button><button id="rm" style="border-color:var(--bad)">Delete</button></div>`;
  const ch=(fn,done=true)=>{const j=twinOf(sel);fn(o);bound(o);syncTwin(sel,j);if(done)commit();else setup()};
  $('ik').onchange=e=>{const n=K[e.target.value];ch(o=>{const j=twinOf(sel);o.kind=e.target.value;o.v=n.v??0;o.color=n.color;if(j>=0){cfg.ITEMS[j].kind=o.kind}})};
  el.querySelectorAll('.shp button').forEach(b=>{icon(b.firstChild,{kind:'bump',shape:b.dataset.s,color:o.color},1);b.onclick=()=>ch(o=>o.shape=b.dataset.s)});
  el.querySelectorAll('.sw button').forEach(b=>b.onclick=()=>ch(o=>o.color=b.dataset.c));
  el.querySelectorAll('[data-i]').forEach(i=>{const go=done=>{const v=parseFloat(i.value);if(!isFinite(v)){if(done)inspector();return}ch(o=>o[i.dataset.i]=v,done);if(!done)el.querySelectorAll(`[data-i="${i.dataset.i}"]`).forEach(z=>{if(z!==i)z.value=v})};if(i.type=='range')i.oninput=()=>go(false);i.onchange=()=>go(true)});
  $('dup').onclick=dup;$('rm').onclick=remove;$('mirC').onclick=()=>add(o.kind,B.W-o.x,o.y,{shape:o.shape,r:o.r,rot:mirrorRot(o),v:o.v,color:o.color});
}

/* ---------- other forms ---------- */
const dig=(p,v)=>{const [a,b]=p.split('.');if(v===undefined)return b?cfg[a][b]:cfg[a];if(b)cfg[a][b]=v;else cfg[a]=v};
function forms(){
  $('name').value=cfg.NAME;$('lh').innerHTML='<th></th>'+cfg.MULT.map((_,i)=>`<th>${i+1}</th>`).join('');
  for(const [id,A,lab] of [['lm','MULT','Regular'],['lg','GOLD','Gold']])$(id).innerHTML=`<td>${lab}</td>`+cfg[A].map((m,i)=>`<td><input data-l="${A}" data-n="${i}" value="${m}" aria-label="${lab} chute ${i+1}"></td>`).join('');
  document.querySelectorAll('[data-c]').forEach(i=>{if(i.tagName=='INPUT'){i.value=dig(i.dataset.c);i.classList.remove('bad')}});$('less').disabled=cfg.MULT.length<=6;$('more').disabled=cfg.MULT.length>=14;
}
document.addEventListener('change',e=>{const i=e.target;if(i.dataset?.l){const s=i.value.trim().toUpperCase(),v=s=='B2'||s=='+2'?'B2':s=='JP'?'JP':parseFloat(s);if(v!==v||v<0){i.classList.add('bad');toast('Use a number, B2 or JP.');return}cfg[i.dataset.l][+i.dataset.n]=v;commit()}
  else if(i.tagName=='INPUT'&&i.dataset?.c){const v=parseFloat(i.value);if(!isFinite(v)||v<0){i.classList.add('bad');toast('Enter a number, 0 or higher.');return}dig(i.dataset.c,v);commit()}});
$('more').onclick=()=>{const i=Math.ceil(cfg.MULT.length/2);cfg.MULT.splice(i,0,.2);cfg.GOLD.splice(i,0,.5);selCup=-1;commit()};
$('less').onclick=()=>{const i=Math.floor(cfg.MULT.length/2);cfg.MULT.splice(i,1);cfg.GOLD.splice(i,1);selCup=-1;commit()};

/* ---------- layouts ---------- */
const saved=()=>{const a=L.read(L.SAVED);return Array.isArray(a)?a.map(L.clean).filter(Boolean):[]};
const store=s=>{try{localStorage.setItem(L.SAVED,JSON.stringify(s));return true}catch(e){toast('This browser blocked saving. Use Copy config instead.');return false}};
const taken=n=>saved().some(x=>x.NAME==n)||PN.some(p=>p[0]==n),free1=b=>{let i=2;if(b=='Screen')i=saved().length+1;while(taken(b+' '+i))i++;return b+' '+i};
function addScreen(c,name){c.NAME=name;c=L.clean(c);if(store([...saved(),c]))load(c)}
/* screens: every ready-made and saved layout with its own thumbnail and RTP */
const rtps=new Map(),thumbs=new Map(),sig=c=>JSON.stringify({...c,NAME:''});
const screens=()=>[...Object.values(L.PRESETS).map(p=>({c:L.clean(clone(p)),ready:1})),...saved().map(c=>({c}))];
function thumb(cfg,sf=$('surf').value){const k=sig(cfg)+sf;if(thumbs.has(k))return thumbs.get(k);const cv=document.createElement('canvas');cv.width=480;cv.height=249;const c=cv.getContext('2d'),b=B.create();b.setup(cfg);c.scale(480/b.W,480/b.W);
  D.surface(c,b,sf);D.rail(c,b);b.pegs.forEach(p=>D.peg(c,p));let n=0;b.ITEMS.forEach(o=>{if(o.kind=='target')n++;D.item(c,o,{t:0,n,money:v=>D.short(Math.round(v*100)),pot:D.short(Math.round(cfg.POT.BASE*100))})});
  const top=Math.max(0,...cfg.MULT.filter(m=>typeof m=='number'));cfg.MULT.forEach((m,i)=>{const q=cupQ(m,top);D.chute(c,b,i,'back',q);D.chute(c,b,i,'front',q)});D.part(c,'cannon',b.W/2,b.CY+3,76);const u=cv.toDataURL('image/webp',.8);if(thumbs.size>80)thumbs.clear();thumbs.set(k,u);return u}
let ready=false,galT=0;
function gallery(){if(!ready)return;clearTimeout(galT);galT=setTimeout(paintGallery,60)}
function paintGallery(){
  const S=screens(),live=Object.fromEntries(SP.map(s=>[s,L.sig(playing(s))]));paintSports(S);$('delL').disabled=!saved().some(x=>x.NAME==cfg.NAME);
  $('scr').innerHTML=S.map(({c,ready},i)=>{const r=rtps.get(sig(c)),on=c.NAME==cfg.NAME,dirty=on&&sig(c)!=sig(cfg);
    return `<button class="scr" data-i="${i}" aria-pressed="${on}"><img src="${thumb(c)}" alt=""><b>${c.NAME}</b><i class="lvs">${SP.filter(s=>live[s]==L.sig(c)).map(s=>`<i class="lv">${spName(s).toUpperCase()}</i>`).join('')}</i><span>${rtpLine(r)}</span><small>${dirty?'Unsaved changes':ready?'Ready-made':'Yours'} · rail ${Math.round(c.PHYS.AMP/5.18)}%</small></button>`}).join('');
  $('scr').querySelectorAll('button').forEach(b=>b.onclick=()=>{const c=S[b.dataset.i].c;if(c.NAME==cfg.NAME&&sig(c)==sig(cfg))return;const was=S.find(x=>x.c.NAME==cfg.NAME),lost=!was||sig(was.c)!=sig(cfg);load(c);if(lost)toast('Your unsaved changes are one Undo away.')});
  measure()}
const rtpLine=r=>r?`Round RTP <em class="${cls(r.n,[.88,.98],[.8,1.02])}">${pc(r.n)}</em> · Golden <em class="${cls(r.g,[.8,.97],[.72,1.02])}">${pc(r.g)}</em>`:'Measuring RTP…';
/* sports: which screen each one plays */
function paintSports(S){
  const mine=L.chosen();
  $('spo').innerHTML=SP.map(s=>{const c=playing(s),i=S.findIndex(x=>x.c.NAME==c.NAME&&L.sig(x.c)==L.sig(c));
    return `<div class="scr spo"><img src="${thumb(c,s)}" alt=""><b>${spName(s)}</b><span>${rtpLine(rtps.get(sig(c)))}</span><label>Screen<select data-s="${s}">${i<0?`<option value="-1" selected>${c.NAME} (not in your list)</option>`:''}${S.map((x,j)=>`<option value="${j}"${j==i?' selected':''}>${x.c.NAME}</option>`).join('')}</select></label><button data-e="${s}">Edit this screen</button></div>`}).join('');
  $('spo').querySelectorAll('select').forEach(e=>e.onchange=()=>{const x=S[e.value];if(x)assign(e.dataset.s,x.c)});
  $('spo').querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{const s=b.dataset.e,lost=!saveState();$('surf').value=s;paintBG();applyLabel();load(playing(s));if(lost)toast('Your unsaved changes are one Undo away.');ed.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})});
  $('clearLive').hidden=!Object.keys(mine).length;
}
const saveState=()=>{const x=screens().find(x=>x.c.NAME==cfg.NAME);return !!x&&sig(x.c)==sig(cfg)};
const applyLabel=()=>$('apply').textContent='USE FOR '+spName($('surf').value).toUpperCase();
function assign(s,c){try{L.choose(s,c);gallery();toast(spName(s)+' now plays "'+c.NAME+'" in this browser.');return true}catch(e){toast('This browser blocked saving. Use Copy play link instead.');return false}}
// sports keep their own copy of a screen, so saving, renaming or deleting that screen has to reach them
function follow(name,c){for(const [s,x] of Object.entries(L.chosen()))if(x.NAME==name)try{L.choose(s,c)}catch(e){}}
let measuring=false;
async function measure(){if(measuring)return;measuring=true;for(;;){const s=[...SP.map(s=>({c:playing(s)})),...screens()].find(x=>!rtps.has(sig(x.c)));if(!s)break;const Q=simBoard(s.c),rs=(await chunked(12000,()=>RTP.shot(Q,Math.random()*100))),d=RTP.rounds(rs,s.c,15000);rtps.set(sig(s.c),{n:d.normal.rtp,g:d.golden.rtp});gallery()}measuring=false}
$('name').onchange=e=>{const s=saved(),i=s.findIndex(x=>x.NAME==cfg.NAME),n=L.clean({...cfg,NAME:e.target.value.trim()||'Custom'}).NAME;if(n!=cfg.NAME&&taken(n)){toast('There is already a screen called "'+n+'".');forms();return}
  if(i>=0){const old=s[i].NAME;s[i].NAME=n;if(store(s))follow(old,s[i])}cfg.NAME=n;commit()};
function save(){let n=cfg.NAME;if(PN.some(p=>p[0]==n)){cfg.NAME=taken('My '+n)?free1('My '+n):'My '+n;commit()}const s=saved(),i=s.findIndex(x=>x.NAME==cfg.NAME);if(i>=0)s[i]=clone(cfg);else s.push(clone(cfg));
  if(!store(s))return false;follow(cfg.NAME,cfg);toast((i>=0?'Updated':'Saved')+' "'+cfg.NAME+'" in this browser.');gallery();return true}
$('saveL').onclick=save;
$('delL').onclick=()=>{const s=saved(),n=cfg.NAME;const used=SP.filter(s=>L.chosen()[s]?.NAME==n);if(!confirm('Delete the screen "'+n+'"?'+(used.length?' '+used.map(spName).join(' and ')+' will go back to the ready-made screen.':'')))return;store(s.filter(x=>x.NAME!=n));follow(n,null);load(L.PRESETS.classic);toast('Deleted "'+n+'".')};
const copy=async(x,ok)=>{try{await navigator.clipboard.writeText(x);toast(ok)}catch(e){$('json').value=x;$('json').focus();$('json').select();toast('Copy it from the text box at the bottom of the left column.')}};
const gameURL=()=>(/^(localhost|127\.|.*\.github\.io$)/.test(location.hostname)?new URL('index.html',location.href).href:'https://gmisgav.github.io/asf-minigames/games/cannon-1/index.html').split('#')[0];
$('link').onclick=()=>copy(gameURL()+'#l='+L.enc(cfg),'Link copied. It plays this one screen on every sport.');
$('linkAll').onclick=()=>copy(gameURL()+'#s='+L.encAll(Object.fromEntries(SP.map(s=>[s,playing(s)]))),'Link copied. It plays the three sports exactly as they are set here.');
$('apply').onclick=()=>{if(saveState()||save())assign($('surf').value,cfg)};
$('clearLive').onclick=()=>{try{localStorage.setItem(L.KEY,'{}')}catch(e){}gallery();toast('Every sport is back on its ready-made screen.')};
$('copy').onclick=()=>{const x=JSON.stringify(cfg);$('json').value=x;copy(x,'Config copied.')};
$('paste').onclick=()=>{let c=null;try{c=L.clean(JSON.parse($('json').value))}catch(e){}if(!c)return toast('That text is not a layout config.');load(c);toast('Loaded "'+c.NAME+'".');ed.scrollIntoView({block:'center'})};
$('newL').onclick=()=>{const c=clone(L.PRESETS.classic);c.ITEMS=[];addScreen(c,free1('Screen'));toast('New empty screen. Drag items onto the board.')};
$('dupL').onclick=()=>addScreen(clone(cfg),free1(cfg.NAME.replace(/ \d+$/,'')));
$('undo').onclick=()=>jump(-1);$('redo').onclick=()=>jump(1);$('surf').onchange=()=>{paintBG();applyLabel();gallery()};
$('drop').onclick=()=>{for(let i=0;i<6;i++)setTimeout(()=>balls.length<40&&balls.push(B.spawn(t)),i*260)};

/* ---------- simulation ---------- */
const cls=(x,good,warn)=>x>=good[0]&&x<=good[1]?'good':x>=warn[0]&&x<=warn[1]?'warn':'bad';
let job=0,running=false;
const simBoard=c=>{const b=B.create();b.setup(c);return b};
// runs fn in short slices so the page stays responsive; stops early when a newer job starts
const chunked=(n,fn,on,id)=>new Promise(res=>{let i=0;const out=[];const go=()=>{if(id&&id!=job)return res(null);const t0=performance.now();while(i<n&&performance.now()-t0<14){const r=fn(i);if(r)out.push(r);i++}on?.(i/n);i<n?(ch.port2.onmessage=go,ch.port1.postMessage(0)):(ch.port1.close(),res(out))},ch=new MessageChannel();go()});
let qt=0;
function quick(){clearTimeout(qt);const id=++job;$('quick').innerHTML='<div>Estimating RTP…</div>';qt=setTimeout(async()=>{if(running)return;const Q=simBoard(cfg),rs=await chunked(9000,()=>RTP.shot(Q,Math.random()*100),null,id);if(!rs||id!=job)return;const d=RTP.rounds(rs,cfg,6000),n=d.normal,g=d.golden,hitJ=cfg.ITEMS.some(o=>o.kind=='target')&&cfg.MULT.includes('JP');
  const k=(l,v,c='')=>`<div class="${c}">${l}<b>${v}</b></div>`;$('quick').innerHTML=k('Round RTP ≈',pc(n.rtp),cls(n.rtp,[.88,.98],[.8,1.02]))+k('Golden Round ≈',pc(g.rtp),cls(g.rtp,[.8,.97],[.72,1.02]))+k('Balls per round',n.balls.toFixed(1),n.capped>.01?'bad':'')+(hitJ?k('Jackpot',n.jp>0?'1 in '+Math.max(1,Math.round(1/n.jp))+' rounds':'very rare'):'')+(n.capped>.01?'<div class="bad">Extra balls never run out: lower them</div>':n.rtp>1.02?'<div class="bad">This layout pays out more than it takes in</div>':'')},350)}
async function run(){
  if(running)return;running=true;job++;$('run').disabled=true;const c=clone(cfg),Q=simBoard(c);const n=+$('shots').value,PH=40,per=Math.max(300,Math.round(n/30)),prog=$('prog').firstChild,t0=performance.now();
  const key=JSON.stringify(cfg),same=()=>JSON.stringify(cfg)==key,stop=()=>{running=false;$('run').disabled=false;prog.style.width='0';$('status').textContent='Stopped because the board changed. Run it again.';quick()};
  $('status').textContent='Firing '+n.toLocaleString()+' balls at random times…';const rs=await chunked(n,()=>RTP.shot(Q,Math.random()*100),p=>prog.style.width=p*50+'%');if(!same())return stop();
  $('status').textContent='Testing every fire timing…';const ph=await chunked(PH*per,i=>({i:Math.floor(i/per),r:RTP.shot(Q,Q.PERIOD*Math.floor(i/per)/PH)}),p=>prog.style.width=50+p*45+'%');if(!same())return stop();
  const by=Array.from({length:PH},()=>[]);for(const x of ph)if(x.r)by[x.i].push(x.r);$('status').textContent='Playing rounds…';await new Promise(r=>setTimeout(r,0));
  const r={ballN:RTP.perBall(rs,c,c.MULT),ballG:RTP.perBall(rs,c,c.GOLD),timeN:by.map(h=>RTP.perBall(h,c,c.MULT)),timeG:by.map(h=>RTP.perBall(h,c,c.GOLD)),hits:RTP.hits(rs,c),slots:RTP.slots(rs,c.MULT.length),rounds:RTP.rounds(rs,c,20000)};rtps.set(sig(c),{n:r.rounds.normal.rtp,g:r.rounds.golden.rtp,b:Math.max(...r.timeN)});gallery();
  prog.style.width='100%';render(r,c);$('status').textContent=`Done: ${rs.length.toLocaleString()} balls, ${(PH*per).toLocaleString()} timing shots and 40,000 rounds in ${((performance.now()-t0)/1000).toFixed(1)} s.`;running=false;$('run').disabled=false;quick();
}
$('run').onclick=run;
function render(r,c){
  const n=r.rounds.normal,g=r.rounds.golden,best=Math.max(...r.timeN),jp=c.ITEMS.some(o=>o.kind=='target')&&c.MULT.includes('JP');
  const k=(l,v,s,cl='',tg='')=>`<div class="kpi ${cl}"><small>${l}</small><b>${v}</b>${s?`<em>${s}</em>`:''}${tg?`<em class="t">${tg}</em>`:''}</div>`;
  $('kpis').innerHTML=[k('Round RTP',pc(n.rtp),`${c.ROUND} paid balls, last one gold`,cls(n.rtp,[.9,.97],[.85,1]),'Target 90–97%'),k('Golden Round RTP',pc(g.rtp),`${c.GROUND} balls at ${c.GPRICE}× stake`,cls(g.rtp,[.85,.95],[.8,1]),'Target 85–95%'),
    k('Ball RTP · random',pc(r.ballN),'earned balls included'),k('Ball RTP · best timing',pc(best),'perfect timing every time',cls(best,[0,1.6],[0,2]),'Keep under 160%'),k('Gold ball RTP',pc(r.ballG),`best timing ${pc(Math.max(...r.timeG))}`),
    k('Balls per round',n.balls.toFixed(1),`paid ${c.ROUND} + earned`),k('Rounds in profit',pc(n.profit),'round returns at least what was paid'),jp?k('Jackpot',n.jp>0?'1 in '+Math.max(1,Math.round(1/n.jp)):'very rare',`rounds, pays ${c.JP}× stake`):''].join('');
  let tn=0;$('hitT').innerHTML=c.ITEMS.length?`<table class="hit"><tbody>${c.ITEMS.map((o,i)=>`<tr><td><span class="dot" style="background:${D.HEX[o.color]}"></span>${o.kind=='bump'?'Repel '+SHN[o.shape].toLowerCase():K[o.kind].name+(o.kind=='target'?' '+(++tn):o.kind=='mult'?' ×'+o.v:o.kind=='ball'?' +'+o.v:o.kind=='cash'?' '+o.v+'×':'')}</td><td>${o.x<B.W/2-20?'left':o.x>B.W/2+20?'right':'centre'}</td><td><b>${pc(r.hits[i])}</b> of balls</td></tr>`).join('')}</tbody></table>`:'<div class="empty">No items on the board.</div>';
  $('pctT').innerHTML=`<table class="pct"><thead><tr><th></th><th>Low 10%</th><th>Median</th><th>Top 10%</th><th>Top 1%</th><th>Best seen</th></tr></thead><tbody>${[['Normal round',n],['Golden Round',g]].map(([l,x])=>`<tr><td>${l}</td>${[x.p10,x.p50,x.p90,x.p99,x.max].map(v=>`<td>${v.toFixed(2)}×</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  slotsChart(r.slots,c);timeChart(r.timeN,r.ballN);
}
function slotsChart(h,cfg){
  const Wd=760,Hd=250,l=40,b=200,t=14,N=h.length,bw=(Wd-l-10)/N,mx=Math.max(...h)*1.15,y=v=>b-(b-t)*v/mx;
  let s='';for(let i=0;i<=4;i++){const v=mx*i/4;s+=`<line x1="${l}" x2="${Wd-10}" y1="${y(v)}" y2="${y(v)}" stroke="#1f3778"/><text x="${l-6}" y="${y(v)+4}" fill="#9db0dc" font-size="11" text-anchor="end">${(100*v).toFixed(0)}%</text>`}
  h.forEach((v,i)=>{const x=l+i*bw+4,m=cfg.MULT[i],col=m==='B2'?'#3ee683':m==='JP'?'#ffd34d':m===0?'#ff5a78':'#4aa3ff';
    s+=`<rect x="${x}" y="${y(v)}" width="${bw-8}" height="${b-y(v)}" rx="3" fill="${col}"><title>Chute ${i+1}: ${pc(v)}</title></rect>`;
    s+=`<text x="${x+(bw-8)/2}" y="${y(v)-5}" fill="#eaf0ff" font-size="11" text-anchor="middle">${(100*v).toFixed(1)}</text>`;
    s+=`<text x="${x+(bw-8)/2}" y="${b+17}" fill="#eaf0ff" font-size="12" text-anchor="middle">${m==='B2'?'+2 balls':m==='JP'?'JP':m+'×'}</text>`;
    s+=`<text x="${x+(bw-8)/2}" y="${b+33}" fill="#ffd34d" font-size="11" text-anchor="middle">${cfg.GOLD[i]==='B2'?'+2':cfg.GOLD[i]==='JP'?'JP':cfg.GOLD[i]+'×'}</text>`});
  s+=`<text x="${l-6}" y="${b+17}" fill="#9db0dc" font-size="10" text-anchor="end">regular</text><text x="${l-6}" y="${b+33}" fill="#ffd34d" font-size="10" text-anchor="end">gold</text>`;
  $('slotsC').innerHTML=s;
}
function timeChart(v,avg){
  const Wd=760,Hd=240,l=44,r=10,t=12,b=205,mx=Math.max(1.6,...v.filter(isFinite))*1.08,x=i=>l+(Wd-l-r)*i/(v.length-1),y=q=>b-(b-t)*Math.min(q,mx)/mx;
  let s='';const step=mx>3?1:.5;for(let q=0;q<=mx;q+=step)s+=`<line x1="${l}" x2="${Wd-r}" y1="${y(q)}" y2="${y(q)}" stroke="#1f3778"/><text x="${l-6}" y="${y(q)+4}" fill="#9db0dc" font-size="11" text-anchor="end">${(100*q).toFixed(0)}%</text>`;
  s+=`<line x1="${l}" x2="${Wd-r}" y1="${y(1)}" y2="${y(1)}" stroke="#ff5a78" stroke-opacity=".5"/><text x="${Wd-r}" y="${y(1)-5}" fill="#ff5a78" font-size="11" text-anchor="end">break-even</text>`;
  s+=`<line x1="${l}" x2="${Wd-r}" y1="${y(avg)}" y2="${y(avg)}" stroke="#9db0dc" stroke-dasharray="5 5"/>`;
  s+=`<polyline fill="none" stroke="#4aa3ff" stroke-width="2.5" points="${v.map((q,i)=>x(i)+','+y(q)).join(' ')}"/>`;
  v.forEach((q,i)=>s+=`<circle cx="${x(i)}" cy="${y(q)}" r="6" fill="transparent"><title>${(i*2.5).toFixed(1)}% of the sweep: ${pc(q)}</title></circle>`);
  s+=`<text x="${l}" y="${b+22}" fill="#9db0dc" font-size="11">sweep start (centre, moving right)</text><text x="${Wd-r}" y="${b+22}" fill="#9db0dc" font-size="11" text-anchor="end">one full sweep</text>`;
  $('timeC').innerHTML=s;
}


Promise.all([D.load('../../shared/img/'),document.fonts?.load?.('20px "Russo One"')]).then(()=>{ready=true;setup();commit();palette();inspector();applyLabel();requestAnimationFrame(loop)});
}
