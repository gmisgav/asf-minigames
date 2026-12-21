// Hot Shot physics: real 3D ball flight (metres, seconds) against a rim, net and glass backboard.
// x = sideways, h = height, z = depth (0 = your hand, D = rim centre). Shared by the game and node tests.
(function (root) {
  const P = {
    G: 9.8, D: 1.54, HR: 2.30, H0: 1.6, R: 0.23, BR: 0.12, TUBE: 0.018,
    // board size measured from the hoop art (shared/img/hs_hoop.json): metres around the rim centre
    BOARD: { dz: 0.28, w: 1.30, below: 0.14, above: 0.63 },
    E_RIM: 0.5, E_BOARD: 0.62,
    VZ: 1.93,
  };
  // loft that makes power 1 land exactly in the rim
  P.LOFT = (P.HR - P.H0 + P.G * P.D * P.D / (2 * P.VZ * P.VZ)) / P.D;
  P.boardZ = () => P.D + P.BOARD.dz;
  // launch from the hand; pe = effective power (1 = perfect), x target in metres at rim depth
  P.launch = (pe, xt) => { const vz = P.VZ * pe, T = P.D / vz; return { x: 0, h: P.H0, z: 0, vx: xt / T, vh: P.LOFT * vz, vz, t: 0, rim: 0, board: 0, made: false, swish: false, inNet: false, spin: 0 } };
  // hoop position: fixed, or sliding side to side (cx, A amplitude m, w rad/s, ph phase) at clock time T
  P.hoopX = (hp, T) => hp.A ? hp.cx + hp.A * Math.sin(hp.w * T + hp.ph) : hp.cx;
  // advance one sub-step; returns an event string or null
  P.step = (b, hoop, dt) => {
    const ph = b.h; b.vh -= P.G * dt; b.x += b.vx * dt; b.h += b.vh * dt; b.z += b.vz * dt; b.t += dt; b.spin += dt * (b.vz * 6 + 3);
    let ev = null;
    // rim: a torus of radius R around (hoop.x, HR, D)
    const dx = b.x - hoop.x, dz = b.z - P.D, rho = Math.hypot(dx, dz) || 1e-6;
    const px = hoop.x + P.R * dx / rho, pz = P.D + P.R * dz / rho;
    let nx = b.x - px, nh = b.h - P.HR, nz = b.z - pz; const dist = Math.hypot(nx, nh, nz), min = P.BR + P.TUBE;
    if (dist < min && !b.inNet) {
      nx /= dist; nh /= dist; nz /= dist; const push = min - dist; b.x += nx * push; b.h += nh * push; b.z += nz * push;
      const vn = b.vx * nx + b.vh * nh + b.vz * nz;
      if (vn < 0) { const k = (1 + P.E_RIM) * vn; b.vx -= k * nx; b.vh -= k * nh; b.vz -= k * nz; b.vx *= .96; b.vz *= .96; if (vn < -.35) { b.rim++; ev = 'rim' } }
    }
    // glass backboard (front face)
    const bz = P.boardZ();
    if (b.z + P.BR > bz && b.vz > 0 && Math.abs(b.x - hoop.x) < P.BOARD.w / 2 && b.h > P.HR - P.BOARD.below && b.h < P.HR + P.BOARD.above) {
      b.z = bz - P.BR; b.vz = -b.vz * P.E_BOARD; b.vx *= .9; b.board++; ev = 'board';
    }
    // through the hoop: the centre drops through the rim plane inside the ring
    if (!b.made && ph > P.HR && b.h <= P.HR && b.vh < 0 && Math.hypot(b.x - hoop.x, b.z - P.D) < P.R - 0.02) {
      b.made = true; b.swish = !b.rim && !b.board; b.inNet = true; ev = 'score';
    }
    if (b.inNet) {                                              // the net catches and slows the ball, keeps it centred
      if (b.h > P.HR - 0.5) { b.vx = b.vx * .9 + (hoop.x - b.x) * 2 * dt * 10; b.vz = b.vz * .9 + (P.D - b.z) * 2 * dt * 10; b.vh *= .985 }
    }
    return ev;
  };
  // run a whole shot (for tests / the back office): returns {made, swish, rim, board}
  P.shoot = (pe, xt, hoop, dt = 1 / 480, T0 = 0) => {
    const b = P.launch(pe, xt); let n = 0; if (hoop.cx == null) hoop.cx = hoop.x;
    while (n++ < 480 * 4 && b.h > 0.3 && b.z < P.boardZ() + 1) { hoop.x = P.hoopX(hoop, T0 + b.t); P.step(b, hoop, dt); if (b.made && b.h < P.HR - 0.4) break }
    return { made: b.made, swish: b.swish, rim: b.rim, board: b.board };
  };
  if (typeof module != 'undefined') module.exports = P; else root.HSP = P;
})(this);
