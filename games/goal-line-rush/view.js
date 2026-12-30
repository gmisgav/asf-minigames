// Goal Line Rush: everything you see on the field (three.js). It only draws; the physics lives in world.js.
import * as T from '../../shared/vendor/three3d.js?v=5';
import { GEO as G, KINDS } from './world.js?v=5';
const IMG = '../../shared/img/', PI = Math.PI, V = (x, y, z) => new T.Vector3(x, y, z);
const loadImg = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = IMG + s });
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c };
const FONT = s => `italic ${s}px "Russo One"`;
function label(c, s, x, y, size, fill, stroke = '#0a1430', lw = .16, max = 0) {
  c.font = FONT(size); if (max) { const w = c.measureText(s).width; if (w > max) c.font = FONT(size * max / w) }
  c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
  const m = c.measureText(s), X = x - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, Y = y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;   // centred on the drawn ink
  if (lw) { c.lineWidth = size * lw; c.strokeStyle = stroke; c.strokeText(s, X, Y) } c.fillStyle = fill; c.fillText(s, X, Y);
}
const vgrad = (c, y0, y1, ...st) => { const g = c.createLinearGradient(0, y0, 0, y1); st.forEach((k, i) => g.addColorStop(i / (st.length - 1), k)); return g };
const GOLDT = (c, y, h) => vgrad(c, y - h / 2, y + h / 2, '#fffbe0', '#ffd34d', '#c27d06');

export async function createView(cv, o = {}) {
  await Promise.race([document.fonts.load(FONT(40), 'ASF$0').catch(() => {}), new Promise(r => setTimeout(r, 6000))]);
  const wait = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms, null))]);
  const [coinI, starI] = await Promise.all(['coin.webp', 'card_star.webp?v=1'].map(s => wait(loadImg(s), 12000)));
  // the big pictures never hold the game up: the field and the stadium are painted again when they arrive
  const later = (s, cn, paint, t) => { cn.paint = im => paint(cn.getContext('2d'), cn.width, cn.height, im); cn.paint(null); loadImg(s).then(im => { if (im) { cn.paint(im); t.needsUpdate = true } }) };
  const R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.02; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  const aniso = Math.min(8, R.capabilities.getMaxAnisotropy());
  const tex = (c, srgb = true) => { const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso; return t };
  const S = new T.Scene(), cam = new T.PerspectiveCamera(27, 2, 1, 80);

  // reflections: a dark arena with strips of stadium light, baked once
  { const e = new T.Scene(), box = (w, h, d, x, y, z, col, k) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); e.add(m) };
    box(40, 40, 40, 0, 0, 0, '#1d3266', .7); box(9, .2, 22, -8, 17, 0, '#ffe9c4', 1.7); box(9, .2, 22, 8, 17, 0, '#ffe9c4', 1.7); box(30, 3, .2, 0, 9, -15, '#ffcf80', 2); for (const x of [-11, -4, 4, 11]) box(4.4, .4, 2.6, x, 13, -6, '#ffffff', 16); box(26, .4, 4, 0, 15, 9, '#fff2d8', 7);
    box(.4, 6, 18, -17, 6, 0, '#58b6ff', 4); box(.4, 6, 18, 17, 6, 0, '#ffb35a', 4); box(30, 4, .4, 0, 3, 18, '#ffe0a8', 1.6); box(40, .4, 40, 0, -8, 0, '#123a1c', .7);
    const p = new T.PMREMGenerator(R); S.environment = p.fromScene(e, .03).texture; S.environmentIntensity = 1.05; p.dispose() }

  // stadium behind the machine, darker towards the field
  const paintBg = (c, w, h, stadI) => { c.clearRect(0, 0, w, h); if (stadI) { c.filter = 'blur(2.5px)'; const k = w / stadI.width * 1.04; c.drawImage(stadI, -w * .02, -26, stadI.width * k, stadI.height * k); c.filter = 'none' } c.fillStyle = '#050d24'; c.fillRect(0, 640, w, h);
    c.fillStyle = vgrad(c, 0, h, '#030b2430', '#030b2466', '#030b24d0', '#030b24'); c.fillRect(0, 0, w, h) }, bg = canvas(1600, 820, () => {}), bgT = tex(bg); later('rush_stadium.webp?v=1', bg, paintBg, bgT);
  S.background = bgT;
  const sun = new T.DirectionalLight('#fff3dc', 2.5); sun.position.set(-4.5, 15, 11); sun.target.position.set(0, 0, 3.4); sun.castShadow = true; sun.shadow.mapSize.set(o.low ? 1024 : 2048, o.low ? 1024 : 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -7, near: 4, far: 32 }); S.add(sun, sun.target); S.add(new T.HemisphereLight('#bcd4ff', '#16361c', .75));

  const std = p => new T.MeshStandardMaterial(p), add = (g, m, x = 0, y = 0, z = 0, sh = 3) => { const q = new T.Mesh(g, m); q.position.set(x, y, z); q.castShadow = !!(sh & 1); q.receiveShadow = !!(sh & 2); S.add(q); return q };
  const steelT = tex(canvas(512, 256, (c, w, h) => { c.fillStyle = vgrad(c, 0, h, '#7d8cb4', '#4a5a86', '#2a3761', '#1a2446'); c.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,20'},.05)`; c.fillRect(Math.random() * w, Math.random() * h, 60, 1) }
    for (const x of [2, 258]) { c.strokeStyle = '#0b1330'; c.lineWidth = 5; c.strokeRect(x, 3, 252, h - 6); c.strokeStyle = 'rgba(200,220,255,.35)'; c.lineWidth = 2; c.strokeRect(x + 6, 9, 240, h - 18); for (const [a, b] of [[22, 26], [230, 26], [22, h - 26], [230, h - 26]]) { c.fillStyle = '#0b1330'; c.beginPath(); c.arc(x + a, b + 1, 8, 0, 7); c.fill(); c.fillStyle = '#a9b8dc'; c.beginPath(); c.arc(x + a, b, 6, 0, 7); c.fill() } } })),
    steel = std({ map: steelT, metalness: .55, roughness: .42 }), dark = std({ color: '#16244f', metalness: .5, roughness: .5 }), gold = std({ color: '#f0a81c', metalness: .85, roughness: .3, emissive: '#c26a00', emissiveIntensity: .22 }), yellow = std({ color: '#ffc21f', metalness: .25, roughness: .35 });
  const neon = (col, k = 2.4) => new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(k), toneMapped: false });
  const glowT = tex(canvas(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.25, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64) }));
  const halo = (w, h, col, a, x, y, z, rx = 0) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: glowT, color: col, transparent: true, opacity: a, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); m.position.set(x, y, z); m.rotation.x = rx; S.add(m); return m };

  /* ---------- the field: turf, yard lines, goal line ---------- */
  const PX = 160, paintTurf = (c, w, h, turfI) => {
    if (turfI) { c.drawImage(turfI, 0, 0, w, h) } else { c.fillStyle = '#2c6b2a'; c.fillRect(0, 0, w, h) }
    c.fillStyle = 'rgba(10,54,20,.34)'; c.fillRect(0, 0, w, h); const z = v => v * PX, white = 'rgba(255,255,255,.88)';
    c.fillStyle = white; for (let k = 0; k < 5; k++) { const zz = 2.35 + k * 1.05; c.fillRect(0, z(zz) - 4, w, 8) }
    for (let k = 0; k < 25; k++) for (const x of [.34, .66]) c.fillRect(w * x - 14, z(2.35 + k * .21) - 2.5, 28, 5);
    [['30', 2.875], ['20', 3.925], ['10', 4.975]].forEach(([s, zz]) => { for (const x of [.17, .83]) { c.save(); c.translate(w * x, z(zz)); c.scale(1.12, .8); label(c, s, 0, 0, 118, 'rgba(255,255,255,.85)', '', 0); c.restore() } });
    const g = z(G.L) - 128; c.fillStyle = '#12408f'; c.fillRect(0, g, w, 128); c.fillStyle = 'rgba(255,255,255,.07)'; for (let x = -200; x < w; x += 70) { c.beginPath(); c.moveTo(x, z(G.L)); c.lineTo(x + 34, z(G.L)); c.lineTo(x + 34 + 60, g); c.lineTo(x + 60, g); c.fill() }
    c.fillStyle = '#fff'; c.fillRect(0, g - 10, w, 20); label(c, 'GOAL  LINE', w / 2, g + 70, 82, '#ffd34d', '#071a4a', .14);
    const v = c.createLinearGradient(0, 0, w, 0); v.addColorStop(0, 'rgba(0,10,0,.45)'); v.addColorStop(.08, 'rgba(0,10,0,0)'); v.addColorStop(.92, 'rgba(0,10,0,0)'); v.addColorStop(1, 'rgba(0,10,0,.45)'); c.fillStyle = v; c.fillRect(0, 0, w, h);
  }, turf = canvas(G.HW * 2 * PX, Math.round(G.L * PX), () => {}), turfT = tex(turf); later('rush_turf.webp?v=1', turf, paintTurf, turfT);
  const floor = add(new T.PlaneGeometry(G.HW * 2, G.L), std({ map: turfT, color: '#d2dccf', roughness: .92, metalness: 0, envMapIntensity: .35 }), 0, .001, G.L / 2, 2); floor.rotation.x = -PI / 2;
  add(new T.BoxGeometry(G.HW * 2, .5, G.L), dark, 0, -.26, G.L / 2, 1);
  add(new T.BoxGeometry(G.HW * 2 + .04, .1, .08), gold, 0, -.03, G.L + .03); const lip = add(new T.BoxGeometry(G.HW * 2, .035, .03), neon('#ffc83d', 1.8), 0, -.12, G.L + .05, 0);

  /* ---------- end zone tray in front: what lands here is won ---------- */
  const tray = canvas(1600, 420, (c, w, h) => { c.fillStyle = vgrad(c, 0, h, '#0d3a94', '#0a2c78', '#071e58'); c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.05)'; for (let x = -400; x < w; x += 110) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + 55, h); c.lineTo(x + 255, 0); c.lineTo(x + 200, 0); c.fill() }
    c.save(); c.translate(w / 2, h * .21); c.scale(1.7, 1); label(c, 'WIN ZONE', 0, 0, 92, GOLDT(c, 0, 80), '#04102e', .14); c.restore(); c.strokeStyle = '#ffffffcc'; c.lineWidth = 12; c.strokeRect(6, 6, w - 12, h - 12) });
  const trayM = add(new T.PlaneGeometry(G.HW * 2 + .5, 2.5), std({ map: tex(tray), roughness: .6, metalness: .1, envMapIntensity: .15, color: '#86b4e0' }), 0, -1.12, G.L + 1.2, 2); trayM.rotation.x = -PI / 2 + .12;
  const winGlow = halo(13, 3.4, '#ffc83d', 0, 0, -.8, G.L + 1.2, -PI / 2 + .3);
  for (const s of [-1, 1]) { add(new T.BoxGeometry(.3, .8, 2.7), steel, s * (G.HW + .4), -1, G.L + 1.25); add(new T.BoxGeometry(.1, .05, 2.6), neon('#3aa8ff'), s * (G.HW + .4), -.58, G.L + 1.25, 0) }
  add(new T.BoxGeometry(G.HW * 2 + 1.1, .55, .26), steel, 0, -1.2, G.L + 2.6); add(new T.BoxGeometry(G.HW * 2 + .9, .05, .06), neon('#3aa8ff'), 0, -.92, G.L + 2.66, 0);

  /* ---------- sides: steel walls, open sidelines, rising glass walls ---------- */
  const walls = [];
  for (const s of [-1, 1]) {
    const L = G.OPEN + .4; add(new T.BoxGeometry(.42, 1.35, L), steel, s * (G.HW + .23), .42, L / 2 - .4); add(new T.BoxGeometry(.46, .1, L + .02), gold, s * (G.HW + .23), 1.12, L / 2 - .4); add(new T.BoxGeometry(.05, .06, L - .3), neon('#3aa8ff'), s * (G.HW + .02), .92, L / 2 - .4, 0);
    halo(2.2, L * 1.2, '#2f8bff', .3, s * (G.HW + .1), .95, L / 2 - .4, -PI / 2);
    const len = G.L - G.OPEN, zc = (G.L + G.OPEN) / 2;   // the open sideline: a dark drop with a red warning light
    add(new T.BoxGeometry(.9, .06, len + .1), std({ color: '#060a18', roughness: .9 }), s * (G.HW + .5), -.95, zc, 2); add(new T.BoxGeometry(.34, .95, len + .1), steel, s * (G.HW + 1.1), -.5, zc); add(new T.BoxGeometry(.07, .05, len), neon('#ff2434', 1.5), s * (G.HW + .98), 0, zc, 0);
    halo(1.9, len * 1.3, '#ff2a3a', .34, s * (G.HW + .6), -.3, zc, -PI / 2); add(new T.BoxGeometry(.05, .07, len), std({ color: '#fff', roughness: .6 }), s * (G.HW - .02), -.025, zc, 0);
    const w = new T.Group(), gl = new T.Mesh(new T.BoxGeometry(.12, 1.1, len), new T.MeshStandardMaterial({ color: '#4fd4ff', emissive: '#1a8cff', emissiveIntensity: .8, transparent: true, opacity: .34, roughness: .08, metalness: .2, depthWrite: false })), tp = new T.Mesh(new T.BoxGeometry(.18, .07, len + .04), neon('#7be4ff', 2)); tp.position.y = .56; w.add(gl, tp); w.position.set(s * (G.HW + .14), -1.4, zc); S.add(w); walls.push(w);
    // end zone pylons
    const py = add(new T.BoxGeometry(.2, .78, .2), std({ color: '#ff6a14', roughness: .5, emissive: '#ff5a00', emissiveIntensity: .35 }), s * (G.HW + .14), .36, G.L - .12); py.rotation.y = .3; add(new T.BoxGeometry(.21, .12, .21), std({ color: '#fff', roughness: .5 }), s * (G.HW + .14), .52, G.L - .12, 0).rotation.y = .3;
  }

  /* ---------- the blocking sled that pushes ---------- */
  const sled = new T.Group(); S.add(sled);
  const pad = canvas(1600, 100, (c, w, h) => { c.fillStyle = vgrad(c, 0, h, '#2f6fe0', '#1a4cb4', '#0a2768'); c.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { const x = i * w / 9; c.fillStyle = 'rgba(0,8,40,.55)'; c.fillRect(x - 3, 0, 6, h); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(x + 3, 0, 3, h) } for (let i = 0; i < 9; i++) label(c, i % 2 ? 'BLITZ' : 'ASF', (i + .5) * w / 9, h / 2 + 2, i % 2 ? 44 : 62, i % 2 ? '#e8f0ff' : '#ffd34d', '#061640', .14) });
  const deck = canvas(1600, 480, (c, w, h) => { c.fillStyle = vgrad(c, 0, h, '#39466a', '#56658c', '#6d7da6'); c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.10)'; c.lineWidth = 2; for (let x = -h; x < w; x += 26) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + h, 0); c.stroke(); c.beginPath(); c.moveTo(x, 0); c.lineTo(x + h, h); c.stroke() } for (let x = 0; x < w; x += 60) { c.fillStyle = '#ffd34d'; c.beginPath(); c.moveTo(x, h); c.lineTo(x + 30, h); c.lineTo(x + 52, h - 22); c.lineTo(x + 22, h - 22); c.fill(); c.fillStyle = '#0a1430'; c.beginPath(); c.moveTo(x + 30, h); c.lineTo(x + 60, h); c.lineTo(x + 82, h - 22); c.lineTo(x + 52, h - 22); c.fill() } });
  { const top = new T.Mesh(new T.PlaneGeometry(G.HW * 2 - .06, 3), std({ map: tex(deck), metalness: .55, roughness: .42 })); top.rotation.x = -PI / 2; top.position.set(0, G.PH + .002, -1.5); top.receiveShadow = true;
    const fr = new T.Mesh(new T.PlaneGeometry(G.HW * 2 - .06, G.PH - .04), std({ map: tex(pad), roughness: .45, metalness: .05 })); fr.position.set(0, G.PH / 2 - .02, .002); fr.receiveShadow = true;
    const body = new T.Mesh(new T.BoxGeometry(G.HW * 2 - .06, G.PH - .01, 3), dark); body.position.set(0, G.PH / 2 - .005, -1.505); body.castShadow = true; const ed = new T.Mesh(new T.BoxGeometry(G.HW * 2 - .06, .05, .05), gold); ed.position.set(0, G.PH - .025, .0); sled.add(top, fr, body, ed) }

  /* ---------- the board: LED screen, goalpost, coin chute on the crossbar ---------- */
  add(new T.BoxGeometry(G.HW * 2 + .9, 2.05, .5), steel, 0, G.PH + 1.1, -.3); add(new T.BoxGeometry(G.HW * 2 + 1, .12, .6), gold, 0, G.PH + 2.16, -.28); add(new T.BoxGeometry(G.HW * 2 + .5, .06, .05), neon('#3aa8ff'), 0, G.PH + .16, -.03, 0);
  const led = canvas(1600, 260, () => {}), ledT = tex(led), LW = 9.5, LH = LW * 260 / 1600; const ledM = new T.Mesh(new T.PlaneGeometry(LW, LH), new T.MeshBasicMaterial({ map: ledT, toneMapped: false })); ledM.position.set(0, G.PH + 1.15, -.04); S.add(ledM);
  { const e = .05, y = G.PH + 1.15, m = neon('#ffc83d', 1.5); add(new T.BoxGeometry(LW + .1, e, e), m, 0, y + LH / 2 + .03, -.02, 0); add(new T.BoxGeometry(LW + .1, e, e), m, 0, y - LH / 2 - .03, -.02, 0); for (const s of [-1, 1]) add(new T.BoxGeometry(e, LH + .1, e), m, s * (LW / 2 + .04), y, -.02, 0) }
  const BY = 3.42, BZ = .55; { const bar = add(new T.CylinderGeometry(.1, .1, G.HW * 2 + .5, 20), yellow, 0, BY, BZ); bar.rotation.z = PI / 2; for (const s of [-1, 1]) { add(new T.CylinderGeometry(.09, .1, 5, 20), yellow, s * (G.HW + .25), BY + 2.5, BZ); add(new T.SphereGeometry(.13, 16, 12), yellow, s * (G.HW + .25), BY, BZ); const arm = add(new T.CylinderGeometry(.08, .08, 1, 12), steel, s * (G.HW + .25), BY - .45, BZ - .4); arm.rotation.x = .75 } }
  const chute = new T.Group(); { const b = new T.Mesh(new T.BoxGeometry(1.34, .5, .56), dark), f = new T.Mesh(new T.PlaneGeometry(1.24, .4), new T.MeshBasicMaterial({ map: tex(canvas(310, 100, (c, w, h) => { c.fillStyle = vgrad(c, 0, h, '#1a4cb4', '#0a2768'); c.fillRect(0, 0, w, h); label(c, 'DROP', w / 2, h / 2, 62, '#ffd34d', '#04102e', .16) })), toneMapped: false })); f.position.z = .285;
    const g1 = new T.Mesh(new T.BoxGeometry(1.42, .07, .62), gold), g2 = g1.clone(), n = new T.Mesh(new T.BoxGeometry(1.1, .05, .3), neon('#ffd34d', 2)); g1.position.y = .27; g2.position.y = -.27; n.position.y = -.32; [b, g1, g2].forEach(m => m.castShadow = true); chute.add(b, f, g1, g2, n); chute.position.set(0, BY - .02, BZ + .16); S.add(chute) }
  // where the next coin will land
  const aim = new T.Mesh(new T.PlaneGeometry(1.1, 2.35), new T.MeshBasicMaterial({ map: tex(canvas(64, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,220,110,.75)'); g.addColorStop(1, 'rgba(255,200,60,.06)'); c.fillStyle = g; c.beginPath(); c.moveTo(12, 0); c.lineTo(52, 0); c.lineTo(64, h); c.lineTo(0, h); c.fill() })), transparent: true, opacity: .4, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); aim.position.set(0, 1.86, .75); S.add(aim);
  const ring = new T.Mesh(new T.RingGeometry(.4, .52, 40), new T.MeshBasicMaterial({ color: '#ffd34d', transparent: true, opacity: .75, depthWrite: false, toneMapped: false })); ring.rotation.x = -PI / 2; S.add(ring);

  /* ---------- coins and pieces ---------- */
  // disc with a raised rim; the face picture covers top and bottom, the edge takes its colour from the rim of the picture
  function disc(r, h) {
    const p = [[0, h * .72], [r * .84, h * .72], [r * .88, h], [r * .955, h], [r, h * .62], [r, -h * .62], [r * .955, -h], [r * .88, -h], [r * .84, -h * .72], [0, -h * .72]].reverse().map(a => new T.Vector2(...a));
    let g = new T.LatheGeometry(p, 40).toNonIndexed(); const a = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), y = a.getY(i), q = Math.hypot(x, z), k = q > r * .94 ? .94 / (q / r) : 1; uv.setXY(i, .5 + x / r * .5 * k * (y < 0 ? -1 : 1), .5 - z / r * .5 * k) }
    g.computeVertexNormals(); return g;
  }
  const face = (f, n = 256) => tex(canvas(n, n, (c) => { c.translate(n / 2, n / 2); c.scale(n / 256, n / 256); f(c) }));
  const chip = (c1, c2, c3, rim, draw) => face(c => { c.fillStyle = rim; c.beginPath(); c.arc(0, 0, 128, 0, 7); c.fill(); const g = c.createRadialGradient(-30, -40, 10, 0, 0, 112); g.addColorStop(0, c1); g.addColorStop(.6, c2); g.addColorStop(1, c3); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 108, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 100, 0, 7); c.stroke(); draw(c) }, 384);
  const bolt = (c, x, y, k) => { c.beginPath();[[8, -44], [-26, 6], [-4, 6], [-12, 44], [26, -10], [4, -10], [20, -44]].forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](x + a * k, y + b * k)); c.closePath() };
  const chrome = c => vgrad(c, -56, 56, '#ffffff', '#dfe8fb', '#8b98b8', '#eef3ff');
  const coinT = tex(canvas(256, 256, (c) => { c.fillStyle = '#d9a233'; c.fillRect(0, 0, 256, 256); if (coinI) c.drawImage(coinI, 0, 0, 256, 256) }));
  const metal = (map, p = {}) => std({ map, metalness: .7, roughness: .27, bumpMap: map, bumpScale: .7, color: '#ffe08e', emissive: '#ffab1a', emissiveMap: map, emissiveIntensity: .17, ...p }), soft = (map, em = .3) => std({ map, metalness: .35, roughness: .3, emissive: '#fff', emissiveMap: map, emissiveIntensity: em });
  const letter = (s, a, b, d) => chip(a, b, d, '#f0b52b', c => label(c, s, 0, 0, 158, chrome(c), '#0a1430', .17));
  const ballG = (() => { const [hh, r] = KINDS.ball.cap, H = hh + r, p = []; for (let i = 0; i <= 26; i++) { const u = -1 + 2 * i / 26; p.push(new T.Vector2(Math.max(.0001, r * 1.1 * Math.pow(Math.max(0, 1 - Math.abs(u) ** 2.05), .86)), u * H * 1.18)) } return new T.LatheGeometry(p, 28) })();
  const ballT = tex(canvas(512, 512, (c, w, h) => { c.fillStyle = vgrad(c, 0, h, '#6d3115', '#94461f', '#6d3115'); c.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { c.fillStyle = `rgba(${i % 2 ? '255,190,140' : '40,10,0'},.10)`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2) } c.fillStyle = '#fff'; c.fillRect(0, h * .2, w, 26); c.fillRect(0, h * .8 - 26, w, 26); for (const x of [.25, .75]) { c.fillRect(w * x - 4, h * .34, 8, h * .32); for (let i = 0; i < 7; i++) c.fillRect(w * x - 24, h * (.35 + i * .048), 48, 9) } }));
  const barG = (() => { const [x, y, z] = KINDS.bar.box, g = new T.BoxGeometry(x * 2, y * 2, z * 2), a = g.attributes.position; for (let i = 0; i < a.count; i++) if (a.getY(i) > 0) { a.setX(i, a.getX(i) * .86); a.setZ(i, a.getZ(i) * .74) } g.computeVertexNormals(); return g })();
  const barT = tex(canvas(512, 256, (c, w, h) => { c.fillStyle = vgrad(c, 0, h, '#ffe68a', '#f7bf38', '#d8930f'); c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(120,70,0,.55)'; c.lineWidth = 8; c.strokeRect(24, 24, w - 48, h - 48); c.save(); c.translate(w / 2, h / 2); c.scale(.92, 1.2); label(c, o.bar || '$1', 0, 0, 150, '#7a4700', '#ffeeb0', .06); c.restore() })), barM = std({ map: barT, metalness: .55, roughness: .22, emissive: '#ffab1a', emissiveMap: barT, emissiveIntensity: .22 }), barP = std({ color: '#f7bd35', metalness: .6, roughness: .24, emissive: '#d98200', emissiveIntensity: .28 });
  const D = k => disc(KINDS[k].r, KINDS[k].hh), M = {}, inst = (k, g, m, n) => { const q = new T.InstancedMesh(g, m, n); q.instanceMatrix.setUsage(T.DynamicDrawUsage); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; q.count = 0; S.add(q); M[k] = q };
  inst('coin', D('coin'), metal(coinT), 420); const sm = Math.max(24, (o.max || 11) * 2 + 4);
  inst('card', D('card'), soft(chip('#58c8ff', '#1a62d8', '#07205e', '#cfe0ff', c => { if (starI) c.drawImage(starI, -96, -102, 192, 192); label(c, 'CARD', 0, 8, 42, '#fff', '#020a22', .2) })), sm);
  inst('A', D('A'), soft(letter('A', '#ff7a86', '#d21f34', '#5a0010')), 8); inst('S', D('S'), soft(letter('S', '#7fb4ff', '#1f5fe0', '#071f66')), 8); inst('F', D('F'), soft(letter('F', '#7df0a0', '#1c9a48', '#04401b')), 8);
  inst('blitz', D('blitz'), soft(chip('#ffcf6b', '#f07c0a', '#7a2c00', '#fff1cf', c => { c.save(); c.translate(0, -26); bolt(c, 0, 0, 1.12); c.fillStyle = '#fff'; c.strokeStyle = '#5a2000'; c.lineWidth = 12; c.lineJoin = 'round'; c.stroke(); c.fill(); c.restore(); label(c, 'BLITZ', 0, 58, 44, '#fff', '#5a2000', .2, 150) })), sm);
  inst('wall', D('wall'), soft(chip('#9af1ff', '#18a9d8', '#053c5e', '#e2f8ff', c => { c.fillStyle = '#fff'; c.strokeStyle = '#04304a'; c.lineWidth = 9; c.lineJoin = 'round'; for (const [x, y, w] of [[-56, -64, 52], [4, -64, 52], [-56, -34, 26], [-22, -34, 44], [30, -34, 26], [-56, -4, 52], [4, -4, 52]]) { c.strokeRect(x, y, w, 22); c.fillRect(x, y, w, 22) } label(c, 'WALLS', 0, 58, 42, '#fff', '#04304a', .2, 150) })), sm);
  inst('plus', D('plus'), soft(chip('#a8ffbd', '#23a94e', '#054a1d', '#eafff0', c => { label(c, '+' + (o.plus || 5), 0, -18, 104, '#fff', '#033514', .17, 170); label(c, 'COINS', 0, 60, 40, '#ffe27a', '#033514', .2, 140) })), sm);
  inst('bar', barG, [barP, barP, barM, barP, barP, barP], sm);
  inst('ball', ballG, std({ map: ballT, roughness: .55, metalness: .02 }), sm);

  /* ---------- sparks over won pieces ---------- */
  const mat = new T.Matrix4(), pos = V(), quat = new T.Quaternion(), one = V(1, 1, 1), pv = V(), rc = new T.Raycaster(), nd = new T.Vector2(), flash = { win: 0, walls: 0 };
  let W = 1, H = 1, Q = 0, shake = 0; const CY = 11, CZ = 19.2;
  const VW = {
    renderer: R, scene: S, cam,
    // 0 = full; each step up draws less
    quality(n) { Q = n; const m = n > 1 ? 512 : 1024; sun.castShadow = n < 3; if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null } sun.shadow.mapSize.set(m, m); if (n > 1) R.shadowMap.type = T.PCFShadowMap; VW.resize(W, H) },
    resize(w, h) {
      W = w; H = h; const k = [1, .78, .62, .55][Q]; R.setPixelRatio(1); R.setSize(Math.round(w * k), Math.round(h * k), false); cam.aspect = w / h; cam.position.set(0, CY, CZ); cam.lookAt(0, .35, 3.75); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      const ia = bg.width / bg.height, va = w / h; if (va > ia) { bgT.repeat.set(1, ia / va); bgT.offset.set(0, 1 - ia / va) } else { bgT.repeat.set(va / ia, 1); bgT.offset.set((1 - va / ia) / 2, 0) }
    },
    flash(k = 1) { flash.win = Math.min(1, flash.win + k) }, shake(k) { shake = Math.max(shake, k) },
    // world point -> css px on the page; css px -> x on the drop line
    toScreen(x, y, z) { pv.set(x, y, z).project(cam); const r = cv.getBoundingClientRect(); return [r.left + (pv.x + 1) / 2 * r.width, r.top + (1 - pv.y) / 2 * r.height] },
    unit(x, y, z) { const a = VW.toScreen(x - .5, y, z), b = VW.toScreen(x + .5, y, z); return b[0] - a[0] },
    pickX(cx, cy) { const r = cv.getBoundingClientRect(); nd.set((cx - r.left) / r.width * 2 - 1, 1 - (cy - r.top) / r.height * 2); rc.setFromCamera(nd, cam); const { origin: a, direction: d } = rc.ray; let k = d.y < 0 ? (G.PH - a.y) / d.y : 0; let z = a.z + d.z * k; if (!(d.y < 0) || z < BZ) k = (BZ - a.z) / d.z; return a.x + d.x * k },
    led(draw) { const c = led.getContext('2d'); draw(c, led.width, led.height, label, GOLDT); ledT.needsUpdate = true },
    frame(F, dropX, t, dt) {
      sled.position.z = F.z; chute.position.x = aim.position.x = ring.position.x = dropX; const on = F.z > .55; ring.position.set(dropX, G.PH + .02, .78); aim.material.opacity = .3 + .1 * Math.sin(t * 5);
      walls.forEach(w => { w.position.y = -1.2 + F.gate * 1.55; w.visible = F.gate > .01; w.children[0].material.emissiveIntensity = .8 + .4 * Math.sin(t * 6) });
      flash.win = Math.max(0, flash.win - dt * 1.6); winGlow.material.opacity = .1 + .75 * flash.win; lip.material.color.set('#ffc83d').multiplyScalar(1.5 + 2.4 * flash.win);
      for (const k in M) M[k].count = 0;
      for (const it of F.items) { if (it.hide) continue; const m = M[it.kind]; if (!m || m.count >= m.instanceMatrix.count) continue; const p = it.b.translation(), q = it.b.rotation(); pos.set(p.x, p.y, p.z); quat.set(q.x, q.y, q.z, q.w); m.setMatrixAt(m.count++, mat.compose(pos, quat, one)) }
      for (const k in M) M[k].instanceMatrix.needsUpdate = true;
      shake *= Math.exp(-dt * 7); const s = shake * .16; cam.position.set(Math.sin(t * 71) * s, CY + Math.sin(t * 57) * s, CZ); R.render(S, cam);
    },
  };
  return VW;
}
