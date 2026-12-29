// ASF All-Stars slot maths: 5 reels x 4 rows, 1024 ways (left to right, 3+ adjacent reels).
// Free play: every prize is BASE x pay. WILD (reels 2-4) substitutes for everything but the SCATTER.
// 3/4/5 scatters anywhere pay a scatter prize and start 8/12/15 free spins; in free spins the multiplier
// meter starts at x1 and goes up by MSTEP after every winning free spin. Shared with the Back Office.
(function (root) {
  const M = {
    SYMS: ['helmet', 'basketball', 'soccer', 'glove', 'hockey', 'trophy', 'A', 'K', 'Q', 'J', '10', 'wild', 'scatter'],
    NAMES: ['Football helmet', 'Basketball', 'Soccer ball', 'Baseball glove', 'Hockey sticks', 'Gold trophy', 'A', 'K', 'Q', 'J', '10', 'ASF Wild', 'Scatter'],
    SCAT: 12, WILD: 11, REELS: 5, ROWS: 4,
    DEFAULTS: {
      BASE: 100,       // prize base in cents ("one spin")
      SPINS: 20,       // free spins per player per day
      SCALE: 0.72,     // pays multiplier, set by "Calibrate" in the Back Office (0.72 = ~95.5% RTP)
      // pays per way for 3, 4, 5 of a kind, in x BASE (index = symbol)
      PAY: [[.5, 1.5, 6], [.4, 1.2, 4], [.3, 1, 3], [.25, .8, 2.5], [.2, .6, 2], [.8, 2.5, 10], [.1, .3, 1], [.1, .3, 1], [.05, .2, .6], [.05, .2, .6], [.05, .15, .5], [0, 0, 0], [2, 5, 25]],
      WGT: [2, 3, 3, 4, 4, 2, 6, 6, 7, 7, 7, 3, 2],   // reel strip weights (wild only on reels 2-4)
      FS: [8, 12, 15],  // free spins for 3/4/5 trophies
      MSTEP: 1,         // free-spin multiplier step after each win
      RETRIG: 5,        // extra free spins for 3+ trophies inside free spins
      MAXFS: 50,
      CARDS: 5,         // CARD stars that fill the card pack bar (packs hold collectible cards, no cash, so RTP does not change)
      CARDP: 0.09,      // chance per reel and spin that a CARD star rides on one of its symbols
    },
  };
  const mul = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  M.strips = cfg => {
    const out = [];
    for (let r = 0; r < 5; r++) {
      const rnd = mul(7919 * (r + 1)), s = [];
      cfg.WGT.forEach((w, i) => { if (i == M.WILD && (r == 0 || r == 4)) return; for (let k = 0; k < w; k++) s.push(i) });
      for (let i = s.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1));[s[i], s[j]] = [s[j], s[i]] }
      // keep scatters and wilds at least 4 apart, so a reel shows at most one of each
      for (let pass = 0; pass < 50; pass++) { let ok = true;
        for (let i = 0; i < s.length; i++) if (s[i] == M.SCAT || s[i] == M.WILD) for (let d = 1; d < 4; d++) { const j = (i + d) % s.length; if (s[j] == s[i]) { ok = false; const k = Math.floor(rnd() * s.length); if (s[k] != M.SCAT && s[k] != M.WILD) [s[j], s[k]] = [s[k], s[j]] } }
        if (ok) break }
      out.push(s);
    }
    return out;
  };
  M.spin = (strips, rnd = Math.random) => strips.map(s => { const st = Math.floor(rnd() * s.length); return { stop: st, col: [0, 1, 2, 3].map(k => s[(st + k) % s.length]) } });
  // grid[r][row] -> {win (x BASE), lines:[{s,n,ways,pay,cells}], scat, scatCells}
  M.evaluate = (cfg, grid) => {
    const lines = []; let win = 0;
    for (let s = 0; s < M.SYMS.length; s++) { if (s == M.SCAT || s == M.WILD) continue;
      let n = 0, ways = 1; const cells = [];
      for (let r = 0; r < 5; r++) { let c = 0; grid[r].forEach((v, row) => { if (v == s || v == M.WILD) { c++; cells.push([r, row]) } }); if (!c) break; n++; ways *= c }
      if (n >= 3) { const pay = cfg.PAY[s][n - 3] * cfg.SCALE * ways; win += pay; lines.push({ s, n, ways, pay, cells: cells.filter(c => c[0] < n) }) } }
    const scatCells = []; grid.forEach((col, r) => col.forEach((v, row) => { if (v == M.SCAT) scatCells.push([r, row]) }));
    const scat = scatCells.length; if (scat >= 3) { const pay = cfg.PAY[M.SCAT][Math.min(5, scat) - 3] * cfg.SCALE; win += pay; lines.push({ s: M.SCAT, n: scat, ways: 1, pay, cells: scatCells }) }
    return { win, lines, scat, scatCells };
  };
  // CARD stars of one spin: for each reel the row whose symbol carries a star, or -1 (never on a wild or scatter)
  M.stars = (cfg, grid, rnd = Math.random) => grid.map(col => { if (rnd() >= cfg.CARDP) return -1; const r = col.map((v, i) => v == M.SCAT || v == M.WILD ? -1 : i).filter(i => i >= 0); return r.length ? r[Math.floor(rnd() * r.length)] : -1 });
  M.fsFor = (cfg, scat) => scat >= 3 ? cfg.FS[Math.min(5, scat) - 3] : 0;
  // play one base spin + any free spins it triggers; returns totals in x BASE
  M.play = (cfg, strips, rnd = Math.random) => {
    const g = M.spin(strips, rnd).map(c => c.col), e = M.evaluate(cfg, g); let base = e.win, fs = 0, left = M.fsFor(cfg, e.scat), n = 0, mult = 1, played = 0;
    const trig = left > 0;
    while (left > 0 && played < cfg.MAXFS) { left--; played++; const f = M.evaluate(cfg, M.spin(strips, rnd).map(c => c.col));
      if (f.win > 0) { fs += f.win * mult; mult += cfg.MSTEP } if (f.scat >= 3) left += cfg.RETRIG }
    return { base, fs, total: base + fs, trig, played, hit: e.win > 0 };
  };
  M.simulate = (cfg, n, rnd = Math.random) => {
    const st = M.strips(cfg); let tot = 0, base = 0, fs = 0, trig = 0, hit = 0, best = 0, sq = 0, big = 0; const tiers = [0, 0, 0, 0];
    for (let i = 0; i < n; i++) { const p = M.play(cfg, st, rnd); tot += p.total; base += p.base; fs += p.fs; sq += p.total * p.total; if (p.trig) trig++; if (p.total > 0) hit++; if (p.total > best) best = p.total;
      tiers[p.total >= 50 ? 3 : p.total >= 25 ? 2 : p.total >= 10 ? 1 : 0] += p.total >= 10 ? 1 : 0 }
    return { rtp: tot / n, base: base / n, fs: fs / n, trig: trig / n, hit: hit / n, best, sd: Math.sqrt(Math.max(0, sq / n - (tot / n) ** 2)), big: tiers[1] / n, mega: tiers[2] / n, epic: tiers[3] / n };
  };
  M.prize = (cfg, x) => Math.round(cfg.BASE * x);
  M.KEY = 'asf_slot_cfg';
  M.load = () => { const d = JSON.parse(JSON.stringify(M.DEFAULTS));
    try { const o = typeof localStorage != 'undefined' && JSON.parse(localStorage.getItem(M.KEY) || 'null'); if (o && o.PAY && o.PAY.length == d.PAY.length && o.WGT.length == d.WGT.length) return Object.assign(d, o, { custom: true }) } catch (e) {}
    return d };
  if (typeof module != 'undefined') module.exports = M; else root.SLM = M;
})(this);
