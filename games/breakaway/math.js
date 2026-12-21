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
  M.plan = (cfg, d, rnd) => Array.from({ length: cfg.STEPS }, () => M.cover(cfg, d, rnd));
  // Monte Carlo: players pick a random lane each time and stop after `target` defenders
  M.simulate = (cfg, d, target, n) => {
    let pay = 0, wins = 0, sq = 0, best = 0;
    for (let i = 0; i < n; i++) {
      const tg = typeof target == 'function' ? target() : target; let k = 0;
      while (k < tg && !M.cover(cfg, d).includes(Math.floor(Math.random() * 3))) k++;
      const p = k == tg ? M.mult(cfg, d, k) : 0; pay += p; sq += p * p; if (p > 0) wins++; if (p > best) best = p;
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
