// Knowledge layer: registry access, hyperlinked terms, contextual help, concept cards, concept maps,
// equation widgets, investigations, search, history and bookmarks. Used by learn/ and by every app.
import { t, pick } from './i18n.js';
import { evaluate, inputsFor, dimsOf, sameDims, fmtDims } from './equations.js';
import { ILLUSTRATIONS } from './illustrations.js';
const NOLINK = /velocidad de sedimentación|vitès sedimantasyon|fuerza vital|fòs vital|vital force|estación espacial|su estación|planèt Mas/giu; // the space station and the planet Mars are not Seasons or Mass

export const BASE = new URL('../', import.meta.url);
export const hubURL = (hash = '') => new URL('learn/' + (hash ? '#' + hash : ''), BASE).href;
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const EDGE_COLORS = { prerequisite: '#4ff0d2', related: '#8f95bf', application: '#ffc861', explains: '#b794ff' };

// ---------------- Registry ----------------
export async function loadKnowledge() {
  const [reg, src] = await Promise.all(['concepts/registry.json', 'concepts/sources.json'].map(p => fetch(new URL(p, BASE)).then(r => { if (!r.ok) throw new Error(p + ' ' + r.status); return r.json(); })));
  return new Knowledge(reg, src);
}
export class Knowledge {
  constructor(reg, src) {
    this.reg = reg; this.src = src;
    this.byId = new Map(reg.concepts.map(c => [c.id, c])); this.eq = new Map(reg.equations.map(e => [e.id, e]));
    this.back = new Map(reg.concepts.map(c => [c.id, []]));
    for (const c of reg.concepts) for (const e of c.edges || []) this.back.get(e.to).push({ to: c.id, type: e.type, incoming: true });
    this._terms = {};
  }
  concept(id) { return this.byId.get(id); }
  neighbors(id) { const c = this.concept(id); const out = (c.edges || []).map(e => ({ ...e })); for (const b of this.back.get(id)) if (!out.some(o => o.to === b.to)) out.push(b); return out; }
  terms(lang) {
    if (this._terms[lang]) return this._terms[lang];
    const list = [];
    for (const c of this.reg.concepts) {
      const names = new Set([pick(c.title, lang), ...(c.aliases?.[lang] || []), ...(lang !== 'en' ? [c.title.en, ...(c.aliases?.en || [])] : [])]);
      for (const n of names) if (n && n.length > 2) list.push({ n, id: c.id });
    }
    list.sort((a, b) => b.n.length - a.n.length);
    return (this._terms[lang] = list.map(x => ({ ...x, re: new RegExp(`(?<![\\p{L}\\p{N}\\-])${x.n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}\\-])`, 'iu') })));
  }
  // Escape text and wrap the first mention of each registered term in an inspectable button.
  autolink(text, lang, exclude = null) {
    const s = String(text ?? ''); const used = new Set([exclude]);
    // Phrases where a word only looks like a concept name (ESR is a settling rate, not a vector velocity; "vital force" is not a force) are never linked.
    const taken = [...s.matchAll(NOLINK)].map(m => [m.index, m.index + m[0].length, null]);
    for (const term of this.terms(lang)) {
      if (used.has(term.id)) continue;
      const m = term.re.exec(s); if (!m) continue;
      const a = m.index, b = a + m[0].length;
      if (taken.some(([x, y]) => a < y && b > x)) continue;
      taken.push([a, b, term.id]); used.add(term.id);
    }
    taken.splice(0, taken.length, ...taken.filter(x => x[2]));
    taken.sort((p, q) => p[0] - q[0]);
    let out = '', i = 0;
    for (const [a, b, id] of taken) { out += esc(s.slice(i, a)) + `<button type="button" class="kterm" data-c="${id}">${esc(s.slice(a, b))}</button>`; i = b; }
    return out + esc(s.slice(i));
  }
  search(q, lang) {
    q = q.trim().toLowerCase(); if (!q) return [];
    const res = [];
    for (const c of this.reg.concepts) {
      const title = pick(c.title, lang).toLowerCase(), al = [...(c.aliases?.[lang] || []), ...(c.aliases?.en || []), c.title.en].map(a => a.toLowerCase());
      let s = 0;
      if (title === q) s = 100; else if (title.startsWith(q)) s = 70; else if (al.some(a => a === q)) s = 65; else if (al.some(a => a.startsWith(q))) s = 50; else if (title.includes(q)) s = 40; else if (al.some(a => a.includes(q))) s = 30; else if (pick(c.hover, lang).toLowerCase().includes(q)) s = 10;
      if (s) res.push({ c, s: s + (c.core ? 5 : 0) });
    }
    return res.sort((a, b) => b.s - a.s).slice(0, 12).map(r => r.c);
  }
}

// ---------------- History & bookmarks (this browser only) ----------------
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
export const History = { list: () => store.get('ule.history', []), add(id) { const h = store.get('ule.history', []).filter(x => x !== id); h.unshift(id); store.set('ule.history', h.slice(0, 15)); } };
export const Bookmarks = { list: () => store.get('ule.bookmarks', []), has: id => store.get('ule.bookmarks', []).includes(id), toggle(id) { const b = store.get('ule.bookmarks', []); const i = b.indexOf(id); if (i < 0) b.push(id); else b.splice(i, 1); store.set('ule.bookmarks', b); return i < 0; } };
// Progress: which investigation steps a learner has answered correctly. Kept only in this browser; exportable as a file.
export const Progress = {
  KEY: 'ule.progress', get() { const v = store.get(this.KEY, {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; },
  mark(id, step, ok) { const all = this.get(); const p = all[id] || (all[id] = {}); if (ok) p[step] = true; p.t = Date.now(); store.set(this.KEY, all); },
  count(id, nRecall) { const p = this.get()[id] || {}; return ['predict', 'calc', ...Array.from({ length: nRecall }, (_, i) => 'rec' + i)].filter(k => p[k] === true).length; },
  done(id, inv, nRecall) { const p = this.get()[id] || {}; return !!(p.predict && p.calc && Array.from({ length: nRecall }, (_, i) => p['rec' + i]).every(Boolean)); },
  exportText() { return JSON.stringify({ site: 'universe-learning-environment', version: 1, saved: new Date().toISOString(), progress: this.get(), bookmarks: store.get('ule.bookmarks', []) }, null, 1); },
  importText(txt) { if (txt.length > 1e6) throw new Error('file too large'); const d = JSON.parse(txt); if (d?.site !== 'universe-learning-environment' || typeof d.progress !== 'object' || Array.isArray(d.progress)) throw new Error('not a progress file');
    const clean = {}; for (const [id, v] of Object.entries(d.progress)) if (/^[a-z0-9-]{1,60}$/.test(id) && v && typeof v === 'object') { clean[id] = {}; for (const [k, b] of Object.entries(v)) if (/^(predict|calc|rec\d{1,2})$/.test(k) && b === true) clean[id][k] = true; }
    store.set(this.KEY, clean); if (Array.isArray(d.bookmarks)) store.set('ule.bookmarks', d.bookmarks.filter(x => typeof x === 'string' && /^[a-z0-9-]{1,60}$/.test(x))); return Object.keys(clean).length; },
  clear() { store.set(this.KEY, {}); }
};
export const Prefs = { depth: () => store.get('ule.depth', 2), setDepth: d => store.set('ule.depth', d), level: () => store.get('ule.level', 'beginner'), setLevel: l => store.set('ule.level', l) };

// Pages that exist in the learner's language; links to any other page are marked as English-only for es/ht readers.
const ENGLISH_OK = /(^|\/)(dark-matter|learn)\//;
// ---------------- Number formatting ----------------
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
// Numbers follow the page's chosen language, not the browser's: English 15,000.5; Spanish and Haitian Creole 15 000,5 (narrow no-break space).
const commaLang = () => { try { return ['es', 'ht'].includes((globalThis.document?.documentElement.lang || 'en').slice(0, 2)); } catch (e) { return false; } };
// Spanish and Haitian Creole: decimal comma, narrow space between thousands, but a 4-digit whole part is not split (3000, 1509,63).
const loc = t => commaLang() ? t.replace(/[,.]/g, c => (c === ',' ? '\u202f' : ',')).replace(/^(-?\d)\u202f(\d{3})(?=,|$)/, '$1$2') : t;
export function fmt(x, sig = 4) {
  if (!isFinite(x)) return '—'; if (x === 0) return '0';
  const ax = Math.abs(x);
  if (ax >= 1e-3 && ax < 1e6) return loc(Number(x.toPrecision(sig)).toLocaleString('en', { maximumSignificantDigits: sig }));
  const e = Math.floor(Math.log10(ax)), m = x / 10 ** e;
  return `${loc(String(Number(m.toPrecision(sig))))} × 10${String(e).split('').map(c => SUP[c]).join('')}`;
}
// Plain-text rendering of the registry's LaTeX, for screen readers and pages without MathJax.
export function texToText(s) {
  let o = s;
  for (let k = 0; k < 4; k++) o = o.replace(/\\[td]?frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)').replace(/\\sqrt\{([^{}]*)\}/g, '√($1)');
  return o.replace(/\\left|\\right/g, '').replace(/\\mathrm\{([^{}]*)\}/g, '$1').replace(/\\,|\\quad/g, ' ').replace(/\\times/g, '×')
    .replace(/\\(pi|gamma|lambda|rho|tau|Delta|omega)/g, (_, g) => ({ pi: 'π', gamma: 'γ', lambda: 'λ', rho: 'ρ', tau: 'τ', Delta: 'Δ', omega: 'ω' })[g])
    .replace(/\^2/g, '²').replace(/\^3/g, '³').replace(/_\{([^{}]*)\}/g, '_$1').replace(/[{}]/g, '').replace(/\s+/g, ' ').trim();
}
export const typeset = el => { if (window.MathJax?.typesetPromise) window.MathJax.typesetPromise([el]).catch(() => {}); };

// ---------------- Contextual help: tooltips on hover/focus/tap, inspector on activation ----------------
export class Help {
  constructor(kn, { lang, depth = () => 2, onOpen, interceptLinksIn = null }) {
    Object.assign(this, { kn, lang, depth, onOpen, interceptLinksIn });
    this.tip = document.getElementById('ktip') || Object.assign(document.createElement('div'), { id: 'ktip', role: 'tooltip' });
    if (!this.tip.isConnected) document.body.appendChild(this.tip);
    this.cur = null; this.hideT = 0; this.lastPointer = 'mouse'; this.dismissed = null;
    const on = (t, f, o) => document.addEventListener(t, f, o);
    on('pointerover', e => { this.lastPointer = e.pointerType; const el = e.target.closest?.('[data-c]'); if (!el || e.pointerType === 'touch') return; clearTimeout(this.hideT); if (this.dismissed !== el) this.show(el); });
    on('pointerout', e => { const el = e.target.closest?.('[data-c]'); if (!el || e.pointerType === 'touch') return; if (el.contains(e.relatedTarget)) return; if (this.dismissed === el) this.dismissed = null; this.hideSoon(); });
    this.tip.addEventListener('pointerenter', () => clearTimeout(this.hideT));
    this.tip.addEventListener('pointerleave', () => this.hideSoon());
    on('focusin', e => { const el = e.target.closest?.('[data-c]'); if (el && this.lastPointer !== 'touch') this.show(el); });
    on('focusout', e => { const el = e.target.closest?.('[data-c]'); if (el) { if (this.dismissed === el) this.dismissed = null; this.hide(); } });
    on('pointerdown', e => { this.lastPointer = e.pointerType; if (!e.target.closest?.('[data-c]') && !this.tip.contains(e.target)) this.hide(); }, true);
    on('keydown', e => { if (e.key === 'Escape' && this.cur) { this.dismissed = this.cur; this.hide(); e.stopPropagation(); } }, true);
    on('click', e => {
      const el = e.target.closest?.('[data-c]'); if (!el || this.depth() === 0) return;
      const isLink = el.tagName === 'A' || el.closest('a');
      if (isLink && !(this.interceptLinksIn && el.closest(this.interceptLinksIn))) return; // links navigate normally
      e.preventDefault();
      if (this.lastPointer === 'touch' && this.cur !== el) { this.show(el, true); return; }
      if (this.depth() === 1) { this.show(el, this.lastPointer === 'touch'); return; }
      this.hide(); this.onOpen?.(el.dataset.c, el);
    });
    addEventListener('scroll', () => this.hide(), { passive: true });
  }
  show(el, touch = false) {
    if (this.depth() === 0) return; const c = this.kn.concept(el.dataset.c); if (!c) return;
    if (this.cur && this.cur !== el) this.cur.removeAttribute('aria-describedby');
    this.cur = el; el.setAttribute('aria-describedby', 'ktip');
    const more = this.depth() >= 2 ? `<small>${touch ? t(this.lang, 'tapMore') : t(this.lang, 'clickMore')}</small>` : '';
    this.tip.innerHTML = `<b>${esc(pick(c.title, this.lang))}</b>${esc(pick(c.hover, this.lang))}${more}`;
    this.tip.style.display = 'block';
    const r = el.getBoundingClientRect(), tw = this.tip.offsetWidth, th = this.tip.offsetHeight;
    let x = Math.min(Math.max(8, r.left + r.width / 2 - tw / 2), innerWidth - tw - 8), y = r.bottom + 8;
    if (y + th > innerHeight - 8) y = Math.max(8, r.top - th - 8);
    this.tip.style.left = x + 'px'; this.tip.style.top = y + 'px';
  }
  hideSoon() { clearTimeout(this.hideT); this.hideT = setTimeout(() => this.hide(), 350); }
  hide() { clearTimeout(this.hideT); this.tip.style.display = 'none'; if (this.cur) this.cur.removeAttribute('aria-describedby'); this.cur = null; }
}

// ---------------- Concept map (SVG; nodes are links, keyboard focusable) ----------------
export function localMap(kn, id, lang, { w = 380, h = 260, href = x => '#/c/' + x } = {}) {
  const nb = kn.neighbors(id).slice(0, 12), cx = w / 2, cy = h / 2, R = Math.min(w, h) / 2 - 34;
  const pts = nb.map((n, i) => { const a = -Math.PI / 2 + i / Math.max(1, nb.length) * 2 * Math.PI; return { ...n, x: cx + R * 1.25 * Math.cos(a), y: cy + R * Math.sin(a) }; });
  const node = (x, y, cid, big) => { const c = kn.concept(cid), title = pick(c.title, lang);
    const fs = title.length > 16 ? 10 : 12;
    return `<a href="${esc(href(cid))}" data-c="${cid}"><circle cx="${x}" cy="${y}" r="${big ? 30 : 7}" fill="${big ? '#ffc861' : c.core ? '#4ff0d2' : '#8f95bf'}" stroke="#0b0d1c" stroke-width="2"/><text x="${x}" y="${big ? y + 4 : y + 20}" text-anchor="middle" style="font-size:${fs}px;${big ? 'fill:#241800;font-weight:700' : ''}">${esc(title)}</text></a>`; };
  const edges = pts.map(p => `<line x1="${cx}" y1="${cy}" x2="${p.x}" y2="${p.y}" stroke="${EDGE_COLORS[p.type]}" stroke-width="1.6" ${p.incoming ? 'stroke-dasharray="4 3"' : ''}/>`).join('');
  return `<svg class="kmap" viewBox="0 0 ${w} ${h}" role="group" aria-label="${esc((t(lang, 'localMap') + ' ') + pick(kn.concept(id).title, lang))}">${edges}${pts.map(p => node(p.x, p.y, p.to)).join('')}${node(cx, cy, id, true)}</svg>` + legend(kn, lang);
}
export function legend(kn, lang) { return `<div class="klegend">${Object.entries(kn.reg.edgeTypes).map(([k, v]) => `<span><i style="background:${EDGE_COLORS[k]}"></i>${esc(pick(v, lang))}</span>`).join('')}</div>`; }
export function masterMap(kn, lang, { discipline = null, href = x => '#/c/' + x } = {}) {
  const ds = discipline ? [discipline] : Object.keys(kn.reg.disciplines);
  const cols = ds.map(d => kn.reg.concepts.filter(c => (discipline ? c.disciplines.includes(d) : c.disciplines[0] === d)));
  const colW = discipline ? 520 : 170, rowH = 44, W = Math.max(colW * ds.length, 360), H = 60 + Math.max(...cols.map(c => c.length), 1) * rowH;
  const pos = new Map();
  cols.forEach((col, i) => col.forEach((c, j) => pos.set(c.id, { x: colW * i + colW / 2 + (discipline ? (j % 2 ? 110 : -110) : 0), y: 60 + j * rowH })));
  let edges = '';
  for (const c of kn.reg.concepts) for (const e of c.edges || []) { const a = pos.get(c.id), b = pos.get(e.to); if (a && b) edges += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${EDGE_COLORS[e.type]}" stroke-opacity=".35"/>`; }
  const heads = ds.map((d, i) => `<text x="${colW * i + colW / 2}" y="24" text-anchor="middle" style="font-weight:700;fill:#ffc861">${esc(pick(kn.reg.disciplines[d], lang))}</text>`).join('');
  const nodes = [...pos].map(([id, p]) => { const c = kn.concept(id), title = pick(c.title, lang);
    return `<a href="${esc(href(id))}" data-c="${id}"><rect x="${p.x - 80}" y="${p.y - 15}" width="160" height="30" rx="15" fill="${c.core ? '#2a2550' : '#151935'}" stroke="${c.core ? '#ffc861' : '#3a4070'}"/><text x="${p.x}" y="${p.y + 4}" text-anchor="middle" style="font-size:${title.length > 22 ? 9.5 : 12}px">${esc(title)}</text></a>`; }).join('');
  return `<div style="overflow-x:auto"><svg class="kmap" viewBox="0 0 ${W} ${H}" style="min-width:${Math.min(W, 900)}px" role="group" aria-label="${esc(discipline ? pick(kn.reg.disciplines[discipline], lang) : t(lang, 'masterMapLong'))}">${heads}${edges}${nodes}</svg></div>${legend(kn, lang)}`;
}

// Licence notes on references, by language; an unknown note is shown in English and marked as English.
const LICENCE = {"es": {"Cited": "Citado", "Cited, not reproduced": "Citado, no reproducido", "Public domain": "Dominio público", "Cited (open preprint)": "Citado (preimpresión abierta)", "CC BY 4.0": "CC BY 4.0", "Public domain (text)": "Dominio público (texto)", "Cited (linked, not reproduced)": "Citado (enlazado, no reproducido)", "Cited (open access)": "Citado (acceso abierto)", "Public data (NIST)": "Datos públicos (NIST)", "Open access": "Acceso abierto", "Public domain (US)": "Dominio público (EE. UU.)", "W3C Document License": "Licencia de documentos del W3C", "Not reproduced": "No reproducido", "Cited (open repository copy)": "Citado (copia en repositorio abierto)", "Cited (university news summary linked)": "Citado (enlace a un resumen de noticias universitario)", "CC BY 4.0 (cited, not copied)": "CC BY 4.0 (citado, no copiado)", "Public domain (US government)": "Dominio público (gobierno de EE. UU.)", "Cited (values reproduced as facts with attribution)": "Citado (valores reproducidos como datos, con atribución)"}, "ht": {"Cited": "Site", "Cited, not reproduced": "Site, pa repwodwi", "Public domain": "Domèn piblik", "Cited (open preprint)": "Site (prepiblikasyon louvri)", "CC BY 4.0": "CC BY 4.0", "Public domain (text)": "Domèn piblik (tèks)", "Cited (linked, not reproduced)": "Site (gen lyen, pa repwodwi)", "Cited (open access)": "Site (aksè louvri)", "Public data (NIST)": "Done piblik (NIST)", "Open access": "Aksè louvri", "Public domain (US)": "Domèn piblik (Etazini)", "W3C Document License": "Lisans dokiman W3C", "Not reproduced": "Pa repwodwi", "Cited (open repository copy)": "Site (kopi nan depo louvri)", "Cited (university news summary linked)": "Site (lyen sou yon rezime nouvèl inivèsite)", "CC BY 4.0 (cited, not copied)": "CC BY 4.0 (site, pa kopye)", "Public domain (US government)": "Domèn piblik (gouvènman Etazini)", "Cited (values reproduced as facts with attribution)": "Site (valè yo repwodwi kòm enfòmasyon, ak non sous la)"}};
// Unit names that are words, by language; symbol units (m/s, kg) are the same everywhere.
const UNITS_L = { es: { 'µs/day': 'µs/día', Suns: 'soles', 'rev/min': 'rev/min' }, ht: { 'µs/day': 'µs/jou', Suns: 'solèy', 'rev/min': 'tou/min' } };
const unitL = (u, lang) => (u && UNITS_L[lang]?.[u]) ?? u;
const dimsL = (d, lang) => { const x = fmtDims(d); return x === 'dimensionless' ? t(lang, 'dimensionless') : x; };
// Labels inside the small concept drawings, by language (the drawings themselves are the same).
const ILL_L = {
  es: { 'Two masses pulling on each other with equal and opposite forces': 'Dos masas que se atraen con fuerzas iguales y opuestas', 'each pulls the other': 'cada una atrae a la otra',
    'The same push accelerates a small mass more than a large mass': 'El mismo empuje acelera más una masa pequeña que una grande', 'same push → small mass speeds up more': 'mismo empuje → la masa pequeña acelera más',
    'Two forces adding as arrows to give a net force': 'Dos fuerzas que se suman como flechas para dar una fuerza neta', 'net': 'neta',
    'A satellite with sideways velocity and inward gravity tracing an orbit': 'Un satélite con velocidad lateral y gravedad hacia dentro que traza una órbita',
    'A ball rolling down a curve converting potential energy into kinetic energy': 'Una bola que rueda por una curva y convierte energía potencial en energía cinética', 'height ⇄ motion': 'altura ⇄ movimiento',
    'A light clock at rest and a moving light clock whose light travels a longer diagonal path': 'Un reloj de luz en reposo y otro en movimiento cuya luz recorre un camino diagonal más largo', 'at rest': 'en reposo', 'longer path': 'camino más largo',
    'A light wave whose colour depends on wavelength': 'Una onda de luz cuyo color depende de la longitud de onda', 'wavelength λ sets colour and photon energy E = hc/λ': 'la longitud de onda λ fija el color y la energía del fotón E = hc/λ' },
  ht: { 'Two masses pulling on each other with equal and opposite forces': 'De mas k ap rale youn lòt ak fòs ki egal e opoze', 'each pulls the other': 'chak rale lòt la',
    'The same push accelerates a small mass more than a large mass': 'Menm pouse a akselere yon ti mas plis pase yon gwo mas', 'same push → small mass speeds up more': 'menm pouse → ti mas la akselere plis',
    'Two forces adding as arrows to give a net force': 'De fòs k ap adisyone kòm flèch pou bay yon fòs total', 'net': 'total',
    'A satellite with sideways velocity and inward gravity tracing an orbit': 'Yon satelit ki gen velosite sou kote ak gravite ki rale anndan k ap trase yon òbit',
    'A ball rolling down a curve converting potential energy into kinetic energy': 'Yon boul k ap woule desann yon koub e k ap tounen enèji potansyèl an enèji sinetik', 'height ⇄ motion': 'wotè ⇄ mouvman',
    'A light clock at rest and a moving light clock whose light travels a longer diagonal path': 'Yon revèy limyè an repo ak yon revèy limyè k ap deplase, kote limyè a fè yon chemen dyagonal ki pi long', 'at rest': 'an repo', 'longer path': 'chemen pi long',
    'A light wave whose colour depends on wavelength': 'Yon vag limyè ki gen koulè ki depann de longè vag li', 'wavelength λ sets colour and photon energy E = hc/λ': 'longè vag λ fikse koulè ak enèji foton E = hc/λ' },
};
const illus = (svg, lang) => { const m = ILL_L[lang]; return m ? svg.replace(/(aria-label=")([^"]*)(")|(>)([^<>]*[a-z]{2,}[^<>]*)(<)/g, (all, a1, a2, a3, b1, b2, b3) => a1 ? a1 + (m[a2] ?? a2) + a3 : b1 + (m[b2] ?? b2) + b3) : svg; };
// ---------------- Concept card (depth 2–4) ----------------
const ev = (k, kn, lang) => `<span class="kev ${k}" title="${esc(pick(kn.reg.evidenceClasses[k]?.desc, lang))}">${esc(pick(kn.reg.evidenceClasses[k], lang))}</span>`;
export function cite(kn, sid, lang) {
  const s = kn.src[sid]; if (!s) return '';
  const flag = s.verified === true ? '' : ` <em>(${t(lang, 'unverifiedLink')})</em>`;
  return `<li class="kref"><span${lang === 'en' ? '' : ' lang="en"'}>${esc(s.citation)}</span> <a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(new URL(s.url).hostname)}</a> · ${lang === 'en' || !LICENCE[lang]?.[s.licence] ? `<span${lang === 'en' ? '' : ' lang="en"'}>${esc(s.licence)}</span>` : esc(LICENCE[lang][s.licence])}${flag}</li>`;
}
export function conceptCard(kn, id, { lang, depth = 2, level = 'beginner', full = false, hubHref = x => hubURL('/c/' + x), mapHref } = {}) {
  const c = kn.concept(id); if (!c) return `<p>${esc(id)}?</p>`;
  const L = k => t(lang, k), lv = c.levels?.[level] ? level : 'beginner';
  const disc = c.disciplines.map(d => `<a href="${esc(hubHref('').replace(/\/c\/$/, '/map/' + d))}">${esc(pick(kn.reg.disciplines[d], lang))}</a>`).join(' · ');
  let h = `<article class="kcard" data-card="${id}"><nav class="kcrumb" aria-label="${L('breadcrumb')}"><a href="${esc(hubURL('/'))}">${L('concepts')}</a> › ${disc} › <span aria-current="page">${esc(pick(c.title, lang))}</span></nav>`;
  h += `<div class="krow" style="justify-content:space-between"><h3 id="kc-${id}">${esc(pick(c.title, lang))}</h3><button type="button" class="kbtn" data-bm="${id}" aria-pressed="${Bookmarks.has(id)}">${Bookmarks.has(id) ? L('bookmarked') : L('bookmark')}</button></div>`;
  if (c.illustration && ILLUSTRATIONS[c.illustration]) h += ev('illustration', kn, lang) + illus(ILLUSTRATIONS[c.illustration], lang);
  h += `<p class="kdef">${kn.autolink(pick(c.hover, lang), lang, id)}</p>`;
  const levels = ['beginner', 'intermediate', 'advanced'].filter(k => c.levels?.[k]);
  if (levels.length > 1) h += `<div class="kseg" role="group" aria-label="${L('learner')}">${levels.map(k => `<button type="button" data-lv="${k}" aria-pressed="${k === lv}">${L(k)}</button>`).join('')}</div>`;
  if (c.levels?.[lv]) { const own = !!c.levels[lv][lang]; h += `<p style="margin-top:8px"${own ? '' : ' lang="en"'}>${kn.autolink(pick(c.levels[lv], lang), lang, id)}</p>${own || lang === 'en' ? '' : `<p class="kref">(${t(lang, 'englishOnly')})</p>`}`; }
  const eq0 = c.equations?.[0] && kn.eq.get(c.equations[0]);
  if (eq0) h += `<h4>${L('equations')}</h4>${ev('model', kn, lang)}<div class="ktex" aria-hidden="true">\\[${eq0.latex}\\]</div><p class="k-sr">${esc(texToText(eq0.latex))}</p>`;
  h += `<h4>${L('related')}</h4>${localMap(kn, id, lang, { href: mapHref || (x => hubURL('/c/' + x)) })}`;
  if (depth >= 3) {
    if (c.mechanism) h += `<h4>${L('mechanism')}</h4><p>${kn.autolink(pick(c.mechanism, lang), lang, id)}</p>`;
    if (c.applications?.length) h += `<h4>${L('applications')}</h4><ul class="klist">${c.applications.map(a => `<li><b>${esc(pick(a.title, lang))}</b> — ${kn.autolink(pick(a.text, lang), lang, id)}</li>`).join('')}</ul>`;
    if (c.history?.length) h += `<h4>${L('history')}</h4><ul class="klist">${c.history.map(x => `<li>${ev(kn.reg.evidenceClasses[x.kind] ? x.kind : 'history', kn, lang)}${kn.autolink(pick(x.text, lang), lang, id)} <span class="kref"${lang === 'en' ? '' : ' lang="en"'}>— ${esc(kn.src[x.source]?.short || kn.src[x.source]?.citation.split('.')[0])}</span></li>`).join('')}</ul>`;
    if (c.simulations?.length) h += `<h4>${L('simulations')}</h4><ul class="klist">${c.simulations.map(s => s.href ? `<li><a href="${esc(new URL(s.href, hubURL()).href)}" target="_blank" rel="noopener"><span${lang !== 'en' && !s.label?.[lang] ? ' lang="en"' : ''}>${esc(pick(s.label, lang))}</span>${lang !== 'en' && !ENGLISH_OK.test(s.href) ? ` <span class="kref">(${t(lang, 'pageEnglish')})</span>` : ''} ↗</a></li>` : `<li><a href="${esc(hubURL('/c/' + id + '?depth=4'))}">${esc(pick(s.label, lang))}</a></li>`).join('')}</ul>`;
    if (c.refs?.length) h += `<h4>${L('references')}</h4><ul class="klist">${c.refs.map(r => cite(kn, r, lang)).join('')}</ul>`;
  }
  if (!full) h += `<p style="margin-top:14px"><a class="kbtn pri" href="${esc(hubHref(id) + (depth >= 4 ? '?depth=4' : ''))}" target="_blank" rel="noopener">${L('openFull')} ↗</a></p>`;
  return h + '</article>';
}
// Wire the interactive bits inside a rendered card (learner level, bookmark).
export function wireCard(root, rerender) {
  root.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => { Prefs.setLevel(b.dataset.lv); rerender(); });
  root.querySelectorAll('[data-bm]').forEach(b => b.onclick = () => { Bookmarks.toggle(b.dataset.bm); rerender(); });
  typeset(root);
}

// ---------------- Interactive equation ----------------
export function equationWidget(el, kn, eqId, lang, { onChange } = {}) {
  const eq = kn.eq.get(eqId), L = k => t(lang, k), vars = inputsFor(eq), uid = 'eq-' + eqId;
  const toSlider = (s, v) => s.scale === 'log' ? Math.round((Math.log10(v) - Math.log10(s.min)) / (Math.log10(s.max) - Math.log10(s.min)) * 1000) : Math.round((v - s.min) / (s.max - s.min) * 1000);
  const fromSlider = (s, x) => s.scale === 'log' ? 10 ** (Math.log10(s.min) + x / 1000 * (Math.log10(s.max) - Math.log10(s.min))) : s.min + x / 1000 * (s.max - s.min);
  const chip = (s, k) => s.concept ? `<button type="button" class="chip" data-c="${s.concept}" aria-label="${esc(k + ': ' + pick(s.name, lang))}">\\(${s.tex}\\)</button>` : `<span class="chip"><span aria-hidden="true">\\(${s.tex}\\)</span><span class="k-sr">${esc(pick(s.name, lang))}</span></span>`;
  const rows = Object.entries(eq.symbols).map(([k, s]) => `${chip(s, k)}<div><div class="meta">${esc(pick(s.name, lang))} · ${esc(unitL(s.unit, lang) || '—')}${dimsL(s.dims, lang) !== s.unit ? ` · <span>SI: ${dimsL(s.dims, lang)}</span>` : ''}</div>${s.const ? `<div class="val">${fmt(s.value)} ${esc(s.unit)} <span class="meta">(${L('constant')})</span></div>` : `<div class="krow"><input type="range" min="0" max="1000" step="1" id="${uid}-${k}" data-k="${k}" value="${toSlider(s, s.value)}" aria-label="${esc(pick(s.name, lang))}" aria-valuetext="${esc(fmt(s.value) + ' ' + s.unit)}" style="flex:1"><span class="val" id="${uid}-${k}-v">${fmt(s.value)} ${esc(s.unit)}</span></div>`}</div>`).join('');
  const dimLine = () => {
    if (eq.dimForm) { const d = dimsOf(eq.dimForm, eq.symbols), ok = sameDims(d, eq.output.dims); return `${L('dims')}: <span class="${ok ? 'ok' : 'bad'}">${dimsL(d, lang)} ${ok ? '=' : '≠'} ${dimsL(eq.output.dims, lang)} ${ok ? '✓' : '✗'}</span>`; }
    return `${L('dims')}: ${(eq.groups || []).map(g => { const ok = sameDims(dimsOf(g, eq.symbols), {}); return `<span class="${ok ? 'ok' : 'bad'}">${Object.entries(g).map(([k, p]) => eq.symbols[k].tex.replace(/\\/g, '') + (p === 1 ? '' : '^' + p)).join('·')} → ${t(lang, 'dimensionless')} ${ok ? '✓' : '✗'}</span>`; }).join('; ')}`;
  };
  el.innerHTML = `<section class="keq" aria-labelledby="${uid}-t"><h4 id="${uid}-t">${esc(pick(eq.title, lang))} ${ev('model', kn, lang)}</h4>
    <div class="ktex" aria-hidden="true">\\[${eq.latex}\\]</div><p class="k-sr">${esc(texToText(eq.latex))}</p>
    <div class="ksym">${rows}</div>
    <div class="kout"><span>${chip(eq.output, eq.output.sym)} ${esc(pick(eq.output.name, lang))}</span><b id="${uid}-out" aria-live="polite"></b></div>
    <p class="kdim">${dimLine()}</p>
    <div class="krow"><button type="button" class="kbtn" data-ex>${L('worked')}: ${esc(pick(eq.example.label, lang))}</button><button type="button" class="kbtn" data-reset>${L('reset')}</button></div>
    <div id="${uid}-steps" class="kfb"></div>
    <details class="kmore"><summary>${L('assumptions')}</summary><ul>${pick(eq.assumptions, lang).map(a => `<li>${esc(a)}</li>`).join('')}</ul></details>
    <details class="kmore"><summary>${L('derivation')}</summary><ol>${pick(eq.derivation, lang).map(a => `<li>${esc(a)}</li>`).join('')}</ol></details></section>`;
  const out = el.querySelector(`#${uid}-out`);
  const fmtOut = v => { if (!isFinite(v)) return '— (' + t(lang, 'outOfRange') + ')'; let s = `${fmt(v, 6)} ${unitL(eq.output.unit, lang)}`; if (eq.output.alt) s += ` (${fmt(v * eq.output.alt.factor)} ${unitL(eq.output.alt.unit, lang)})`; if (eq.output.display === 'deficit') s += ` — ${fmt((1 - v) * 86400 * 1e6)} ${t(lang, 'usPerDay')} ${t(lang, 'slowerFar')}`; return s; };
  const update = () => { const v = evaluate(eq, vars); out.textContent = fmtOut(v); onChange?.(v, { ...vars }); return v; };
  el.querySelectorAll('input[data-k]').forEach(inp => inp.addEventListener('input', () => { const k = inp.dataset.k, s = eq.symbols[k]; vars[k] = fromSlider(s, +inp.value); const txt = fmt(vars[k]) + ' ' + s.unit; el.querySelector(`#${uid}-${k}-v`).textContent = txt; inp.setAttribute('aria-valuetext', txt); el.querySelector(`#${uid}-steps`).textContent = ''; update(); }));
  const setAll = vals => { Object.assign(vars, inputsFor(eq), vals); for (const [k, s] of Object.entries(eq.symbols)) if (!s.const) { const inp = el.querySelector(`#${uid}-${k}`); inp.value = toSlider(s, vars[k]); el.querySelector(`#${uid}-${k}-v`).textContent = fmt(vars[k]) + ' ' + s.unit; } return update(); };
  el.querySelector('[data-ex]').onclick = () => { const v = setAll(eq.example.inputs);
    el.querySelector(`#${uid}-steps`).innerHTML = `<b>${L('worked')}:</b> ${Object.entries(eq.symbols).map(([k, s]) => `${esc(s.tex.replace(/\\/g, ''))} = ${fmt(vars[k])} ${esc(unitL(s.unit, lang))}`).join('; ')}. <br>${esc(texToText(eq.latex).split('=')[0])}= <b>${esc(fmtOut(v))}</b>`; };
  el.querySelector('[data-reset]').onclick = () => { setAll({}); el.querySelector(`#${uid}-steps`).textContent = ''; };
  update(); typeset(el);
  return { get value() { return evaluate(eq, vars); }, set: setAll, vars };
}

// Read a typed number: accepts 687.4, 687,4 (decimal comma), 1,234,567 or 1 234 567 (thousands), 6.87e2 and 6.87×10^2.
export function parseAnswer(txt, lang = 'en') {
  txt = String(txt).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(d)); // exponents typed as superscripts, as the site writes them
  if (lang === 'es' || lang === 'ht') { // decimal comma; dots or spaces group thousands
    let t = String(txt).trim().replace(/[\s\u00a0\u202f]/g, '').replace(/[×x]10\^?/i, 'e').replace(/[⁻−]/g, '-');
    if (/^-?\d{1,3}(\.\d{3})+(,\d+)?(e-?\d+)?$/i.test(t)) t = t.replace(/\./g, '');
    return t.replace(',', '.');
  }
  let s = String(txt).trim().replace(/\s/g, '').replace(/[×x]10\^?/i, 'e').replace(/[⁻−]/g, '-');
  if (/^-?\d{1,3}(,\d{3})+(\.\d+)?(e-?\d+)?$/i.test(s)) s = s.replace(/,/g, '');
  else if (/^-?\d*,\d+(e-?\d+)?$/i.test(s)) s = s.replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+,\d+$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  return s;
}
// ---------------- Investigation: Observe → Predict → Manipulate → Measure → Calculate → Explain → Apply → Recall ----------------
export function investigation(el, kn, id, lang, { sim } = {}) {
  const c = kn.concept(id), inv = c.investigation, L = k => t(lang, k), P = o => kn.autolink(pick(o, lang), lang, id);
  const mcq = (q, opts, ans, why, name) => `<p><b>${esc(pick(q, lang))}</b></p><div role="group" aria-label="${esc(pick(q, lang))}">${pick(opts, lang).map((o, i) => `<button type="button" class="kopt" data-q="${name}" data-i="${i}" data-a="${ans}">${esc(o)}</button>`).join('')}</div><p class="kfb" id="${name}-fb" aria-live="polite" data-why="${esc(pick(why, lang))}"></p>`;
  el.innerHTML = `<div class="kinv">
   <section class="kstep"><h5>${L('observe')}</h5><p>${P(inv.observe)}</p></section>
   <section class="kstep"><h5>${L('predict')}</h5>${mcq(inv.predict.q, inv.predict.options, inv.predict.answer, inv.predict.feedback, 'pred-' + id)}</section>
   <section class="kstep"><h5>${L('manipulate')}</h5><p>${P(inv.manipulate)}</p></section>
   <section class="kstep"><h5>${L('measure')}</h5><p>${P(inv.measure)}</p>${sim ? `<button type="button" class="kbtn" data-rec>${L('recordReading')}</button><table class="kref" style="margin-top:6px"><tbody data-tab></tbody></table>` : ''}</section>
   <section class="kstep"><h5>${L('calculate')}</h5><p>${esc(pick(inv.calculate.prompt, lang))}</p><div data-eq></div><label class="krow">${L('yourAnswer')} <input class="knum" type="text" inputmode="decimal" data-ans aria-describedby="calc-${id}-fb"></label> <button type="button" class="kbtn pri" data-chk>${L('check')}</button><p class="kfb" id="calc-${id}-fb" aria-live="polite"></p></section>
   <section class="kstep"><h5>${L('explain')}</h5><p>${P(inv.explain)}</p></section>
   <section class="kstep"><h5>${L('apply')}</h5><p>${P(inv.apply)}</p></section>
   <section class="kstep"><h5>${L('recall')}</h5>${c.assessment.map((a, i) => mcq(a.q, a.options, a.answer, a.why, `rec-${id}-${i}`)).join('')}<p class="kfb" data-score aria-live="polite"></p></section></div>`;
  let score = 0, done = 0;
  el.querySelectorAll('.kopt').forEach(b => b.onclick = () => {
    const grp = el.querySelectorAll(`[data-q="${b.dataset.q}"]`); if ([...grp].some(x => x.disabled)) return;
    const ok = +b.dataset.i === +b.dataset.a; grp.forEach(x => { x.disabled = true; if (+x.dataset.i === +x.dataset.a) x.classList.add('ok'); }); if (!ok) b.classList.add('no');
    const fb = el.querySelector(`#${b.dataset.q}-fb`); fb.textContent = (ok ? L('correct') : L('notQuite')) + ' ' + fb.dataset.why;
    if (b.dataset.q.startsWith('rec-')) { done++; if (ok) score++; el.querySelector('[data-score]').textContent = `${score} / ${done}`; Progress.mark(id, 'rec' + b.dataset.q.split('-').pop(), ok); }
    else Progress.mark(id, 'predict', ok);
  });
  const w = equationWidget(el.querySelector('[data-eq]'), kn, inv.calculate.eq, lang);
  el.querySelector('[data-chk]').onclick = () => {
    const raw = parseAnswer(el.querySelector('[data-ans]').value, lang);
    const v = parseFloat(raw), fb = el.querySelector(`#calc-${id}-fb`), want = inv.calculate.answer;
    if (!isFinite(v)) { fb.textContent = L('enterNumber'); return; }
    const ok = Math.abs(v - want) <= Math.abs(want) * inv.calculate.tol; Progress.mark(id, 'calc', ok);
    fb.innerHTML = ok ? `${L('correct')} ${fmt(want)}.` : `${L('notQuite')} ${L('useWorked')}`;
  };
  if (sim) el.querySelector('[data-rec]').onclick = () => { const r = sim.readings(); el.querySelector('[data-tab]').insertAdjacentHTML('beforeend', `<tr>${Object.entries(r).map(([k, v]) => `<td style="padding:2px 8px">${esc(k)}: <b>${esc(v)}</b></td>`).join('')}</tr>`); };
  typeset(el);
  return { equation: w };
}
