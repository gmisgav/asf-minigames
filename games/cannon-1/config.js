// ASFlingo config: ready-made layouts, the shipped default, and whatever the Back Office designer saved.
// A layout is pure data. Prizes are in stakes (1 = one entry fee). Cups: number, 0 = no win, 'B2' = +2 balls, 'JP' = jackpot.
// Items: {kind, shape, x, y, r, rot, v, color}. v means: ball = how many balls split off (then the item rests COOL seconds), cash = stakes paid, mult = times, bump = repel force 0-100.
(function (root) {
  const KEY = 'asf_lingo_sports', OLD = 'asf_lingo_cfg', SAVED = 'asf_lingo_layouts';
  const KINDS = {
    ball: { name: 'Extra balls', color: 'green', v: 1, min: 1, max: 10, step: 1, unit: 'balls', shape: 'circle' },
    cash: { name: 'Bonus Cash', color: 'gold', v: 0.5, min: 0, max: 1000, step: 0.1, unit: '× stake', shape: 'hex' },
    mult: { name: 'Multiplier', color: 'purple', v: 2, min: 1, max: 100, step: 0.5, unit: '× prize', shape: 'circle' },
    pot: { name: 'Coin pot', color: 'gold', shape: 'circle' },
    target: { name: 'Jackpot target', color: 'gold', shape: 'circle' },
    card: { name: 'Card pack piece', color: 'cyan', shape: 'star' },
    bump: { name: 'Repel shape', color: 'red', v: 60, min: 0, max: 100, step: 5, unit: 'force', shape: 'tri' },
  };
  const SHAPES = ['circle', 'tri', 'wedge', 'diamond', 'bar', 'hex', 'star', 'dome'], COLORS = ['cyan', 'gold', 'green', 'purple', 'red', 'white'];
  const I = (kind, x, y, r, o) => Object.assign({ kind, shape: KINDS[kind].shape, x, y, r, rot: 0, v: KINDS[kind].v ?? 0, color: KINDS[kind].color }, o);
  const BASE = { POT: { BASE: 0.2, ADD: 0.02 }, JP: 25, CARDS: 5, COOL: 4, PHYS: { AMP: 290, PERIOD: 3.6, E: 0.45, JIT: 40, KICK: 0.85 }, ROUND: 10, GROUND: 5, GPRICE: 2.5 };
  const mk = (NAME, MULT, GOLD, ITEMS, o) => Object.assign(JSON.parse(JSON.stringify(BASE)), { NAME, MULT, GOLD, ITEMS }, o);
  // domes in the bottom corners guard the outer chutes, which the cannon can otherwise aim at from the ends of the rail
  const GUARD = [I('bump', 58, 446, 32, { shape: 'dome' }), I('bump', 1094, 446, 32, { shape: 'dome' })];
  const PRESETS = {
    classic: mk('Classic', [5, 0.6, 0.3, 0.2, 0.1, 0.1, 0.2, 0.3, 0.6, 5], [18, 3, 1, 0.4, 0.2, 0.2, 0.4, 1, 3, 18], [
      I('pot', 318, 300, 50), I('mult', 834, 300, 44), I('ball', 576, 386, 34),
      I('card', 432, 200, 27), I('card', 720, 200, 27), I('bump', 436, 428, 32), I('bump', 716, 428, 32), ...GUARD]),
    jackpot: mk('Jackpot targets', ['JP', 'B2', 0.6, 0.2, 0.1, 0.2, 0.6, 'B2', 'JP'], ['JP', 'B2', 3, 1.5, 0.5, 1.5, 3, 'B2', 'JP'], [
      I('target', 320, 300, 34), I('target', 576, 340, 40), I('target', 832, 300, 34), I('card', 432, 200, 27), I('card', 720, 200, 27), ...GUARD], { JP: 15 }),
    bumpers: mk('Bumper party', [3, 0.8, 0.3, 0.2, 0.1, 0.1, 0.2, 0.3, 0.8, 3], [10, 2.5, 1.2, 0.5, 0.3, 0.3, 0.5, 1.2, 2.5, 10], [
      I('cash', 236, 320, 36, { v: 0.2 }), I('mult', 916, 320, 30), I('ball', 576, 240, 30), I('bump', 400, 250, 40, { shape: 'tri', color: 'cyan' }), I('bump', 752, 250, 40, { shape: 'tri', color: 'cyan' }),
      I('bump', 576, 400, 70, { shape: 'bar', v: 70 }), I('bump', 330, 410, 30, { shape: 'dome', v: 70 }), I('bump', 822, 410, 30, { shape: 'dome', v: 70 }), I('card', 576, 160, 24), ...GUARD]),
  };
  const num = (v, a, b, d) => { v = typeof v == 'boolean' || v === '' || v == null ? NaN : +v; return isFinite(v) ? Math.max(a, Math.min(b, v)) : d };
  // rebuild a config from untrusted data (saved, pasted or from a play link): only known keys and sane numbers survive
  function clean(o) {
    if (!o || !Array.isArray(o.MULT)) return null; const D = PRESETS.classic, P = o.PHYS || {}, n = Math.max(6, Math.min(14, o.MULT.length));
    const cup = m => m === 'B2' || m === 'JP' ? m : num(m, 0, 10000, 0), L = A => Array.from({ length: n }, (_, i) => cup((A || [])[i]));
    return {
      NAME: String(o.NAME || 'Custom').replace(/[^\p{L}\p{N} .,_\-+!()]/gu, '').slice(0, 40) || 'Custom', MULT: L(o.MULT), GOLD: L(o.GOLD),
      ITEMS: (Array.isArray(o.ITEMS) ? o.ITEMS : []).slice(0, 40).filter(i => i && Object.hasOwn(KINDS, i.kind)).map(i => { const K = KINDS[i.kind]; return {
        kind: i.kind, shape: SHAPES.includes(i.shape) ? i.shape : K.shape, x: num(i.x, 0, 1152, 576), y: num(i.y, 90, 510, 300), r: num(i.r, 14, 140, 40), rot: num(i.rot, -360, 360, 0),
        v: K.v == null ? 0 : num(i.v, K.min, K.max, K.v), color: COLORS.includes(i.color) ? i.color : K.color } }),
      POT: { BASE: num(o.POT?.BASE, 0, 1000, D.POT.BASE), ADD: num(o.POT?.ADD, 0, 100, D.POT.ADD) }, JP: num(o.JP, 0, 100000, D.JP), CARDS: Math.round(num(o.CARDS, 1, 50, D.CARDS)), COOL: num(o.COOL, 0, 60, D.COOL),
      PHYS: { AMP: num(P.AMP, 0, 518, 290), PERIOD: num(P.PERIOD, .5, 30, 3.6), E: num(P.E, 0, .95, .45), JIT: num(P.JIT, 0, 400, 40), KICK: num(P.KICK, 0, 1.5, .85) },
      ROUND: Math.round(num(o.ROUND, 1, 100, 10)), GROUND: Math.round(num(o.GROUND, 1, 100, 5)), GPRICE: num(o.GPRICE, .1, 1000, 2.5),
    };
  }
  const b64 = o => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const un64 = s => { try { return JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))))) } catch (e) { return null } };
  // links carry items as short rows [kind, shape, x, y, r, rot, v, color] so three screens still fit in one message
  const KN = Object.keys(KINDS), row = i => [KN.indexOf(i.kind), SHAPES.indexOf(i.shape), i.x, i.y, i.r, i.rot, i.v, COLORS.indexOf(i.color)].map(v => Math.round(v * 100) / 100);
  const pack = c => Object.assign({}, c, { ITEMS: c.ITEMS.map(row) });
  const unpack = o => clean(o && Array.isArray(o.ITEMS) ? Object.assign({}, o, { ITEMS: o.ITEMS.map(i => Array.isArray(i) ? { kind: KN[i[0]], shape: SHAPES[i[1]], x: i[2], y: i[3], r: i[4], rot: i[5], v: i[6], color: COLORS[i[7]] } : i) }) : o);
  const enc = c => b64(pack(c)), dec = s => unpack(un64(s));
  const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null') } catch (e) { return null } };
  const sig = c => JSON.stringify(Object.assign({}, clean(c), { NAME: '' }));
  const L = { KEY, OLD, SAVED, KINDS, SHAPES, COLORS, PRESETS, DEFAULT: PRESETS.classic, clean, enc, dec, read, sig };

  /* ---------- one screen per sport ---------- */
  L.SPORTS = { basketball: { name: 'Basketball', screen: 'classic' }, football: { name: 'Football', screen: 'jackpot' }, soccer: { name: 'Soccer', screen: 'bumpers' } };
  const own = o => { const r = {}; for (const s in L.SPORTS) { const c = o && typeof o == 'object' && Object.hasOwn(o, s) && clean(o[s]); if (c) r[s] = c } return r };
  L.home = s => clean(PRESETS[L.SPORTS[s].screen]);
  // screens chosen in this browser: { sport: layout }, only for sports that differ from the ready-made choice.
  // Before sports had their own screens there was one applied layout; it lives on as the basketball screen.
  L.chosen = () => { const m = read(KEY); return m ? own(m) : own({ basketball: read(OLD) }) };
  L.choose = (s, c) => { const m = L.chosen(); if (c && sig(c) != sig(L.home(s))) m[s] = clean(c); else delete m[s]; localStorage.setItem(KEY, JSON.stringify(m)) };
  L.encAll = m => { const o = {}; for (const s in own(m)) o[s] = pack(clean(m[s])); return b64(o) };
  // what each sport plays. A link wins: #l= one screen on every sport, #s= a screen per sport. Then this browser's choices, then the ready-made ones.
  L.boards = () => { const h = typeof location != 'undefined' ? location.hash : '', one = /[#&]l=([\w-]+)/.exec(h), all = /[#&]s=([\w-]+)/.exec(h), out = {};
    const c1 = one && dec(one[1]), o = all && un64(all[1]), set = o && typeof o == 'object' ? own(Object.fromEntries(Object.entries(o).map(([s, c]) => [s, unpack(c)]))) : null, mine = c1 || set ? {} : L.chosen();
    for (const s in L.SPORTS) out[s] = c1 ? { cfg: c1, src: 'link' } : set ? { cfg: set[s] || L.home(s), src: 'link' } : mine[s] ? { cfg: mine[s], src: 'browser' } : { cfg: L.home(s), src: 'default' };
    return out };
  if (typeof module != 'undefined') module.exports = L; else root.LINGO = L;
})(this);
