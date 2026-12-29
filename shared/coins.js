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
    flyFrame(c,dt);
    for(let i=C.glints.length-1;i>=0;i--){const g=C.glints[i];g.t+=dt;if(g.t>.35){C.glints.splice(i,1);continue}if(g.t<0)continue;star(c,g.x,g.y,g.s*Math.sin(g.t/.35*Math.PI),1)}
  };
  // A2B: won money leaves the winning spot as gold coins with comet tails and pours into the coin icon of the balance.
  // The balance should show (real total - ASFCoins.held) so it climbs coin by coin.
  // fly(x,y,cents,{target,n,size,spread,gap,delay,line:[dx,dy],from:[[x,y]..],onHome}); a2b() is the same with the count and size chosen here.
  C.held=0;C.flying=[];C.rings=[];
  C.fmt=c=>'$'+(c/100).toFixed(2);
  C.unit=()=>Math.max(9,Math.min(20,Math.min(innerWidth,innerHeight*1.6)*.0125));
  const box=el=>el.closest('.wal')||el,icon=el=>{const w=box(el),i=w.querySelector('.coin,img');return i&&i.getBoundingClientRect().width?i:el};
  C.a2b=(x,y,cents,o={})=>{const u=C.unit(),n=Math.round(Math.max(8,Math.min(34,8+cents/100*3)));C.fly(x,y,cents,{size:u,spread:u*2.6,n,gap:Math.min(.055,1.1/n),...o})};
  C.fly=(x,y,cents,o={})=>{if(!(cents>0)||!o.target)return;const el=o.target,ic=icon(el),r=ic.getBoundingClientRect();if(!r.width)return;
    const n=Math.max(1,Math.min(cents,o.n||6)),sz=o.size||12,w=o.spread||26,tx=r.left+(ic==el?Math.min(r.width/2,r.height):r.width/2),ty=r.top+r.height/2;C.held+=cents;let left=cents;
    for(let i=0;i<n;i++){const v=i==n-1?left:Math.floor(cents/n);left-=v;const a=-Math.PI/2+(Math.random()-.5)*2.4,d=w*(.6+Math.random()*1.1),lk=o.line?Math.random()-.5:0,f=o.from&&o.from[i%o.from.length];
      const bx=(f?f[0]:x)+(o.line?o.line[0]*lk:0)+(Math.random()-.5)*w*.4,by=(f?f[1]:y)+(o.line?o.line[1]*lk:0),hx=bx+Math.cos(a)*d*1.2,hy=by+Math.sin(a)*d*1.3,L=Math.hypot(tx-hx,ty-hy);
      // each coin swings out to its own side, then dives into the balance
      C.flying.push({x0:bx,y0:by,hx,hy,mx:(hx+tx)/2+(Math.random()-.5)*L*.34,my:Math.min(hy,(hy+ty)/2)-L*(.05+Math.random()*.16),tx,ty,t:-i*(o.gap||.045)-(o.delay||0),hold:.3+Math.random()*.08,dur:.5+Math.min(.22,L/4000),v,sz:sz*(.9+Math.random()*.3),spin:Math.random()*6,el,ic,onHome:o.onHome,last:i==n-1})}};
  const at=(q,u)=>{const e=Math.pow(u,2.1),k=1-e;return [k*k*q.hx+2*k*e*q.mx+e*e*q.tx,k*k*q.hy+2*k*e*q.my+e*e*q.ty]};
  function tail(c,q,u){c.save();c.globalCompositeOperation='lighter';const N=16,a=[],b=[];let [px,py]=at(q,Math.min(1,u+.01));
    for(let i=0;i<=N;i++){const w=Math.max(0,u-i*.017),[x,y]=at(q,w),dx=px-x,dy=py-y,l=Math.hypot(dx,dy)||1,k=q.sz*.62*(1-i/N);a.push([x-dy/l*k,y+dx/l*k]);b.push([x+dy/l*k,y-dx/l*k]);px=x;py=y}
    const [hx,hy]=at(q,u),g=c.createLinearGradient(hx,hy,px,py),m=Math.min(1,u*4);g.addColorStop(0,`rgba(255,222,120,${.75*m})`);g.addColorStop(.4,`rgba(255,165,40,${.38*m})`);g.addColorStop(1,'rgba(255,140,20,0)');
    c.fillStyle=g;c.beginPath();a.concat(b.reverse()).forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.fill();c.restore()}
  function flyFrame(c,dt){
    for(let i=C.flying.length-1;i>=0;i--){const q=C.flying[i];q.t+=dt;if(q.t<0)continue;
      if(q.t<q.hold){const u=q.t/q.hold,e=1-Math.pow(1-u,3);q.spin+=dt*7;coin(c,q.x0+(q.hx-q.x0)*e,q.y0+(q.hy-q.y0)*e,q.sz*(u<.5?.4+1.5*u:1.15-.15*(u-.5)*2),q.spin,1);continue}
      const u=Math.min(1,(q.t-q.hold)/q.dur);q.spin+=dt*13;tail(c,q,u);const [x,y]=at(q,u);coin(c,x,y,q.sz*(1-.22*u),q.spin,1);
      if(u>=1){C.flying.splice(i,1);C.held=Math.max(0,C.held-q.v);C.rings.push({x:q.tx,y:q.ty,t:0,s:q.sz*(q.last?4.2:2.4),d:q.last?.5:.3});
        for(let j=0;j<(q.last?7:1);j++)C.glints.push({x:q.tx+(Math.random()-.5)*q.sz*(q.last?6:3),y:q.ty+(Math.random()-.5)*q.sz*3,t:-j*.03,s:q.sz*(.5+Math.random()*.6)});
        q.ic.animate&&q.ic.animate([{transform:'scale(1)'},{transform:'scale(1.22)'},{transform:'scale(1)'}],{duration:150});q.onHome&&q.onHome();
        if(q.last){const w=box(q.el);w.classList.remove('a2b-hit');void w.offsetWidth;w.classList.add('a2b-hit')}}}
    for(let i=C.rings.length-1;i>=0;i--){const g=C.rings[i];g.t+=dt;const u=g.t/g.d;if(u>=1){C.rings.splice(i,1);continue}
      c.save();c.globalCompositeOperation='lighter';const r=g.s*(.5+.8*u),gr=c.createRadialGradient(g.x,g.y,0,g.x,g.y,r);gr.addColorStop(0,`rgba(255,230,140,${.75*(1-u)})`);gr.addColorStop(.6,`rgba(255,170,40,${.3*(1-u)})`);gr.addColorStop(1,'rgba(255,150,20,0)');c.fillStyle=gr;c.beginPath();c.arc(g.x,g.y,r,0,7);c.fill();c.restore()}
  }
  C.active=()=>C.list.length+C.queue.length+C.flying.length>0;
  root.ASFCoins=C;
})(this);
