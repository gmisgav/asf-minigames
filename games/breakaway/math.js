// Breakaway maths: STEPS defenders stand between you and the hoop / goal. At each one you pick a lane
// (LEFT, MIDDLE, RIGHT); the defender covers `cover` of the 3 lanes (EASY 1, MEDIUM 1 or 2, HARD 2).
// You beat him with chance s = average share of open lanes. Cashing out after k defenders pays
// RTP / s^k (capped), so every stopping point returns the same RTP. Shared by the game and its Back Office.
(function (root) {
  const M = {
    DEFAULTS: {
      STEPS: 6, RTP: 0.96, CAP: 2000,
      BASE: 50,    // prize base in cents: beating defender k pays BASE x mult(k) (free play, no bet)
      RUNS: 10,    // free runs per player per day
      // p2 = chance a defender covers TWO lanes instead of one
      DIFF: [
        { id: 'easy', name: 'EASY', p2: 0, col: '#3ee683' },
        { id: 'medium', name: 'MEDIUM', p2: 0.5, col: '#4aa3ff' },
        { id: 'hard', name: 'HARD', p2: 1, col: '#ff5a78' },
      ],
    },
    LANES: ['LEFT', 'MIDDLE', 'RIGHT'],
  };
  M.s = (cfg, d) => { const p2 = cfg.DIFF[d].p2; return (1 - p2) * 2 / 3 + p2 / 3 };
  M.mult = (cfg, d, k) => k <= 0 ? 1 : Math.floor(Math.min(cfg.CAP, cfg.RTP / Math.pow(M.s(cfg, d), k)) * 100) / 100;
  M.prize = (cfg, d, k) => Math.round(cfg.BASE * M.mult(cfg, d, k)); // cents
  M.reach = (cfg, d, k) => Math.pow(M.s(cfg, d), k);
  M.theory = (cfg, d, k) => M.reach(cfg, d, k) * M.mult(cfg, d, k);
  M.ladder = (cfg, d) => Array.from({ length: cfg.STEPS }, (_, i) => M.mult(cfg, d, i + 1));
  // one defender's covered lanes, e.g. [0] or [0,2]
  M.cover = (cfg, d, rnd = Math.random) => {
    const two = rnd() < cfg.DIFF[d].p2, a = Math.floor(rnd() * 3);
    if (!two) return [a];
    let b = Math.floor(rnd() * 2); if (b >= a) b++;
    return [a, b].sort();
  };
  // Each step's open lanes hide their own Bonus Cash amount, added to your pot when you pick that lane.
  // L(k) = expected pot after beating k defenders = BASE x RTP / s^k, so stopping anywhere returns RTP.
  // D(k) = L(k) - L(k-1) is the average amount in an open lane at step k; with two open lanes one is
  // worth D(1+r) and the other D(1-r). Amounts are hidden until the pick, so no lane is "better" in advance.
  M.SPREAD = [0.4, 0.5, 0.6];
  M.L = (cfg, d, k) => k <= 0 ? 0 : Math.min(cfg.CAP, cfg.RTP / Math.pow(M.s(cfg, d), k)) * cfg.BASE;
  M.D = (cfg, d, k) => M.L(cfg, d, k) - M.L(cfg, d, k - 1);
  M.step = (cfg, d, k, rnd = Math.random) => {
    const cov = M.cover(cfg, d, rnd), D = M.D(cfg, d, k), open = [0, 1, 2].filter(l => !cov.includes(l)), vals = [0, 0, 0];
    if (open.length == 1) vals[open[0]] = Math.max(1, Math.round(D));
    else { const r = M.SPREAD[Math.floor(rnd() * M.SPREAD.length)], hi = rnd() < .5;
      vals[open[0]] = Math.max(1, Math.round(D * (hi ? 1 + r : 1 - r))); vals[open[1]] = Math.max(1, Math.round(D * (hi ? 1 - r : 1 + r))); }
    return { cov, vals };
  };
  M.plan = (cfg, d, rnd) => Array.from({ length: cfg.STEPS }, (_, i) => M.step(cfg, d, i + 1, rnd));
  M.maxStep = (cfg, d, k) => Math.round(M.D(cfg, d, k) * (cfg.DIFF[d].p2 < 1 ? 1 + Math.max(...M.SPREAD) : 1));
  M.top = (cfg, d) => Array.from({ length: cfg.STEPS }, (_, i) => M.maxStep(cfg, d, i + 1)).reduce((a, b) => a + b, 0);
  // Monte Carlo: players pick a random lane each time and stop after `target` defenders
  // Monte Carlo with the game's own plan: players pick a random lane and stop after `target` defenders
  M.simulate = (cfg, d, target, n) => {
    let pay = 0, wins = 0, sq = 0, best = 0;
    for (let i = 0; i < n; i++) {
      const tg = typeof target == 'function' ? target() : target; let pot = 0, k = 0;
      for (; k < tg; k++) { const st = M.step(cfg, d, k + 1), l = Math.floor(Math.random() * 3); if (st.cov.includes(l)) break; pot += st.vals[l] }
      const p = k == tg ? pot / cfg.BASE : 0; pay += p; sq += p * p; if (p > 0) wins++; if (p > best) best = p;
    }
    const mean = pay / n; return { rtp: mean, hit: wins / n, sd: Math.sqrt(Math.max(0, sq / n - mean * mean)), best };
  };
  M.KEY = 'asf_breakaway_cfg';
  M.load = () => {
    const d = JSON.parse(JSON.stringify(M.DEFAULTS));
    try { const o = typeof localStorage != 'undefined' && JSON.parse(localStorage.getItem(M.KEY) || 'null'); if (o && o.DIFF && o.DIFF.length == d.DIFF.length) return Object.assign(d, o, { custom: true }) } catch (e) {}
    return d;
  };
  if (typeof module != 'undefined') module.exports = M; else root.BRM = M;
})(this);
