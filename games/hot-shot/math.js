// Hot Shot maths: free play, a run lasts until you have missed LIVES times. Points: make 1, swish (nothing but net) 2,
// and ON FIRE (3 swishes in a row) doubles every point until you miss the swish. The run's Bonus Cash prize is
// the highest TIER your score reached. Difficulty rises with score: the hoop starts to slide and the shot help
// fades. Prizes depend on skill, so the Back Office estimates payout per run for four skill levels with the
// game's own physics.
(function (root) {
  const M = {
    DEFAULTS: {
      RUNS: 10,                       // free runs per player per day
      TIERS: [[25, 10], [50, 25], [70, 50], [95, 100], [125, 200], [160, 500], [210, 1000], [280, 2500]], // [score, cents]
      FIRE: 3,                        // swishes in a row for ON FIRE (x2 points)
      LIVES: 3,                       // balls per run: each miss costs one
    },
    SKILL: [
      { id: 'new', name: 'NEW PLAYER', sp: .10, sx: .17 },
      { id: 'casual', name: 'CASUAL', sp: .07, sx: .12 },
      { id: 'good', name: 'GOOD', sp: .05, sx: .08 },
      { id: 'pro', name: 'PRO', sp: .03, sx: .05 },
    ],
  };
  M.prize = (cfg, score) => { let c = 0; for (const [s, v] of cfg.TIERS) if (score >= s) c = v; return c };
  M.next = (cfg, score) => cfg.TIERS.find(([s]) => score < s) || null;
  // shot help: power error is scaled by `p`, aim is pulled toward the (moving) hoop by `x`
  M.assist = score => { const k = Math.min(1, score / 30); return { p: .18 + .47 * k, x: .5 - .42 * k } };
  // hoop for shot number `shot` at `score`: x in metres; from score 8 it slides
  M.hoop = (score, rnd = Math.random) => {
    const cx = (rnd() * 2 - 1) * (score < 3 ? .35 : .75), k = Math.min(1, Math.max(0, (score - 8) / 25));
    return score < 8 ? { cx, A: 0 } : { cx: cx * (1 - .5 * k), A: .25 + .45 * k, w: .7 + .9 * k, ph: rnd() * 6.28 };
  };
  M.points = (swish, streak, cfg) => (swish ? 2 : 1) * (streak >= cfg.FIRE ? 2 : 1);
  // Monte Carlo with the real physics. Players aim at where the hoop will be (with their own error).
  M.simulate = (cfg, P, skill, n, rnd = Math.random) => {
    const g = () => { let u = 0; for (let i = 0; i < 6; i++) u += rnd(); return (u - 3) / Math.SQRT2 }; // ~N(0,1)
    let pay = 0, paid = 0, scores = 0, best = 0;
    for (let i = 0; i < n; i++) {
      let score = 0, streak = 0, lives = cfg.LIVES || 1;
      for (let shot = 0; shot < 400; shot++) {
        const hp = M.hoop(score, rnd), a = M.assist(score), T0 = rnd() * 6, Tf = P.D / P.VZ;
        const want = P.hoopX(hp, T0 + Tf), p = 1 + g() * skill.sp, xt = want + g() * skill.sx;
        const pe = 1 + (p - 1) * a.p, xa = xt + (want - xt) * a.x;
        const r = P.shoot(pe, xa, hp, 1 / 240, T0);
        if (!r.made) { streak = 0; if (--lives <= 0) break; continue }
        streak = r.swish ? streak + 1 : 0; score += M.points(r.swish, streak, cfg);
      }
      const c = M.prize(cfg, score); pay += c; if (c) paid++; scores += score; if (score > best) best = score;
    }
    return { avg: pay / n, hit: paid / n, score: scores / n, best };
  };
  M.KEY = 'asf_hotshot_cfg';
  M.load = () => {
    const d = JSON.parse(JSON.stringify(M.DEFAULTS));
    try { const o = typeof localStorage != 'undefined' && JSON.parse(localStorage.getItem(M.KEY) || 'null'); if (o && Array.isArray(o.TIERS)) return Object.assign(d, o, { custom: true }) } catch (e) {}
    return d;
  };
  if (typeof module != 'undefined') module.exports = M; else root.HSM = M;
})(this);
