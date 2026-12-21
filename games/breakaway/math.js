// Breakaway maths: STEPS defenders stand between you and the hoop / goal. At each one you pick a lane
// (LEFT, MIDDLE, RIGHT); the defender covers `cover` of the 3 lanes (EASY 1, MEDIUM 1 or 2, HARD 2).
// You beat him with chance s = average share of open lanes. Cashing out after k defenders pays
// RTP / s^k (capped), so every stopping point returns the same RTP. Shared by the game and its Back Office.
(function (root) {
  const M = {
    DEFAULTS: {
      STEPS: 6, RTP: 0.96, CAP: 5000,
      BASE: 100,   // starting pot = BASE x RTP (cents) (free play, no bet)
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
  // Lane amounts are SHOWN before the pick. Each step deals the 3 lanes a risk weight w (a shuffled template);
  // the defender blocks riskier lanes more often: with one cover he blocks lane l with chance w_l, with two
  // covers he leaves lane l open with chance (1-w_l)/2. So lane l survives with q_l = (1-w_l)(1-p2/2) and
  // pays pot x (1/q_l - 1): a bigger amount always means a likelier block, and every lane and every stopping
  // point is worth the same RTP. The pot starts at BASE x RTP and is paid out once you beat a defender.
  M.TEMPL = [[0.2, 0.33, 0.47], [0.15, 0.35, 0.5], [0.25, 0.3, 0.45], [0.1, 0.4, 0.5]];
  M.P0 = cfg => cfg.BASE * cfg.RTP;
  M.q = (cfg, d, w) => (1 - w) * (1 - cfg.DIFF[d].p2 / 2);
  M.step = (cfg, d, rnd = Math.random) => {
    const t = M.TEMPL[Math.floor(rnd() * M.TEMPL.length)].slice();
    for (let i = 2; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [t[i], t[j]] = [t[j], t[i]] }
    const pickBy = pr => { let x = rnd(), l = 0; for (; l < 2; l++) { if ((x -= pr[l]) < 0) break } return l };
    let cov;
    if (rnd() < cfg.DIFF[d].p2) { const open = pickBy(t.map(w => (1 - w) / 2)); cov = [0, 1, 2].filter(l => l != open) }
    else cov = [pickBy(t)];
    return { w: t, cov };
  };
  M.plan = (cfg, d, rnd) => Array.from({ length: cfg.STEPS }, () => M.step(cfg, d, rnd));
  M.after = (cfg, d, st, pot, l) => Math.min(cfg.CAP * cfg.BASE, pot / M.q(cfg, d, st.w[l]));   // pot if lane l gets through
  M.adds = (cfg, d, st, pot) => st.w.map((w, l) => M.after(cfg, d, st, pot, l) - pot);
  M.top = (cfg, d) => Math.min(cfg.CAP * cfg.BASE, M.P0(cfg) / Math.pow(M.q(cfg, d, Math.max(...M.TEMPL.flat())), cfg.STEPS));
  // Monte Carlo with the game's own deal: `pick` = 'random' or 'greedy' (always the biggest amount)
  M.simulate = (cfg, d, target, n, pick = 'random') => {
    let pay = 0, wins = 0, sq = 0, best = 0;
    for (let i = 0; i < n; i++) {
      const tg = typeof target == 'function' ? target() : target; let pot = M.P0(cfg), k = 0;
      for (; k < tg; k++) { const st = M.step(cfg, d), l = pick == 'greedy' ? st.w.indexOf(Math.max(...st.w)) : Math.floor(Math.random() * 3);
        if (st.cov.includes(l)) break; pot = M.after(cfg, d, st, pot, l) }
      const p = k == tg ? Math.round(pot) / cfg.BASE : 0; pay += p; sq += p * p; if (p > 0) wins++; if (p > best) best = p;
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
