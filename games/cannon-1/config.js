// Cannon 1 game config. Defaults come from physics.js + ladders.js; the Back Office can save a
// test override in this browser (localStorage 'asf_cannon1_cfg'), which the game then plays with.
(function (root) {
  const B = root.BOARD, KEY = 'asf_cannon1_cfg';
  const PHYS = ['AMP', 'PERIOD', 'E', 'JIT', 'KICK'];
  const snap = () => ({
    MULT: root.MULT.slice(), GOLD: root.GOLD.slice(), POT: Object.assign({}, root.POT),
    ORBS: B.ORBS.map(o => ({ kind: o.kind, x: o.x, y: o.y, r: o.r })),
    PHYS: Object.fromEntries(PHYS.map(k => [k, B[k]])),
    ROUND: 10, GROUND: 5, GPRICE: 2.5,
  });
  const DEFAULTS = snap();
  const apply = cfg => {
    root.MULT.splice(0, root.MULT.length, ...cfg.MULT); root.GOLD.splice(0, root.GOLD.length, ...cfg.GOLD);
    Object.assign(root.POT, cfg.POT); Object.assign(B, cfg.PHYS);
    B.ORBS = cfg.ORBS.map(o => Object.assign({}, o)); B.build();
  };
  let cfg = DEFAULTS, custom = false;
  try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && o.MULT && o.MULT.length == B.SLOTS) { cfg = Object.assign(snap(), o); apply(cfg); custom = true } } catch (e) {}
  root.CANNON_CFG = Object.assign({}, cfg, { custom, DEFAULTS, KEY, apply, snap });
})(this);
