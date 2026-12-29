// ASF coin splash: photoreal ASF gold coins (shared/img/coin.webp) burst up like a fountain, spin, bounce, glint,
// then half of them fly into the wallet. ASFCoins.load(src); ASFCoins.spray(x,y,n,{target,onHome}); ASFCoins.frame(ctx,dt) every frame.
(function(root){
  const C={img:null,list:[],glints:[],queue:[]};
  C.load=src=>{const i=new Image();i.src=src;C.img=i};
  C.spray=(x,y,n,o={})=>{
    const r=o.target?o.target.getBoundingClientRect():null,dur=Math.min(.6,.18+n*.005);
    for(let i=0;i<n;i++)C.queue.push({at:Math.random()*dur,x,y,o,r});
  };
  function spawn(q){
    const a=-Math.PI/2+(Math.random()-.5)*1.5,s=480+Math.random()*560,sz=(11+Math.random()*13)*(q.o.size||1);
    C.list.push({x:q.x+(Math.random()-.5)*20,y:q.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,sz,spin:Math.random()*6,vs:(Math.random()<.5?-1:1)*(7+Math.random()*9),
      t:0,floor:q.y+50+Math.random()*70,bounces:0,home:!!q.r&&q.r.width>0&&Math.random()<.55,tx:q.r?q.r.left+q.r.width/2:0,ty:q.r?q.r.top+q.r.height/2:0,
      delay:.75+Math.random()*.45,life:1.6+Math.random()*.5,onHome:q.o.onHome})}
  function coin(c,x,y,r,spin,al){
    const sx=Math.cos(spin),w=Math.max(.08,Math.abs(sx));c.save();c.globalAlpha=al;c.translate(x,y);
    // rim thickness, visible as the coin turns
    c.fillStyle='#8a5a06';c.beginPath();c.ellipse(sx>0?-r*.1*(1-w):r*.1*(1-w),r*.04,r*w+r*.09*(1-w),r,0,0,7);c.fill();
    if(C.img&&C.img.complete&&C.img.naturalWidth){c.scale(sx<0?-w:w,1);c.drawImage(C.img,-r,-r,r*2,r*2);if(sx<0){c.globalCompositeOperation='multiply';c.fillStyle='rgba(200,150,60,.55)';c.beginPath();c.arc(0,0,r,0,7);c.fill()}}
    else{c.scale(w,1);c.fillStyle='#ffd34d';c.beginPath();c.arc(0,0,r,0,7);c.fill()}
    c.restore()}
  function star(c,x,y,s,al){c.save();c.globalAlpha=al;c.translate(x,y);c.fillStyle='#fffbe0';c.beginPath();
    for(let i=0;i<8;i++){const rr=i%2?s*.18:s,a=i*Math.PI/4;c.lineTo(Math.cos(a)*rr,Math.sin(a)*rr)}c.closePath();c.fill();c.restore()}
  C.frame=(c,dt)=>{
    for(let i=C.queue.length-1;i>=0;i--){const q=C.queue[i];q.at-=dt;if(q.at<=0){spawn(q);C.queue.splice(i,1)}}
    for(let i=C.list.length-1;i>=0;i--){const p=C.list[i];p.t+=dt;p.spin+=p.vs*dt;
      if(p.home&&p.t>p.delay){const k=Math.min(1,(p.t-p.delay)/.5),e=k*k*k;p.x+=(p.tx-p.x)*Math.min(1,e*.6+dt*4);p.y+=(p.ty-p.y)*Math.min(1,e*.6+dt*4)-Math.sin(k*Math.PI)*3;p.sz*=1-dt*.8;
        if(k>=1||Math.hypot(p.tx-p.x,p.ty-p.y)<10){C.list.splice(i,1);p.onHome&&p.onHome();for(let j=0;j<2;j++)C.glints.push({x:p.tx+(Math.random()-.5)*30,y:p.ty+(Math.random()-.5)*20,t:0,s:6+Math.random()*6});continue}}
      else{p.vy+=1500*dt;p.vx*=1-dt*.4;p.x+=p.vx*dt;p.y+=p.vy*dt;
        if(p.y>p.floor&&p.vy>0&&p.bounces<2){p.y=p.floor;p.vy*=-.42;p.vx*=.7;p.vs*=.6;p.bounces++}}
      const al=p.home?1:Math.max(0,Math.min(1,(p.life-p.t)/.4));if(al<=0){C.list.splice(i,1);continue}
      coin(c,p.x,p.y,p.sz,p.spin,al);
      if(Math.abs(Math.cos(p.spin))>.97&&Math.random()<.25)C.glints.push({x:p.x-p.sz*.35,y:p.y-p.sz*.4,t:0,s:p.sz*.7})}
    chipFrame(c,dt);flyFrame(c,dt);
    for(let i=C.glints.length-1;i>=0;i--){const g=C.glints[i];g.t+=dt;if(g.t>.35){C.glints.splice(i,1);continue}if(g.t<0)continue;star(c,g.x,g.y,g.s*Math.sin(g.t/.35*Math.PI),1)}
  };
  // A2B: the won amount flies as a gold "+$x.xx" chip from the win spot into the balance, dropping a coin trail.
  // The balance should show (real total - ASFCoins.held) so it ticks up only when the chip lands.
  C.held=0;C.chips=[];
  C.fmt=c=>'$'+(c/100).toFixed(2);
  C.a2b=(x,y,cents,o={})=>{if(!(cents>0)||!o.target)return;const r=o.target.getBoundingClientRect();if(!r.width){return}
    C.held+=cents;C.chips.push({x0:x,y0:y,tx:r.left+r.width/2,ty:r.top+r.height/2,t:-(o.delay||0),hold:o.hold==null?.45:o.hold,dur:.62,cents,txt:o.text||'+'+C.fmt(cents),big:o.big||cents>=500,el:o.target,onHome:o.onHome,trail:0})};
  function pill(c,x,y,txt,k,big){const fs=(big?30:22)*k;c.save();c.font=`italic 700 ${fs}px "Russo One",Oswald,sans-serif`;const w=c.measureText(txt).width+fs*1.9,h=fs*1.55;
    c.translate(x,y);c.shadowColor='rgba(255,190,40,.75)';c.shadowBlur=18*k;
    const g=c.createLinearGradient(0,-h/2,0,h/2);g.addColorStop(0,'#173f95');g.addColorStop(1,'#061846');c.fillStyle=g;c.beginPath();c.roundRect(-w/2,-h/2,w,h,h/2);c.fill();c.shadowBlur=0;
    c.lineWidth=2.5*k;c.strokeStyle='#ffd34d';c.stroke();
    if(C.img&&C.img.naturalWidth)c.drawImage(C.img,-w/2+h*.12,-h*.38,h*.76,h*.76);
    const tg=c.createLinearGradient(0,-fs/2,0,fs/2);tg.addColorStop(0,'#fff6c4');tg.addColorStop(.55,'#ffd34d');tg.addColorStop(1,'#d68f0a');
    c.fillStyle=tg;c.textAlign='center';c.textBaseline='middle';c.fillText(txt,h*.32,fs*.05);c.restore()}
  function chipFrame(c,dt){for(let i=C.chips.length-1;i>=0;i--){const q=C.chips[i];q.t+=dt;if(q.t<0)continue;
    if(q.t<q.hold){const u=q.t/q.hold,k=u<.35?1.25*Math.sin(u/.35*Math.PI/2):1+.25*Math.cos((u-.35)/.65*Math.PI/2)*(1-u);pill(c,q.x0,q.y0-u*14,q.txt,Math.max(.01,k),q.big);continue}
    const u=Math.min(1,(q.t-q.hold)/q.dur),e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2,mx=(q.x0+q.tx)/2,my=Math.min(q.y0,q.ty)-120;
    const x=(1-e)*(1-e)*q.x0+2*(1-e)*e*mx+e*e*q.tx,y=(1-e)*(1-e)*(q.y0-14)+2*(1-e)*e*my+e*e*q.ty;
    q.trail+=dt;if(q.trail>.045){q.trail=0;C.list.push({x,y,vx:(Math.random()-.5)*60,vy:-40,sz:7+Math.random()*4,spin:Math.random()*6,vs:9,t:0,floor:1e9,bounces:9,home:false,life:.45,delay:0})}
    pill(c,x,y,q.txt,1-.45*e,q.big);
    if(u>=1){C.chips.splice(i,1);C.held=Math.max(0,C.held-q.cents);for(let j=0;j<7;j++)C.glints.push({x:q.tx+(Math.random()-.5)*60,y:q.ty+(Math.random()-.5)*26,t:-j*.03,s:8+Math.random()*8});
      const w=q.el.closest('.wal')||q.el;w.classList.remove('a2b-hit');void w.offsetWidth;w.classList.add('a2b-hit');q.onHome&&q.onHome()}}}
  // quiet A2B: no amount text. n coins hop out of (x,y) and stream into the balance, which ticks up as each one lands.
  C.flying=[];
  C.fly=(x,y,cents,o={})=>{if(!(cents>0)||!o.target)return;const r=o.target.getBoundingClientRect();if(!r.width)return;const n=Math.max(1,Math.min(cents,o.n||6)),sz=o.size||12,w=o.spread||26;C.held+=cents;let left=cents;
    for(let i=0;i<n;i++){const v=i==n-1?left:Math.floor(cents/n);left-=v;const a=-Math.PI/2+(Math.random()-.5)*1.5,d=w*(.7+Math.random()*1.2);
      const lk=o.line?Math.random()-.5:0,bx=x+(o.line?o.line[0]*lk:0),by=y+(o.line?o.line[1]*lk:0);  // o.line=[dx,dy]: coins leave from along a line, not one point
      
      C.flying.push({x0:bx+(Math.random()-.5)*w*.5,y0:by,hx:bx+Math.cos(a)*d*1.3,hy:by+Math.sin(a)*d*1.7,tx:r.left+Math.min(r.width/2,r.height),ty:r.top+r.height/2,t:-i*(o.gap||.045)-(o.delay||0),v,sz:sz*(.85+Math.random()*.35),spin:Math.random()*6,el:o.target,onHome:o.onHome,last:i==n-1})}};
  function flyFrame(c,dt){for(let i=C.flying.length-1;i>=0;i--){const q=C.flying[i];q.t+=dt;q.spin+=dt*10;if(q.t<0)continue;
    if(q.t<.3){const u=q.t/.3,e=1-(1-u)*(1-u);coin(c,q.x0+(q.hx-q.x0)*e,q.y0+(q.hy-q.y0)*e,q.sz*(.5+.5*e),q.spin,1);continue}
    const u=Math.min(1,(q.t-.3)/.55),e=u*u*(3-2*u),mx=(q.hx+q.tx)/2,my=Math.min(q.hy,q.ty)-70;
    coin(c,(1-e)*(1-e)*q.hx+2*(1-e)*e*mx+e*e*q.tx,(1-e)*(1-e)*q.hy+2*(1-e)*e*my+e*e*q.ty,q.sz*(1-.25*e),q.spin,1);
    if(u>=1){C.flying.splice(i,1);C.held=Math.max(0,C.held-q.v);C.glints.push({x:q.tx+(Math.random()-.5)*40,y:q.ty+(Math.random()-.5)*18,t:0,s:7+Math.random()*6});q.onHome&&q.onHome();
      if(q.last){const w=q.el.closest('.wal')||q.el;w.classList.remove('a2b-hit');void w.offsetWidth;w.classList.add('a2b-hit')}}}}
  C.active=()=>C.list.length+C.queue.length+C.chips.length+C.flying.length>0;
  root.ASFCoins=C;
})(this);
