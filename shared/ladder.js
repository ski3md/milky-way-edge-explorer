// Scale ladder for the Milky Way Explorer: three extra scenes that share the Explorer's camera and controls.
//   near   Sun's neighbourhood. 1 unit = 1 light-year. x toward the galactic centre, z (scene −z) the way the Sun orbits, y north.
//   solar  Solar system.        1 unit = 1 au. Ecliptic plane flat; planets where they really are on the simulated date.
//   planet One planet.          1 unit = 1,000 km. True relative sizes; Earth drawn alongside at the same scale.
// Distances are true at every level. Planets and stars are drawn as dots that stay a few pixels wide, much larger than real,
// so they can be found; the labels say so.
import * as D from './ladderdata.js';

export function makeLadder(THREE, renderer) {
  const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.45, 'rgba(255,255,255,.95)'); r.addColorStop(0.7, 'rgba(255,255,255,.25)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const toScene = (x, y, z) => new THREE.Vector3(x, z, -y); // right-handed frame (x, y, z) → scene, with "north" up
  function dot(pos, col, px) { const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([pos.x, pos.y, pos.z], 3));
    const m = new THREE.PointsMaterial({ color: col, size: px, sizeAttenuation: false, map: dotTex, transparent: true, depthWrite: false }); return new THREE.Points(g, m); }
  function cloud(n, place, col, px, op) { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const v = place(i); a.set([v.x, v.y, v.z], i * 3); }
    return new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(a, 3)), new THREE.PointsMaterial({ color: col, size: px, sizeAttenuation: false, map: dotTex, transparent: true, opacity: op, depthWrite: false })); }
  function line(pts, col, op = 1, dashed = false) { const g = new THREE.BufferGeometry().setFromPoints(pts);
    const m = dashed ? new THREE.LineDashedMaterial({ color: col, transparent: true, opacity: op, dashSize: 1, gapSize: 1 }) : new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: op });
    const l = new THREE.Line(g, m); if (dashed) l.computeLineDistances(); return l; }
  const ring = (r, col, op, n = 128) => line(Array.from({ length: n + 1 }, (_, k) => new THREE.Vector3(r * Math.cos(k / n * 2 * Math.PI), 0, r * Math.sin(k / n * 2 * Math.PI))), col, op);
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(11); // fixed seed: the same picture each visit
  const shell = (r0, r1) => { const u = rnd() * 2 - 1, ph = rnd() * 2 * Math.PI, r = r0 + (r1 - r0) * Math.cbrt(rnd()), s = Math.sqrt(1 - u * u); return new THREE.Vector3(r * s * Math.cos(ph), r * u, r * s * Math.sin(ph)); };

  const L = { near: [], solar: [], planet: [] }; // labels per level: { t, cls, p(), on(), act? }
  const lab = (lv, t, p, o = {}) => { const l = { t, p, on: o.on || (() => true), cls: o.cls || '', act: o.act, aria: o.aria }; L[lv].push(l); return l; };

  // ---------- Sun's neighbourhood ----------
  const near = new THREE.Scene(); near.background = new THREE.Color(0x03050d);
  near.add(dot(new THREE.Vector3(), 0xffe066, 11));
  [5, 10].forEach(r => near.add(ring(r, 0x6b7bb8, 0.35)));
  const NEAR = D.NEAR.map(s => { const g = D.galactic(s), p = toScene(g.x, g.y, g.z); return { ...s, ...g, p }; });
  for (const s of NEAR) {
    const brown = 'LTY'.includes(s.cls[0]);
    near.add(dot(s.p, new THREE.Color(D.starColour(s.cls)), brown ? 5 : s.cls[0] === 'A' || s.cls[0] === 'F' ? 10 : s.cls[0] === 'G' || s.cls[0] === 'K' ? 8 : 6));
    near.add(line([s.p, new THREE.Vector3(s.p.x, 0, s.p.z)], 0x6b7bb8, 0.35)); // drop-line to the galactic plane: shows above or below
    lab('near', `${s.name} · ${s.ly.toFixed(1)} ly`, () => s.p, { cls: 'star' });
  }
  const gcDir = new THREE.Vector3(1, 0, 0), orbDir = new THREE.Vector3(0, 0, -1);
  near.add(new THREE.ArrowHelper(gcDir, new THREE.Vector3(10.5, 0, 0), 3, 0xff8a5c, 0.9, 0.55));
  near.add(new THREE.ArrowHelper(orbDir, new THREE.Vector3(0, 0, -10.5), 3, 0x4ff0d2, 0.9, 0.55));
  lab('near', 'Toward the galactic centre · 26,000 ly', () => new THREE.Vector3(14, 0.6, 0), { cls: 'gc' });
  lab('near', "The Sun's direction of travel around the galaxy", () => new THREE.Vector3(0, 0.6, -14), { cls: 'edge' });
  // Oort Cloud: a shell of comets around the Sun, inner edge 2,000–5,000 au, outer edge 10,000–100,000 au (0.03–1.6 ly).
  const oortLy = [D.BELTS.oortIn[0] / D.AU_PER_LY, D.BELTS.oortOut[1] / D.AU_PER_LY];
  near.add(cloud(2500, () => shell(0.08, oortLy[1]), 0x9ab4ff, 1.5, 0.45));
  lab('near', 'Oort Cloud (estimated extent)', () => new THREE.Vector3(0, 1.5, 0), { cls: 'dim' });
  const sunNear = lab('near', 'Sun · enter the solar system', () => new THREE.Vector3(0, 0, 0), { cls: 'sun', act: 'solar' });

  // ---------- Solar system ----------
  const solar = new THREE.Scene(); solar.background = new THREE.Color(0x03050d);
  solar.add(dot(new THREE.Vector3(), 0xffe066, 14));
  lab('solar', 'Sun', () => new THREE.Vector3(0, 0, 0), { cls: 'sun' });
  const BODIES = [...Object.keys(D.PLANET_ELEM), ...D.DWARFS.map(d => d.id)];
  const NAMES = { mercury: 'Mercury', venus: 'Venus', earth: 'Earth', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn', uranus: 'Uranus', neptune: 'Neptune', ...Object.fromEntries(D.DWARFS.map(d => [d.id, d.name])) };
  const orbits = {}, dots = {}, pos = {};
  for (const id of BODIES) {
    const dw = !D.PLANET_ELEM[id], f = D.FACTS[id];
    orbits[id] = line(D.orbitPath(id, D.jdNow()).map(p => toScene(...p)), new THREE.Color(f.col), dw ? 0.45 : 0.6, dw);
    if (dw) { orbits[id].material.dashSize = 0.6; orbits[id].material.gapSize = 0.6; orbits[id].computeLineDistances(); }
    solar.add(orbits[id]); dots[id] = dot(new THREE.Vector3(), new THREE.Color(f.col), dw ? 6 : 8); solar.add(dots[id]); pos[id] = new THREE.Vector3();
    lab('solar', NAMES[id], () => pos[id], { cls: dw ? 'dwarf' : 'planet', act: 'planet:' + id, on: () => !dw || SOL.dwarfs, aria: `${NAMES[id]}: open the ${dw ? 'dwarf planet' : 'planet'}` });
  }
  const belt = ([r0, r1], n, imax, col, px, op) => cloud(n, () => { const r = r0 + (r1 - r0) * rnd(), th = rnd() * 2 * Math.PI, i = (rnd() * 2 - 1) * imax * Math.PI / 180;
    return new THREE.Vector3(r * Math.cos(th), r * Math.sin(i) * Math.sin(th), r * Math.sin(th) * Math.cos(i)); }, col, px, op);
  const ast = belt(D.BELTS.asteroid, 3000, 15, 0xb9aa98, 1.6, 0.55), kui = belt(D.BELTS.kuiper, 2500, 20, 0x9ab4ff, 1.6, 0.5);
  const oort = cloud(3000, () => shell(D.BELTS.oortIn[0], D.BELTS.oortIn[1]), 0x9ab4ff, 1.5, 0.4);
  solar.add(ast, kui, oort);
  lab('solar', 'Main asteroid belt', () => new THREE.Vector3(-2.7, 0.9, 0), { cls: 'dim', on: () => SOL.belts });
  lab('solar', 'Kuiper Belt', () => new THREE.Vector3(0, 3, -42), { cls: 'dim', on: () => SOL.belts });
  lab('solar', 'Inner edge of the Oort Cloud (estimated 2,000–5,000 au)', () => new THREE.Vector3(0, 2000, 0), { cls: 'dim', on: () => SOL.belts });
  const SOL = { jd: D.jdNow(), rate: 7, paused: false, dwarfs: true, belts: true };
  function setSolarLayers() { for (const d of D.DWARFS) { orbits[d.id].visible = dots[d.id].visible = SOL.dwarfs; } ast.visible = kui.visible = oort.visible = SOL.belts; }

  // ---------- One planet ----------
  const planet = new THREE.Scene(); planet.background = new THREE.Color(0x03050d);
  planet.add(new THREE.AmbientLight(0xffffff, 0.18)); const sunLight = new THREE.DirectionalLight(0xffffff, 2.2); planet.add(sunLight);
  const PL = { id: 'earth', spin: 0, rate: 2 }; // rate: simulated hours per second
  const tilted = new THREE.Group(), body = new THREE.Group(); tilted.add(body); planet.add(tilted);
  const cmp = new THREE.Group(); planet.add(cmp); // Earth at the same scale, for comparison
  function bandTex(col) { const c = document.createElement('canvas'); c.width = 8; c.height = 256; const g = c.getContext('2d'); const base = new THREE.Color(col);
    for (let y = 0; y < 256; y++) { const k = 0.82 + 0.18 * Math.sin(y / 256 * Math.PI * 14 + Math.sin(y / 9)) ; g.fillStyle = '#' + base.clone().multiplyScalar(k).getHexString(); g.fillRect(0, y, 8, 1); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  function sphere(id) { const f = D.FACTS[id], r = f.d / 2 / 1000;
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 48), new THREE.MeshStandardMaterial({ color: f.bands ? 0xffffff : f.col, map: f.bands ? bandTex(f.col) : null, roughness: 0.9 })); return m; }
  const axisLine = r => line([new THREE.Vector3(0, -r * 1.5, 0), new THREE.Vector3(0, r * 1.5, 0)], 0xffffff, 0.5);
  const planetLab = lab('planet', '', () => new THREE.Vector3(0, D.FACTS[PL.id].d / 2 / 1000 * 1.15, 0), { cls: 'planet' });
  const earthLab = lab('planet', 'Earth, same scale', () => cmp.position.clone().add(new THREE.Vector3(0, 7.5, 0)), { cls: 'dim', on: () => PL.id !== 'earth' });
  function setPlanet(id) {
    PL.id = id; const f = D.FACTS[id], r = f.d / 2 / 1000;
    body.clear(); cmp.clear(); body.add(sphere(id)); tilted.rotation.set(0, 0, -(f.tilt || 0) * Math.PI / 180);
    tilted.children.filter(c => c !== body).forEach(c => tilted.remove(c)); if (f.tilt !== undefined) tilted.add(axisLine(r)); // spin axis, tilted by the real obliquity (not drawn where the tilt is unknown)
    if (id === 'saturn') { const g = new THREE.RingGeometry(D.SATURN_RINGS[0] / 1000, D.SATURN_RINGS[1] / 1000, 128); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xe8d9a8, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })); m.rotation.x = Math.PI / 2; tilted.add(m); }
    if (id !== 'earth') { cmp.add(sphere('earth')); cmp.position.set(-(r + 6.378 * 1.8 + Math.max(2, r * 0.25)) * (id === 'saturn' ? 2.3 : 1), 0, 0); }
    planetLab.t = NAMES[id]; planetLab.el && (planetLab.el.textContent = NAMES[id]);
    return f;
  }

  // ---------- Per-frame updates ----------
  function update(lv, dt, camera) {
    if (lv === 'solar') {
      if (!SOL.paused) SOL.jd += SOL.rate * dt;
      if (SOL.jd > JD_MAX || SOL.jd < JD_MIN) { SOL.jd = Math.min(JD_MAX, Math.max(JD_MIN, SOL.jd)); SOL.paused = true; SOL.onLimit && SOL.onLimit(); } // JPL Table 1 holds for 1800–2050
      for (const id of BODIES) { pos[id].copy(toScene(...D.position(id, SOL.jd))); dots[id].geometry.attributes.position.setXYZ(0, pos[id].x, pos[id].y, pos[id].z); dots[id].geometry.attributes.position.needsUpdate = true; }
    }
    if (lv === 'planet') {
      const f = D.FACTS[PL.id]; if (!PL.paused) PL.spin += dt * PL.rate / Math.abs(f.rot || 24) * 2 * Math.PI; // the tilt (over 90° for Venus, Uranus, Pluto) already makes those spin backward body.rotation.y = PL.spin;
      const sp = toScene(...D.position(PL.id, SOL.jd)).normalize().negate(); sunLight.position.copy(sp.multiplyScalar(1000)); // light from the real Sun direction
      if (cmp.children[0]) cmp.children[0].rotation.y = PL.spin * Math.abs(f.rot || 24) / 23.9;
    }
  }
  // Default camera for each level: position, target, and the zoom limits (scene units).
  const JD_MIN = 2378496.5, JD_MAX = 2470172.5; // 1800-01-01 and 2050-12-31
  function view(lv, aspect = 1.6) {
    if (lv === 'near') return { pos: new THREE.Vector3(-22, 18, 18), target: new THREE.Vector3(0, 0, 0), min: 0.05, max: 60 };
    if (lv === 'solar') return { pos: new THREE.Vector3(-14, 34, 38), target: new THREE.Vector3(0, 0, 0), min: 0.05, max: 3000 };
    const r = D.FACTS[PL.id].d / 2 / 1000, d = (r * (PL.id === 'saturn' ? 7 : 4.2) + (PL.id !== 'earth' ? 10 : 0)) / Math.min(1, aspect * 0.9); // narrow screens: step back so Earth stays in view
    return { pos: new THREE.Vector3(d * 0.25, d * 0.25, d), target: new THREE.Vector3(PL.id !== 'earth' ? -(r + 8) * 0.5 : 0, 0, 0), min: r * 1.3, max: Math.max(400, r * 40) };
  }
  setSolarLayers(); setPlanet('earth');
  return { scenes: { near, solar, planet }, labels: L, update, view, setPlanet, SOL, PL, setSolarLayers, pos, NAMES, BODIES, NEAR, sunNear };
}
