// ASF app frame for mini games, drawn on a full-screen canvas behind the game:
// chrome chamfered frame around the board, a raised tab with the ASF logo + game name,
// red side accents, soft gliding side lights, and a chrome control-bar plate.
(function (root) {
  const chrome = (c, x0, x1) => { const g = c.createLinearGradient(x0, 0, x1, 0); [[0, '#ffffff'], [.18, '#7f8cab'], [.4, '#f4f7ff'], [.62, '#5d6886'], [.82, '#e8eeff'], [1, '#8f9cbc']].forEach(([o, k]) => g.addColorStop(o, k)); return g };
  const framePath = (c, x0, y0, x1, y1, k, cx0, tw, th) => {
    c.moveTo(x0 + k, y0); c.lineTo(cx0 - tw / 2 - th, y0); c.lineTo(cx0 - tw / 2, y0 - th); c.lineTo(cx0 + tw / 2, y0 - th); c.lineTo(cx0 + tw / 2 + th, y0);
    c.lineTo(x1 - k, y0); c.lineTo(x1, y0 + k); c.lineTo(x1, y1 - k); c.lineTo(x1 - k, y1); c.lineTo(x0 + k, y1); c.lineTo(x0, y1 - k); c.lineTo(x0, y0 + k); c.closePath();
  };
  // o: {board: DOMRect, bar: DOMRect, band, tabH, logo: Image, title, t, gold, flash (0..1)}
  function draw(c, o) {
    const r = o.board, Bd = o.band, th = o.tabH; if (!r.width) return;
    const x0 = r.left - Bd, y0 = r.top - Bd, x1 = r.right + Bd, y1 = r.bottom + Bd, k = Bd * 1.1, cx0 = (x0 + x1) / 2;
    const lh = th * 1.5, lw = o.logo && o.logo.naturalWidth ? lh * o.logo.naturalWidth / o.logo.naturalHeight : lh * 2.1, fs = Math.round(th * .62);
    c.font = `italic ${fs}px "Russo One"`; const nw = c.measureText(o.title).width, cw = lw + th * .35 + nw, tw = Math.min((x1 - x0) * .6, cw + th * .9);
    // frame band
    c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 24; c.shadowOffsetY = 6;
    let g = c.createLinearGradient(0, y0 - th, 0, y1); g.addColorStop(0, '#2462d6'); g.addColorStop(.12, '#0d318a'); g.addColorStop(.6, '#0a2670'); g.addColorStop(1, '#1546a8');
    c.fillStyle = g; c.beginPath(); framePath(c, x0, y0, x1, y1, k, cx0, tw, th); c.rect(r.left, r.top, r.width, r.height); c.fill('evenodd'); c.restore();
    c.strokeStyle = 'rgba(140,190,255,.35)'; c.lineWidth = 1.5; c.beginPath(); framePath(c, x0 + 6, y0 + 6, x1 - 6, y1 - 6, k - 2.5, cx0, tw, th); c.stroke();
    c.strokeStyle = chrome(c, x0, x1); c.lineWidth = 4; c.lineJoin = 'round'; c.beginPath(); framePath(c, x0, y0, x1, y1, k, cx0, tw, th); c.stroke();
    c.strokeStyle = '#061744'; c.lineWidth = 1.2; c.beginPath(); framePath(c, x0 + 2.6, y0 + 2.6, x1 - 2.6, y1 - 2.6, k - 1, cx0, tw, th); c.stroke();
    c.strokeStyle = chrome(c, r.left, r.right); c.lineWidth = 3; c.strokeRect(r.left - 1.5, r.top - 1.5, r.width + 3, r.height + 3);
    const aw = Math.max(4, Bd * .22), red = (x, y, h, d) => { const q = c.createLinearGradient(x, 0, x + aw, 0); q.addColorStop(d > 0 ? 0 : 1, '#ff5a6a'); q.addColorStop(d > 0 ? 1 : 0, '#9a0f1e'); c.fillStyle = q; c.fillRect(x, y, aw, h) };
    red(x0 + 3, y0 + (y1 - y0) * .3, (y1 - y0) * .4, 1); red(x1 - 3 - aw, y0 + (y1 - y0) * .3, (y1 - y0) * .4, -1);
    // tab: ASF logo + game name
    const lx = cx0 - cw / 2, ly = y0 - th * .5 - lh * .5 + Bd * .15, ty = ly + lh * .52;
    c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 8; c.shadowOffsetY = 2; if (o.logo && o.logo.naturalWidth) c.drawImage(o.logo, lx, ly, lw, lh); c.restore();
    c.save(); c.font = `italic ${fs}px "Russo One"`; c.textAlign = 'left'; c.textBaseline = 'middle';
    g = c.createLinearGradient(0, ty - fs / 2, 0, ty + fs / 2); g.addColorStop(0, '#fff6c4'); g.addColorStop(.5, '#ffd34d'); g.addColorStop(1, '#d68f0a');
    c.lineWidth = Math.max(3, fs * .14); c.lineJoin = 'round'; c.strokeStyle = '#3a1f00'; c.strokeText(o.title, lx + lw + th * .35, ty);
    c.shadowColor = 'rgba(255,211,77,.5)'; c.shadowBlur = 10; c.fillStyle = g; c.fillText(o.title, lx + lw + th * .35, ty); c.restore();
    // side lights
    const n = Math.max(8, Math.floor((y1 - y0 - 2 * k) / 15)), cool = [156, 196, 255], warm = [255, 211, 77], grn = [125, 255, 160];
    const col = o.flash > 0 ? (o.gold ? warm : grn) : (o.gold ? warm : cool);
    for (const x of [x0 + Bd * .6, x1 - Bd * .6]) for (let i = 0; i < n; i++) {
      const s2 = i / (n - 1), y = y1 - k - s2 * (y1 - y0 - 2 * k);
      let v = Math.pow(.5 + .5 * Math.cos(2 * Math.PI * (s2 * 1.1 - o.t / (o.gold ? 2.2 : 3.6))), 4);
      if (o.flash > 0) v = Math.max(v, o.flash * (.55 + .45 * Math.sin(o.t * 5 - s2 * 8)));
      const a = .15 + .85 * v, rgb = col.join(',');
      g = c.createRadialGradient(x, y, 0, x, y, 9); g.addColorStop(0, `rgba(${rgb},${a * .55})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill();
      c.fillStyle = `rgba(${Math.round(255 * v + col[0] * (1 - v))},${Math.round(255 * v + col[1] * (1 - v))},${Math.round(255 * v + col[2] * (1 - v))},${.35 + .65 * a})`; c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill();
    }
    // control bar plate
    const b = o.bar; if (!b || !b.width) return; const bk = b.height * .42;
    const plate = i => { const X0 = b.left + i, X1 = b.right - i, Y0 = b.top + i, Y1 = b.bottom - i, K = bk - i * .4; c.beginPath(); c.moveTo(X0 + K, Y0); c.lineTo(X1 - K, Y0); c.lineTo(X1, Y0 + K); c.lineTo(X1, Y1 - K); c.lineTo(X1 - K, Y1); c.lineTo(X0 + K, Y1); c.lineTo(X0, Y1 - K); c.lineTo(X0, Y0 + K); c.closePath() };
    c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 18; c.shadowOffsetY = 5;
    g = c.createLinearGradient(0, b.top, 0, b.bottom); g.addColorStop(0, '#2462d6'); g.addColorStop(.45, '#0d318a'); g.addColorStop(1, '#071d57'); c.fillStyle = g; plate(0); c.fill(); c.restore();
    c.strokeStyle = 'rgba(140,190,255,.35)'; c.lineWidth = 1.5; plate(6); c.stroke();
    c.strokeStyle = chrome(c, b.left, b.right); c.lineWidth = 4; plate(0); c.stroke();
    c.strokeStyle = '#061744'; c.lineWidth = 1.2; plate(2.6); c.stroke();
    red(b.left + 5, b.top + b.height * .25, b.height * .5, 1); red(b.right - 5 - aw, b.top + b.height * .25, b.height * .5, -1);
  }
  root.ASFFrame = { draw, chrome };
})(this);
