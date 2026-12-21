// Big Kick maths (crash game). The kicked ball's prize multiplier m grows with time; the ball
// explodes at a random crash point C with P(C >= m) = RTP / m, so stopping at any target m
// returns RTP on average. Free play: the prize is BASE x m in cents. Shared with the Back Office.
(function (root) {
  const M = {
    DEFAULTS: {
      RTP: 0.96,      // average prize / BASE, whatever target the player stops at
      BASE: 100,      // prize base in cents
      CAP: 1000,      // max multiplier: the ball always explodes there
      DOUBLE: 2.2,    // seconds for the multiplier to double
      YPD: 30,        // yards flown per doubling
      KICKS: 10,      // free kicks per player per day
    },
  };
  M.crash = cfg => { const u = 1 - Math.random(); const c = Math.floor(cfg.RTP / u * 100) / 100; return c < 1 ? 1 : Math.min(cfg.CAP, c) };
  M.at = (cfg, sec) => Math.min(cfg.CAP, Math.pow(2, sec / cfg.DOUBLE));          // multiplier after sec seconds of flight
  M.timeTo = (cfg, m) => cfg.DOUBLE * Math.log2(m);
  M.yards = (cfg, m) => Math.round(cfg.YPD * Math.log2(Math.max(1, m)));
  M.prize = (cfg, m) => Math.floor(cfg.BASE * m);
  M.survive = (cfg, m) => m <= 1 ? 1 : Math.min(1, cfg.RTP / m);                   // chance the ball is still flying at m
  // Monte Carlo: n kicks stopping at target (number, or function returning a target per kick)
  M.simulate = (cfg, target, n) => {
    let pay = 0, wins = 0, sq = 0, best = 0, inst = 0;
    for (let i = 0; i < n; i++) { const c = M.crash(cfg), tg = typeof target == 'function' ? target() : target; if (c <= 1) inst++;
      const p = c >= tg && tg <= cfg.CAP ? tg : 0; pay += p; sq += p * p; if (p) wins++; if (p > best) best = p }
    const mean = pay / n; return { rtp: mean, hit: wins / n, sd: Math.sqrt(Math.max(0, sq / n - mean * mean)), best, instant: inst / n };
  };
  M.KEY = 'asf_bigkick_cfg';
  M.load = () => { const d = Object.assign({}, M.DEFAULTS);
    try { const o = typeof localStorage != 'undefined' && JSON.parse(localStorage.getItem(M.KEY) || 'null'); if (o && o.RTP) return Object.assign(d, o, { custom: true }) } catch (e) {}
    return d };
  if (typeof module != 'undefined') module.exports = M; else root.BKM = M;
})(this);
