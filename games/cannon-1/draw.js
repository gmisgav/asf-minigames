// ASFlingo drawing, shared by the game and the Back Office designer so the designer shows exactly what players see.
(function (root) {
  const D = {}, A = root.LART, V = '?v=3', img = {};
  const HEX = { cyan: '#5fd6ff', gold: '#ffd34d', green: '#4df08a', purple: '#cf8bff', red: '#ff6a80', white: '#e6efff' };
  D.HEX = HEX; D.img = img;
  D.load = base => Promise.all(['items.webp', 'chute.webp', 'parts.webp', 'basketball.jpg', 'football.jpg', 'soccer.jpg'].map(f => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = base + 'lingo/' + f + V; img[f.split('.')[0] + (f.endsWith('jpg') ? 'BG' : '')] = i }))
    .concat(new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = base + 'logo.png'; img.logo = i }), new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = base + 'coin.webp'; img.coin = i })));
  const ok = i => i && i.complete && i.naturalWidth;
  const F = (px, f = 'Russo One') => `${px}px "${f}"`;
  function txt(c, s, x, y, px, col, o = {}) {
    c.font = o.font === 'o' ? `600 ${px}px Oswald` : F(px); if (o.max) { const w = c.measureText(s).width; if (w > o.max) { px *= o.max / w; c.font = o.font === 'o' ? `600 ${px}px Oswald` : F(px) } }
    c.textAlign = 'left'; c.textBaseline = 'alphabetic'; { const m = c.measureText(s), h = c.measureText('0'); x += (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2; y += (h.actualBoundingBoxAscent - h.actualBoundingBoxDescent) / 2 } c.lineJoin = 'round'; c.lineWidth = Math.max(2, px * .16); c.strokeStyle = 'rgba(2,8,28,.85)'; c.strokeText(s, x, y);
    if (o.glow) { c.shadowColor = o.glow; c.shadowBlur = 10 } c.fillStyle = col; c.fillText(s, x, y); c.shadowBlur = 0;
  }
  D.txt = txt;
  D.surface = (c, B, sport, X = 0) => {
    const g = img[sport + 'BG']; c.fillStyle = '#06143a'; c.fillRect(0, 0, B.W, B.H); if (ok(g)) c.drawImage(g, 0, 0, B.W, B.H);
    const v = c.createRadialGradient(B.W / 2, B.H * .45, B.H * .3, B.W / 2, B.H * .5, B.W * .62); v.addColorStop(0, 'rgba(2,8,30,0)'); v.addColorStop(1, 'rgba(2,8,30,.6)'); c.fillStyle = v; c.fillRect(0, 0, B.W, B.H);
    const s = c.createLinearGradient(0, 0, 0, 90); s.addColorStop(0, 'rgba(0,4,18,.75)'); s.addColorStop(1, 'rgba(0,4,18,0)'); c.fillStyle = s; c.fillRect(0, 0, B.W, 90);
    const f = c.createLinearGradient(0, B.H - 150, 0, B.H); f.addColorStop(0, 'rgba(0,4,18,0)'); f.addColorStop(1, 'rgba(0,4,18,.8)'); c.fillStyle = f; c.fillRect(0, B.H - 150, B.W, 150);
    // painted-on ASF letters, like a court logo
    c.save(); c.globalAlpha = .13; c.fillStyle = '#cfe2ff'; c.font = 'italic 120px "Russo One"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ASF', B.W / 2, B.H * .46); c.restore();
    // wide screens: side stands beyond the walls the balls bounce off
    if (X) for (const d of [-1, 1]) {
      const e = d < 0 ? 0 : B.W, x = d < 0 ? -X : B.W; c.save(); c.beginPath(); c.rect(x, 0, X, B.H); c.clip();
      c.save(); c.translate(e, 0); c.scale(-1, 1); if (ok(g)) c.drawImage(g, -e, 0, B.W, B.H); c.restore();
      const q = c.createLinearGradient(e, 0, e + d * X, 0); q.addColorStop(0, 'rgba(3,10,34,.62)'); q.addColorStop(1, 'rgba(3,10,34,.9)'); c.fillStyle = q; c.fillRect(x, 0, X, B.H);
      if (ok(img.logo)) { const lw = Math.min(X * .74, 170), lh = lw * img.logo.naturalHeight / img.logo.naturalWidth; c.globalAlpha = .85; c.drawImage(img.logo, e + d * X / 2 - lw / 2, B.H / 2 - lh / 2, lw, lh); c.globalAlpha = 1 }
      const m = c.createLinearGradient(e, 0, e + d * 12, 0); m.addColorStop(0, '#f2f6ff'); m.addColorStop(.4, '#8e9cc0'); m.addColorStop(1, '#2a3558'); c.fillStyle = m; c.fillRect(d < 0 ? e - 12 : e, 0, 12, B.H);
      c.fillStyle = '#5fd6ff'; c.shadowColor = '#36c3ff'; c.shadowBlur = 14; c.fillRect(e + d * 6 - 1.5, 26, 3, B.H - 52); c.restore();
    }
  };
  D.rail = (c, B) => {
    const w = B.railHalf(), x = B.W / 2 - w, y = B.CY - 9, h = 18;
    c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 10; c.shadowOffsetY = 4;
    const g = c.createLinearGradient(0, y, 0, y + h); [[0, '#2a3650'], [.18, '#dfe8fa'], [.4, '#7d8cae'], [.62, '#1c2740'], [1, '#8fa0c4']].forEach(([a, k]) => g.addColorStop(a, k)); c.fillStyle = g; c.beginPath(); c.roundRect(x, y, w * 2, h, 7); c.fill(); c.restore();
    c.fillStyle = '#7fe3ff'; c.shadowColor = '#39c6ff'; c.shadowBlur = 10; for (const k of [-.72, 0, .72]) { c.beginPath(); c.roundRect(B.W / 2 + k * w - 14, B.CY - 2, 28, 4, 2); c.fill() } c.shadowBlur = 0;
    for (const s of [-1, 1]) { const ex = B.W / 2 + s * w, o = c.createLinearGradient(0, y - 5, 0, y + h + 5); o.addColorStop(0, '#ffb347'); o.addColorStop(.5, '#f07a0c'); o.addColorStop(1, '#8a3c00'); c.fillStyle = o; c.beginPath(); c.roundRect(ex - 6, y - 4, 12, h + 8, 4); c.fill(); c.strokeStyle = '#ffd9a0'; c.lineWidth = 1; c.stroke() }
  };
  // polished steel peg, pre-rendered
  const PEG = document.createElement('canvas'); PEG.width = PEG.height = 104; {
    const c = PEG.getContext('2d'); c.scale(4, 4); c.fillStyle = 'rgba(0,0,10,.5)'; c.beginPath(); c.ellipse(14, 16, 7.4, 7, 0, 0, 7); c.fill();
    const g = c.createRadialGradient(10.6, 9.8, .4, 13, 13, 7.4); g.addColorStop(0, '#fff'); g.addColorStop(.28, '#e8edf7'); g.addColorStop(.62, '#8b95ab'); g.addColorStop(.88, '#3b4458'); g.addColorStop(1, '#aab4c9'); c.fillStyle = g; c.beginPath(); c.arc(13, 13, 7, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.ellipse(10.9, 10, 2, 1.3, -.5, 0, 7); c.fill();
  }
  D.peg = (c, p) => {
    c.drawImage(PEG, p.x - 13, p.y - 13, 26, 26); if (!(p.f > 0)) return;
    c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, 24); g.addColorStop(0, `rgba(120,235,255,${p.f})`); g.addColorStop(.4, `rgba(40,180,255,${p.f * .55})`); g.addColorStop(1, 'rgba(40,180,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, 24, 0, 7); c.fill(); c.restore();
  };
  // label zone inside each shape: vertical/horizontal shift and usable size, in units of r
  const FIT = { circle: [0, 0, 1], dome: [0, 0, .5], hex: [0, 0, .92], diamond: [0, 0, .74], star: [0, .05, .72], tri: [0, .24, .6], wedge: [-.27, .3, .56], bar: [0, 0, .5] };
  // o: item; q: {t, money(stakes)->text, pot, n (target number), lit, color, plain}
  D.item = (c, o, q = {}) => {
    const f = o.f || 0, col = q.lit ? 'green' : q.rest ? 'white' : o.color, hx = HEX[col], r = o.r * (1 + .1 * f), S = A.items, si = S.names.indexOf(o.shape), ci = S.colors.indexOf(col), t = q.t || 0;
    const rest = q.rest || 0; c.save(); c.translate(o.x, o.y); if (rest) c.globalAlpha = .5;
    c.save(); c.globalCompositeOperation = 'lighter'; const R2 = r * 1.55, h = c.createRadialGradient(0, 0, r * .6, 0, 0, R2); h.addColorStop(0, hx + '66'); h.addColorStop(1, hx + '00'); c.globalAlpha = rest ? .12 : Math.min(1, .5 + .14 * Math.sin(t * 1.8 + o.x) + .8 * f + (q.lit ? .25 : 0)); c.fillStyle = h; c.beginPath(); c.arc(0, 0, R2, 0, 7); c.fill(); c.restore();
    c.save(); c.rotate((o.rot || 0) * Math.PI / 180);
    const k = 2 * r * S.cell / (S.cell - 2 * S.pad); if (ok(img.items)) { c.save(); c.shadowColor = 'rgba(0,0,10,.6)'; c.shadowBlur = 10; c.shadowOffsetY = 5; c.drawImage(img.items, si * S.cell, ci * S.cell, S.cell, S.cell, -k / 2, -k / 2, k, k); c.restore();
      if (f > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = f * .8; c.drawImage(img.items, si * S.cell, ci * S.cell, S.cell, S.cell, -k / 2, -k / 2, k, k); c.restore() } }
    c.restore();
    if (o.kind != 'bump' && !q.plain) {
      let [fx, fy, fs] = FIT[o.shape]; const a = (o.rot || 0) * Math.PI / 180, lx = (fx * Math.cos(a) - fy * Math.sin(a)) * r, ly = (fx * Math.sin(a) + fy * Math.cos(a)) * r, u = r * fs, W = u * 1.36; c.translate(lx, ly);
      const bar = o.shape == 'bar', M = q.money || (v => v + '×');
      if (bar && Math.abs(((o.rot || 0) % 180 + 180) % 180 - 90) > 20) { const A = { ball: '+' + o.v + (o.v == 1 ? ' BALL' : ' BALLS'), cash: M(o.v), mult: '×' + o.v + ' PRIZE', pot: 'POT ' + (q.pot || ''), target: 'TARGET ' + (q.n || ''), card: 'CARD' }[o.kind]; c.rotate(a > Math.PI / 2 || a < -Math.PI / 2 ? a + Math.PI : a); txt(c, A, 0, 1, r * .24, o.kind == 'cash' || o.kind == 'pot' ? HEX.gold : '#fff', { max: r * 1.45 }) }
      else if (o.kind == 'ball') { txt(c, '+' + o.v, 0, -u * .13, u * .58, '#fff', { max: u * 1.08, glow: hx }); txt(c, o.v == 1 ? 'BALL' : 'BALLS', 0, u * .36, u * .25, '#fff', { font: 'o', max: u * 1.1 }) }
      else if (o.kind == 'mult') { txt(c, '×' + o.v, 0, -u * .13, u * .58, '#fff', { max: u * 1.08, glow: hx }); txt(c, 'PRIZE', 0, u * .36, u * .24, '#fff', { font: 'o' }) }
      else if (o.kind == 'cash') { txt(c, M(o.v), 0, -u * .1, u * .42, HEX.gold, { max: u * 1.08, glow: '#f5b821' }); txt(c, 'BONUS', 0, u * .31, u * .22, '#fff', { font: 'o' }) }
      else if (o.kind == 'pot') {
        // three centred rows, all well inside the neon ring
        txt(c, 'COIN POT', 0, -u * .4, u * .2, HEX.gold, { font: 'o', max: u * .85 }); txt(c, q.pot || '', 0, -u * .02, u * .42, '#fff', { max: u * 1.18 });
        if (ok(img.coin)) for (const [x, y, s] of [[-.23, .4, .22], [.23, .4, .22], [0, .4, .28]]) c.drawImage(img.coin, (x - s / 2) * u, (y - s / 2) * u, s * u, s * u)
      } else if (o.kind == 'target') { const n = String(q.n || ''), z = u * .92; c.font = `${z}px "Russo One"`; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; const m = c.measureText(n), x = (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, y = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
        c.lineWidth = z * .14; c.strokeStyle = 'rgba(2,8,28,.9)'; c.strokeText(n, x, y); const g = c.createLinearGradient(0, -z * .36, 0, z * .36); g.addColorStop(0, q.lit ? '#f2fff5' : '#fffbe6'); g.addColorStop(1, q.lit ? '#7dffa0' : '#ffd34d'); c.fillStyle = g; c.fillText(n, x, y) }
      else if (o.kind == 'card') { txt(c, 'CARD', 0, u * .04, u * .5, '#fff', { font: 'o', max: W * 1.1 }) }
      if (rest) { c.translate(-lx, -ly); c.globalAlpha = 1; c.lineCap = 'round'; c.lineWidth = r * .1; c.strokeStyle = 'rgba(2,10,30,.75)'; c.beginPath(); c.arc(0, 0, r * 1.02, 0, 7); c.stroke(); c.strokeStyle = HEX[o.color]; c.shadowColor = HEX[o.color]; c.shadowBlur = 8; c.beginPath(); c.arc(0, 0, r * 1.02, -Math.PI / 2, -Math.PI / 2 + (1 - rest) * Math.PI * 2); c.stroke(); c.shadowBlur = 0; c.translate(lx, ly) }
      if (q.lit) { const s = r * .3; c.translate(r * .66 - lx, r * .66 - ly); c.fillStyle = '#0c7a35'; c.beginPath(); c.arc(0, 0, s, 0, 7); c.fill(); c.lineWidth = s * .2; c.strokeStyle = '#7dffa0'; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = s * .26; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-s * .42, 0); c.lineTo(-s * .1, s * .34); c.lineTo(s * .46, -s * .34); c.stroke() }
    }
    c.restore();
  };
  // prize chute k. part 'back' is drawn before the balls, 'front' after, so balls drop behind the front lip
  D.chuteTop = B => B.SLOT_TOP - 8;
  D.chute = (c, B, k, part, q) => {
    const C = A.chute, SW = B.SW, w = SW - 3, x = k * SW + 1.5, y = D.chuteTop(B), h = B.H - 5 - y, ci = A.items.colors.indexOf(q.color), hx = HEX[q.color], lip = .5, f = q.f || 0; if (!ok(img.chute)) return;
    if (part == 'back') {
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = q.jp ? .75 + .25 * Math.sin((q.t || 0) * 4) : .26 + .7 * f; const b = c.createLinearGradient(0, y + 10, 0, y - 70); b.addColorStop(0, hx + '99'); b.addColorStop(1, hx + '00'); c.fillStyle = b; c.beginPath(); c.moveTo(x + w * .14, y + 12); c.lineTo(x + w * .86, y + 12); c.lineTo(x + w * .98, y - 70); c.lineTo(x + w * .02, y - 70); c.fill(); c.restore();
      c.drawImage(img.chute, 0, ci * C.h, C.w, C.h, x, y, w, h);
    } else {
      c.drawImage(img.chute, 0, ci * C.h + C.h * lip, C.w, C.h * (1 - lip), x, y + h * lip, w, h * (1 - lip));
      if (f > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = f * .75; c.drawImage(img.chute, 0, ci * C.h, C.w, C.h, x, y, w, h); c.restore() }
      const ty = y + h * .795; txt(c, q.label, x + w / 2, ty, q.label.length > 6 ? 17 : 21, q.color == 'white' ? '#c5d2ee' : hx, { max: w * .78 });
      if (q.lock) { const lx = x + w / 2, ly = y + h * .3; c.fillStyle = '#1a1300'; c.strokeStyle = '#ffd34d'; c.lineWidth = 2; c.beginPath(); c.arc(lx, ly, 14, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.arc(lx, ly - 3, 4, Math.PI, 0); c.stroke(); c.fillStyle = '#ffd34d'; c.beginPath(); c.roundRect(lx - 6, ly - 3, 12, 9, 2); c.fill() }
    }
  };
  D.part = (c, n, x, y, w, rot = 0) => { const p = A.parts[n]; if (!ok(img.parts)) return; const s = w / p[1] * 256; c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(img.parts, p[0] * 256, 0, 256, 256, -s / 2, -s / 2, s, s); c.restore() };
  D.cupColor = (m, top) => m === 'B2' ? 'green' : m === 'JP' ? 'gold' : m === 0 ? 'white' : m >= top ? 'gold' : m >= top * 0.08 ? 'purple' : 'cyan';
  D.short = c => c % 100 == 0 ? '$' + (c / 100).toLocaleString('en-US') : '$' + (c / 100).toFixed(2);
  root.LDRAW = D;
})(this);
