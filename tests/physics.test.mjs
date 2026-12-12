// Run: node --test tests/
// Each acceptance criterion (assertion) checks a formula against an independently known value.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../shared/physics.js';

const near = (got, want, relTol, msg) => assert.ok(Math.abs(got - want) <= Math.abs(want) * relTol, `${msg}: got ${got}, want ${want} ±${relTol * 100}%`);
const close = (got, want, absTol, msg) => assert.ok(Math.abs(got - want) <= absTol, `${msg}: got ${got}, want ${want} ±${absTol}`);

test('unit conversions', () => {
  near(P.KMS_TO_KLY_PER_MYR, 0.003336, 0.002, '1 km/s in kly per Myr');
  near(P.M_SEC_PER_SUN, 4.926e-6, 0.002, 'GM☉/c³');
  near(P.M_METRE_PER_SUN, 1477, 0.002, 'GM☉/c²');
});

test('Milky Way rotation model', () => {
  close(P.vFlat(26), 230, 1, 'flat speed at Sun');
  close(P.vVis(26), 164, 2, 'visible-only speed at Sun (value shown on page)');
  close(P.periodMyr(230, 26), 213, 2, 'Sun orbital period in the model');
  const m = P.enclosedMassSuns(230, 26);
  assert.ok(m > 9e10 && m < 1.1e11, `mass inside Sun's orbit ≈1e11 Suns, got ${m.toExponential(2)}`);
  near(P.lightTravelYears(2500), 2.5e6, 1e-9, 'light travel time to Andromeda');
});

test('ultralight dark matter clock model', () => {
  near(P.SQRT2RHO_EV2, 2.48e-3, 0.01, '√(2ρ) for 0.4 GeV/cm³');
  near(P.dmPeriodSeconds(1e-21) / 86400, 47.9, 0.01, 'period at 1e-21 eV in days');
  near(P.dmShiftAmplitude(1, 1e-21, 1e28), 2.48e-19, 0.01, 'amplitude, atomic clock, Λ=1e28 GeV');
  near(P.dmShiftAmplitude(1e4, 1e-21, 1e28) / P.dmShiftAmplitude(1, 1e-21, 1e28), 1e4, 1e-9, 'sensitivity scales with K');
});

test('Kerr black hole radii (Bardeen, Press & Teukolsky 1972)', () => {
  const s = P.kerr(0);
  close(s.rH, 2, 1e-9, 'Schwarzschild horizon'); close(s.rI, 6, 1e-9, 'Schwarzschild ISCO'); close(s.rP, 3, 1e-9, 'photon sphere');
  close(P.kerr(0.5).rI, 4.233, 0.002, 'ISCO a=0.5 prograde');
  close(P.kerr(0.998).rI, 1.237, 0.005, 'ISCO a=0.998 (Thorne limit)');
  close(P.kerr(0.998).rH, 1.063, 0.001, 'horizon a=0.998');
  close(P.staticClockRate(3), 0.5774, 1e-4, 'static clock rate at 3M');
  close(P.kerr(0).shadow, 5.196, 0.001, 'shadow radius 3√3 M');
});

test('tides and Hawking temperature', () => {
  const stellar = P.tidalG(2, 10);
  assert.ok(stellar > 1e7 && stellar < 3e7, `10-Sun horizon tide ~2e7 g, got ${stellar.toExponential(2)}`);
  assert.ok(P.tidalG(2, 4e6) < 0.01, 'Sgr A* horizon tide is negligible');
  const r10g = Math.cbrt(2 * P.C ** 2 * 2 / (10 * 9.81 * (10 * P.M_METRE_PER_SUN) ** 2));
  close(r10g, 256, 3, 'radius where tide reaches 10 g for 10 Suns (page says ~250 M)');
  near(P.hawkingKelvin(1), 6.17e-8, 1e-9, 'Hawking T for 1 Sun');
});

test('sky coordinates: equatorial → galactic', () => {
  const sgr = P.equatorialToGalactic(P.hms(17, 45, 40.04), P.dms(-29, 0, 28.2));
  close(sgr.l > 180 ? sgr.l - 360 : sgr.l, -0.056, 0.02, 'Sgr A* l'); close(sgr.b, -0.046, 0.02, 'Sgr A* b');
  const m31 = P.equatorialToGalactic(P.hms(0, 42, 44.3), P.dms(41, 16, 9));
  close(m31.l, 121.17, 0.05, 'M31 l'); close(m31.b, -21.57, 0.05, 'M31 b');
  const ngp = P.equatorialToGalactic(192.85948, 27.12825);
  close(ngp.b, 90, 1e-6, 'north galactic pole');
});

test('galactic → scene placement is consistent with the galaxy page', () => {
  const th = 0.785, sun = { x: 26 * Math.cos(th), z: 26 * Math.sin(th) };
  const gc = P.galacticToScene(0, 0, 26, sun);
  close(Math.hypot(gc.x, gc.y, gc.z), 0, 1e-9, 'l=0, d=26 kly lands on the Galactic Center');
  const ahead = P.galacticToScene(90, 0, 1, sun), dir = -1;
  close(ahead.x - sun.x, dir * -Math.sin(th), 1e-9, 'l=90 is the direction the Sun moves (x)');
  close(ahead.z - sun.z, dir * Math.cos(th), 1e-9, 'l=90 is the direction the Sun moves (z)');
  close(P.galacticToScene(0, 90, 1, sun).y, -1, 1e-9, 'north galactic pole is scene −y');
});

test('catalogue positions convert to the known galactic coordinates (cross-check of hand-entered values)', async () => {
  const { STARS, GALAXIES, COALSACK } = await import('../shared/sky.js');
  const want = { acrux: [300.13, -0.36], 'alpha-cen': [315.73, -0.68], 'beta-cen': [311.77, 1.25], antares: [351.95, 15.06], adhara: [239.83, -11.33], shaula: [351.74, -2.21],
    lmc: [280.47, -32.89], smc: [302.80, -44.30], m31: [121.17, -21.57], m33: [133.61, -31.33], 'sgr-dsph': [5.57, -14.17] };
  for (const o of [...STARS, ...GALAXIES]) if (want[o.id]) {
    let dl = Math.abs(o.l - want[o.id][0]); dl = Math.min(dl, 360 - dl);
    assert.ok(dl < 0.4 && Math.abs(o.b - want[o.id][1]) < 0.4, `${o.id}: got l=${o.l.toFixed(2)} b=${o.b.toFixed(2)}`);
  }
  assert.ok(Math.abs(COALSACK.l - 301) < 2 && Math.abs(COALSACK.b + 1) < 2, `Coalsack near l=301, b=-1: ${COALSACK.l.toFixed(1)}, ${COALSACK.b.toFixed(1)}`);
});

test('Local Group galaxies are placed at their catalogue distance and direction from the Sun', async () => {
  const { GALAXIES } = await import('../shared/sky.js');
  const sun = { x: 26 * Math.cos(0.785), z: 26 * Math.sin(0.785) };
  for (const g of GALAXIES) {
    const p = P.galacticToScene(g.l, g.b, g.dKly, sun);
    close(Math.hypot(p.x - sun.x, p.y, p.z - sun.z), g.dKly, 1e-6, `${g.id} distance from Sun`);
    close(-p.y / g.dKly, Math.sin(g.b * Math.PI / 180), 1e-9, `${g.id} latitude (scene +y = south)`);
  }
});

test('clock split, light stretching and model energy (black hole instruments)', () => {
  const s3 = P.clockSplit(3, 0);
  close(s3.total, Math.sqrt(1 / 3), 1e-12, 'hovering at 3 M: 57.7% (lesson text says about 58%)');
  const s = P.clockSplit(10, 0.6);
  close(s.gravity, Math.sqrt(0.8), 1e-12, 'gravity factor at 10 M'); close(s.speed, 0.8, 1e-12, 'speed factor at 0.6 c'); close(s.total, s.gravity * s.speed, 1e-12, 'factors multiply');
  close(P.stretchedNm(530, 0.5), 1060, 1e-12, 'half-speed clock doubles wavelength');
  assert.equal(P.stretchedNm(530, 0), Infinity);
  // energy is conserved along a coasting orbit in the model potential (velocity-Verlet, no thrust)
  const rs = 2; let x = 20, z = 0, vx = 0, vz = 0.8 * Math.sqrt(20) / (20 - rs);
  const acc = (x, z) => { const r = Math.hypot(x, z), g = -1 / ((r - rs) ** 2) / r; return [g * x, g * z]; };
  const E0 = P.pnEnergy(20, Math.hypot(vx, vz), rs).total; let [ax, az] = acc(x, z), Emax = 0;
  for (let i = 0; i < 200000; i++) { const h = 0.01; vx += ax * h / 2; vz += az * h / 2; x += vx * h; z += vz * h; [ax, az] = acc(x, z); vx += ax * h / 2; vz += az * h / 2;
    if (i % 1000 === 0) Emax = Math.max(Emax, Math.abs(P.pnEnergy(Math.hypot(x, z), Math.hypot(vx, vz), rs).total / E0 - 1)); }
  assert.ok(Emax < 1e-4, `energy drift ${Emax}`);
  // pull: 10-Sun hole at 20 M, rs = 2 M → GM/(18 M)² in g
  near(P.pnPullG(20, 2, 10), (P.C ** 2 / (10 * P.M_METRE_PER_SUN)) / 324 / 9.81, 1e-12, 'pull in g');
  assert.deepEqual(P.wavelengthRGB(800), null); assert.ok(P.wavelengthRGB(530)[1] > 200, 'green is green');
});

test('GPS satellite clock gain matches Ashby (2003): about 38 µs/day', async () => {
  const { evaluate } = await import('../shared/equations.js');
  const R = JSON.parse((await import('node:fs')).readFileSync(new URL('../concepts/registry.json', import.meta.url)));
  const eq = R.equations.find(e => e.id === 'gps-drift');
  const d = evaluate(eq, { r: 26561000 });
  assert.ok(Math.abs(d - 38.5) < 0.5, `GPS drift ${d}`);
  // the two parts: gravity ≈ +45.7, speed ≈ −7.2 µs/day
  const GM = 6.674e-11 * 5.972e24, c = 2.998e8;
  near(GM / c ** 2 * (1 / 6371000 - 1 / 26561000) * 86400e6, 45.7, 0.01, 'gravity part'); near(GM / (2 * 26561000 * c ** 2) * 86400e6, 7.2, 0.01, 'speed part');
});

test('solar system: integrated orbits reproduce NASA years; tides and seasons formulas', async () => {
  const S = await import('../shared/solar.js');
  for (const p of S.PLANETS) { const s = S.startAtPerihelion(p), w = p.w * Math.PI / 180, h = Math.min(p.T / 2000, 0.002); let t = 0, last = 0; const tol = p.a < 2 ? 0.002 : 0.01;
    for (;;) { S.verlet(s, h); t += h; const rel = ((Math.atan2(s.y, s.x) - w) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI); if (rel < last - Math.PI) break; last = rel; }
    assert.ok(Math.abs(t * S.YEAR_D / p.Td - 1) < tol, `${p.id}: model ${t * S.YEAR_D} d vs NASA ${p.Td} d`); }
  near(S.tidalAccel(S.MOON.M, S.MOON.d), 1.099e-6, 0.002, 'Moon tidal acceleration'); near(S.tidalAccel(S.SUN.M, S.SUN.d) / S.tidalAccel(S.MOON.M, S.MOON.d), 0.46, 0.01, 'Sun/Moon tide ratio');
  close(S.dayLengthHours(0, 23.44), 12, 1e-9, 'equator 12 h'); near(S.dayLengthHours(36.2, 23.44), 14.467, 0.001, 'Nashville June'); assert.equal(S.dayLengthHours(70, 23.44), 24); assert.equal(S.dayLengthHours(70, -23.44), 0);
  close(S.noonAltitude(36.2, 23.44), 77.24, 1e-9, 'noon altitude'); close(S.declination(80), 0, 1e-9, 'equinox');
});
