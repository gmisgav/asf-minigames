// ASFActor: a real-looking character with trick clips, drawn on a 2D canvas.
// A clip is an mp4 with the picture in the top half and its transparency (white = solid) in the bottom half; a tiny WebGL
// pass joins them into one see-through frame. Until a clip can play, or if it cannot, the still picture is used.
// const a = ASFActor({still, idle:[w,h,x,y], clips:{name:{src,f:[w,h,x,y]}}, H}); a.play('name'); a.draw(c, x, y, h)
//   [w,h,x,y]: picture size and the feet point inside it; H: standing height in the same pixels, so all of them line up.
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
    const V={},still=new Image();still.src=o.still;let cur=null,F=null,last='',out=null,seen=-1;
    const buf=document.createElement('canvas'),bc=buf.getContext('2d'),names=Object.keys(o.clips);
    const A={still,busy:()=>!!cur,
      // clips are fetched whole, so they start at once and also work offline
      // one after the other, in a random order with the win first, so the game itself loads fast
      async load(){if(A.on)return;A.on=1;const L=names.filter(k=>k!='win').sort(()=>Math.random()-.5);if(names.includes('win'))L.splice(1,0,'win');
        for(const k of L){const v=V[k]=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';v.setAttribute('playsinline','');v.setAttribute('muted','');v.onended=()=>{if(cur==v)cur=null};
          try{const r=await fetch(o.clips[k].src);if(!r.ok)continue;v.src=URL.createObjectURL(await r.blob());v.load()}catch(e){}}},
      play(k){const v=V[k];if(!v||v.readyState<2||cur&&!o.cut)return false;if(cur)cur.pause();cur=v;F=o.clips[k].f;if(buf.width!=F[0]||buf.height!=F[1]){buf.width=F[0];buf.height=F[1]}seen=-1;out=null;v.currentTime=0;const p=v.play();p&&p.catch(()=>{if(cur==v)cur=null});return true},
      // a random clip other than 'win', never the same one twice in a row
      trick(){const L=names.filter(k=>k!='win'&&k!=last&&V[k]?.readyState>=2);const k=L[Math.floor(Math.random()*L.length)];if(!k||!A.play(k))return false;last=k;return true},
      name(){for(const k in V)if(V[k]==cur)return k;return null},
      time:()=>cur?cur.currentTime:0,
      // (x,y) = the point between the feet, h = standing height
      draw(c,x,y,h){
        if(cur&&cur.readyState>=2&&init(F[0],F[1])){
          if(cur.currentTime!=seen||!out){try{gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cur);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);bc.clearRect(0,0,F[0],F[1]);bc.drawImage(cv,0,0);out=buf;seen=cur.currentTime}catch(e){cur=null}}
          const k=h/o.H;if(out){c.drawImage(out,x-F[2]*k,y-F[3]*k,F[0]*k,F[1]*k);return}}
        const I=o.idle,k=h/o.H;if(still.naturalWidth)c.drawImage(still,x-I[2]*k,y-I[3]*k,I[0]*k,I[1]*k)}};
    return A};
})();
