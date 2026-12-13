// Validation panel for the concept registry: identifiers, links, references, equations, dimensions, translations.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { COMPUTE, evaluate, dimsOf, sameDims } from '../shared/equations.js';
import { UI } from '../shared/i18n.js';

const R = JSON.parse(readFileSync(new URL('../concepts/registry.json', import.meta.url)));
const S = JSON.parse(readFileSync(new URL('../concepts/sources.json', import.meta.url)));
const ids = new Set(R.concepts.map(c => c.id));
const eqs = new Map(R.equations.map(e => [e.id, e]));
const LANGS = R.languages;

test('concept identifiers are unique and URL-safe', () => {
  assert.equal(ids.size, R.concepts.length, 'duplicate concept id');
  for (const id of ids) assert.match(id, /^[a-z0-9]+(-[a-z0-9]+)*$/, `bad id ${id}`);
});

test('every concept has a title and hover definition in every language', () => {
  for (const c of R.concepts) for (const l of LANGS) {
    assert.ok(c.title?.[l], `${c.id} title.${l}`); assert.ok(c.hover?.[l], `${c.id} hover.${l}`);
  }
});

test('core concepts are complete (levels, investigation, assessment, references)', () => {
  for (const c of R.concepts.filter(c => c.core || c.investigation)) {
    for (const lv of ['beginner', 'intermediate', 'advanced']) assert.ok(c.levels?.[lv]?.en, `${c.id} level ${lv}`);
    const inv = c.investigation; assert.ok(inv, `${c.id} investigation`);
    for (const step of ['observe', 'predict', 'manipulate', 'measure', 'calculate', 'explain', 'apply', 'recall']) assert.ok(inv[step], `${c.id} step ${step}`);
    assert.ok(inv.predict.answer < inv.predict.options.en.length, `${c.id} predict answer index`);
    assert.ok(c.assessment?.length >= 2, `${c.id} needs ≥2 assessment items`);
    for (const a of c.assessment) { assert.ok(a.answer < a.options.en.length, `${c.id} assessment answer index`); assert.ok(a.why?.en, `${c.id} feedback`); }
    assert.ok(c.refs?.length, `${c.id} references`);
  }
});

test('all edges, simulation links and equation references resolve', () => {
  for (const c of R.concepts) {
    for (const e of c.edges || []) { assert.ok(ids.has(e.to), `${c.id} → missing concept ${e.to}`); assert.ok(R.edgeTypes[e.type], `${c.id} edge type ${e.type}`); assert.notEqual(e.to, c.id, `${c.id} self-edge`); }
    for (const q of c.equations || []) assert.ok(eqs.has(q), `${c.id} → missing equation ${q}`);
    for (const d of c.disciplines) assert.ok(R.disciplines[d], `${c.id} discipline ${d}`);
    for (const a of c.applications || []) if (a.concept) assert.ok(ids.has(a.concept), `${c.id} application → ${a.concept}`);
    for (const s of c.simulations || []) if (s.href) {
      const path = new URL(s.href.split('#')[0] || './', 'file:///site/learn/').pathname.replace('/site/', '');
      assert.ok(existsSync(new URL('../' + (path.endsWith('/') ? path + 'index.html' : path), import.meta.url)), `${c.id} sim link ${s.href}`);
    }
  }
});

test('every reference resolves to the source registry', () => {
  for (const c of R.concepts) {
    for (const r of c.refs || []) assert.ok(S[r], `${c.id} ref ${r}`);
    for (const h of c.history || []) assert.ok(S[h.source], `${c.id} history source ${h.source}`);
  }
  for (const [k, s] of Object.entries(S)) { assert.ok(s.citation && s.url && s.licence, `source ${k} incomplete`); }
});

test('every concept is reachable from the core seven within the graph', () => {
  const adj = new Map([...ids].map(i => [i, new Set()]));
  for (const c of R.concepts) for (const e of c.edges || []) { adj.get(c.id).add(e.to); adj.get(e.to).add(c.id); }
  const seen = new Set(['gravity']), q = ['gravity'];
  while (q.length) for (const n of adj.get(q.shift())) if (!seen.has(n)) { seen.add(n); q.push(n); }
  assert.deepEqual([...ids].filter(i => !seen.has(i)), [], 'orphan concepts');
});

test('equations: compute exists, worked example reproduces, dimensions are consistent', () => {
  for (const e of R.equations) {
    assert.ok(COMPUTE[e.id], `no compute for ${e.id}`);
    const got = evaluate(e, e.example.inputs);
    assert.ok(Math.abs(got - e.example.expect) <= Math.abs(e.example.expect) * e.example.tol, `${e.id}: got ${got}, expected ${e.example.expect}`);
    if (e.dimForm) assert.ok(sameDims(dimsOf(e.dimForm, e.symbols), e.output.dims), `${e.id}: dimension mismatch`);
    for (const g of e.groups || []) assert.ok(sameDims(dimsOf(g, e.symbols), {}), `${e.id}: group not dimensionless`);
    assert.ok(e.dimForm || e.groups, `${e.id}: no dimensional check declared`);
    for (const [k, s] of Object.entries(e.symbols)) { assert.ok(s.name?.en && s.dims && s.value !== undefined, `${e.id}.${k} incomplete`); if (!s.const) assert.ok(s.min < s.max && s.value >= s.min && s.value <= s.max, `${e.id}.${k} range`); if (s.concept) assert.ok(ids.has(s.concept), `${e.id}.${k} concept`); }
    assert.ok(e.assumptions?.en?.length && e.derivation?.en?.length, `${e.id}: assumptions and derivation required`);
  }
});

test('investigation calculations agree with the equation engine', () => {
  for (const c of R.concepts.filter(c => c.investigation)) {
    const k = c.investigation.calculate, e = eqs.get(k.eq); assert.ok(e, `${c.id} calc eq`);
    const val = evaluate(e, { ...e.example.inputs, ...(k.inputs || {}) }) * (c.id === 'light' ? 1e9 : 1); // light's calculation asks for nanometres
    assert.ok(Math.abs(val - k.answer) <= Math.abs(k.answer) * k.tol, `${c.id}: calc answer ${k.answer} vs engine ${val}`);
  }
});

test('UI translation keys exist in every language', () => {
  const base = Object.keys(UI.en);
  for (const l of LANGS) for (const k of base) assert.ok(UI[l]?.[k], `UI.${l}.${k} missing`);
});

test('orbit demonstrations never start on a path that hits the planet', () => {
  for (const c of R.concepts) for (const s of c.simulations || []) if (s.sim === 'orbit2d') {
    const { M = 1, r, v = 1 } = s.state, rp = v < 1 ? r * v * v / (2 - v * v) : r; // start is apoapsis when v < 1
    assert.ok(rp > 6371 * Math.cbrt(M), `${c.id}: periapsis ${rp.toFixed(0)} km is inside the planet`);
  }
  // Investigation speeds named for the ellipse demos (0.8 and 0.85) from 15,000 km stay clear too
  for (const v of [0.8, 0.85]) assert.ok(15000 * v * v / (2 - v * v) > 6371, `v=${v} from 15,000 km`);
});

test('history and culture entries carry a known evidence class', () => {
  for (const c of R.concepts) for (const h of c.history || []) assert.ok(R.evidenceClasses[h.kind], `${c.id} history kind ${h.kind}`);
});

test('the galaxy-weighing investigation matches the shared physics module', async () => {
  const P = await import('../shared/physics.js');
  const inv = R.concepts.find(c => c.id === 'galaxy-rotation').investigation.calculate;
  const m = P.enclosedMassSuns(230, 26);
  assert.ok(Math.abs(m - inv.answer) / inv.answer < 0.01, `physics.js ${m} vs registry ${inv.answer}`);
});

test('element origins table: 92 elements, unique symbols and grid cells, known origin keys, body composition ≈ 100%', async () => {
  const { ELEMENTS, ORIGINS, BODY, IN_YOU } = await import('../shared/elements.js');
  assert.equal(ELEMENTS.length, 92);
  assert.equal(new Set(ELEMENTS.map(e => e.sym)).size, 92);
  assert.equal(new Set(ELEMENTS.map(e => e.row + ',' + e.col)).size, 92, 'no two elements share a grid cell');
  for (const e of ELEMENTS) { assert.ok(e.row >= 1 && e.row <= 9 && e.col >= 1 && e.col <= 18, e.sym); for (const o of e.origins) assert.ok(ORIGINS[o], `${e.sym} origin ${o}`); }
  const by = Object.fromEntries(ELEMENTS.map(e => [e.sym, e]));
  assert.deepEqual([by.Fe.row, by.Fe.col], [4, 8]); assert.deepEqual([by.Au.row, by.Au.col], [6, 11]); assert.deepEqual([by.U.row, by.U.col], [9, 6]); assert.deepEqual([by.Hf.row, by.Hf.col], [6, 4]);
  const sum = BODY.reduce((a, [, p]) => a + p, 0); assert.ok(Math.abs(sum - 100) < 0.5, `body total ${sum}`);
  for (const s of Object.keys(IN_YOU)) assert.ok(by[s], s);
  for (const s of ['Po', 'At', 'Rn', 'Fr', 'Ra', 'Ac', 'Pa']) assert.deepEqual(by[s].origins, ['decay'], s);
});

test('no alias is shared by two concepts (autolinking stays unambiguous)', () => {
  for (const l of ['en', 'es']) { const seen = new Map();
    for (const c of R.concepts) for (const a of [c.title[l], ...(c.aliases?.[l] || [])].filter(Boolean)) { const k = a.toLowerCase(); assert.ok(!seen.has(k) || seen.get(k) === c.id, `${l} "${a}" in ${seen.get(k)} and ${c.id}`); seen.set(k, c.id); } }
});

test('timeline entries are complete: region, date, title, known source and evidence class', () => {
  const all = [...R.concepts.flatMap(c => (c.history || []).filter(h => h.timeline !== false && h.region)), ...(R.timeline || [])];
  assert.ok(all.length >= 30, `only ${all.length} timeline entries`);
  for (const h of all) {
    const t = h.title?.en || JSON.stringify(h.text).slice(0, 40);
    assert.ok(R.regions[h.region], `${t}: region ${h.region}`);
    assert.ok(h.date?.en && h.title?.en && h.text?.en, `${t}: date/title/text`);
    assert.ok(S[h.source], `${t}: source ${h.source}`);
    assert.ok(R.evidenceClasses[h.kind], `${t}: kind ${h.kind}`);
    assert.ok(h.year === null || Number.isFinite(h.year), `${t}: year`);
  }
  for (const r of Object.keys(R.regions)) assert.ok(all.some(h => h.region === r), `no entry for region ${r}`);
  const eu = all.filter(h => h.region === 'europe').length;
  assert.ok(eu / all.length < 0.2, `Europe is ${eu} of ${all.length} entries`);
});

test('reflection: opt-in content is labelled, sourced, and quotes only public-domain translations', () => {
  const F = JSON.parse(readFileSync(new URL('../concepts/reflection.json', import.meta.url)));
  const ps = F.movements.flatMap(m => m.passages);
  assert.equal(F.movements.map(m => m.id).join(), 'wonder,hope,love');
  assert.ok(ps.length >= 9, `${ps.length} passages`);
  for (const p of ps) {
    assert.ok(['theology', 'philosophy'].includes(p.kind) && R.evidenceClasses[p.kind], `${p.ref}: kind`);
    assert.ok(S[p.source]?.url, `${p.ref}: source`);
    assert.ok(p.pause && p.tradition && p.ref, `${p.ref}: fields`);
    if (p.mode === 'quote') assert.equal(S[p.source].licence, 'Public domain', `${p.ref}: quoted text must be public domain`);
    else assert.equal(p.mode, 'summary');
    if (p.mode === 'quote') assert.ok(p.text.split(/\s+/).length <= 45, `${p.ref}: quote too long`);
  }
  assert.ok(new Set(ps.map(p => p.tradition.split(' ')[0])).size >= 7, 'at least seven traditions');
});

test('offline: the service worker pre-saves every page, shared module and data file', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const core = JSON.parse(sw.match(/const CORE = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"'));
  const root = new URL('../', import.meta.url);
  const pages = readdirSync(root, { withFileTypes: true }).filter(d => d.isDirectory() && existsSync(new URL(d.name + '/index.html', root))).map(d => d.name + '/');
  for (const p of pages) assert.ok(core.includes(p), `page ${p} not pre-saved`);
  for (const d of readdirSync(new URL('shared/', root), { withFileTypes: true })) {
    if (d.isDirectory()) { for (const f of readdirSync(new URL(`shared/${d.name}/`, root))) assert.ok(core.includes(`shared/${d.name}/${f}`), `shared/${d.name}/${f} not pre-saved`); }
    else assert.ok(core.includes('shared/' + d.name), `shared/${d.name} not pre-saved`);
  }
  for (const f of readdirSync(new URL('concepts/', root))) assert.ok(core.includes('concepts/' + f), `concepts/${f} not pre-saved`);
});

test('answers typed with a decimal comma or thousands separators are read correctly', async () => {
  const { parseAnswer } = await import('../shared/kn.js');
  for (const [txt, want] of [['687,4', 687.4], ['1,234,567', 1234567], ['6.87e2', 687], ['6,87×10^2', 687], ['1.234,5', 1234.5], ['5,94e7', 5.94e7], ['30', 30]])
    assert.equal(parseFloat(parseAnswer(txt)), want, txt);
});

test('offline: only this site\'s own caches are ever deleted, and every library the pages import is pre-saved', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(sw, /k\.startsWith\(PREFIX\) && k !== VERSION/);
  assert.doesNotMatch(sw, /filter\(k => k !== VERSION\)/);
  const root = new URL('../', import.meta.url);
  const pages = readdirSync(root, { withFileTypes: true }).filter(d => d.isDirectory() && existsSync(new URL(d.name + '/index.html', root))).map(d => d.name + '/index.html').concat('index.html');
  const used = new Set(); for (const p of pages) for (const m of readFileSync(new URL(p, root), 'utf8').matchAll(/from 'three\/addons\/([\w/]+)\.js'/g)) used.add(m[1]);
  for (const a of used) assert.ok(sw.includes(`'${a}'`), `three addon ${a} not pre-saved`);
});

test('fully translated concepts: every lesson, investigation and quiz text has Spanish and Haitian Creole drafts with the same numbers, signs, exponents and units as the English, option by option', () => {
  const SUP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-' };
  // English: comma groups thousands. Spanish and Haitian Creole: spaces group thousands and the comma is the decimal mark.
  const roman = r => { const v = { I: 1, V: 5, X: 10, L: 50 }; let t = 0; for (let i = 0; i < r.length; i++) t += v[r[i]] < (v[r[i + 1]] || 0) ? -v[r[i]] : v[r[i]]; return t; };
  const norm = (s, l) => { s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, m => '^' + [...m].map(c => SUP[c]).join('')).replace(/−/g, '-').replace(/(\p{L})-(?=\d)/gu, '$1 '); // a hyphen after a letter (base-10, iodine-131) is not a minus sign
    // Spanish writes centuries in Roman numerals ("siglos IV–III"); read them as the English "4th–3rd".
    s = s.replace(/\b(siglos?) ([IVXL]+)(?:–([IVXL]+))?/g, (m, w, a, b) => `${w} ${roman(a)}${b ? '–' + roman(b) : ''}`);
    return l === 'en' ? s.replace(/(\d)[\s\u00a0\u202f,](?=\d{3}\b)/g, '$1') : s.replace(/(\d)[\s\u00a0\u202f](?=\d{3}\b)/g, '$1').replace(/(\d),(\d)/g, '$1.$2'); };
  // In order, not sorted: a reordered number (e.g. 14½ … 9¾ swapped) counts as a difference.
  const nums = (s, l) => (norm(s, l).match(/[+-]?\^?-?\d+(?:\.\d+)?/g) || []).join(' ');
  const units = s => (s.match(/(?<![\p{L}\d])(?:km|cm|nm|mm|m|µs|µV|kg|Gy|mSv|Sv|MHz|keV|T|N|J|mmHg|eV)(?![\p{L}\d])|%|°/gu) || []).sort().join(' ');
  const same = (a, b, path) => { assert.equal(nums(b, 'xx'), nums(a, 'en'), `${path}: numbers differ`); assert.equal(units(b), units(a), `${path}: units differ`); };
  let n = 0;
  const walk = (o, path) => {
    if (o && typeof o === 'object' && !Array.isArray(o) && 'en' in o) {
      for (const l of ['es', 'ht']) {
        assert.ok(o[l], `${path}: missing ${l}`);
        if (Array.isArray(o.en)) { assert.equal(o[l].length, o.en.length, `${path}: ${l} option count`); o.en.forEach((x, i) => same(x, o[l][i], `${path}[${i}] ${l}`)); }
        else same(o.en, o[l], `${path} ${l}`);
      }
      n++; return;
    }
    if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) walk(v, path + '.' + k);
  };
  const full = R.translationStatus.es.fullConcepts;
  assert.deepEqual(full, R.translationStatus.ht.fullConcepts);
  for (const c of R.concepts.filter(c => c.core)) assert.ok(full.includes(c.id), `demonstration concept ${c.id} not fully translated`);
  for (const c of R.concepts.filter(c => full.includes(c.id))) for (const f of ['levels', 'mechanism', 'investigation', 'assessment', 'history', 'applications']) if (c[f]) walk(c[f], c.id + '.' + f);
  assert.equal(n, 465);
  // Equation panels: every word around the formulas, in both languages, with the same numbers and units.
  let e = 0;
  for (const q of R.equations) {
    assert.ok(q.title.es && q.title.ht, `${q.id}: title`);
    for (const [k, sy] of Object.entries(q.symbols)) walk(sy.name, `${q.id}.symbols.${k}`);
    for (const f of ['output.name', 'example.label', 'assumptions', 'derivation']) walk(f.split('.').reduce((o, x) => o[x], q), `${q.id}.${f}`);
    e++;
  }
  assert.equal(e, 28);
});

test('answers in Spanish and Haitian Creole read the comma as the decimal mark', async () => {
  const { parseAnswer } = await import('../shared/kn.js');
  for (const l of ['es', 'ht']) for (const [txt, want] of [['1,250', 1.25], ['1,25', 1.25], ['5.544', 5544], ['5 544', 5544], ['6,371 × 10^6', 6.371e6], ['687,4', 687.4], ['687.4', 687.4], ['1.234,5', 1234.5]])
    assert.equal(parseFloat(parseAnswer(txt, l)), want, `${l}: ${txt}`);
  assert.equal(parseFloat(parseAnswer('1,250', 'en')), 1250);
  // Exponents typed with superscript digits, the way the site itself prints them.
  for (const [txt, l, want] of [['1.4 × 10¹¹', 'en', 1.4e11], ['1,4 × 10¹¹', 'es', 1.4e11], ['1,4 × 10¹¹', 'ht', 1.4e11], ['6 × 10⁻³', 'es', 0.006], ['2.30 × 10⁵', 'en', 2.3e5]])
    assert.equal(parseFloat(parseAnswer(txt, l)), want, `${l}: ${txt}`);
});

test('page phrase lists: every row has Spanish and Haitian Creole with the same tags, live slots, placeholders and numbers as the English', async () => {
  const dir = new URL('../shared/pages/', import.meta.url);
  const struct = s => (s.match(/<\/?[a-z]+>|<br>|\{[\w#*-]+\}/g) || []).join('');
  const SUP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-' };
  const roman = r => { const v = { I: 1, V: 5, X: 10, L: 50 }; let t = 0; for (let i = 0; i < r.length; i++) t += v[r[i]] < (v[r[i + 1]] || 0) ? -v[r[i]] : v[r[i]]; return t; };
  const num = (s, l) => { s = s.replace(/\b(siglos?) ([IVXL]+)(?:–([IVXL]+))?/g, (m, w, a, b) => `${w} ${roman(a)}${b ? '–' + roman(b) : ''}`).replace(/\{[\w#*-]+\}|<[^>]+>/g, ' ').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, m => '^' + [...m].map(c => SUP[c]).join('')).replace(/−/g, '-').replace(/(\p{L})-(?=\d)/gu, '$1 ');
    s = l === 'en' ? s.replace(/(\d),(?=\d{3}\b)/g, '$1') : s.replace(/(\d)[\s  ](?=\d{3}\b)/g, '$1').replace(/(\d),(\d)/g, '$1.$2');
    return (s.match(/\d+(?:\.\d+)?/g) || []).join(' '); };
  let rows = 0;
  for (const f of readdirSync(dir)) {
    const list = (await import(new URL(f, dir))).default;
    assert.ok(Array.isArray(list), f);
    const seen = new Set();
    for (const r of list) {
      assert.equal(r.length, 3, `${f}: ${r[0]}`); assert.ok(r.every(x => typeof x === 'string' && x.length), `${f}: empty cell in ${r[0]}`);
      assert.ok(!seen.has(r[0]), `${f}: duplicate row ${r[0]}`); seen.add(r[0]);
      for (const [i, l] of [[1, 'es'], [2, 'ht']]) {
        assert.equal(struct(r[i]), struct(r[0]), `${f} ${l}: tags or slots differ: ${r[0].slice(0, 80)}`);
        assert.equal(num(r[i], l), num(r[0], 'en'), `${f} ${l}: numbers differ: ${r[0].slice(0, 80)}`);
      }
      rows++;
    }
  }
  assert.ok(rows > 0);
});

test('concept-to-lab links: backlinks point to real lab pages and known concepts; at least 42 of 47 concepts reach a lab', () => {
  const bl = JSON.parse(readFileSync(new URL('../concepts/backlinks.json', import.meta.url)));
  const reg = JSON.parse(readFileSync(new URL('../concepts/registry.json', import.meta.url)));
  const ids = new Set(reg.concepts.map(c => c.id));
  for (const [id, labs] of Object.entries(bl.uses)) {
    assert.ok(ids.has(id), 'unknown concept ' + id);
    for (const lab of labs) { assert.ok(existsSync(new URL('../' + lab + 'index.html', import.meta.url)), 'missing lab ' + lab); assert.notEqual(lab, 'reflect/', 'science concepts must not point to the reflection page'); }
  }
  const reach = reg.concepts.filter(c => (c.simulations || []).some(s => s.href) || (bl.uses[c.id] || []).length).length;
  assert.ok(reach >= 42, `${reach} of ${reg.concepts.length} concepts link to a lab`);
  // Generated links must come from what a lab teaches, not from the concepts menu every lab carries.
  const labs = Object.keys(bl.labs).length;
  for (const [id, l] of Object.entries(bl.uses)) assert.ok(l.length < labs, `${id} is listed for every lab: menu leak?`);
  assert.ok(!(bl.uses['time-dilation'] || []).includes('medicine/'), 'time dilation is not taught in the Clinic');
  assert.ok(!Object.values(bl.uses).flat().includes('history/'), 'Many hands is a reading page, not a lab');
});

test('self-test questions: complete in three languages, one valid answer each, same numbers in every language', async () => {
  const { default: QZ } = await import('../shared/quizzes.js');
  const nums = s => (s.match(/\d+(?:[.,]\d+)?/g) || []).map(n => n.replace(',', '.')).join(' ');
  let n = 0;
  for (const [lab, qs] of Object.entries(QZ)) {
    assert.ok(qs.length >= 3 && qs.length <= 5, `${lab}: 3–5 questions`);
    for (const q of qs) {
      n++;
      for (const part of [q.q, q.why, ...q.a]) for (const l of ['en', 'es', 'ht']) assert.ok(part[l] && part[l].trim(), `${lab}: missing ${l} in "${part.en}"`);
      assert.ok(Number.isInteger(q.k) && q.k >= 0 && q.k < q.a.length && q.a.length >= 3, `${lab}: answer key out of range in "${q.q.en}"`);
      assert.equal(new Set(q.a.map(a => a.en)).size, q.a.length, `${lab}: duplicate choices in "${q.q.en}"`);
      for (const part of [q.q, q.why, ...q.a]) for (const l of ['es', 'ht']) assert.equal(nums(part[l]), nums(part.en), `${lab} ${l}: numbers differ in "${part.en}"`);
    }
  }
  assert.ok(n >= 20, `${n} questions`);
});
