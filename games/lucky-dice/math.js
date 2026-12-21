// ASF Lucky Dice maths. Free play board game: two dice are thrown, the token moves that many tiles around a
// 24-tile board and the tile it lands on pays. Doubles multiply the tile's prize. Passing or landing on GO pays
// the lap bonus. Card packs open 3-5 cards that pay by rarity. Sport tiles also collect a sport; all five sports pay the ALL-STAR SET bonus. ROLL AGAIN gives a
// free roll. All prizes in cents and multiplied by SCALE (set by "Calibrate" in the Back Office).
// Shared with the Back Office.
(function (root) {
  const M = {
    DEFAULTS: {
      ROLLS: 10,        // free rolls per player per day
      SCALE: 1,         // every prize × SCALE (1 ≈ $0.95 average per roll)
      DOUBLES: 2,       // doubles multiply the landed tile's prize
      LAP: 75,          // passing or landing on GO
      // card pack tile: a pack of (tier + 2) cards; each card's rarity pays [name, cents, weight]
      CARDS: [['COMMON', 5, 60], ['RARE', 10, 28], ['EPIC', 40, 10], ['LEGEND', 150, 2]],
      SPORT: 25,        // a sport tile pays this and collects the sport
      SET: 500,         // collect all 5 sports
      // mystery box: [prize, weight]
      BOX: [[10, 40], [25, 30], [50, 18], [100, 8], [250, 4]],
      // the board, clockwise from GO. type: go | cash | pack | sport | again | box | trophy; v = cents, pack tier (1-3) or sport
      TILES: [['go', 0], ['cash', 10], ['sport', 0], ['pack', 1], ['again', 0], ['cash', 25], ['sport', 1], ['cash', 10],
        ['pack', 2], ['cash', 50], ['sport', 2], ['pack', 1], ['trophy', 500], ['cash', 25], ['sport', 3], ['pack', 3],
        ['box', 0], ['cash', 100], ['sport', 4], ['cash', 10], ['pack', 2], ['cash', 25], ['pack', 1], ['cash', 50]],
    },
    TYPES: ['go', 'cash', 'pack', 'sport', 'again', 'box', 'trophy'],
    SPORTS: ['Football', 'Basketball', 'Soccer', 'Baseball', 'Hockey'],
  };
  const pick = (list, rnd) => { const tot = list.reduce((a, s) => a + s[1], 0); let u = rnd() * tot; for (let i = 0; i < list.length; i++) { u -= list[i][1]; if (u < 0) return i } return list.length - 1 };
  M.roll = (rnd = Math.random) => [1 + Math.floor(rnd() * 6), 1 + Math.floor(rnd() * 6)];
  M.sc = (cfg, c) => Math.round(c * cfg.SCALE);
  // move n tiles from pos: where it lands and whether it passed (or landed on) GO
  M.move = (cfg, pos, n) => { const N = cfg.TILES.length; return { to: (pos + n) % N, lap: pos + n >= N } };
  // what the landed tile pays. set = array of 5 collected flags (changed in place)
  M.land = (cfg, i, dbl, set, rnd = Math.random) => {
    const [ty, v] = cfg.TILES[i], r = { type: ty, cents: 0, again: false, sport: -1, isNew: false, setWin: 0, box: -1, cards: null };
    let c = 0;
    if (ty == 'cash' || ty == 'trophy') c = v;
    else if (ty == 'pack') { r.cards = []; for (let k = 0; k < v + 2; k++) { const q = pick(cfg.CARDS.map(x => [x[0], x[2]]), rnd); r.cards.push({ rar: q, sport: Math.floor(rnd() * 5), cents: M.sc(cfg, cfg.CARDS[q][1] * (dbl ? cfg.DOUBLES : 1)) }); c += cfg.CARDS[q][1] } }
    else if (ty == 'sport') { c = cfg.SPORT; r.sport = v; if (!set[v]) { set[v] = true; r.isNew = true; if (set.every(Boolean)) { r.setWin = M.sc(cfg, cfg.SET); set.fill(false) } } }
    else if (ty == 'again') r.again = true;
    else if (ty == 'box') { r.box = pick(cfg.BOX, rnd); c = cfg.BOX[r.box][0] }
    r.cents = M.sc(cfg, c * (dbl ? cfg.DOUBLES : 1));
    return r;
  };
  // n rolls from the daily allowance (ROLL AGAIN adds free ones). Average Bonus Cash per allowance roll.
  M.simulate = (cfg, n, rnd = Math.random) => {
    const N = cfg.TILES.length, hits = new Array(N).fill(0), set = [false, false, false, false, false];
    let pos = 0, tot = 0, sq = 0, budget = n, rolls = 0, wins = 0, laps = 0, sets = 0, lapC = 0, setC = 0;
    while (budget > 0) {
      budget--; rolls++; const [a, b] = M.roll(rnd), m = M.move(cfg, pos, a + b); pos = m.to; hits[pos]++;
      let c = 0; if (m.lap) { c += M.sc(cfg, cfg.LAP); laps++; lapC += M.sc(cfg, cfg.LAP) }
      const r = M.land(cfg, pos, a == b, set, rnd); c += r.cents + r.setWin; if (r.setWin) { sets++; setC += r.setWin }
      if (r.again) budget++;
      tot += c; sq += c * c; if (c > 0) wins++;
    }
    return { ev: tot / n, perRoll: tot / rolls, sd: Math.sqrt(Math.max(0, sq / rolls - (tot / rolls) ** 2)), extra: rolls / n - 1, win: wins / rolls,
      lap: laps / rolls, set: sets / n, lapShare: lapC / tot, setShare: setC / tot, hits: hits.map(h => h / rolls) };
  };
  M.KEY = 'asf_dice_board2_cfg';
  M.load = () => { const d = JSON.parse(JSON.stringify(M.DEFAULTS));
    try { const o = typeof localStorage != 'undefined' && JSON.parse(localStorage.getItem(M.KEY) || 'null'); if (o && o.TILES && o.TILES.length) return Object.assign(d, o, { custom: true }) } catch (e) {}
    return d };
  if (typeof module != 'undefined') module.exports = M; else root.DLM = M;
})(this);
