// ASFlingo board geometry and ball physics. Shared by the game page, the Back Office designer and tools/sim.js,
// so payout tuning is always simulated against the exact physics players get.
(function (root) {
  const ROUND = { circle: 1, dome: 1 };
  const ART = typeof module != 'undefined' ? require('./art.js') : root.LART;
  // every call gives an independent board, so the Back Office can simulate one screen while another is being edited
  const create = () => {
  const B = {
    W: 1152, H: 598, R: 15, PR: 7, G: 1500, DT: 1 / 120, E: 0.45, JIT: 40, KICK: 0.85,
    ROWS: 8, ROW_Y: 128, ROW_DY: 47, DX: 72,
    SLOTS: 10, SLOT_TOP: 514, FLOOR: 562,
    CY: 34, AMP: 150, PERIOD: 2.9,
    // where the designer lets items sit
    AREA: { x0: 20, x1: 1132, y0: 110, y1: 490 },
    ITEMS: [], pegs: [],
  };
  // collision outline of an item in board pixels (null = plain circle of radius r)
  B.outline = o => { if (ROUND[o.shape]) return null; const a = (o.rot || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    return ART.shapes[o.shape].map(([x, y]) => [o.x + (x * c - y * s) * o.r, o.y + (x * s + y * c) * o.r]) };
  // signed distance from a point to an item, with the outward normal; negative = inside
  B.dist = (o, x, y) => {
    if (!o.pts) { const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy) || 1e-6; return { d: d - o.r, nx: dx / d, ny: dy / d } }
    let best = 1e9, qx = 0, qy = 0, ex = 0, ey = 0, inside = false; const P = o.pts;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [ax, ay] = P[j], [bx, by] = P[i], ux = bx - ax, uy = by - ay, u = Math.max(0, Math.min(1, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy || 1)));
      const px = ax + ux * u, py = ay + uy * u, d = (x - px) ** 2 + (y - py) ** 2; if (d < best) { best = d; qx = px; qy = py; ex = uy; ey = -ux }
      if ((ay > y) != (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
    }
    const d = Math.sqrt(best), g = inside ? -1 : 1;
    if (d < 1e-4) { const l = Math.hypot(ex, ey) || 1, k = ex * (qx - o.x) + ey * (qy - o.y) < 0 ? -1 : 1; return { d: 0, nx: k * ex / l, ny: k * ey / l } }
    return { d: g * d, nx: g * (x - qx) / d, ny: g * (y - qy) / d };
  };
  B.build = () => {
    B.SW = B.W / B.SLOTS; B.pegs = [];
    for (const o of B.ITEMS) { o.pts = B.outline(o); o.f = 0 }
    for (let r = 0; r < B.ROWS; r++) {
      const y = B.ROW_Y + r * B.ROW_DY;
      if (r % 2 == 0) for (let x = B.DX / 2; x < B.W; x += B.DX) B.pegs.push({ x, y, f: 0 });
      else for (let x = 0; x <= B.W; x += B.DX) B.pegs.push({ x, y, f: 0 });
    }
    // clear pegs around each item so a ball can always pass between them
    B.pegs = B.pegs.filter(p => B.ITEMS.every(o => B.dist(o, p.x, p.y).d > B.R * 2 + B.PR));
  };
  B.setup = cfg => { Object.assign(B, cfg.PHYS); B.COOL = cfg.COOL; B.SLOTS = cfg.MULT.length; B.ITEMS = cfg.ITEMS.map(o => Object.assign({}, o)); B.build() };
  // the rail is exactly as long as the cannon's travel: half its length, end caps included
  B.railHalf = () => Math.min(B.W / 2 - 14, B.AMP + 44);
  B.cannonX = t => B.W / 2 + Math.sin(t * Math.PI * 2 / B.PERIOD) * B.AMP;
  B.cannonV = t => Math.cos(t * Math.PI * 2 / B.PERIOD) * B.AMP * Math.PI * 2 / B.PERIOD;
  B.spawn = (t, extra) => Object.assign({ x: B.cannonX(t), y: B.CY + 52, vx: B.cannonV(t) * 0.12 + (Math.random() - 0.5) * 20, vy: 420, a: 0, n: 0, nb: 0, got: {} }, extra);
  // a ball split by an Extra ball item: same stake, multiplier and history, thrown off to the other side
  B.split = b => { const s = b.vx > 0 ? -1 : 1, v = Math.max(120, Math.abs(b.vx)) * (0.8 + Math.random() * 0.4); return Object.assign({}, b, { vx: s * v, vy: b.vy * (0.75 + Math.random() * 0.3) - 40, got: Object.assign({}, b.got), kid: 1 }) };
  B.slotOf = b => Math.max(0, Math.min(B.SLOTS - 1, Math.floor(b.x / B.SW)));
  // one fixed step; onPeg(peg, speed) for effects, onItem(item, index, first) when an item is hit; returns true on the step the ball lands
  B.step = (b, onPeg, onItem) => {
    const { R, PR, E, W } = B;
    b.n++; b.vy += B.G * B.DT; b.x += b.vx * B.DT; b.y += b.vy * B.DT; b.a += b.vx * B.DT / R;
    if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx) * E }
    if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx) * E }
    if (b.y < R) { b.y = R; b.vy = Math.abs(b.vy) * E }
    for (const p of B.pegs) {
      const dy = b.y - p.y; if (dy > 22 || dy < -22) continue; const dx = b.x - p.x, d2 = dx * dx + dy * dy, m = R + PR;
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
    // a ball that bounced around for 9 seconds passes through items, so no layout can trap it
    if (b.n < 1080) for (let i = 0; i < B.ITEMS.length; i++) {
      const o = B.ITEMS[i], ax = b.x - o.x, ay = b.y - o.y, far = o.r * 1.45 + R; if (ax * ax + ay * ay > far * far) continue;
      const q = B.dist(o, b.x, b.y); if (q.d >= R) continue;
      b.x += q.nx * (R - q.d); b.y += q.ny * (R - q.d);
      const vn = b.vx * q.nx + b.vy * q.ny; if (vn >= 0) continue;
      // repel shapes throw the ball away with their own force; prize items just bounce it
      const out = o.kind == 'bump' ? Math.max(-vn * 0.6, o.v * 8 * Math.pow(0.9, b.nb++)) : Math.max(-vn * B.KICK, 110);
      b.vx += (out - vn) * q.nx + (Math.random() - 0.5) * B.JIT; b.vy += (out - vn) * q.ny;
      if (Math.abs(q.nx) < 0.2) b.vx += (Math.random() < 0.5 ? -1 : 1) * 110;
      const first = !b.got[i]; b.got[i] = 1; if (onItem) onItem(o, i, first);
    }
    if (b.y > B.SLOT_TOP - R) for (let k = 1; k < B.SLOTS; k++) {
      const px = k * B.SW, py = Math.max(B.SLOT_TOP, Math.min(B.FLOOR, b.y)), dx = b.x - px, dy = b.y - py, d2 = dx * dx + dy * dy, m = R + 5;
      if (d2 < m * m) { const d = Math.sqrt(d2) || 1, nx = dx / d, ny = dy / d; b.x = px + nx * m; b.y = py + ny * m; const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= (1 + E) * vn * nx; b.vy -= (1 + E) * vn * ny; if (ny < -0.95) b.vx += (Math.random() < 0.5 ? -1 : 1) * 50 } }
    }
    const sp = Math.hypot(b.vx, b.vy); if (sp > 1300) { b.vx *= 1300 / sp; b.vy *= 1300 / sp }
    if (b.y >= B.FLOOR - R) { b.y = B.FLOOR - R; b.vy = -Math.abs(b.vy) * 0.25; b.vx *= 0.6; if (!b.hit) { b.hit = 1; return true } }
    return false;
  };
  B.create = create; return B;
  };
  const B = create();
  if (typeof module != 'undefined') module.exports = B; else root.BOARD = B;
})(this);
