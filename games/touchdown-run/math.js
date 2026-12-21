// Touchdown Run maths: the runner crosses STEPS yard lines; each step survives with probability s
// (set per difficulty). Cashing out after k steps pays RTP / s^k (capped at CAP), so every
// cash-out point returns the same RTP. Shared by the game and its Back Office.
(function (root) {
  const M = {
    DEFAULTS: {
      STEPS: 10, RTP: 0.96, CAP: 10000,
      BASE: 100,   // prize base in cents: a step's prize = BASE x its multiplier (free play, no bet)
      RUNS: 10,    // free runs per player per day
      DIFF: [
        { id: 'easy', name: 'EASY', s: 0.90, col: '#3ee683' },
        { id: 'medium', name: 'MEDIUM', s: 0.80, col: '#4aa3ff' },
        { id: 'hard', name: 'HARD', s: 0.70, col: '#ffb547' },
        { id: 'extreme', name: 'EXTREME', s: 0.55, col: '#ff5a78' },
      ],
    },
  };
  M.mult = (cfg, d, k) => k <= 0 ? 1 : Math.floor(Math.min(cfg.CAP, cfg.RTP / Math.pow(cfg.DIFF[d].s, k)) * 100) / 100;
  M.prize = (cfg, d, k) => Math.round(cfg.BASE * M.mult(cfg, d, k)); // cents
  M.ladder = (cfg, d) => Array.from({ length: cfg.STEPS }, (_, i) => M.mult(cfg, d, i + 1));
  M.reach = (cfg, d, k) => Math.pow(cfg.DIFF[d].s, k);
  M.theory = (cfg, d, k) => M.reach(cfg, d, k) * M.mult(cfg, d, k);
  // Monte Carlo: n runs that cash out at step `target` (or a random target per run when target is a function)
  M.simulate = (cfg, d, target, n) => {
    const s = cfg.DIFF[d].s; let pay = 0, wins = 0, sq = 0, best = 0;
    for (let i = 0; i < n; i++) {
      const tg = typeof target == 'function' ? target() : target; let k = 0;
      while (k < tg && Math.random() < s) k++;
      const p = k == tg ? M.mult(cfg, d, k) : 0; pay += p; sq += p * p; if (p > 0) wins++; if (p > best) best = p;
    }
    const mean = pay / n; return { rtp: mean, hit: wins / n, sd: Math.sqrt(Math.max(0, sq / n - mean * mean)), best };
  };
  // config: shipped defaults, or a test override saved by the Back Office in this browser
  M.KEY = 'asf_tdrun_cfg';
  M.load = () => {
    const d = JSON.parse(JSON.stringify(M.DEFAULTS));
    try { const o = typeof localStorage != 'undefined' && JSON.parse(localStorage.getItem(M.KEY) || 'null'); if (o && o.DIFF && o.DIFF.length == d.DIFF.length) return Object.assign(d, o, { custom: true }) } catch (e) {}
    return d;
  };
  if (typeof module != 'undefined') module.exports = M; else root.TDM = M;
})(this);
