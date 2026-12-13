// Data for the Milky Way Explorer's scale ladder: Milky Way → Sun's neighbourhood → Solar system → one planet.
// Every number below comes from the source named beside it. Nothing here is drawn to a made-up scale.

// ---------- Sun's neighbourhood: every star system within 12 light-years ----------
// Source: "List of nearest stars", Wikipedia (main table, retrieved 2026-12-13), which compiles RECONS, Gaia DR3 and
// Hipparcos parallaxes. Position: right ascension (hours, minutes, seconds) and declination (degrees, arcmin, arcsec), J2000.
// n = number of stars in the system; cls = spectral class of the brightest member.
export const NEAR_SRC = 'https://en.wikipedia.org/wiki/List_of_nearest_stars';
export const NEAR = [
  { id: 'acen', name: 'Alpha Centauri', ly: 4.3441, ra: [14, 39, 36.5], dec: [-60, 50, 2], cls: 'G2V', n: 3, note: 'Proxima Centauri, the closest single star (4.25 ly), is part of this system' },
  { id: 'barnard', name: "Barnard's Star", ly: 5.9629, ra: [17, 57, 48.5], dec: [4, 41, 36], cls: 'M4.0Ve', n: 1 },
  { id: 'luhman16', name: 'Luhman 16', ly: 6.5102, ra: [10, 49, 18.9], dec: [-53, 19, 10], cls: 'L8', n: 2, note: 'two brown dwarfs' },
  { id: 'wise0855', name: 'WISE 0855−0714', ly: 7.430, ra: [8, 55, 10.8], dec: [-7, 14, 43], cls: 'Y4', n: 1, note: 'a brown dwarf' },
  { id: 'wolf359', name: 'Wolf 359', ly: 7.856, ra: [10, 56, 29.2], dec: [7, 0, 53], cls: 'M6.0V', n: 1 },
  { id: 'lalande', name: 'Lalande 21185', ly: 8.3044, ra: [11, 3, 20.2], dec: [35, 58, 12], cls: 'M2.0V', n: 1 },
  { id: 'sirius', name: 'Sirius', ly: 8.7094, ra: [6, 45, 8.9], dec: [-16, 42, 58], cls: 'A1V', n: 2, note: 'the brightest star in our night sky, with a white dwarf companion' },
  { id: 'gl65', name: 'Gliese 65 (BL and UV Ceti)', ly: 8.770, ra: [1, 39, 1.3], dec: [-17, 57, 1], cls: 'M5.5Ve', n: 2 },
  { id: 'ross154', name: 'Ross 154', ly: 9.7063, ra: [18, 49, 49.4], dec: [-23, 50, 10], cls: 'M3.5Ve', n: 1 },
  { id: 'ross248', name: 'Ross 248', ly: 10.3057, ra: [23, 41, 54.7], dec: [44, 10, 30], cls: 'M5.5Ve', n: 1 },
  { id: 'epseri', name: 'Epsilon Eridani', ly: 10.4749, ra: [3, 32, 55.8], dec: [-9, 27, 30], cls: 'K2V', n: 1 },
  { id: 'gl887', name: 'Gliese 887', ly: 10.7241, ra: [23, 5, 52.0], dec: [-35, 51, 11], cls: 'M0.5V', n: 1 },
  { id: 'ross128', name: 'Ross 128', ly: 11.0074, ra: [11, 47, 44.4], dec: [0, 48, 16], cls: 'M4.0Vn', n: 1 },
  { id: 'ezaqr', name: 'EZ Aquarii', ly: 11.109, ra: [22, 38, 33.4], dec: [-15, 17, 57], cls: 'M5.0Ve', n: 3 },
  { id: '61cyg', name: '61 Cygni', ly: 11.4039, ra: [21, 6, 53.9], dec: [38, 44, 58], cls: 'K5.0V', n: 2 },
  { id: 'procyon', name: 'Procyon', ly: 11.463, ra: [7, 39, 18.1], dec: [5, 13, 30], cls: 'F5IV–V', n: 2, note: 'with a white dwarf companion' },
  { id: 'struve2398', name: 'Struve 2398', ly: 11.4908, ra: [18, 42, 46.7], dec: [59, 37, 49], cls: 'M3.0V', n: 2 },
  { id: 'groom34', name: 'Groombridge 34', ly: 11.6191, ra: [0, 18, 22.9], dec: [44, 1, 23], cls: 'M1.5V', n: 2 },
  { id: 'dxcnc', name: 'DX Cancri', ly: 11.6797, ra: [8, 29, 49.5], dec: [26, 46, 37], cls: 'M6.5Ve', n: 1 },
  { id: 'epsind', name: 'Epsilon Indi', ly: 11.8670, ra: [22, 3, 21.7], dec: [-56, 47, 10], cls: 'K5Ve', n: 3, note: 'a star and two brown dwarfs' },
  { id: 'tauceti', name: 'Tau Ceti', ly: 11.9118, ra: [1, 44, 4.1], dec: [-15, 56, 15], cls: 'G8.5Vp', n: 1 },
  { id: 'gj1061', name: 'GJ 1061', ly: 11.9839, ra: [3, 35, 59.7], dec: [-44, 30, 45], cls: 'M5.5V', n: 1 }];

// Equatorial (J2000) → galactic rotation matrix (the standard IAU definition, as tabulated by Hipparcos, ESA SP-1200 Vol. 1 §1.5.3).
const T_EQ_GAL = [[-0.0548755604, -0.8734370902, -0.4838350155], [0.4941094279, -0.4448296300, 0.7469822445], [-0.8676661490, -0.1980763734, 0.4559837762]];
const D2R = Math.PI / 180;
export function galactic(s) { // → { l, b } in degrees, and x (toward the galactic centre), y (toward l = 90°, the way the Sun orbits), z (north)
  const a = (s.ra[0] + s.ra[1] / 60 + s.ra[2] / 3600) * 15 * D2R, sg = s.dec[0] < 0 || Object.is(s.dec[0], -0) ? -1 : 1;
  const d = sg * (Math.abs(s.dec[0]) + s.dec[1] / 60 + s.dec[2] / 3600) * D2R;
  const e = [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
  const g = T_EQ_GAL.map(r => r[0] * e[0] + r[1] * e[1] + r[2] * e[2]);
  const l = (Math.atan2(g[1], g[0]) / D2R + 360) % 360, b = Math.asin(g[2]) / D2R;
  return { l, b, x: g[0] * s.ly, y: g[1] * s.ly, z: g[2] * s.ly };
}
// Colour by spectral class (approximate apparent colour; an illustration, not a measurement).
export function starColour(cls) {
  const c = cls[0];
  return { O: '#9bb0ff', B: '#aabfff', A: '#e4ecff', F: '#fbf8ff', G: '#fff1c4', K: '#ffd2a1', M: '#ffb08a', L: '#c46a4a', T: '#a0526a', Y: '#7a4a6a' }[c] || '#ffffff';
}

// ---------- Solar system ----------
// Major planets: JPL "Approximate Positions of the Planets", Table 1 (valid 1800–2050), E. M. Standish, values at J2000 and
// rates per century. Earth uses the Earth–Moon barycentre. Elements: a (au), e, I, L (mean longitude), wbar (longitude of
// perihelion), node (longitude of ascending node), angles in degrees.
export const ELEM_SRC = 'https://ssd.jpl.nasa.gov/planets/approx_pos.html';
export const PLANET_ELEM = {
  mercury: [[0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593], [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081]],
  venus: [[0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255], [0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418]],
  earth: [[1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0.0], [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0.0]],
  mars: [[1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891], [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343]],
  jupiter: [[5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909], [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106]],
  saturn: [[9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448], [-0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794]],
  uranus: [[19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503], [-0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589]],
  neptune: [[30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574], [0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664]] };
// Dwarf planets: JPL Small-Body Database (ssd-api.jpl.nasa.gov/sbdb.api, retrieved 2026-12-13), osculating elements at the
// stated epoch (Julian date): a (au), e, i, om (node), w (argument of perihelion), ma (mean anomaly) in degrees, per (days).
// Given to three significant figures, so positions are good to about a degree: enough to see where each one is.
export const DWARF_SRC = 'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html';
export const DWARFS = [
  { id: 'ceres', name: 'Ceres', ep: 2461200.5, a: 2.77, e: 0.0797, i: 10.6, om: 80.2, w: 73.3, ma: 274, per: 1680 },
  { id: 'pluto', name: 'Pluto', ep: 2457588.5, a: 39.6, e: 0.252, i: 17.1, om: 110, w: 114, ma: 38.7, per: 91000 },
  { id: 'haumea', name: 'Haumea', ep: 2461200.5, a: 43.1, e: 0.194, i: 28.2, om: 122, w: 241, ma: 223, per: 103000 },
  { id: 'makemake', name: 'Makemake', ep: 2461200.5, a: 45.6, e: 0.159, i: 29, om: 79.3, w: 297, ma: 170, per: 112000 },
  { id: 'eris', name: 'Eris', ep: 2461200.5, a: 67.9, e: 0.438, i: 43.9, om: 36, w: 151, ma: 212, per: 205000 }];

// Physical facts. Planets and Pluto: NASA Planetary Fact Sheet (nssdc.gsfc.nasa.gov/planetary/factsheet, retrieved
// 2026-12-13): diameter (km), length of day (hours, Sun to Sun), sidereal rotation (hours; negative = spins backward),
// orbital period (days), tilt of the spin axis (degrees), known moons, rings. Other dwarf planets: the comparison table in
// "Dwarf planet", Wikipedia (retrieved 2026-12-13).
export const FACT_SRC = 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/';
export const FACTS = {
  mercury: { d: 4879, day: 4222.6, rot: 1407.6, yr: 88.0, tilt: 0.034, moons: 0, rings: false, col: '#b9aa98' },
  venus: { d: 12104, day: 2802.0, rot: -5832.5, yr: 224.7, tilt: 177.4, moons: 0, rings: false, col: '#f2d39a' },
  earth: { d: 12756, day: 24.0, rot: 23.9, yr: 365.2, tilt: 23.4, moons: 1, rings: false, col: '#4f8fe0' },
  mars: { d: 6792, day: 24.7, rot: 24.6, yr: 687.0, tilt: 25.2, moons: 2, rings: false, col: '#d0643f' },
  jupiter: { d: 142984, day: 9.9, rot: 9.9, yr: 4331, tilt: 3.1, moons: 95, rings: true, col: '#d8b88c', bands: true },
  saturn: { d: 120536, day: 10.7, rot: 10.7, yr: 10747, tilt: 26.7, moons: 274, rings: true, col: '#e6d29a', bands: true },
  uranus: { d: 51118, day: 17.2, rot: -17.2, yr: 30589, tilt: 97.8, moons: 28, rings: true, col: '#9fdbe6' },
  neptune: { d: 49528, day: 16.1, rot: 16.1, yr: 59800, tilt: 28.3, moons: 16, rings: true, col: '#5b7fe8' },
  ceres: { d: 939.4, rot: 9.1, yr: 1682, moons: 0, rings: false, col: '#a9a39b', dwarf: true },
  pluto: { d: 2376, day: 153.3, rot: -153.3, yr: 90560, tilt: 119.5, moons: 5, rings: false, col: '#d9c3a5', dwarf: true },
  haumea: { d: 1544, rot: 3.9, yr: 103800, moons: 2, rings: true, col: '#e8e4dc', dwarf: true },
  makemake: { d: 1430, rot: 22.8, yr: 112300, moons: 1, rings: false, col: '#d9a98a', dwarf: true },
  eris: { d: 2326, rot: 378.9, yr: 204200, moons: 1, rings: false, col: '#e6e6ea', dwarf: true } };
// Saturn's main rings, from the inner edge of the C ring to the outer edge of the A ring (km from Saturn's centre):
// NASA Saturnian Rings Fact Sheet (nssdc.gsfc.nasa.gov/planetary/factsheet/satringfact.html).
export const SATURN_RINGS = [74658, 136780];
// Belts and clouds (au). Main asteroid belt between the 4:1 and 2:1 resonances with Jupiter, 2.06–3.27 au ("Asteroid belt",
// Wikipedia, citing NASA SP-345 and the Minor Planet Center); Kuiper Belt about 30–50 au (NASA, "Kuiper Belt: Facts");
// Oort Cloud inner edge 2,000–5,000 au, outer edge 10,000–100,000 au (NASA, "Oort Cloud: Facts"). The dots that fill
// them are placed at random inside those ranges: their positions are an illustration, their extent is sourced.
export const BELTS = { asteroid: [2.06, 3.27], kuiper: [30, 50], oortIn: [2000, 5000], oortOut: [10000, 100000] };
export const AU_PER_LY = 63241.077;

// ---------- Orbits ----------
const rad = x => x * D2R;
function kepler(M, e) { let E = M + e * Math.sin(M); for (let k = 0; k < 30; k++) { const d = (M - (E - e * Math.sin(E))) / (1 - e * Math.cos(E)); E += d; if (Math.abs(d) < 1e-10) break; } return E; }
// Position on an orbit, J2000 ecliptic frame (au): x toward the March equinox, z toward ecliptic north.
export function orbitXYZ(a, e, I, node, argp, E) {
  const xp = a * (Math.cos(E) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const co = Math.cos(argp), so = Math.sin(argp), cO = Math.cos(node), sO = Math.sin(node), cI = Math.cos(I), sI = Math.sin(I);
  return [(co * cO - so * sO * cI) * xp + (-so * cO - co * sO * cI) * yp, (co * sO + so * cO * cI) * xp + (-so * sO + co * cO * cI) * yp, (so * sI) * xp + (co * sI) * yp];
}
export const jdNow = () => Date.now() / 86400000 + 2440587.5;
export function elements(id, jd) { // → { a, e, I, node, argp, M } in au and radians
  const p = PLANET_ELEM[id];
  if (p) { const T = (jd - 2451545) / 36525, v = p[0].map((x, k) => x + p[1][k] * T);
    return { a: v[0], e: v[1], I: rad(v[2]), node: rad(v[5]), argp: rad(v[4] - v[5]), M: rad(((v[3] - v[4]) % 360 + 540) % 360 - 180) }; }
  const d = DWARFS.find(x => x.id === id);
  return { a: d.a, e: d.e, I: rad(d.i), node: rad(d.om), argp: rad(d.w), M: rad((d.ma + 360 * (jd - d.ep) / d.per) % 360) };
}
export function position(id, jd) { const o = elements(id, jd); return orbitXYZ(o.a, o.e, o.I, o.node, o.argp, kepler(o.M, o.e)); }
export function orbitPath(id, jd, n = 256) { const o = elements(id, jd); const pts = []; for (let k = 0; k <= n; k++) pts.push(orbitXYZ(o.a, o.e, o.I, o.node, o.argp, k / n * 2 * Math.PI)); return pts; }
export const helioLongitude = (id, jd) => { const [x, y] = position(id, jd); return (Math.atan2(y, x) / D2R + 360) % 360; };
