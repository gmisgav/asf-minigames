// Small helpers shared by the ASF mini-game Back Offices.
(function (root) {
  const B = {};
  B.$ = id => document.getElementById(id);
  B.pc = x => (100 * x).toFixed(1) + '%';
  B.pc2 = x => (100 * x) < 1 ? (100 * x).toFixed(3) + '%' : (100 * x).toFixed(1) + '%';
  B.usd = c => '$' + (c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  B.oneIn = p => p > 0 ? '1 in ' + Math.round(1 / p).toLocaleString('en-US') : 'never';
  B.kpi = (lab, val, sub, cl = '', t = '') => `<div class="kpi ${cl}"><small>${lab}</small><b>${val}</b>${sub ? `<em>${sub}</em>` : ''}${t ? `<em class="t">${t}</em>` : ''}</div>`;
  // number input reader: marks bad fields red
  B.reader = () => { const r = { ok: true }; r.num = (el, min, max) => { const v = parseFloat(el.value); const g = isFinite(v) && v >= min && v <= max; el.classList.toggle('bad', !g); if (!g) r.ok = false; return v }; return r };
  // run jobs in slices so the page stays responsive
  B.chunk = (n, fn, onProg, slice = 2000) => new Promise(res => { let i = 0; const tick = () => { const t0 = performance.now(); while (i < n && performance.now() - t0 < 30) { const e = Math.min(n, i + slice); for (; i < e; i++) fn(i) } onProg(i / n); if (i < n) setTimeout(tick, 0); else res() }; tick() });
  // simple bar chart into an <svg viewBox="0 0 760 250">
  B.bars = (svg, labels, vals, o = {}) => {
    const Wd = 760, l = 48, r = 12, t = 14, b = 212, mx = Math.max(o.min || 0, ...vals) * 1.15 || 1, y = v => b - (b - t) * v / mx, bw = (Wd - l - r) / vals.length; let s = '';
    for (let k = 0; k <= 4; k++) { const v = mx / 1.15 * k / 4; s += `<line x1="${l}" x2="${Wd - r}" y1="${y(v)}" y2="${y(v)}" stroke="#1f3778"/><text x="${l - 6}" y="${y(v) + 4}" fill="#9db0dc" font-size="11" text-anchor="end">${(o.fmt || B.pc)(v)}</text>` }
    vals.forEach((v, i) => { const x = l + i * bw + bw * .16, w = bw * .68; s += `<rect x="${x}" y="${y(v)}" width="${w}" height="${b - y(v)}" rx="4" fill="${(o.color && o.color(i, v)) || '#4aa3ff'}"><title>${labels[i]}: ${(o.fmt || B.pc)(v)}</title></rect><text x="${x + w / 2}" y="${y(v) - 5}" fill="#e8eeff" font-size="11" text-anchor="middle">${(o.fmt || B.pc)(v)}</text><text x="${x + w / 2}" y="${b + 18}" fill="#9db0dc" font-size="11" text-anchor="middle">${labels[i]}</text>` });
    if (o.line != null) s += `<line x1="${l}" x2="${Wd - r}" y1="${y(o.line)}" y2="${y(o.line)}" stroke="#ffd34d" stroke-dasharray="6 5"/><text x="${Wd - r}" y="${y(o.line) - 6}" fill="#ffd34d" font-size="11" text-anchor="end">target</text>`;
    svg.innerHTML = s;
  };
  // Apply / reset / remove / copy wiring for a config stored under KEY
  B.wire = (KEY, read, pack, fill, DEF, after) => {
    const live = () => B.$('live').classList.toggle('on', !!localStorage.getItem(KEY)); live();
    B.$('apply').onclick = () => { const c = read(); if (!c) { B.$('status').textContent = 'Fix the fields marked in red first.'; return } localStorage.setItem(KEY, JSON.stringify(pack(c))); live(); B.$('status').textContent = 'Saved. Open the game in this browser to play with this config.' };
    B.$('reset').onclick = () => { fill(JSON.parse(JSON.stringify(DEF))); after && after(); B.$('status').textContent = 'Form reset to the shipped defaults (not yet applied to the game).' };
    B.$('clearLive').onclick = () => { localStorage.removeItem(KEY); live(); B.$('status').textContent = 'Test config removed. The game uses the shipped defaults again.' };
    B.$('copy').onclick = async () => { const c = read(); if (!c) return; const txt = JSON.stringify(pack(c), null, 1), ta = B.$('json'); ta.value = txt; ta.style.display = 'block'; try { await navigator.clipboard.writeText(txt); B.$('status').textContent = 'Config copied to the clipboard.' } catch (e) { ta.select(); B.$('status').textContent = 'Select and copy the config below.' } };
  };
  root.BO = B;
})(this);
