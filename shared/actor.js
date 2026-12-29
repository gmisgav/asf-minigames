// ASFActor: a real-looking character with trick clips, drawn on a 2D canvas.
// A clip is an mp4 with the picture in the top half and its transparency (white = solid) in the bottom half; a tiny WebGL
// pass joins them into one see-through frame. Until a clip can play, or if it cannot, the still picture is used.
// const a = ASFActor({still, clips:{name:url}, frame:{w,h,x,y,H}}); a.play('name'); a.draw(c, x, y, h)
//   frame: clip picture size, the feet point and the standing height inside it, so clip and still line up.
(function(){
  let gl=null,cv,prog,tex;
  function init(w,h){
    if(gl===false)return false;
    if(!gl){cv=document.createElement('canvas');gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true})||false;if(!gl)return false;
      const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o};prog=gl.createProgram();
      gl.attachShader(prog,sh(gl.VERTEX_SHADER,'attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}'));
      gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,'precision mediump float;uniform sampler2D t;varying vec2 u;void main(){float y=clamp(u.y*.5,.0,.499);float a=smoothstep(.04,.96,texture2D(t,vec2(u.x,y+.5)).g);gl_FragColor=vec4(texture2D(t,vec2(u.x,y)).rgb*a,a);}'));
      gl.linkProgram(prog);gl.useProgram(prog);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
      const l=gl.getAttribLocation(prog,'p');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
      tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
      cv.addEventListener('webglcontextlost',()=>{gl=false})}
    if(cv.width!=w||cv.height!=h){cv.width=w;cv.height=h;gl.viewport(0,0,w,h)}return true}
  window.ASFActor=o=>{
    const F=o.frame,V={},still=new Image();still.src=o.still;let cur=null,out=null,seen=-1;
    const buf=document.createElement('canvas');buf.width=F.w;buf.height=F.h;const bc=buf.getContext('2d');
    const A={still,busy:()=>!!cur,
      // clips are fetched whole, so they start at once and also work offline
      load(){for(const k in o.clips){if(V[k])continue;const v=V[k]=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';v.setAttribute('playsinline','');v.setAttribute('muted','');
        fetch(o.clips[k]).then(r=>{if(!r.ok)throw r.status;return r.blob()}).then(b=>{v.src=URL.createObjectURL(b);v.load()}).catch(()=>{});v.onended=()=>{if(cur==v)cur=null}}},
      play(k){const v=V[k];if(!v||v.readyState<2||cur&&!o.cut)return false;if(cur)cur.pause();cur=v;seen=-1;out=null;v.currentTime=0;const p=v.play();p&&p.catch(()=>{if(cur==v)cur=null});return true},
      name(){for(const k in V)if(V[k]==cur)return k;return null},
      time:()=>cur?cur.currentTime:0,
      // (x,y) = the point between the feet, h = standing height
      draw(c,x,y,h){
        if(cur&&cur.readyState>=2&&init(F.w,F.h)){
          if(cur.currentTime!=seen||!out){try{gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cur);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);bc.clearRect(0,0,F.w,F.h);bc.drawImage(cv,0,0);out=buf;seen=cur.currentTime}catch(e){cur=null}}
          if(out){const k=h/F.H;c.drawImage(out,x-F.x*k,y-F.y*k,F.w*k,F.h*k);return}}
        if(still.naturalWidth){const w=h*still.naturalWidth/still.naturalHeight;c.drawImage(still,x-w/2,y-h,w,h)}}};
    return A};
})();
