// Shared physics for all pages. Every function here is covered by tests/physics.test.mjs.
// Units are stated per function. Evidence class of each constant is noted in sources.js.

// ---------- Constants (SI unless noted) ----------
export const G = 6.674e-11;            // m^3 kg^-1 s^-2
export const C = 2.998e8;              // m/s
export const MSUN = 1.989e30;          // kg
export const LY = 9.461e15;            // m
export const YEAR = 3.156e7;           // s
export const HBARC_EV_CM = 1.97327e-5; // eV·cm
export const H_EV_S = 4.1357e-15;      // Planck constant, eV·s
export const KMS_TO_KLY_PER_MYR = 1e3 * 1e6 * YEAR / LY / 1e3; // 1 km/s in thousand light-years per million years (≈0.003336)

// ---------- Milky Way rotation (teaching model; 1 unit = 1,000 light-years) ----------
export const GAL = { V0: 230, SUN_R: 26, A_VIS: 4 };
export const vFlat = r => GAL.V0 * (1 - Math.exp(-r / 2.5));                 // km/s, with dark matter
const mVis = x => 1 - Math.exp(-x) * (1 + x);                                  // enclosed visible-mass shape
let peak = 0; for (let r = 0.5; r < 80; r += 0.1) peak = Math.max(peak, Math.sqrt(mVis(r / GAL.A_VIS) / (r / GAL.A_VIS)));
export const VIS_NORM = GAL.V0 / peak;
export const vVis = r => VIS_NORM * Math.sqrt(mVis(r / GAL.A_VIS) / Math.max(r / GAL.A_VIS, 1e-3)); // km/s, visible matter only
export const omegaRadPerMyr = (vKms, rKly) => vKms * KMS_TO_KLY_PER_MYR / Math.max(rKly, 0.5);
export const periodMyr = (vKms, rKly) => 2 * Math.PI / omegaRadPerMyr(vKms, rKly);
// Mass enclosed by a circular orbit: M = v² r / G (returns Suns)
export const enclosedMassSuns = (vKms, rKly) => (vKms * 1e3) ** 2 * (rKly * 1e3 * LY) / G / MSUN;

// ---------- Ultralight scalar dark matter & clocks (natural units ħ = c = 1) ----------
export const RHO_DM_GEV_CM3 = 0.4;
export const SQRT2RHO_EV2 = Math.sqrt(2 * RHO_DM_GEV_CM3 * 1e9 * HBARC_EV_CM ** 3); // ≈ 2.48e-3 eV²
// Fractional frequency shift amplitude Δω/ω = K·φ0/Λ with φ0 = √(2ρ)/m
export const dmShiftAmplitude = (K, massEv, lambdaGeV) => K * SQRT2RHO_EV2 / (massEv * lambdaGeV * 1e9);
export const dmPeriodSeconds = massEv => H_EV_S / massEv;

// ---------- Black holes (G = c = 1; lengths and times in M = GM/c²) ----------
export const M_SEC_PER_SUN = G * MSUN / C ** 3;   // ≈ 4.93e-6 s
export const M_METRE_PER_SUN = G * MSUN / C ** 2; // ≈ 1477 m
export function kerr(a) {
  const rH = 1 + Math.sqrt(1 - a * a);                                         // outer horizon
  const z1 = 1 + Math.cbrt(1 - a * a) * (Math.cbrt(1 + a) + Math.cbrt(1 - a));
  const z2 = Math.sqrt(3 * a * a + z1 * z1);
  const rI = 3 + z2 - Math.sqrt((3 - z1) * (3 + z1 + 2 * z2));                 // prograde last stable orbit (Bardeen et al. 1972)
  const rP = 2 * (1 + Math.cos(2 / 3 * Math.acos(-a)));                       // prograde circular photon orbit
  return { rH, rI, rP, rE: 2, rs: rI / 3, shadow: 3 * Math.sqrt(3) - 0.8 * a };
}
// Tidal stretch across a body of length L metres at radius r (in M) of a black hole of massSun: Δa = 2GML/R³, in g
export const tidalG = (r, massSun, L = 2) => 2 * C ** 2 * L / (r ** 3 * (massSun * M_METRE_PER_SUN) ** 2) / 9.81;
export const hawkingKelvin = massSun => 6.17e-8 / massSun;
// Static clock rate at radius r (Schwarzschild): dτ/dt = √(1 − 2/r)
export const staticClockRate = r => Math.sqrt(Math.max(0, 1 - 2 / r));
// Clock rate split into its two causes (geometric units, r in M, v in c, rH = horizon radius):
// gravity factor √(1 − rH/r) and speed factor √(1 − v²); exact for a non-spinning hole when v is the locally measured speed.
export function clockSplit(r, v, rH = 2) {
  const gravity = Math.sqrt(Math.max(0, 1 - rH / r)), speed = Math.sqrt(Math.max(0, 1 - v * v));
  return { gravity, speed, total: gravity * speed };
}
// Light sent sideways by a clock running at `rate` reaches a distant observer stretched by 1/rate (1 + z).
export const stretchedNm = (nm, rate) => rate > 0 ? nm / rate : Infinity;
// Model (pseudo-Newtonian, Paczyński–Wiita) energy per unit mass in units of c²: kinetic v²/2, potential −1/(r − rs).
export const pnEnergy = (r, v, rs) => ({ kinetic: v * v / 2, potential: -1 / (r - rs), total: v * v / 2 - 1 / (r - rs) });
// Gravitational pull in g at r (in M) of a black hole of massSun, for the model potential: GM/(r − rs)² in SI.
export const pnPullG = (r, rs, massSun) => C ** 2 / (massSun * M_METRE_PER_SUN) / ((r - rs) ** 2) / 9.81;
// Approximate colour of a wavelength (nm) for display: returns null outside 380–750 nm.
export function wavelengthRGB(nm) {
  if (!(nm >= 380 && nm <= 750)) return null;
  let r = 0, g = 0, b = 0;
  if (nm < 440) { r = (440 - nm) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = (510 - nm) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = (645 - nm) / 65; } else r = 1;
  const f = nm < 420 ? 0.3 + 0.7 * (nm - 380) / 40 : nm > 700 ? 0.3 + 0.7 * (750 - nm) / 50 : 1;
  return [r, g, b].map(x => Math.round(255 * Math.pow(x * f, 0.8)));
}

// ---------- Sky coordinates ----------
const D2R = Math.PI / 180;
// J2000 equatorial (degrees) → galactic (degrees). North galactic pole RA 192.85948°, Dec 27.12825°; l of north celestial pole 122.93192°.
export function equatorialToGalactic(raDeg, decDeg) {
  const a = raDeg * D2R, d = decDeg * D2R, aG = 192.85948 * D2R, dG = 27.12825 * D2R, lN = 122.93192 * D2R;
  const sb = Math.sin(d) * Math.sin(dG) + Math.cos(d) * Math.cos(dG) * Math.cos(a - aG);
  const b = Math.asin(sb);
  const y = Math.cos(d) * Math.sin(a - aG), x = Math.sin(d) * Math.cos(dG) - Math.cos(d) * Math.sin(dG) * Math.cos(a - aG);
  let l = (lN - Math.atan2(y, x)) / D2R; l = ((l % 360) + 360) % 360;
  return { l, b: b / D2R };
}
export const hms = (h, m, s) => (h + m / 60 + s / 3600) * 15;
export const dms = (d, m, s) => Math.sign(d || 1) * (Math.abs(d) + m / 60 + s / 3600);
// Galactic (l, b in degrees, distance in kly from the Sun) → scene coordinates, given the Sun's scene position.
// Scene: galaxy disk in x–z. Stars move with angle θ changing at sign `dir` (the galaxy page uses dir = −1), i.e. the
// disk spins counter-clockwise seen from +y. The real Milky Way spins clockwise seen from the north galactic pole, so
// scene +y is the SOUTH galactic pole. l = 0 points from the Sun to the Galactic Center; l = 90° is the direction of rotation.
export function galacticToScene(l, b, dKly, sun, dir = -1) {
  const toC = { x: -sun.x, z: -sun.z }, n = Math.hypot(toC.x, toC.z); toC.x /= n; toC.z /= n;
  const rot = { x: dir * toC.z, z: -dir * toC.x };                 // Sun's direction of motion
  const L = l * D2R, B = b * D2R, cb = Math.cos(B);
  return { x: sun.x + dKly * cb * (Math.cos(L) * toC.x + Math.sin(L) * rot.x), y: -dKly * Math.sin(B), z: sun.z + dKly * cb * (Math.cos(L) * toC.z + Math.sin(L) * rot.z) };
}
export const lightTravelYears = dKly => dKly * 1000; // light-years → years, by definition
