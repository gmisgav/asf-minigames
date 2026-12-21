// Cannon 1 board geometry and ball physics. Shared by the game page and tools/sim.js,
// so payout tuning is always simulated against the exact physics players get.
(function (root) {
  const B = {
    W: 1152, H: 640, R: 15, PR: 7, G: 1500, DT: 1 / 120, E: 0.45, JIT: 40,
    ROWS: 9, ROW_Y: 140, ROW_DY: 46, DX: 72,
    SLOTS: 12, SLOT_TOP: 548, FLOOR: 616,
    CY: 46, AMP: 150, PERIOD: 2.9,
    // round bumpers in the middle of the board: pot = collects the coin pot, plus1 = one more ball, x2 = doubles that ball's slot prize
    ORBS: [{ kind: 'plus1', x: 240, y: 300, r: 34 }, { kind: 'x2', x: 912, y: 300, r: 34 }, { kind: 'pot', x: 576, y: 370, r: 46 }],
    KICK: 0.85,
  };
  B.build = () => {
    B.SW = B.W / B.SLOTS; B.pegs = [];
    for (let r = 0; r < B.ROWS; r++) {
      const y = B.ROW_Y + r * B.ROW_DY;
      if (r % 2 == 0) for (let x = B.DX / 2; x < B.W; x += B.DX) B.pegs.push({ x, y, f: 0 });
      else for (let x = 0; x <= B.W; x += B.DX) B.pegs.push({ x, y, f: 0 });
    }
    // clear pegs around each bumper so a ball can reach it
    B.pegs = B.pegs.filter(p => B.ORBS.every(o => Math.hypot(p.x - o.x, p.y - o.y) > o.r + B.R * 2 + B.PR));
    for (const o of B.ORBS) o.f = 0;
  };
  B.build();
  B.cannonX = t => B.W / 2 + Math.sin(t * Math.PI * 2 / B.PERIOD) * B.AMP;
  B.cannonV = t => Math.cos(t * Math.PI * 2 / B.PERIOD) * B.AMP * Math.PI * 2 / B.PERIOD;
  B.spawn = (t, extra) => Object.assign({ x: B.cannonX(t), y: B.CY + 66, vx: B.cannonV(t) * 0.12 + (Math.random() - 0.5) * 20, vy: 420, a: 0 }, extra);
  B.slotOf = b => Math.max(0, Math.min(B.SLOTS - 1, Math.floor(b.x / B.SW)));
  // one fixed step; onPeg(peg, impactSpeed) for effects, onOrb(orb, first) when a bumper is hit; returns true on the step the ball first touches the floor
  B.step = (b, onPeg, onOrb) => {
    const { R, PR, E, W } = B;
    b.vy += B.G * B.DT; b.x += b.vx * B.DT; b.y += b.vy * B.DT; b.a += b.vx * B.DT / R;
    if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx) * E }
    if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx) * E }
    for (const p of B.pegs) {
      const dx = b.x - p.x, dy = b.y - p.y, d2 = dx * dx + dy * dy, m = R + PR;
      if (d2 < m * m) {
        const d = Math.sqrt(d2) || 1, nx = dx / d, ny = dy / d; b.x = p.x + nx * m; b.y = p.y + ny * m;
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) {
          b.vx -= (1 + E) * vn * nx; b.vy -= (1 + E) * vn * ny; b.vx += (Math.random() - 0.5) * B.JIT;
          if (Math.abs(nx) < 0.15) b.vx += (Math.random() < 0.5 ? -1 : 1) * 40;
          if (onPeg) onPeg(p, -vn);
        }
      }
    }
    for (const o of B.ORBS) {
      const dx = b.x - o.x, dy = b.y - o.y, d2 = dx * dx + dy * dy, m = R + o.r;
      if (d2 < m * m) {
        const d = Math.sqrt(d2) || 1, nx = dx / d, ny = dy / d; b.x = o.x + nx * m; b.y = o.y + ny * m;
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) {
          b.vx -= (1 + B.KICK) * vn * nx; b.vy -= (1 + B.KICK) * vn * ny; b.vx += (Math.random() - 0.5) * B.JIT;
          if (Math.abs(nx) < 0.2) b.vx += (Math.random() < 0.5 ? -1 : 1) * 120;
          b.orbs = b.orbs || {}; const first = !b.orbs[o.kind]; b.orbs[o.kind] = 1;
          if (onOrb) onOrb(o, first);
        }
      }
    }
    if (b.y > B.SLOT_TOP - R) for (let k = 1; k < B.SLOTS; k++) {
      const px = k * B.SW, py = Math.max(B.SLOT_TOP, Math.min(B.FLOOR, b.y)), dx = b.x - px, dy = b.y - py, d2 = dx * dx + dy * dy, m = R + 4;
      if (d2 < m * m) { const d = Math.sqrt(d2) || 1, nx = dx / d, ny = dy / d; b.x = px + nx * m; b.y = py + ny * m; const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= (1 + E) * vn * nx; b.vy -= (1 + E) * vn * ny } }
    }
    const sp = Math.hypot(b.vx, b.vy); if (sp > 1300) { b.vx *= 1300 / sp; b.vy *= 1300 / sp }
    if (b.y >= B.FLOOR - R) { b.y = B.FLOOR - R; b.vy = -Math.abs(b.vy) * 0.25; b.vx *= 0.6; if (!b.hit) { b.hit = 1; return true } }
    return false;
  };
  if (typeof module != 'undefined') module.exports = B; else root.BOARD = B;
})(this);
