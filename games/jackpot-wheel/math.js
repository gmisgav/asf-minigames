// ASF Jackpot Wheel maths. Free play. One wheel: each segment is a Bonus Cash prize (cents) or a jackpot
// (MINI / MINOR / MAJOR / GRAND). Each segment has its own landing weight, so the odds are set here and not
// by segment size. All prizes in cents. Shared with the Back Office.
(function (root) {
  const M = {
    DEFAULTS: {
      SPINS: 5,                                    // free spins per player per day
      // the wheel, clockwise from the top: v = prize in cents, a jackpot name, or CARD1 / CARD2 / CARD3 = that many card pieces; w = landing weight
      OUTER: [[50, 10], [200, 5], ['CARD1', 10], ['MINI', 2.4], [50, 10], [100, 8], ['CARD2', 8], ['MAJOR', .25], [50, 10], [500, 2], ['CARD3', 6], ['MINOR', 1], [50, 10], [100, 8], [25, 10], ['GRAND', .055]],
      CARDS: 5,                                    // card pieces that fill the card pack bar (collectible cards, no cash)
      JP: [500, 2000, 10000, 100000],              // MINI, MINOR, MAJOR, GRAND in cents
    },
    JPN: ['MINI', 'MINOR', 'MAJOR', 'GRAND'],
  };
  const pick = (list, rnd) => { const tot = list.reduce((a, s) => a + s[1], 0); let u = rnd() * tot; for (let i = 0; i < list.length; i++) { u -= list[i][1]; if (u < 0) return i } return list.length - 1 };
  M.jpOf = v => M.JPN.indexOf(v);
  M.cardsOf = v => { const m = /^CARD([1-3])$/.exec(v); return m ? +m[1] : 0 };
  M.cash = v => typeof v == 'number' ? v : 0;
  M.spin = (cfg, rnd = Math.random) => { const o = pick(cfg.OUTER, rnd), v = cfg.OUTER[o][0], jp = M.jpOf(v); return { o, jp, cards: M.cardsOf(v), prize: jp >= 0 ? cfg.JP[jp] : M.cash(v) } };
  // exact odds and value
  M.stats = cfg => {
    const to = cfg.OUTER.reduce((a, s) => a + s[1], 0);
    const cash = cfg.OUTER.filter(s => M.jpOf(s[0]) < 0).reduce((a, s) => a + M.cash(s[0]) * s[1], 0) / to, pieces = cfg.OUTER.reduce((a, s) => a + M.cardsOf(s[0]) * s[1], 0) / to, pCard = cfg.OUTER.reduce((a, s) => a + (M.cardsOf(s[0]) ? s[1] : 0), 0) / to;
    const pjp = [0, 1, 2, 3].map(j => cfg.OUTER.filter(s => s[0] == M.JPN[j]).reduce((a, s) => a + s[1], 0) / to);
    const pJ = pjp.reduce((a, p) => a + p, 0), jpv = pjp.reduce((a, p, j) => a + p * cfg.JP[j], 0);
    return { ev: cash + jpv, cash, jpv, pJ, pjp, pieces, pCard };
  };
  M.simulate = (cfg, n, rnd = Math.random) => { let tot = 0, sq = 0; const jp = [0, 0, 0, 0];
    for (let k = 0; k < n; k++) { const r = M.spin(cfg, rnd); tot += r.prize; sq += r.prize * r.prize; if (r.jp >= 0) jp[r.jp]++ }
    return { ev: tot / n, sd: Math.sqrt(Math.max(0, sq / n - (tot / n) ** 2)), jp: jp.map(v => v / n) } };
  M.KEY = 'asf_wheel_cfg';
  M.load = () => { const d = JSON.parse(JSON.stringify(M.DEFAULTS));
    try { const o = typeof localStorage != 'undefined' && JSON.parse(localStorage.getItem(M.KEY) || 'null'); if (o && o.OUTER && !o.INNER && !o.CSEG) return Object.assign(d, o, { custom: true }) } catch (e) {}
    return d };
  if (typeof module != 'undefined') module.exports = M; else root.JWM = M;
})(this);
