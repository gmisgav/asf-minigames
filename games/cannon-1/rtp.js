// ASFlingo payout maths, shared by tools/sim.js (Node) and the Back Office (browser).
(function (root) {
  const R = {};
  // one ball fired at time t: landing cup and which items it touched. null = the ball never landed
  R.shot = (B, t) => { const b = B.spawn(t); for (let i = 0; i < 3600; i++) if (B.step(b)) return { k: B.slotOf(b), o: Object.keys(b.got).map(Number), n: b.n }; return null };
  // what a ball earns on ladder L, before the coin pot and jackpot (they depend on the round)
  R.ball = (r, cfg, L) => { let mult = 1, cash = 0, balls = 0, pot = 0, tg = []; const m = L[r.k];
    for (const i of r.o) { const o = cfg.ITEMS[i]; if (o.kind == 'mult') mult *= o.v; else if (o.kind == 'cash') cash += o.v; else if (o.kind == 'ball') balls += o.v; else if (o.kind == 'pot') pot = 1; else if (o.kind == 'target') tg.push(i) }
    if (m === 'B2') balls += 2; return { cash: cash + (typeof m == 'number' ? m * mult : 0), balls, pot, tg, jp: m === 'JP' } };
  // value of one ball in stakes, earned balls counted as free re-shots; jackpot not included.
  // The pot pays POT.BASE when hit and grows POT.ADD per ball, so long run it returns pHit*BASE + ADD per ball.
  R.perBall = (rs, cfg, L) => { let cash = 0, balls = 0, pot = 0; const n = rs.length; for (const r of rs) { const e = R.ball(r, cfg, L); cash += e.cash; balls += e.balls; pot += e.pot }
    const pb = balls / n; return pb >= 1 ? Infinity : ((cash + pot * cfg.POT.BASE) / n + (pot ? cfg.POT.ADD : 0)) / (1 - pb) };
  R.hits = (rs, cfg) => cfg.ITEMS.map((_, i) => rs.filter(r => r.o.includes(i)).length / (rs.length || 1));
  R.slots = (rs, S) => { const h = Array(S).fill(0); rs.forEach(r => h[r.k]++); return h.map(x => x / (rs.length || 1)) };
  // whole rounds drawn from the random-timing sample. Normal: ROUND paid balls, the last one gold; earned balls are free.
  // Golden: GROUND gold balls at GPRICE x stake. Targets stay lit for the round; all lit + the jackpot cup pays JP.
  R.rounds = (rs, cfg, n) => {
    const { MULT, GOLD, POT, ROUND, GROUND, GPRICE, JP } = cfg, need = cfg.ITEMS.filter(o => o.kind == 'target').length; let pot = POT.BASE;
    const play = golden => { let left = golden ? GROUND : ROUND, pay = 0, balls = 0, jps = 0, lit = new Set();
      while (left > 0 && balls < 500) { const gold = golden || left == 1; left--; balls++; pot += POT.ADD; const e = R.ball(rs[(Math.random() * rs.length) | 0], cfg, gold ? GOLD : MULT);
        pay += e.cash; left += e.balls; if (e.pot) { pay += pot; pot = POT.BASE } e.tg.forEach(i => lit.add(i));
        if (e.jp && need && lit.size == need) { pay += JP; jps++; lit.clear() } }
      return { ret: pay / (golden ? GROUND * GPRICE : ROUND), balls, jps, capped: balls >= 500 } };
    const stats = golden => { const xs = [], bs = []; let j = 0, cap = 0; for (let i = 0; i < n; i++) { const p = play(golden); xs.push(p.ret); bs.push(p.balls); j += p.jps; cap += p.capped }
      xs.sort((a, b) => a - b); const q = f => xs[Math.min(xs.length - 1, Math.floor(f * xs.length))];
      const mean = xs.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
      return { rtp: mean, sd, p10: q(.1), p50: q(.5), p90: q(.9), p99: q(.99), max: xs[n - 1], profit: xs.filter(x => x >= 1).length / n, balls: bs.reduce((a, b) => a + b, 0) / n, jp: j / n, capped: cap / n } };
    return { normal: stats(false), golden: stats(true) };
  };
  if (typeof module != 'undefined') module.exports = R; else root.RTP = R;
})(this);
