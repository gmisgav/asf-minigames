// Goal Line Rush: play, prizes, sound. Physics in world.js, picture in view.js.
import { loadPhysics } from '../../shared/vendor/physics.js?v=5';
import { GEO as G, KINDS, KEY, load, createWorld, createRules } from './world.js?v=5';
import { createView } from './view.js?v=5';
import START from './start.js?v=5';
const CFG = load(), W = 1232, SK = 'asf_rush', $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cv = $('cv'), fx = $('fx'), fc = fx.getContext('2d'), HASH = location.hash;
const money = c => '$' + (c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), short = c => money(c).replace('.00', '');
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-') };
let view = null, F = null, Ru = null, K = null, dpr = 1, started = false, dead = false;
ASFStage.mount({ title: 'Goal Line Rush', W, resize: () => resize(), pad: ['#act'] });
ASFCoins.load('../../shared/img/coin.webp'); ASFStage.load('green', 'cyan', 'red', 'gold');
let S = { won: 0, coins: CFG.COINS, day: today(), set: {}, field: null };
let t = 0, shown = 0, owed = 0, dropX = 0, sweep = 0, holdT = 0, lastDrop = -9, lastOut = -9, combo = [], comboT = -9, sayQ = [], sayT = 0, conf = [], ledKey = '', saveT = 0, askT = null, ledFlash = 0, down = null, lastTap = -999, taps = [];

/* ---------- sound ---------- */
const SFX = ['tick', 'pop', 'whoosh', 'impact', 'kaching', 'coins', 'chime', 'flutter', 'sparkle', 'click', 'lock', 'vanish'];
let ac = null, master, sfxG, musG, buf = {}, muted = false, lastS = {};
async function snd(n, p) { try { const r = await fetch(p); buf[n] = await ac.decodeAudioData(await r.arrayBuffer()) } catch (e) {} }
function initAudio() {
  if (ac) { if (ac.state == 'suspended') ac.resume(); return } try { ac = new (window.AudioContext || window.webkitAudioContext)() } catch (e) { return }
  master = ac.createGain(); master.connect(ac.destination); master.gain.value = muted ? 0 : 1; sfxG = ASFSound.bus(ac, master); musG = ac.createGain(); musG.gain.value = .14; musG.connect(master);
  SFX.forEach(n => snd(n, ASFSound.dir + n + '.mp3')); snd('music', '../../shared/music.mp3?v=2').then(() => { if (!buf.music) return; const s = ac.createBufferSource(); s.buffer = buf.music; s.loop = true; s.connect(musG); s.start() });
}
function play(n, vol = 1, rate = 1, gap = 0) { if (!ac || !buf[n] || (gap && t - (lastS[n] ?? -9) < gap)) return; lastS[n] = t; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[n]; s.playbackRate.value = ASFSound.rate(rate); g.gain.value = vol; s.connect(g); g.connect(sfxG); s.start() }
const ICON={on:'<svg viewBox="0 0 24 24" fill="#ffd34d"><path d="M4 9h4l5-4v14l-5-4H4zM16 8a5 5 0 0 1 0 8M18.5 5.5a8.5 8.5 0 0 1 0 13" stroke="#ffd34d" stroke-width="2" fill-rule="evenodd"/></svg>',off:'<svg viewBox="0 0 24 24" fill="#8ea2d4"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9l6 6M22 9l-6 6" stroke="#8ea2d4" stroke-width="2"/></svg>'};
function setMute(v) { muted = v; try { localStorage.setItem('asf_mute', v ? '1' : '0') } catch (e) {} if (master) master.gain.value = v ? 0 : 1; $('snd').innerHTML = (v ? ICON.off : ICON.on) + (v ? 'OFF' : 'ON'); $('snd').setAttribute('aria-pressed', v); $('snd').setAttribute('aria-label', v ? 'Sound off' : 'Sound on') }

/* ---------- state ---------- */
function newDay() { if (S.day !== today()) { S.day = today(); S.coins = Math.max(S.coins, CFG.COINS) } }
function save(field) { if (field && F) S.field = F.save(); try { localStorage.setItem(SK, JSON.stringify(S)) } catch (e) {} }
function ui() {
  $('coins').textContent = S.coins; $('perDay').textContent = $('perDay2').textContent = CFG.COINS;
  const b = $('act'); b.disabled = !view; b.textContent = 'DROP ›'; ASFStage.left('A · S · F JACKPOT', short(CFG.JP));
}
function resize() { ({ dpr } = ASFStage.resize()); view?.resize(cv.width, cv.height) }
const say = (a, b, col) => { sayQ.push([a, b, col]); if (sayQ.length > 3) sayQ.splice(1, 1) };

/* ---------- play ---------- */
function drop(x) {
  if (!started || !view || K.isOpen()) return; initAudio(); newDay();
  if (x != null) { dropX = clamp(x, -G.HW + .7, G.HW - .7); holdT = t + 1.6 }
  const now = performance.now(); if (now - lastTap < 110 && !dead) { if (taps.length < 3) taps.push(dropX); return } lastTap = now;   // very fast taps wait their turn
  if (S.coins <= 0) { if (askT == null) askT = Math.max(t, lastDrop + 4.5); play('lock', .4); return }
  lastDrop = t; S.coins--; F.drop(dropX); Ru.dropped(); play('tick', .5, 1.1); ui(); save();
}
const FXOF = { card: ['chime', .5], plus: ['chime', .5], blitz: ['whoosh', .7], wall: ['whoosh', .6], ball: ['impact', .8], bar: ['kaching', .7] };
function scored(e) {
  const r = Ru.out(e); if (r.lost) { play('vanish', .16, .75, .15); return }
  lastOut = t; const it = F.items.find(i => i.out == 'front' && !i.seen && i.kind == e.kind && !i.pay); if (it) { it.pay = r; it.seen = 1 }
  if (r.cents) { S.won += r.cents; owed += r.cents }
  if (e.kind == 'coin') { combo.push(t); while (combo.length && t - combo[0] > 1.6) combo.shift(); if (combo.length >= 7 && t - comboT > 5) { comboT = t; say('BIG PLAY!', combo.length + ' COINS', 'gold'); play('sparkle', .5); burst(26); view.shake(.5) } }
  else { play(...(FXOF[e.kind] || ['chime', .6])) }
  if (r.td) { say('TOUCHDOWN!', 'COIN SHOWER', 'gold'); play('coins', .6); burst(90); view.shake(1); ledFlash = 1 }
  if (r.blitz) { say('BLITZ!', '3 LONG PUSHES', 'red'); view.shake(.6) }
  if (r.wall) say('WALLS UP!', 'NO COINS LOST', 'cyan');
  if (r.plus) { say('+' + r.plus + ' COINS', 'FREE DROPS', 'green') }
  if (r.jp) { say('A-S-F JACKPOT!', money(r.cents), 'gold'); burst(150); view.shake(1); ledFlash = 1; play('coins', .8) } else if (r.letter) { say('YOU GOT ' + r.letter + '!', 'COLLECT A + S + F', { A: 'red', S: 'cyan', F: 'green' }[r.letter]) }
  view.flash(e.kind == 'coin' ? .28 : .8); ui(); save();
}
// a won piece drops into the win zone, then its value flies to where it counts
function collect(it) {
  it.hide = true; const p = it.b.translation(), r = it.pay || {}, [x, y] = view.toScreen(p.x, -.95, clamp(p.z, G.L + .3, G.L + 2)), u = view.unit(0, -.9, G.L + 1);
  if (r.cents) {
    owed = Math.max(0, owed - r.cents); const el = ASFStage.wallet($('won')); let k = 0;
    if (it.kind == 'coin') ASFCoins.fly(x, y, r.cents, { target: el, n: 1, size: Math.max(9, u * .3), spread: 10, onHome: () => play('pop', .22, 1 + (Math.random() * 5 | 0) * .1, .05) });
    else ASFCoins.a2b(x, y, r.cents, { target: el, delay: r.jp ? .8 : 0, onHome: () => play('pop', .28, 1 + (k++ % 8) * .06) });
    play('kaching', .22, 1.1, .12);
  }
  if (r.card) K.collect([[x, y, Math.max(16, u * .55)]]);
  for (let i = 0; i < 3; i++) ASFCoins.glints.push({ x: x + (Math.random() - .5) * 40, y: y + (Math.random() - .5) * 20, t: -i * .05, s: 7 + Math.random() * 8 });
}
function burst(n) { const r = cv.getBoundingClientRect(); for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1; conf.push({ x: r.left + r.width * (.5 + s * .47), y: r.top + r.height * .8, vx: -s * (120 + Math.random() * 520) * r.width / 1000, vy: -(420 + Math.random() * 620) * r.height / 640, a: Math.random() * 6, w: 5 + Math.random() * 6, va: 4 + Math.random() * 9, c: ['#ffd34d', '#fff', '#2f8bff', '#ff4a55', '#7dffa0'][i % 5], t: 0, r }) } }

/* ---------- LED board ---------- */
function drawLed() {
  const quiet = t < sayT + .3, mode = F.wallT > 0 ? 'w' : F.blitzLeft > 0 || F.ext > .05 ? 'b' : 'n', set = S.set, on = ledFlash > .05, key = [mode, Math.ceil(F.wallT), F.blitzLeft, !!set.A, !!set.S, !!set.F, on && Math.floor(t * 8), quiet].join(); if (key == ledKey) return; ledKey = key;
  view.led((c, w, h, label, gold) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, on && Math.floor(t * 8) % 2 ? '#7a5200' : '#0a1c4e'); g.addColorStop(1, '#040b24'); c.fillStyle = g; c.fillRect(0, 0, w, h); if (quiet) return;   // the message sign hangs here now
    const m = h / 2; [['A', '#ff5a68', '#d21f34'], ['S', '#6aa8ff', '#1f5fe0'], ['F', '#6df094', '#1c9a48']].forEach(([l, a, b], i) => { const x = 170 + i * 190, lit = set[l]; c.save(); c.beginPath(); c.arc(x, m, 82, 0, 7); if (lit) { c.shadowColor = a; c.shadowBlur = 40 } c.fillStyle = lit ? b : '#0c1a40'; c.fill(); c.shadowBlur = 0; c.lineWidth = 9; c.strokeStyle = lit ? '#fff3c4' : '#33508f'; c.stroke(); label(c, l, x, m, 112, lit ? '#fff' : '#3d5ea6', '#040b24', .14); c.restore() });
    c.fillStyle = '#2a4a94'; c.fillRect(690, 40, 5, h - 80);
    const [a, b, col] = mode == 'w' ? ['WALLS UP', Math.ceil(F.wallT) + ' SEC', '#7be4ff'] : mode == 'b' ? ['BLITZ', F.blitzLeft ? F.blitzLeft + ' LONG PUSHES' : 'LAST LONG PUSH', '#ffb45a'] : ['COLLECT ALL 3 TO WIN', short(CFG.JP), '#cfe0ff'];
    label(c, a, 1140, 74, 60, col, '#040b24', .1, 800); label(c, b, 1140, 172, mode == 'n' ? 118 : 88, gold(c, 172, 100), '#2a1500', .12, 800);
  });
}

/* ---------- loop ---------- */
let last = performance.now(), acc = 0;
// slower devices: when frames take too long, draw with fewer pixels, then with simpler shadows, so the coins keep moving smoothly
let q = 0, slow = 0, seen = 0, raw = performance.now(), avg = 16;
function pace() {
  const n = performance.now(), d = n - raw; raw = n; if (!started || dead || document.hidden || d > 400) return; avg += (d - avg) * .05; seen++;
  if (/fps/.test(HASH) && seen % 20 == 0) { $('tcfg').style.display = 'block'; $('tcfg').textContent = Math.round(1000 / avg) + ' FPS · Q' + q }
  slow = seen > 40 && avg > 24 ? slow + d : 0; if (slow > 900 && q < 3) { view.quality(++q); slow = 0; seen = 0; avg = 16 }
}
function step(dt) {
  acc = Math.min(acc + dt, .05);
  while (acc >= 1 / 60) { acc -= 1 / 60; Ru.tick(1 / 60); for (const e of F.step()) { if (e.type == 'surge') { play('whoosh', .5, .75); view.shake(.35) } else scored(e) } }
  for (const it of F.items) { if (it.out == 'front' && !it.hide && it.b.translation().y < -.98) collect(it); else if (it.kind != 'ball' && !it.hit && it.b.translation().y < 1.1) { it.hit = 1; if (started && t > 1) play('click', .22, 1.25, .07) } }
}
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt; ledFlash = Math.max(0, ledFlash - dt * .45);
  if (started && !K.isOpen() && !$('menu').classList.contains('on')) step(dt);   // nothing moves (or pays) before PLAY
  pace(dt); if (taps.length && performance.now() - lastTap >= 110) drop(taps.shift());
  if (t > holdT && !down) { sweep += dt * .62; const tx = Math.sin(sweep) * (G.HW - .9); dropX += (tx - dropX) * Math.min(1, dt * 3) } else sweep = Math.asin(clamp(dropX / (G.HW - .9), -1, 1));
  drawLed(); view.frame(F, dropX, t, dt);
  if (sayQ.length && t > sayT) { ASFStage.say(...sayQ.shift()); sayT = t + 1.5 }
  if (K.pending() && !sayQ.length && t > sayT - .3) K.open();
  if (askT != null && S.coins > 0) askT = null; if (askT != null && t > askT && t - lastOut > 1.5 && !K.busy() && !K.pending()) { askT = null; $('out').style.display = 'flex' }
  if (S.coins <= 0 && askT == null && started && lastDrop > 0 && t - lastDrop > 5 && t - lastDrop < 5.1) askT = t;
  { const tgt = S.won - owed - ASFCoins.held; if (shown !== tgt) { const d = tgt - shown; shown = Math.abs(d) < 2 ? tgt : shown + Math.sign(d) * Math.max(1, Math.abs(d) * dt * 5); $('won').textContent = money(Math.round(shown)) } }
  if (t > saveT) { saveT = t + 4; save(true) }
  ASFStage.tick({ t, gold: ledFlash > .1, flash: ledFlash });
  fc.setTransform(dpr, 0, 0, dpr, 0, 0); fc.clearRect(0, 0, innerWidth, innerHeight);
  for (let i = conf.length - 1; i >= 0; i--) { const p = conf[i]; p.t += dt; p.vy += 900 * dt; p.vx *= 1 - dt; p.x += p.vx * dt; p.y += Math.min(p.vy, 260) * dt; p.a += p.va * dt; if (p.t > 3 || p.y > p.r.bottom) { conf.splice(i, 1); continue } fc.save(); fc.globalAlpha = Math.min(1, (3 - p.t) * 2); fc.translate(p.x, p.y); fc.rotate(p.a); fc.scale(1, Math.cos(p.a * 1.7)); fc.fillStyle = p.c; fc.fillRect(-p.w / 2, -p.w / 3, p.w, p.w * .66); fc.restore() }
  ASFCoins.frame(fc, dt); K.frame(fc, dt); if (!dead) requestAnimationFrame(frame);
}

/* ---------- events ---------- */
const at = e => view.pickX(e.clientX, e.clientY);
cv.addEventListener('pointerdown', e => { if (!started || !view) return; down = e.pointerId; try { cv.setPointerCapture(e.pointerId) } catch (_) {} drop(at(e)) });
cv.addEventListener('pointermove', e => { if (started && view && (down != null || e.pointerType == 'mouse')) { dropX = clamp(at(e), -G.HW + .7, G.HW - .7); holdT = t + 1.6 } });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { down = null });
$('act').onclick = () => drop();
addEventListener('keydown', e => { if (!started || $('menu').classList.contains('on')) return; if (e.code == 'Space' || e.code == 'Enter') { e.preventDefault(); drop() } else if (e.code == 'ArrowLeft' || e.code == 'ArrowRight') { dropX = clamp(dropX + (e.code == 'ArrowLeft' ? -.4 : .4), -G.HW + .7, G.HW - .7); holdT = t + 3 } });
$('snd').onclick = () => { initAudio(); setMute(!muted) };
$('gear').onclick = () => { initAudio(); play('click', .6); $('menu').classList.add('on') };
$('closeM').onclick = () => { play('click', .6); $('menu').classList.remove('on') };
$('play').onclick = () => { if (!view) return; initAudio(); started = true; $('start').style.display = 'none'; play('impact', .5); setTimeout(() => play('sparkle', .4), 200) };
$('refill').onclick = () => { S.coins = CFG.COINS; $('out').style.display = 'none'; play('kaching', .6); ui(); save() };
addEventListener('pagehide', () => save(true)); addEventListener('visibilitychange', () => { if (document.hidden) save(true) });

async function start(d) {
  try { const ls = JSON.parse(localStorage.getItem(SK) || 'null'); if (ls) Object.assign(S, ls) } catch (e) {}
  if (d && d.S) Object.assign(S, d.S);
  if (!(S.won >= 0)) S.won = 0; if (!(S.coins >= 0)) S.coins = CFG.COINS; if (!S.set) S.set = {}; newDay();
  shown = S.won; $('won').textContent = money(S.won); $('tcfg').style.display = CFG.custom ? 'block' : 'none';
  setMute((() => { try { return localStorage.getItem('asf_mute') === '1' } catch (e) { return false } })());
  K = ASFCards({ need: CFG.CARDS, state: () => S, play, save: () => save() }); resize(); ui(); const slowT = setTimeout(() => { $('how').textContent = 'Slow connection. The game is still loading, please wait a moment.' }, 12000), how = $('how').textContent;
  try {
    const RAPIER = await loadPhysics('../../shared/vendor/physics-data.txt?v=5', p => { $('play').textContent = 'LOADING ' + Math.round(p * 95) + '%' }); F = createWorld(RAPIER, CFG); Ru = createRules(CFG, F, S);
    const ok = S.field && Array.isArray(S.field.i) && S.field.i.length > 25 && S.field.i.every(i => KINDS[i[0]] && i.slice(1).every(Number.isFinite)); F.restore(ok ? S.field : START[Math.random() * START.length | 0]); F.items.forEach(i => i.hit = 1);
    view = await createView(cv, { bar: short(CFG.BAR), plus: CFG.PLUS, max: CFG.MAXITEMS });
  } catch (e) { console.error(e); clearTimeout(slowT); view = null; const net = !F; $('how').textContent = net ? 'The game could not finish loading. Check your connection and try again.' : 'This game needs 3D graphics, and this browser could not start them. Please try another browser or device.'; if (net) { $('play').textContent = 'TRY AGAIN ›'; $('play').disabled = false; $('play').onclick = () => location.reload() } else $('play').style.display = 'none'; return }
  clearTimeout(slowT); $('how').textContent = how;
  // test helpers: #give=ball drops that piece on the field
  { const m = /give=(\w+)/.exec(HASH); if (m && KINDS[m[1]]) for (let i = 0; i < 5; i++) F.add(m[1], -3 + i * 1.5, 1.5, G.L - 1.2, [0, 0, 0, 1]) } if (/coins=(\d+)/.test(HASH)) S.coins = +RegExp.$1; if (/debug/.test(HASH)) window.RUSH = { F, view, S, CFG, drop, step, Ru, run(sec) { dead = true; for (let i = 0; i < sec * 60; i++) frame(last + 1000 / 60); dead = false; last = performance.now() } };
  $('play').textContent = 'PLAY ›'; $('play').disabled = false; resize(); ui(); last = performance.now(); requestAnimationFrame(frame);
}
window.claude?.hot?.snapshot?.(() => { if (F) S.field = F.save(); return { S } });
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
