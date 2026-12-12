// Planet orbits and the Sun–Earth–Moon numbers used by the Solar System page.
// Semi-major axis (10^6 km), sidereal period (days), eccentricity: NASA NSSDCA per-planet fact sheets (nssdc.gsfc.nasa.gov/planetary/factsheet/<planet>fact.html).
// Longitudes of perihelion (degrees, J2000 mean elements, rounded) set only the direction each ellipse points.
// Evidence class: Observed (catalogue values).
export const AU_KM = 149.598e6, YEAR_D = 365.256; // astronomical unit; sidereal year in days
export const PLANETS = [
  { id: 'mercury', name: 'Mercury', aMkm: 57.909, Td: 87.969, e: 0.2056, w: 77, col: '#c9b8a6', r: 3 },
  { id: 'venus', name: 'Venus', aMkm: 108.209, Td: 224.701, e: 0.0068, w: 132, col: '#ffd59a', r: 4.5 },
  { id: 'earth', name: 'Earth', aMkm: 149.598, Td: 365.256, e: 0.0167, w: 103, col: '#4fa3ff', r: 4.5 },
  { id: 'mars', name: 'Mars', aMkm: 227.956, Td: 686.980, e: 0.0935, w: 336, col: '#ff7a5c', r: 3.5 },
  { id: 'jupiter', name: 'Jupiter', aMkm: 778.479, Td: 4332.589, e: 0.0487, w: 15, col: '#e8c58f', r: 8 },
  { id: 'saturn', name: 'Saturn', aMkm: 1432.041, Td: 10755.699, e: 0.0520, w: 92, col: '#f0dca0', r: 7 },
  { id: 'uranus', name: 'Uranus', aMkm: 2867.043, Td: 30685.400, e: 0.0469, w: 171, col: '#9fe6f0', r: 5.5 },
  { id: 'neptune', name: 'Neptune', aMkm: 4514.953, Td: 60189.018, e: 0.0097, w: 45, col: '#6f8cff', r: 5.5 },
].map(p => ({ ...p, a: p.aMkm * 1e6 / AU_KM, T: p.Td / YEAR_D }));
// Gravity engine in astronomical units and years: GM_sun = 4π² AU³/yr².
export const GM_SUN_AU = 4 * Math.PI ** 2;
export function startAtPerihelion(p) {
  const rp = p.a * (1 - p.e), vp = Math.sqrt(GM_SUN_AU * (1 + p.e) / (p.a * (1 - p.e))), w = p.w * Math.PI / 180;
  return { x: rp * Math.cos(w), y: rp * Math.sin(w), vx: -vp * Math.sin(w), vy: vp * Math.cos(w) };
}
// Velocity-Verlet step around the Sun (planets do not pull on each other in this model).
export function verlet(s, dt) {
  const acc = (x, y) => { const r3 = Math.hypot(x, y) ** 3; return [-GM_SUN_AU * x / r3, -GM_SUN_AU * y / r3]; };
  let [ax, ay] = acc(s.x, s.y); s.vx += ax * dt / 2; s.vy += ay * dt / 2; s.x += s.vx * dt; s.y += s.vy * dt;
  [ax, ay] = acc(s.x, s.y); s.vx += ax * dt / 2; s.vy += ay * dt / 2; return s;
}
// Tides: Moon's and Sun's tide-raising accelerations at Earth's surface, Δa = 2 G M R / d³.
export const G = 6.674e-11, R_EARTH = 6.371e6;
export const MOON = { M: 7.342e22, d: 3.844e8 }, SUN = { M: 1.989e30, d: 1.496e11 };
export const tidalAccel = (M, d, R = R_EARTH) => 2 * G * M * R / d ** 3;
// Seasons: solar declination (simple model), noon altitude and day length (geometric, no refraction).
export const TILT = 23.44;
export const declination = day => TILT * Math.sin(2 * Math.PI * (day - 80) / 365.25);
export const noonAltitude = (lat, dec) => 90 - Math.abs(lat - dec);
export function dayLengthHours(lat, dec) {
  const x = -Math.tan(lat * Math.PI / 180) * Math.tan(dec * Math.PI / 180);
  return x >= 1 ? 0 : x <= -1 ? 24 : 24 / Math.PI * Math.acos(x);
}
