// ASF football players for mini games, drawn on canvas with outlines and shading.
// ASFPlayers.side(c, x, y, o)  - side view (faces right, or left with o.dir = -1): run / idle / kick / fall
// ASFPlayers.front(c, x, y, o) - running toward the camera (o.back = true: away from it)
// (x, y) is the point between the feet on the ground. Natural height is about 120 px at o.sc = 1.
(function (root) {
  const INK = '#0a1030';
  const TEAMS = {
    asf: { jer: '#1f5fe0', jer2: '#0c2f86', trim: '#ffd34d', hel: '#f5b821', hel2: '#a86a00', stripe: '#0c2f86', pant: '#f4f6fb', pant2: '#b9c1d6', sock: '#1f5fe0', num: '#ffffff' },
    red: { jer: '#d8263a', jer2: '#7a0d1a', trim: '#ffffff', hel: '#e9edf5', hel2: '#7d879c', stripe: '#d8263a', pant: '#e9edf5', pant2: '#9aa3b8', sock: '#d8263a', num: '#ffffff' },
  };
  const SKIN = '#a8684a';
  function cap(c, x1, y1, x2, y2, r1, r2, fill, lw) {
    const a = Math.atan2(y2 - y1, x2 - x1), n = a + Math.PI / 2;
    c.beginPath();
    c.arc(x1, y1, r1, n, n + Math.PI); c.arc(x2, y2, r2, n + Math.PI, n);
    c.closePath(); c.fillStyle = fill; c.fill(); c.lineWidth = lw; c.strokeStyle = INK; c.stroke();
  }
  const lg = (c, x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, k]) => g.addColorStop(o, k)); return g };
  const dirv = a => [Math.sin(a), Math.cos(a)];
  function shadow(c, w) { c.fillStyle = 'rgba(0,0,0,.32)'; c.beginPath(); c.ellipse(0, 0, w, w * .26, 0, 0, 7); c.fill() }
  function ball(c, x, y, rot, s = 1) {
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
    const g = c.createRadialGradient(-3, -3, 1, 0, 0, 12); g.addColorStop(0, '#d58b52'); g.addColorStop(.6, '#8a4520'); g.addColorStop(1, '#4a1e08');
    c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 12, 7.5, 0, 0, 7); c.fill(); c.lineWidth = 1.8; c.strokeStyle = INK; c.stroke();
    c.strokeStyle = '#fff'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-4.5, -1); c.lineTo(4.5, -1); for (let i = -3; i <= 3; i += 2) { c.moveTo(i, -3); c.lineTo(i, 1) } c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.moveTo(-10, -1); c.lineTo(-8, 1.5); c.moveTo(10, -1); c.lineTo(8, 1.5); c.stroke();
    c.restore();
  }
  function helmetSide(c, x, y, T, lw) {
    c.save(); c.translate(x, y);
    // facemask cage
    c.strokeStyle = '#5d6680'; c.lineWidth = 2.6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(9, -2); c.quadraticCurveTo(19, 0, 18, 10); c.moveTo(9, 5); c.lineTo(18, 5); c.moveTo(7, 10); c.lineTo(17, 11); c.stroke();
    c.strokeStyle = INK; c.lineWidth = 1; c.stroke();
    // shell
    c.beginPath(); c.moveTo(-15, 6); c.bezierCurveTo(-18, -14, -2, -21, 8, -15); c.bezierCurveTo(15, -11, 15, -3, 12, 2); c.lineTo(10, 4); c.bezierCurveTo(6, 4, 3, 8, 3, 13); c.lineTo(-10, 13); c.closePath();
    c.fillStyle = lg(c, 0, -20, 0, 14, [[0, '#ffffff'], [.22, T.hel], [1, T.hel2]]); c.fill(); c.lineWidth = lw; c.strokeStyle = INK; c.stroke();
    c.save(); c.clip(); c.fillStyle = T.stripe; c.fillRect(-4, -24, 5, 40); c.restore();
    c.beginPath(); c.moveTo(-15, 6); c.bezierCurveTo(-18, -14, -2, -21, 8, -15); c.bezierCurveTo(15, -11, 15, -3, 12, 2); c.lineTo(10, 4); c.bezierCurveTo(6, 4, 3, 8, 3, 13); c.lineTo(-10, 13); c.closePath(); c.lineWidth = lw; c.strokeStyle = INK; c.stroke();
    // visor + ear hole + shine
    c.fillStyle = '#1a2236'; c.beginPath(); c.moveTo(6, -5); c.quadraticCurveTo(13, -6, 13, 0); c.lineTo(8, 2); c.closePath(); c.fill();
    c.fillStyle = 'rgba(140,200,255,.55)'; c.fillRect(8, -4.5, 3.5, 1.4);
    c.fillStyle = INK; c.beginPath(); c.arc(-4, 2, 2.2, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2.2; c.beginPath(); c.arc(-3, -3, 11, -2.5, -1.5); c.stroke();
    c.restore();
  }
  // ---------- side view ----------
  function side(c, x, y, o) {
    const T = TEAMS[o.team] || TEAMS.asf, sc = o.sc || 1, d = o.dir || 1, lw = 2.2;
    c.save(); c.translate(x, y); c.scale(sc, sc);
    if (o.alpha != null) c.globalAlpha = o.alpha;
    shadow(c, 24);
    c.scale(d, 1);
    if (o.fall) { c.rotate(-o.fall * 1.35); c.translate(o.fall * 8, 0) }
    let p = o.p || 0, lean = .22, bob = 0, L1 = [0, 0], L2 = [0, 0], A1 = [0, 0], A2 = [0, 0];
    const pose = o.pose || 'run';
    if (pose == 'run') {
      bob = -Math.abs(Math.sin(p)) * 4;
      L1 = [.1 + .8 * Math.sin(p), .2 + 1.2 * Math.max(0, Math.sin(p + 1.7))];
      L2 = [.1 + .8 * Math.sin(p + Math.PI), .2 + 1.2 * Math.max(0, Math.sin(p + Math.PI + 1.7))];
      A1 = [-.9 * Math.sin(p), 1.5]; A2 = [-.9 * Math.sin(p + Math.PI), 1.5];
    } else if (pose == 'kick') {
      // k: 0 set, .55 contact, 1 follow-through. near leg kicks, far leg plants
      const k = o.k || 0, e = k < .55 ? k / .55 : 1, f = k < .55 ? 0 : (k - .55) / .45;
      lean = .1 - .35 * e + .1 * f;
      L2 = [.15 - .05 * e, .1];
      L1 = [-.9 + 2.5 * e + .5 * f, 1.7 - 1.6 * e];
      A1 = [-1.2 * e - .4, .5]; A2 = [1.5 * e + .2, .6];
      bob = -2 * e;
    } else { // idle / ready stance
      bob = Math.sin(p) * 1.2; lean = .12;
      L1 = [.18, .35]; L2 = [-.14, .3]; A1 = [.35, 1.3]; A2 = [-.2, 1.2];
    }
    const hip = [0, -50 + bob], tl = 25, sl = 25;
    const sh = [hip[0] + Math.sin(lean) * 33, hip[1] - Math.cos(lean) * 33];
    const leg = (L, near) => {
      const [a, b] = L, kv = dirv(a), knee = [hip[0] + kv[0] * tl, hip[1] + kv[1] * tl], sv = dirv(a - b), ank = [knee[0] + sv[0] * sl, knee[1] + sv[1] * sl];
      const pant = near ? T.pant : T.pant2, sock = near ? T.sock : T.jer2;
      cap(c, hip[0], hip[1], knee[0], knee[1], 9, 7.5, pant, lw);
      cap(c, knee[0], knee[1], ank[0], ank[1], 7, 5, sock, lw);
      c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(knee[0], knee[1], 3, 0, 7); c.fill();
      // cleat
      const fv = dirv(a - b + Math.PI / 2 - .15); c.save(); c.translate(ank[0], ank[1]); c.rotate(Math.atan2(fv[1], fv[0]));
      c.beginPath(); c.moveTo(-5, -5); c.lineTo(10, -3); c.quadraticCurveTo(15, 0, 11, 4); c.lineTo(-5, 4); c.closePath(); c.fillStyle = near ? '#14161f' : '#0b0c12'; c.fill(); c.lineWidth = lw * .8; c.strokeStyle = INK; c.stroke();
      c.strokeStyle = near ? '#ffffff' : '#9aa3b8'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-1, -1); c.lineTo(7, 1); c.stroke(); c.restore();
      return ank;
    };
    const arm = (A, near) => {
      const [a, b] = A, s0 = [sh[0] + (near ? 2 : -2), sh[1] + 4], ev = dirv(a), el = [s0[0] + ev[0] * 17, s0[1] + ev[1] * 17], fv = dirv(a + b), ha = [el[0] + fv[0] * 15, el[1] + fv[1] * 15];
      cap(c, s0[0], s0[1], el[0], el[1], 6.5, 5.5, near ? T.jer : T.jer2, lw);
      cap(c, el[0], el[1], ha[0], ha[1], 5, 4.2, SKIN, lw);
      c.fillStyle = near ? '#ffffff' : '#c9d1e3'; c.beginPath(); c.arc(ha[0], ha[1], 4.8, 0, 7); c.fill(); c.lineWidth = lw * .8; c.strokeStyle = INK; c.stroke();
      return ha;
    };
    arm(A2, false); leg(L2, false);
    // torso
    c.save(); c.translate(hip[0], hip[1]); c.rotate(lean);
    c.beginPath(); c.moveTo(-11, 4); c.lineTo(-13, -26); c.quadraticCurveTo(-12, -36, 0, -38); c.quadraticCurveTo(14, -36, 14, -24); c.lineTo(11, 4); c.closePath();
    c.fillStyle = lg(c, -13, 0, 14, 0, [[0, T.jer2], [.45, T.jer], [1, T.jer2]]); c.fill(); c.lineWidth = lw; c.strokeStyle = INK; c.stroke();
    c.fillStyle = T.trim; c.fillRect(-11.5, 0, 23, 3.5); c.strokeRect(-11.5, 0, 23, 3.5);
    c.fillStyle = T.num; c.font = '800 13px Oswald, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 2.5; c.strokeStyle = T.jer2;
    if (o.num) { c.strokeText(o.num, 0, -15); c.fillText(o.num, 0, -15) }
    // shoulder pad
    c.beginPath(); c.ellipse(1, -33, 16, 9, -.1, 0, 7); c.fillStyle = lg(c, 0, -42, 0, -24, [[0, '#ffffff'], [.25, T.jer], [1, T.jer2]]); c.fill(); c.lineWidth = lw; c.strokeStyle = INK; c.stroke();
    c.strokeStyle = T.trim; c.lineWidth = 2; c.beginPath(); c.ellipse(1, -33, 12, 6, -.1, 2.6, 3.9); c.stroke();
    c.restore();
    leg(L1, true);
    const hand = arm(A1, true);
    if (o.ball) ball(c, hand[0] + 4, hand[1] - 3, -.6);
    helmetSide(c, sh[0] + 4, sh[1] - 15, T, lw);
    c.restore();
  }
  // ---------- front / back view ----------
  function front(c, x, y, o) {
    const T = TEAMS[o.team] || TEAMS.red, sc = o.sc || 1, lw = 2.2, p = o.p || 0, back = !!o.back;
    c.save(); c.translate(x, y); c.scale(sc, sc); if (o.alpha != null) c.globalAlpha = o.alpha;
    shadow(c, 24);
    if (o.fall) { c.rotate(o.fall * 1.3 * (o.fallDir || 1)) }
    const bob = -Math.abs(Math.sin(p)) * 4, hipY = -50 + bob;
    // legs: lifted leg comes toward camera (shorter, lower foot higher)
    const legs = [[-8, Math.max(0, Math.sin(p))], [8, Math.max(0, -Math.sin(p))]];
    legs.sort((a, b) => back ? b[1] - a[1] : a[1] - b[1]);
    for (const [lx, lift] of legs) {
      const kx = lx * 1.05, ky = hipY + 24 - lift * 6, fy = -lift * 15, near = back ? lift < .3 : lift > .3;
      cap(c, lx, hipY, kx, ky, 9, 8, near ? T.pant : T.pant2, lw);
      cap(c, kx, ky, lx * 1.1, fy - 3, 7.5, 5.5, T.sock, lw);
      c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(kx, ky, 3.2, 0, 7); c.fill();
      c.beginPath(); c.ellipse(lx * 1.1, fy, 7, 4.5 + lift * 1.5, 0, 0, 7); c.fillStyle = '#14161f'; c.fill(); c.lineWidth = lw * .8; c.strokeStyle = INK; c.stroke();
    }
    // arms
    for (const s of [-1, 1]) {
      const sw = Math.sin(p) * s, ex = s * 22, ey = hipY - 22 + sw * 5, hx = s * 21, hy = hipY - 8 + sw * 9;
      cap(c, s * 17, hipY - 32, ex, ey, 6.5, 5.5, T.jer, lw); cap(c, ex, ey, hx, hy, 5, 4.2, SKIN, lw);
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(hx, hy, 4.8, 0, 7); c.fill(); c.lineWidth = lw * .8; c.strokeStyle = INK; c.stroke();
    }
    // torso
    c.beginPath(); c.moveTo(-13, hipY + 4); c.lineTo(-15, hipY - 28); c.lineTo(15, hipY - 28); c.lineTo(13, hipY + 4); c.closePath();
    c.fillStyle = lg(c, -15, 0, 15, 0, [[0, T.jer2], [.5, T.jer], [1, T.jer2]]); c.fill(); c.lineWidth = lw; c.strokeStyle = INK; c.stroke();
    c.fillStyle = T.trim; c.fillRect(-13, hipY, 26, 3.5);
    if (o.num) { c.fillStyle = T.num; c.font = `800 ${back ? 17 : 14}px Oswald, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 2.5; c.strokeStyle = T.jer2; c.strokeText(o.num, 0, hipY - 13); c.fillText(o.num, 0, hipY - 13) }
    // shoulder pads
    c.beginPath(); c.ellipse(0, hipY - 31, 24, 9, 0, 0, 7); c.fillStyle = lg(c, 0, hipY - 41, 0, hipY - 22, [[0, '#ffffff'], [.3, T.jer], [1, T.jer2]]); c.fill(); c.lineWidth = lw; c.strokeStyle = INK; c.stroke();
    // helmet
    const hy = hipY - 50;
    c.beginPath(); c.ellipse(0, hy, 14.5, 16, 0, 0, 7); c.fillStyle = lg(c, 0, hy - 16, 0, hy + 16, [[0, '#ffffff'], [.25, T.hel], [1, T.hel2]]); c.fill(); c.lineWidth = lw; c.strokeStyle = INK; c.stroke();
    c.save(); c.clip(); c.fillStyle = T.stripe; c.fillRect(-2.5, hy - 18, 5, back ? 36 : 12); c.restore();
    c.beginPath(); c.ellipse(0, hy, 14.5, 16, 0, 0, 7); c.lineWidth = lw; c.strokeStyle = INK; c.stroke();
    if (!back) {
      c.fillStyle = '#1a2236'; c.beginPath(); c.moveTo(-10, hy - 2); c.lineTo(10, hy - 2); c.lineTo(8, hy + 4); c.lineTo(-8, hy + 4); c.closePath(); c.fill();
      c.fillStyle = 'rgba(140,200,255,.5)'; c.fillRect(-7, hy - 1, 5, 1.4);
      c.strokeStyle = '#5d6680'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-11, hy + 5); c.lineTo(11, hy + 5); c.moveTo(-9, hy + 10); c.lineTo(9, hy + 10); c.moveTo(0, hy + 4); c.lineTo(0, hy + 13); c.moveTo(-11, hy + 5); c.lineTo(-8, hy + 12); c.moveTo(11, hy + 5); c.lineTo(8, hy + 12); c.stroke();
    }
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2.2; c.beginPath(); c.arc(-3, hy - 2, 11, -2.6, -1.6); c.stroke();
    c.restore();
  }
  root.ASFPlayers = { side, front, ball, TEAMS };
})(this);
