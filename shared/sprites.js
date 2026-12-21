// ASF photoreal player sprites (rendered art, tools/render). ASFSprites.load(base) then ASFSprites.draw(c,name,x,y,o):
// (x,y) = ground point between the feet; o.h = on-screen height of a standing frame (frames keep their relative size),
// o.flip mirrors, o.rot rotates around the feet, o.alpha, o.shadow (default true).
(function(root){
  const S={ready:false,img:null,map:null,BASE:300};
  S.load=base=>Promise.all([
    fetch(base+'players.json').then(r=>r.json()),
    new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=base+'players.webp'})
  ]).then(([m,i])=>{S.map=m;S.img=i;S.ready=true}).catch(e=>console.warn('sprites',e));
  S.has=n=>!!(S.ready&&S.map[n]);
  S.draw=(c,n,x,y,o={})=>{
    const f=S.ready&&S.map[n];if(!f)return false;
    const k=(o.h||120)/S.BASE,w=f.w*k,h=f.h*k;
    if(o.shadow!==false){c.save();c.globalAlpha=(o.alpha??1)*.32;c.fillStyle='#000';c.beginPath();c.ellipse(x,y,w*.38,Math.max(4,w*.09),0,0,7);c.fill();c.restore()}
    c.save();c.translate(x,y);if(o.rot)c.rotate(o.rot);if(o.flip)c.scale(-1,1);if(o.alpha!=null)c.globalAlpha=o.alpha;
    c.drawImage(S.img,f.x,f.y,f.w,f.h,-w/2,-h,w,h);c.restore();return true;
  };
  root.ASFSprites=S;
})(this);
