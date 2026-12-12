// Small, accessible simulations used by concept pages. Each returns { readings(), state(), destroy() }.
// Physics is SI; evidence class: Model.
import { G, C } from './physics.js';
import { fmt, esc } from './kn.js';
const GM_EARTH = 3.986004e14, R_EARTH = 6.371e6;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const NS = 'http://www.w3.org/2000/svg';

function arrowPath(x1, y1, x2, y2) { const a = Math.atan2(y2 - y1, x2 - x1), h = 9; return `M${x1},${y1} L${x2},${y2} M${x2},${y2} L${x2 - h * Math.cos(a - .45)},${y2 - h * Math.sin(a - .45)} M${x2},${y2} L${x2 - h * Math.cos(a + .45)},${y2 - h * Math.sin(a + .45)}`; }
function slider(id, label, min, max, step, value) { return `<label for="${id}">${label} <b id="${id}-v"></b><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${value}"></label>`; }

// ---------------- Orbit sandbox (Newtonian) ----------------
export function orbit2d(el, state = {}, { lang = 'en', onState } = {}) {
  const es = lang === 'es';
  const S = { M: +state.M || 1, r: +state.r || 6771, v: +(state.v ?? 1), m: +state.m || 1000, vec: state.vec != null ? +state.vec : 1, bars: state.bars != null ? +state.bars : 1 };
  el.innerHTML = `<div class="ksim"><svg viewBox="0 0 600 420" role="group" aria-label="${(lang === 'ht' ? 'Simulasyon òbit' : es ? 'Simulación de órbita' : 'Orbit simulation')}">
    <rect width="600" height="420" fill="#070815"/><path data-trail fill="none" stroke="#ffc861" stroke-opacity=".5" stroke-width="1.5"/>
    <circle data-earth data-c="mass" tabindex="0" role="button" aria-label="${(lang === 'ht' ? 'Planèt (mas)' : es ? 'Planeta (masa)' : 'Planet (mass)')}" cx="300" cy="210" fill="#2a6df4"/>
    <path data-f data-c="force" tabindex="0" role="button" aria-label="${(lang === 'ht' ? 'Flèch fòs' : es ? 'Flecha de fuerza' : 'Force arrow')}" stroke="#ffc861" stroke-width="3" fill="none"/>
    <path data-vel data-c="velocity" tabindex="0" role="button" aria-label="${(lang === 'ht' ? 'Flèch velosite' : es ? 'Flecha de velocidad' : 'Velocity arrow')}" stroke="#4ff0d2" stroke-width="3" fill="none"/>
    <circle data-sat data-c="orbit" tabindex="0" role="button" aria-label="${(lang === 'ht' ? 'Satelit' : es ? 'Satélite' : 'Satellite')}" r="7" fill="#fff"/>
    <text x="12" y="22" fill="#a3a8c9" font-size="13" data-scale></text></svg>
    <div class="ctl">${slider('o-M', (lang === 'ht' ? 'Mas planèt la (× Latè)' : es ? 'Masa del planeta (× Tierra)' : 'Planet mass (× Earth)'), 0.5, 4, 0.1, S.M)}${slider('o-r', (lang === 'ht' ? 'Distans depa (km soti nan sant lan)' : es ? 'Distancia inicial (km desde el centro)' : 'Start distance (km from center)'), 6600, 45000, 1, S.r)}${slider('o-v', (lang === 'ht' ? 'Vitès (× sikilè)' : es ? 'Velocidad (× circular)' : 'Speed (× circular)'), 0.5, 1.5, 0.01, S.v)}${slider('o-m', (lang === 'ht' ? 'Mas satelit la (kg)' : es ? 'Masa del satélite (kg)' : 'Satellite mass (kg)'), 1, 10000, 1, S.m)}</div>
    <div class="krow" style="margin-top:6px"><button type="button" class="kbtn" data-play>${(lang === 'ht' ? 'Poz' : es ? 'Pausa' : 'Pause')}</button><button type="button" class="kbtn" data-reset>${(lang === 'ht' ? 'Rekòmanse' : es ? 'Reiniciar' : 'Restart')}</button>
    <label class="krow" style="font-size:13px"><input type="checkbox" data-vecs ${S.vec ? 'checked' : ''}> ${(lang === 'ht' ? 'Flèch' : es ? 'Flechas' : 'Arrows')}</label><label class="krow" style="font-size:13px"><input type="checkbox" data-bars ${S.bars ? 'checked' : ''}> ${(lang === 'ht' ? 'Ba enèji' : es ? 'Energía' : 'Energy bars')}</label></div>
    <div class="kread" data-read></div><div data-energy></div><p class="kstatus" data-status aria-live="polite"></p><p class="k-sr" data-desc aria-live="off"></p></div>`;
  const q = s => el.querySelector(s), svg = q('svg');
  let x, y, vx, vy, t, trail, running = !reduced(), raf = 0, last = 0, period = 0, scale = 1;
  const GM = () => GM_EARTH * S.M;
  function reset() {
    x = S.r * 1e3; y = 0; vx = 0; vy = -S.v * Math.sqrt(GM() / x); t = 0; trail = [];
    const E = 0.5 * S.v ** 2 * GM() / x - GM() / x, a = E < 0 ? -GM() / (2 * E) : x * 3; period = E < 0 ? 2 * Math.PI * Math.sqrt(a ** 3 / GM()) : 0;
    const extent = E < 0 ? Math.min(2 * a - x, 1.2e8) : x * 3; scale = 190 / Math.max(extent, x, R_EARTH * Math.cbrt(S.M) * 1.2);
    q('[data-earth]').setAttribute('r', Math.max(4, R_EARTH * Math.cbrt(S.M) * scale)); // same density: radius grows as ∛mass
    q('[data-scale]').textContent = `${(lang === 'ht' ? 'Echèl' : es ? 'Escala' : 'Scale')}: 100 px = ${fmt(100 / scale / 1e3, 3)} km`;
    q('[data-status]').textContent = ''; draw(); onState?.({ ...S });
  }
  function step(dt) {
    const r = Math.hypot(x, y), a = -GM() / (r * r * r);
    vx += a * x * dt / 2; vy += a * y * dt / 2; x += vx * dt; y += vy * dt;
    const r2 = Math.hypot(x, y), a2 = -GM() / (r2 * r2 * r2); vx += a2 * x * dt / 2; vy += a2 * y * dt / 2; t += dt;
  }
  function readings() {
    const r = Math.hypot(x, y), v = Math.hypot(vx, vy), F = GM() * S.m / (r * r), K = 0.5 * S.m * v * v, U = -GM() * S.m / r;
    const sr = v * v / (2 * C * C); // speed term; the gravity term below assumes the ground clock is on Earth (shown only when planet mass = 1 Earth)
    return { [(lang === 'ht' ? 'distans' : es ? 'distancia' : 'distance')]: fmt(r / 1e3, 5) + ' km', [(lang === 'ht' ? 'vitès' : es ? 'rapidez' : 'speed')]: fmt(v, 4) + ' m/s', [(lang === 'ht' ? 'fòs' : es ? 'fuerza' : 'force')]: fmt(F, 4) + ' N', [(lang === 'ht' ? 'akselerasyon' : es ? 'aceleración' : 'acceleration')]: fmt(F / S.m, 4) + ' m/s²', K: fmt(K, 4) + ' J', U: fmt(U, 4) + ' J', E: fmt(K + U, 4) + ' J', [(lang === 'ht' ? 'peryòd' : es ? 'periodo' : 'period')]: period ? fmt(period / 60, 4) + ' min' : '—', ...(S.M === 1 ? { [(lang === 'ht' ? 'revèy kont atè' : es ? 'reloj frente al suelo' : 'clock vs ground')]: fmt((GM() / (C * C) * (1 / R_EARTH - 1 / r) - sr) * 86400e6, 3) + (lang === 'ht' ? ' µs/jou' : es ? ' µs/día' : ' µs/day') } : {}) };
  }
  function draw() {
    const px = 300 + x * scale, py = 210 + y * scale, r = Math.hypot(x, y), v = Math.hypot(vx, vy);
    q('[data-sat]').setAttribute('cx', px); q('[data-sat]').setAttribute('cy', py);
    const vis = q('[data-vecs]').checked;
    q('[data-f]').setAttribute('d', vis ? arrowPath(px, py, px - x / r * 60, py - y / r * 60) : '');
    q('[data-vel]').setAttribute('d', vis ? arrowPath(px, py, px + vx / v * 70, py + vy / v * 70) : '');
    if (!trail.length || Math.hypot(px - trail.at(-1)[0], py - trail.at(-1)[1]) > 2) { trail.push([px, py]); if (trail.length > 900) trail.shift(); }
    q('[data-trail]').setAttribute('d', trail.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(''));
    const R = readings(); q('[data-read]').innerHTML = Object.entries(R).map(([k, val]) => `<div>${esc(k)}<b>${esc(val)}</b></div>`).join('');
    if (q('[data-bars]').checked) { const K = 0.5 * S.m * v * v, U = -GM() * S.m / r, ref = GM() * S.m / (R_EARTH * 1.03) * 1.05;
      const bar = (lab, val, col, dc) => `<div style="display:grid;grid-template-columns:130px minmax(0,1fr);gap:8px;align-items:center;margin-top:4px;font-size:13px"><button type="button" class="kterm" data-c="${dc}">${lab}</button><div class="kbar" role="img" aria-label="${lab} ${fmt(val)} J"><i style="width:${Math.min(100, Math.abs(val) / ref * 100).toFixed(1)}%;background:${col}"></i></div></div>`;
      q('[data-energy]').innerHTML = bar((lang === 'ht' ? 'Sinetik' : es ? 'Cinética' : 'Kinetic'), K, '#4ade80', 'energy') + bar((lang === 'ht' ? 'Potansyèl (−)' : es ? 'Potencial (−)' : 'Potential (−)'), U, '#b794ff', 'energy') + bar((lang === 'ht' ? 'Total (−)' : es ? 'Total (−)' : 'Total (−)'), K + U, '#ffffff', 'energy'); }
    else q('[data-energy]').innerHTML = '';
    q('[data-desc]').textContent = `${(lang === 'ht' ? 'Satelit la nan' : es ? 'Satélite a' : 'Satellite at')} ${fmt(r / 1e3, 4)} km, ${fmt(v, 4)} m/s.`;
  }
  function loop(now) {
    raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; if (!running) return;
    const simDt = (period || 6000) / 10 * dt; let n = Math.ceil(simDt / 5); for (let i = 0; i < n; i++) step(simDt / n);
    const r = Math.hypot(x, y);
    if (r < R_EARTH * Math.cbrt(S.M)) { running = false; q('[data-status]').textContent = (lang === 'ht' ? 'Li kraze sou planèt la.' : es ? 'Se estrelló contra el planeta.' : 'Crashed into the planet.'); q('[data-play]').textContent = (lang === 'ht' ? 'Jwe' : es ? 'Reproducir' : 'Play'); }
    else if (0.5 * (vx * vx + vy * vy) - GM() / r >= 0 && r > S.r * 2e3) q('[data-status]').textContent = (lang === 'ht' ? 'L ap chape: enèji total la pozitif.' : es ? 'Escapando: la energía total es positiva.' : 'Escaping: total energy is positive.');
    draw();
  }
  for (const [k, id] of [['M', 'o-M'], ['r', 'o-r'], ['v', 'o-v'], ['m', 'o-m']]) { const inp = q('#' + id), out = q(`#${id}-v`); const show = () => out.textContent = k === 'r' ? fmt(+inp.value, 5) : fmt(+inp.value, 3); show(); inp.addEventListener('input', () => { S[k] = +inp.value; show(); if (k !== 'm') reset(); else { draw(); onState?.({ ...S }); } }); }
  q('[data-vecs]').onchange = e => { S.vec = +e.target.checked; draw(); onState?.({ ...S }); }; q('[data-bars]').onchange = e => { S.bars = +e.target.checked; draw(); onState?.({ ...S }); };
  q('[data-play]').onclick = () => { running = !running; q('[data-play]').textContent = running ? ((lang === 'ht' ? 'Poz' : es ? 'Pausa' : 'Pause')) : ((lang === 'ht' ? 'Jwe' : es ? 'Reproducir' : 'Play')); if (running && Math.hypot(x, y) < R_EARTH) reset(); };
  q('[data-reset]').onclick = () => { reset(); running = true; q('[data-play]').textContent = (lang === 'ht' ? 'Poz' : es ? 'Pausa' : 'Pause'); };
  if (!running) q('[data-play]').textContent = (lang === 'ht' ? 'Jwe' : es ? 'Reproducir' : 'Play');
  reset(); raf = requestAnimationFrame(loop);
  return { readings, state: () => ({ ...S }), destroy: () => cancelAnimationFrame(raf), _debug: () => ({ x, y, vx, vy, t, period }) };
}

// ---------------- Light clock (special relativity) ----------------
export function lightclock(el, state = {}, { lang = 'en', onState } = {}) {
  const es = lang === 'es'; const S = { beta: +(state.beta ?? 0.6) };
  el.innerHTML = `<div class="ksim"><svg viewBox="0 0 600 300" role="group" aria-label="${(lang === 'ht' ? 'Revèy limyè' : es ? 'Relojes de luz' : 'Light clocks')}"><rect width="600" height="300" fill="#070815"/>
    <g data-c="light" tabindex="0" role="button" aria-label="${(lang === 'ht' ? 'Revèy ki kanpe' : es ? 'Reloj en reposo' : 'Clock at rest')}"><line x1="40" y1="40" x2="120" y2="40" stroke="#a3a8c9" stroke-width="4"/><line x1="40" y1="240" x2="120" y2="240" stroke="#a3a8c9" stroke-width="4"/><circle data-p0 cx="80" r="6" fill="#ffc861"/></g>
    <text x="80" y="270" text-anchor="middle" fill="#a3a8c9" font-size="13">${(lang === 'ht' ? 'kanpe' : es ? 'en reposo' : 'at rest')}: <tspan data-n0>0</tspan></text>
    <g data-mv data-c="time-dilation" tabindex="0" role="button" aria-label="${(lang === 'ht' ? 'Revèy k ap deplase' : es ? 'Reloj en movimiento' : 'Moving clock')}"><line x1="-40" y1="40" x2="40" y2="40" stroke="#a3a8c9" stroke-width="4"/><line x1="-40" y1="240" x2="40" y2="240" stroke="#a3a8c9" stroke-width="4"/></g>
    <path data-path stroke="#ffc861" stroke-opacity=".45" fill="none"/><circle data-p1 r="6" fill="#ffc861"/>
    <text x="400" y="270" text-anchor="middle" fill="#a3a8c9" font-size="13">${(lang === 'ht' ? 'k ap deplase' : es ? 'en movimiento' : 'moving')}: <tspan data-n1>0</tspan></text></svg>
    <div class="ctl">${slider('lc-b', (lang === 'ht' ? 'Vitès (fraksyon c)' : es ? 'Velocidad (fracción de c)' : 'Speed (fraction of c)'), 0, 0.95, 0.01, S.beta)}</div>
    <div class="kread" data-read></div><p class="k-sr" aria-live="off" data-desc></p></div>`;
  const q = s => el.querySelector(s); let y0 = 40, d0 = 1, y1 = 40, d1 = 1, xm = 200, n0 = 0, n1 = 0, raf = 0, last = 0, pts = [];
  const vis = 120; // pixels per second for light
  function readings() { const g = 1 / Math.sqrt(1 - S.beta ** 2); return { 'v/c': S.beta.toFixed(2), γ: g.toFixed(3), [(lang === 'ht' ? 'tik kanpe' : es ? 'tics en reposo' : 'rest ticks')]: n0, [(lang === 'ht' ? 'tik an mouvman' : es ? 'tics en movimiento' : 'moving ticks')]: n1, [(lang === 'ht' ? 'rapò' : es ? 'cociente' : 'ratio')]: n1 ? (n0 / n1).toFixed(2) : '—' }; }
  function loop(now) {
    raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; if (reduced()) return;
    const vy1 = vis * Math.sqrt(1 - S.beta ** 2), vx = vis * S.beta;
    y0 += d0 * vis * dt; if (y0 > 240 || y0 < 40) { d0 *= -1; y0 = Math.min(240, Math.max(40, y0)); if (d0 < 0) n0++; }
    y1 += d1 * vy1 * dt; if (y1 > 240 || y1 < 40) { d1 *= -1; y1 = Math.min(240, Math.max(40, y1)); if (d1 < 0) n1++; }
    xm += vx * dt; if (xm > 600) { xm -= 420; pts = []; }
    pts.push([xm, y1]); if (pts.length > 400) pts.shift();
    q('[data-p0]').setAttribute('cy', y0); q('[data-p1]').setAttribute('cx', xm); q('[data-p1]').setAttribute('cy', y1);
    q('[data-mv]').setAttribute('transform', `translate(${xm},0)`); q('[data-path]').setAttribute('d', pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(''));
    q('[data-n0]').textContent = n0; q('[data-n1]').textContent = n1;
    q('[data-read]').innerHTML = Object.entries(readings()).map(([k, v]) => `<div>${esc(k)}<b>${esc(v)}</b></div>`).join('');
  }
  const inp = q('#lc-b'); const show = () => q('#lc-b-v').textContent = (+inp.value).toFixed(2) + ' c'; show();
  inp.addEventListener('input', () => { S.beta = +inp.value; show(); n0 = n1 = 0; y0 = y1 = 40; d0 = d1 = 1; xm = 200; pts = []; onState?.({ ...S }); });
  q('[data-read]').innerHTML = Object.entries(readings()).map(([k, v]) => `<div>${esc(k)}<b>${esc(v)}</b></div>`).join('');
  raf = requestAnimationFrame(loop);
  return { readings, state: () => ({ ...S }), destroy: () => cancelAnimationFrame(raf) };
}

// ---------------- Spectrum: wavelength, frequency, photon energy ----------------
export function spectrum(el, state = {}, { lang = 'en', onState } = {}) {
  const es = lang === 'es'; const S = { lam: +(state.lam ?? 550) }; const H = 6.62607015e-34, EV = 1.602176634e-19;
  el.innerHTML = `<div class="ksim"><svg viewBox="0 0 600 180" role="group" aria-label="${(lang === 'ht' ? 'Vag limyè' : es ? 'Onda de luz' : 'Light wave')}"><rect width="600" height="180" fill="#070815"/><path data-w data-c="light" tabindex="0" role="button" aria-label="${(lang === 'ht' ? 'Vag limyè' : es ? 'Onda de luz' : 'Light wave')}" fill="none" stroke-width="3"/><rect data-sw data-c="light" x="520" y="20" width="60" height="140" rx="8" tabindex="0" role="button" aria-label="${(lang === 'ht' ? 'Echantiyon koulè' : es ? 'Color' : 'Colour swatch')}"/></svg>
   <div class="ctl">${slider('sp-l', (lang === 'ht' ? 'Longè vag (nm)' : es ? 'Longitud de onda (nm)' : 'Wavelength (nm)'), 380, 750, 1, S.lam)}</div><div class="kread" data-read></div></div>`;
  const q = s => el.querySelector(s);
  function rgb(l) { let r = 0, g = 0, b = 0; if (l < 440) { r = (440 - l) / 60; b = 1; } else if (l < 490) { g = (l - 440) / 50; b = 1; } else if (l < 510) { g = 1; b = (510 - l) / 20; } else if (l < 580) { r = (l - 510) / 70; g = 1; } else if (l < 645) { r = 1; g = (645 - l) / 65; } else r = 1;
    const f = l < 420 ? 0.3 + 0.7 * (l - 380) / 40 : l > 700 ? 0.3 + 0.7 * (750 - l) / 50 : 1; return `rgb(${[r, g, b].map(v => Math.round(255 * Math.max(0, v) * f)).join(',')})`; }
  function readings() { const lam = S.lam * 1e-9, f = C / lam, E = H * f; return { λ: S.lam + ' nm', f: fmt(f, 4) + ' Hz', E: fmt(E, 4) + ' J', 'E (eV)': (E / EV).toFixed(3) + ' eV' }; }
  function draw() { const col = rgb(S.lam), k = 2 * Math.PI / (S.lam / 6); let d = ''; for (let x = 10; x <= 500; x += 2) d += (x === 10 ? 'M' : 'L') + x + ',' + (90 + 55 * Math.sin(k * x)).toFixed(1); q('[data-w]').setAttribute('d', d); q('[data-w]').setAttribute('stroke', col); q('[data-sw]').setAttribute('fill', col);
    q('[data-read]').innerHTML = Object.entries(readings()).map(([kk, v]) => `<div>${esc(kk)}<b>${esc(v)}</b></div>`).join(''); }
  const inp = q('#sp-l'); const show = () => q('#sp-l-v').textContent = inp.value + ' nm';
  inp.addEventListener('input', () => { S.lam = +inp.value; show(); draw(); onState?.({ ...S }); }); show(); draw();
  return { readings, state: () => ({ ...S }), destroy: () => {} };
}
export const SIMS = { orbit2d, lightclock, spectrum };
