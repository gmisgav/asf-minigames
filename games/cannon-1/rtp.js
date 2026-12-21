// Cannon 1 RTP maths, shared by tools/sim.js (Node) and the Back Office page (browser).
(function (root) {
  const R = {};
  // one ball fired at time t: landing slot and which bumpers it touched
  R.shot = (B, t) => { const b = B.spawn(t); for (let i = 0; i < 2400; i++) if (B.step(b)) return { k: B.slotOf(b), o: b.orbs || {} }; return null };
  // value of one ball in stakes, earned balls counted as free re-shots: v = cash + pot + extraBalls * v.
  // The pot pays POT.BASE when hit and grows POT.ADD per ball, so long run it returns pHit*BASE + ADD per ball.
  R.perBall = (rs, L, POT) => { let cash = 0, balls = 0, pot = 0; const n = rs.length;
    for (const r of rs) { const m = L[r.k]; if (m === 'B2') balls += 2; else cash += m * (r.o.x2 ? 2 : 1); if (r.o.plus1) balls++; if (r.o.pot) pot++ }
    const pb = balls / n; return pb >= 1 ? Infinity : ((cash + pot * POT.BASE) / n + POT.ADD) / (1 - pb) };
  R.hits = rs => { const n = rs.length || 1, c = k => rs.filter(r => r.o[k]).length / n; return { pot: c('pot'), plus1: c('plus1'), x2: c('x2') } };
  R.slots = (rs, S) => { const h = Array(S).fill(0); rs.forEach(r => h[r.k]++); return h.map(x => x / (rs.length || 1)) };
  // Monte Carlo of whole rounds, drawing balls from the random-timing sample rs.
  // Normal round: ROUND paid balls, the last one gold; earned balls are free. Golden round: GROUND gold balls at GPRICE x stake.
  R.rounds = (rs, cfg, n) => {
    const { MULT, GOLD, POT, ROUND, GROUND, GPRICE } = cfg; let pot = POT.BASE;
    const ball = (L, stake) => { const r = rs[(Math.random() * rs.length) | 0]; pot += POT.ADD; let win = 0, extra = 0; const m = L[r.k];
      if (m === 'B2') extra += 2; else win += m * (r.o.x2 ? 2 : 1) * stake; if (r.o.plus1) extra++; if (r.o.pot) { win += pot * stake; pot = POT.BASE } return [win, extra] };
    const play = golden => { let left = golden ? GROUND : ROUND, pay = 0, balls = 0;
      while (left > 0 && balls < 500) { const gold = golden || left == 1; left--; balls++; const [w, e] = ball(gold ? GOLD : MULT, 1); pay += w; left += e }
      return { ret: pay / (golden ? GROUND * GPRICE : ROUND), balls } };
    const stats = golden => { const xs = [], bs = []; for (let i = 0; i < n; i++) { const p = play(golden); xs.push(p.ret); bs.push(p.balls) }
      xs.sort((a, b) => a - b); const q = f => xs[Math.min(xs.length - 1, Math.floor(f * xs.length))];
      const mean = xs.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
      return { rtp: mean, sd, p10: q(.1), p50: q(.5), p90: q(.9), p99: q(.99), max: xs[n - 1], profit: xs.filter(x => x >= 1).length / n, balls: bs.reduce((a, b) => a + b, 0) / n } };
    return { normal: stats(false), golden: stats(true) };
  };
  if (typeof module != 'undefined') module.exports = R; else root.RTP = R;
})(this);
