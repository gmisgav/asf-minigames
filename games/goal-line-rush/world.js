// Goal Line Rush: the coin field. Real rigid-body physics (Rapier), no drawing and no page, so the game, the Back Office
// simulator and node tests all run exactly the same thing. Units: a coin is 1 wide. x = across, z = towards the player.
// What crosses the goal line (front edge) is won; what leaves over the open sidelines is lost.
export const GEO = { HW: 6, L: 7.4, OPEN: 3.2, PH: .62, Z0: .9, AMP: 1.7, T: 3.3, FR: .6, CF: .22, R: .5, HH: .075 };
export const KINDS = {
  coin: { r: .5, hh: .075 }, card: { r: .6, hh: .1 }, A: { r: .62, hh: .11 }, S: { r: .62, hh: .11 }, F: { r: .62, hh: .11 },
  blitz: { r: .6, hh: .1 }, wall: { r: .6, hh: .1 }, plus: { r: .6, hh: .1 }, bar: { box: [.62, .17, .32] }, ball: { cap: [.2, .34] },
};
export const DEFAULTS = {
  COINS: 60,          // free coins per player per day
  VAL: 5,             // cents per gold coin over the goal line
  BAR: 100,           // cents per gold bar
  JP: 1000,           // cents for collecting A + S + F
  PLUS: 5,            // extra coins from a +COINS chip
  SHOWER: 14,         // coins that rain down after a touchdown
  CARDS: 5,           // card pieces per pack
  EVERY: 7,           // on average one special piece per this many dropped coins
  MAXITEMS: 11,       // special pieces on the field at once
  MIX: { card: 26, plus: 17, blitz: 14, wall: 14, ball: 11, bar: 7, A: 5, S: 5, F: 1.2 },
};
export const KEY = 'asf_rush_cfg';
export function load() {
  const d = JSON.parse(JSON.stringify(DEFAULTS));
  try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && o.MIX) return Object.assign(d, o, { custom: true }) } catch (e) {}
  return d;
}
export const pickItem = (cfg, rnd = Math.random) => { const L = Object.entries(cfg.MIX), tot = L.reduce((a, e) => a + e[1], 0); let u = rnd() * tot; for (const [k, w] of L) if ((u -= w) < 0) return k; return L[0][0] };

export function createWorld(R, cfg, rnd = Math.random) {
  const G = GEO, w = new R.World({ x: 0, y: -26, z: 0 }); w.timestep = 1 / 60; w.numSolverIterations = 6;
  const fixed = (hx, hy, hz, x, y, z, fr = .4) => w.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(fr).setRestitution(.05));
  fixed(G.HW, 1, (G.L + 6) / 2, 0, -1, (G.L - 6) / 2, G.FR);                       // turf
  fixed(G.HW + 2, 4, .5, 0, G.PH + .05 + 4, -.5, .1);                              // board above the sled
  for (const s of [-1, 1]) fixed(.5, 5, (G.OPEN + 6) / 2, s * (G.HW + .5), 4, (G.OPEN - 6) / 2, .05); // side walls
  const sled = w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, G.PH / 2, G.Z0 - 3));
  w.createCollider(R.ColliderDesc.cuboid(G.HW - .02, G.PH / 2 - .01, 3).setFriction(.42).setRestitution(.02), sled);
  const gates = [-1, 1].map(s => { const b = w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(s * (G.HW + .14), -1.2, (G.OPEN + G.L) / 2)); w.createCollider(R.ColliderDesc.cuboid(.1, .7, (G.L - G.OPEN) / 2).setFriction(.05), b); return b });
  const F = { world: w, items: [], events: [], phase: 0, ext: 0, extGoal: 0, blitzLeft: 0, wallT: 0, gate: 0, z: G.Z0, cycles: 0, id: 0, n: 0 };
  const POS = { x: 0, y: 0, z: 0 };
  F.add = (kind, x, y, z, q) => {
    const K = KINDS[kind];
    const d = R.RigidBodyDesc.dynamic().setTranslation(x, y, z).setLinearDamping(.05).setAngularDamping(.35).setCcdEnabled(false);
    if (q) d.setRotation({ x: q[0], y: q[1], z: q[2], w: q[3] });
    const b = w.createRigidBody(d);
    const c = K.box ? R.ColliderDesc.cuboid(...K.box) : K.cap ? R.ColliderDesc.capsule(K.cap[0], K.cap[1]) : R.ColliderDesc.cylinder(K.hh, K.r);
    w.createCollider(c.setFriction(kind == 'ball' ? .5 : G.CF).setRestitution(kind == 'ball' ? .35 : .08).setDensity(kind == 'ball' ? .5 : kind == 'bar' ? 1.4 : 1), b);
    const it = { kind, b, id: ++F.id }; F.items.push(it); return it;
  };
  const spinQ = () => { const a = rnd() * 6.28, t = (rnd() - .5) * .5, u = (rnd() - .5) * .5; const l = Math.hypot(1, t, u); return [t / l, Math.sin(a / 2) * 0, u / l, 1 / l] };
  // a coin leaves the chute above the sled
  F.drop = (x, kind = 'coin') => { x = Math.max(-G.HW + .7, Math.min(G.HW - .7, x)); return F.add(kind, x + (rnd() - .5) * .12, 3.1, .62 + rnd() * .2, kind == 'ball' ? [0, 0, .7071, .7071] : spinQ()) };
  F.rain = kind => { const q = spinQ(); return F.add(kind, (rnd() - .5) * 9, 4 + rnd() * 3, 3.1 + rnd() * 2.4, q) };
  F.specials = () => F.items.reduce((n, i) => n + (i.kind != 'coin'), 0);
  F.blitz = (n = 3) => { F.blitzLeft += n };
  F.walls = s => { F.wallT = Math.max(F.wallT, 0) + s };
  F.step = () => {
    const dt = 1 / 60, fast = F.ext > .05 ? 1.45 : 1, p0 = F.phase; F.phase += dt / G.T * fast;
    if (Math.floor(F.phase) > Math.floor(p0)) { F.cycles++; if (F.blitzLeft > 0) { F.blitzLeft--; F.ext = 1.25; F.events.push({ type: 'surge' }) } else F.ext = 0 }
    F.z = G.Z0 + (1 - Math.cos(F.phase * Math.PI * 2)) / 2 * (G.AMP + F.ext);
    POS.x = 0; POS.y = G.PH / 2; POS.z = F.z - 3; sled.setNextKinematicTranslation(POS);
    F.wallT = Math.max(0, F.wallT - dt); F.gate += ((F.wallT > 0 ? 1 : 0) - F.gate) * .08;
    gates.forEach((g, i) => { POS.x = (i ? 1 : -1) * (G.HW + .14); POS.y = -1.2 + F.gate * 1.55; POS.z = (G.OPEN + G.L) / 2; g.setNextKinematicTranslation(POS) });
    // a coin left standing on its edge gets a small nudge, so the field stays flat and readable
    if (++F.n % 24 == 0) for (const it of F.items) { if (KINDS[it.kind].r && it.y < 1.6) { const q = it.b.rotation(); if (Math.abs(1 - 2 * (q.x * q.x + q.z * q.z)) < .55) it.b.setAngvel({ x: (rnd() - .5) * 7, y: 0, z: (rnd() - .5) * 7 }, true) } }
    w.step();
    for (let i = F.items.length - 1; i >= 0; i--) {
      const it = F.items[i]; if (it.b.isSleeping()) continue; const p = it.b.translation(); it.y = p.y;
      if (!it.out && p.y < -.32) { it.out = p.z > G.L - .05 ? 'front' : 'side'; F.events.push({ type: 'out', side: it.out, kind: it.kind, x: p.x, y: p.y, z: p.z }) }
      if (p.y < -5 || p.y > 40) { w.removeRigidBody(it.b); F.items.splice(i, 1); it.gone = true }
    }
    const e = F.events; F.events = []; return e;
  };
  const r3 = v => Math.round(v * 1000) / 1000;
  F.save = () => ({ p: r3(F.phase % 1), i: F.items.filter(i => !i.out).map(i => { const p = i.b.translation(), q = i.b.rotation(); return [i.kind, r3(p.x), r3(p.y), r3(p.z), r3(q.x), r3(q.y), r3(q.z), r3(q.w)] }) });
  F.restore = d => { for (const it of F.items) w.removeRigidBody(it.b); F.items = []; F.phase = d.p || 0; F.z = G.Z0 + (1 - Math.cos(F.phase * Math.PI * 2)) / 2 * G.AMP; sled.setTranslation({ x: 0, y: G.PH / 2, z: F.z - 3 }, true); for (const [k, x, y, z, ...q] of d.i) if (KINDS[k]) F.add(k, x, y, z, q) };
  return F;
}

// The rules on top of the field. The game and the simulator share this: feed it what happened, it says what was won.
export function createRules(cfg, F, st, rnd = Math.random) {
  const Q = [];   // timed rain
  const R = {
    dropped() { // called for each coin the player drops; may send a special piece down as well
      if (F.specials() < cfg.MAXITEMS && rnd() < 1 / cfg.EVERY) { let k = pickItem(cfg, rnd); if ('ASF'.includes(k) && F.items.some(i => i.kind == k)) k = 'card'; Q.push([.5, k, 1]) }
    },
    out(e) { // returns {cents, ...} for one piece that left the field
      if (e.side != 'front') return { lost: true };
      const k = e.kind, r = { cents: 0 };
      if (k == 'coin') r.cents = cfg.VAL; else if (k == 'bar') r.cents = cfg.BAR;
      else if (k == 'card') r.card = 1; else if (k == 'plus') { st.coins += cfg.PLUS; r.plus = cfg.PLUS }
      else if (k == 'blitz') { F.blitz(3); r.blitz = 1 } else if (k == 'wall') { F.walls(18); r.wall = 1 }
      else if (k == 'ball') { r.td = 1; for (let i = 0; i < cfg.SHOWER; i++) Q.push([.9 + i * .1, 'coin', 0]) }
      else { r.letter = k; st.set[k] = 1; if (st.set.A && st.set.S && st.set.F) { r.jp = r.cents = cfg.JP; st.set = {} } }
      return r;
    },
    tick(dt) { for (let i = Q.length - 1; i >= 0; i--) if ((Q[i][0] -= dt) <= 0) { const [, k, back] = Q.splice(i, 1)[0]; back ? F.drop((rnd() - .5) * 9, k) : F.rain(k) } },
  };
  return R;
}
