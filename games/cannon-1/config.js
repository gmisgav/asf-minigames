// ASFlingo config: ready-made layouts, the shipped default, and whatever the Back Office designer saved.
// A layout is pure data. Prizes are in stakes (1 = one entry fee). Cups: number, 0 = no win, 'B2' = +2 balls, 'JP' = jackpot.
// Items: {kind, shape, x, y, r, rot, v, color}. v means: ball = how many, cash = stakes paid, mult = times, bump = repel force 0-100.
(function (root) {
  const KEY = 'asf_lingo_cfg', SAVED = 'asf_lingo_layouts';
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
  const BASE = { POT: { BASE: 0.2, ADD: 0.02 }, JP: 25, CARDS: 5, PHYS: { AMP: 290, PERIOD: 3.6, E: 0.45, JIT: 40, KICK: 0.85 }, ROUND: 10, GROUND: 5, GPRICE: 2.5 };
  const mk = (NAME, MULT, GOLD, ITEMS, o) => Object.assign(JSON.parse(JSON.stringify(BASE)), { NAME, MULT, GOLD, ITEMS }, o);
  // domes in the bottom corners guard the outer chutes, which the cannon can otherwise aim at from the ends of the rail
  const GUARD = [I('bump', 58, 446, 32, { shape: 'dome' }), I('bump', 1094, 446, 32, { shape: 'dome' })];
  const PRESETS = {
    classic: mk('Classic', [5, 0.5, 0.2, 0.1, 0.05, 0.05, 0.1, 0.2, 0.5, 5], [18, 2, 0.5, 0.2, 0.1, 0.1, 0.2, 0.5, 2, 18], [
      I('pot', 318, 300, 50), I('mult', 834, 300, 44), I('ball', 576, 386, 34),
      I('card', 432, 200, 27), I('card', 720, 200, 27), I('bump', 436, 428, 32), I('bump', 716, 428, 32), ...GUARD]),
    jackpot: mk('Jackpot targets', ['JP', 'B2', 0.5, 0.2, 0.1, 0.2, 0.5, 'B2', 'JP'], ['JP', 'B2', 3, 1.5, 0.5, 1.5, 3, 'B2', 'JP'], [
      I('target', 320, 300, 34), I('target', 576, 340, 40), I('target', 832, 300, 34), I('card', 432, 200, 27), I('card', 720, 200, 27), ...GUARD], { JP: 15 }),
    bumpers: mk('Bumper party', [3, 0.5, 0.2, 0.1, 0.1, 0.1, 0.1, 0.2, 0.5, 3], [9, 2, 0.8, 0.3, 0.4, 0.4, 0.3, 0.8, 2, 9], [
      I('ball', 236, 320, 34), I('mult', 916, 320, 30), I('cash', 576, 240, 38, { v: 0.2 }), I('bump', 400, 250, 40, { shape: 'tri', color: 'cyan' }), I('bump', 752, 250, 40, { shape: 'tri', color: 'cyan' }),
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
      POT: { BASE: num(o.POT?.BASE, 0, 1000, D.POT.BASE), ADD: num(o.POT?.ADD, 0, 100, D.POT.ADD) }, JP: num(o.JP, 0, 100000, D.JP), CARDS: Math.round(num(o.CARDS, 1, 50, D.CARDS)),
      PHYS: { AMP: num(P.AMP, 0, 518, 290), PERIOD: num(P.PERIOD, .5, 30, 3.6), E: num(P.E, 0, .95, .45), JIT: num(P.JIT, 0, 400, 40), KICK: num(P.KICK, 0, 1.5, .85) },
      ROUND: Math.round(num(o.ROUND, 1, 100, 10)), GROUND: Math.round(num(o.GROUND, 1, 100, 5)), GPRICE: num(o.GPRICE, .1, 1000, 2.5),
    };
  }
  const enc = c => btoa(unescape(encodeURIComponent(JSON.stringify(c)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const dec = s => { try { return clean(JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))))) } catch (e) { return null } };
  const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null') } catch (e) { return null } };
  const L = { KEY, SAVED, KINDS, SHAPES, COLORS, PRESETS, DEFAULT: PRESETS.classic, clean, enc, dec, read };
  // what this page plays: a play link (#l=...) wins, then the layout applied in this browser, then the default
  L.active = () => { const h = typeof location != 'undefined' && /[#&]l=([\w-]+)/.exec(location.hash); let c = h && dec(h[1]); if (c) return { cfg: c, src: 'link' };
    c = clean(read(KEY)); return c ? { cfg: c, src: 'browser' } : { cfg: clean(L.DEFAULT), src: 'default' } };
  if (typeof module != 'undefined') module.exports = L; else root.LINGO = L;
})(this);
