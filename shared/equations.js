// Compute functions for every equation in concepts/registry.json (keyed by equation id).
// Each takes an object of symbol values in SI units and returns the output in the registry's declared unit.
export const COMPUTE = {
  'newton-gravitation': ({ G, M, m, r }) => G * M * m / (r * r),
  'newton-second-law': ({ m, a }) => m * a,
  'orbital-speed': ({ G, M, r }) => Math.sqrt(G * M / r),
  'gravitational-redshift': ({ G, M, r, c }) => { const k = 2 * G * M / (r * c * c); return k >= 1 ? NaN : 1 / Math.sqrt(1 - k); }, // NaN inside the horizon: no light escapes
  'mass-energy': ({ dm, c }) => dm * c * c,
  'tidal-acceleration': ({ G, M, R, d }) => 2 * G * M * R / d ** 3,
  'day-length': ({ P, phi, delta }) => { const x = -Math.tan(phi * Math.PI / 180) * Math.tan(delta * Math.PI / 180); return x >= 1 ? 0 : x <= -1 ? P : P / Math.PI * Math.acos(x); },
  'snr-averaging': ({ snr1, N }) => snr1 * Math.sqrt(N),
  'limit-of-detection': ({ mb, sdb, sdl }) => mb + 1.645 * sdb + 1.645 * sdl,
  'larmor': ({ gam, B }) => gam * B,
  'radioactive-decay': ({ A0, t, Th }) => A0 * 2 ** (-t / Th),
  'decibel': ({ I, I0 }) => 10 * Math.log10(I / I0),
  'standard-error': ({ sigma, n }) => sigma / Math.sqrt(n),
  'enclosed-mass': ({ v, r, G, Msun }) => v * v * r / (G * Msun),
  'kepler-third': ({ G, M, r }) => 2 * Math.PI * Math.sqrt(r ** 3 / (G * M)),
  'kinetic-energy': ({ m, v }) => 0.5 * m * v * v,
  'gravitational-potential-energy': ({ G, M, m, r }) => -G * M * m / r,
  'escape-speed': ({ G, M, r }) => Math.sqrt(2 * G * M / r),
  'schwarzschild-radius': ({ G, M, c }) => 2 * G * M / (c * c),
  'gravitational-time-dilation': ({ G, M, r, c }) => Math.sqrt(Math.max(0, 1 - 2 * G * M / (r * c * c))),
  'lorentz-factor': ({ v, c }) => 1 / Math.sqrt(Math.max(1e-15, 1 - (v * v) / (c * c))),
  'gps-drift': ({ G, M, R, r, c }) => (G * M / (c * c) * (1 / R - 1 / r) - G * M / (2 * r * c * c)) * 86400 * 1e6,
  'photon-energy': ({ h, f }) => h * f,
  'wave-speed': ({ lam, f }) => lam * f,
  'momentum': ({ m, v }) => m * v,
  'centrifuge-rcf': ({ rpm, r, g }) => (2 * Math.PI * rpm / 60) ** 2 * r / g,
  'abbe-limit': ({ lam, NA }) => lam / (2 * NA),
  'hydrostatic-pressure': ({ rho, g, h }) => rho * g * h,
};

// Fill defaults (constants and default values) from a registry equation, then apply overrides.
export function inputsFor(eq, overrides = {}) {
  const v = {};
  for (const [k, s] of Object.entries(eq.symbols)) v[k] = s.value;
  return Object.assign(v, overrides);
}
export const evaluate = (eq, overrides) => COMPUTE[eq.id](inputsFor(eq, overrides));

// Dimensional analysis: dims are {L, M, T} exponent maps.
export function dimsOf(form, symbols) {
  const out = { L: 0, M: 0, T: 0, B: 0 };
  for (const [k, p] of Object.entries(form)) for (const d of ['L', 'M', 'T', 'B']) out[d] += (symbols[k].dims[d] || 0) * p;
  return out;
}
export const sameDims = (a, b) => ['L', 'M', 'T', 'B'].every(d => Math.abs((a[d] || 0) - (b[d] || 0)) < 1e-12);
export function fmtDims(d) {
  const parts = []; for (const [k, s] of [['M', 'kg'], ['L', 'm'], ['T', 's'], ['B', 'T']]) { const p = d[k] || 0; if (p) parts.push(p === 1 ? s : `${s}^${p}`); }
  return parts.length ? parts.join('·') : 'dimensionless';
}
