// Page translation for the stand-alone labs (Solar system, Clinic, Maths, Black holes, Star stuff, History, Reflect).
// Each page keeps its English HTML. A per-page phrase list (shared/pages/<page>.js) gives Spanish and Haitian Creole for each
// "text unit": an element with its own text whose children are only inline tags. A unit is written as its text with inline
// tags shown bare (<b>…</b>) and live values (child elements with an id) shown as {id}. The translation must keep the same
// tags and {ids} in the same order; then only the words are swapped, so scripts keep their element references and listeners.
// Keys may contain {#} (a number) or {*} (any text) for strings that scripts build with values in them.
// Anything still English after translation is marked lang="en" so screen readers pronounce it correctly; window.__i18nMissing lists it.
// Numbers that page scripts write in English style (1,234.5) are shown in Spanish and Haitian Creole style (1 234,5; 4-digit 3000 unsplit).
import { getLang, setLang, t, LANGS, LANG_NAMES } from './i18n.js';
import COMMON from './pages/common.js';

const INLINE = new Set(['A', 'B', 'STRONG', 'I', 'EM', 'SPAN', 'SMALL', 'SUP', 'SUB', 'CODE', 'ABBR', 'BR', 'KBD', 'U', 'S', 'MARK', 'Q', 'CITE', 'VAR', 'TIME', 'LABEL']);
const SKIP = new Set(['SCRIPT', 'STYLE', 'CANVAS', 'SVG', 'svg', 'TEXTAREA', 'NOSCRIPT', 'TEMPLATE', 'MATH']);
// Parts of the page that are translated elsewhere (the shared concept drawers, tooltips, linked terms) or are maths.
const NOI = '[data-noi18n],[translate=no],.kterm,#knav,#kdrawer,#ktip,mjx-container,mjx-assistive-mml,.MathJax';
const ATTRS = ['aria-label', 'title', 'placeholder', 'alt', 'aria-roledescription', 'aria-valuetext'];
const NUM = '[-−+]?\\d[\\d,.]*(?:[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+|\\s?×\\s?10[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)?';
// Strings with no words in them (numbers, symbols, unit abbreviations) need no translation.
const UNITS = /(?<!\p{L})(?:km|cm|nm|mm|µm|pm|fm|Å|m|s|ms|µs|kg|g|AU|au|UA|ly|pc|kpc|K|°C|°F|Hz|kHz|MHz|GHz|keV|MeV|eV|J|W|N|T|Gy|mGy|mSv|Sv|MBq|Bq|dB|rpm|mmHg|Pa|kPa|L|mL|ng|µV|mV|V|M☉|h|min|yr|Myr|Gyr|x|e|π|SNR|RCF|NA|TR|TE|T1|T2|PET|MRI|GPS|ID|PDF|CT)(?!\p{L})/gu;
export const neutral = s => /^\s*\\[[(]/.test(s) || /^\s*[A-Z][a-z]?\s*$/.test(s) || !/\p{L}{2,}/u.test(s.replace(UNITS, '').replace(/\d/g, ''));

const sup = '⁰¹²³⁴⁵⁶⁷⁸⁹';
// English-style number → Spanish/Kreyòl style. Only for text that page scripts produce in English style.
// Strings this function has already produced. Converting one again would be wrong ("1.234" → "1,234" → "1234"),
// so they are returned unchanged. Capped so a long session cannot grow it without limit.
const localised = new Set();
const markLocal = t => { if (localised.size > 5000) localised.clear(); localised.add(t); return t; };
export function localNum(s) {
  if (/\d\u202f\d/.test(s) || localised.has(s)) return s; // already in Spanish/Kreyòl style
  const orig = s;
  // A list of numbers ("0.262, 0.262" or "37%, 2.5%") gets "; " between items, so a decimal comma cannot be misread.
  s = s.replace(/([\d%]), (?=[-−]?\d)/g, '$1; ');
  const out = s.replace(/\d[\d,]*(?:\.\d+)?/g, m => {
    if (/,\d{1,2}(?!\d)/.test(m) || /,\d{4,}/.test(m) || /^0,/.test(m) || (m.match(/\./g) || []).length > 1) return m; // not an English number; leave alone
    let [int, dec] = m.split('.'); int = int.replace(/,/g, '');
    if (int.length > 4) int = int.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return dec !== undefined ? int + ',' + dec : int;
  });
  if (out !== orig) markLocal(out);
  return out;
}

let lang = 'en', dict = {}, patterns = [];
const written = new WeakMap();
export const missing = new Set();

function keyOf(el) {
  let k = '';
  for (const n of el.childNodes) {
    if (n.nodeType === 3) k += n.nodeValue;
    else if (n.nodeType === 1) {
      if (n.id) k += `{${n.id}}`;
      else if (n.tagName === 'BR') k += '<br>';
      else k += `<${n.tagName.toLowerCase()}>${keyOf(n)}</${n.tagName.toLowerCase()}>`;
    }
  }
  return k;
}
const norm = s => s.replace(/\s+/g, ' ').trim();
// A unit: has its own words, and every descendant is an inline tag.
function isUnit(el) {
  if (SKIP.has(el.tagName) || el.closest(NOI)) return false;
  let own = false;
  for (const n of el.childNodes) {
    if (n.nodeType === 3 && n.nodeValue.trim()) own = true;
    if (n.nodeType === 1 && !n.id && (!INLINE.has(n.tagName) || [...n.querySelectorAll('*')].some(d => !INLINE.has(d.tagName) && !d.closest('[id]')))) return false;
  }
  return own;
}
// Split a translation into the same shape as the English unit: text runs, tags and {slots}.
const tokens = s => s.split(/(<\/?[a-z]+>|<br>|\{[\w-]+\})/).filter(x => x !== '');
// The live unit as a list: structural items (open/close tag, slot, <br>) with the text nodes that sit in each gap between them.
function liveShape(el) {
  const items = [], gaps = [[]];
  const walk = node => {
    for (const n of node.childNodes) {
      if (n.nodeType === 3) gaps[gaps.length - 1].push(n);
      else if (n.nodeType === 1) {
        const tag = n.tagName.toLowerCase();
        if (n.id) { items.push({ tok: `{${n.id}}`, el: n, parent: node }); gaps.push([]); }
        else if (tag === 'br') { items.push({ tok: '<br>', el: n, parent: node }); gaps.push([]); }
        else { items.push({ tok: `<${tag}>`, el: n, parent: n, open: true }); gaps.push([]); walk(n); items.push({ tok: `</${tag}>`, el: n, parent: node }); gaps.push([]); }
      }
    }
  };
  walk(el); return { items, gaps };
}
// Swap only the words. Returns false (and changes nothing) if the translation's tags and slots differ from the English.
function fill(el, tr) {
  const { items, gaps } = liveShape(el);
  const tk = tokens(tr), struct = tk.filter(x => /^(<\/?[a-z]+>|<br>|\{[\w-]+\})$/.test(x));
  if (struct.join('') !== items.map(x => x.tok).join('')) return false;
  const texts = [[]]; for (const x of tk) if (/^(<\/?[a-z]+>|<br>|\{[\w-]+\})$/.test(x)) texts.push([]); else texts[texts.length - 1].push(x);
  gaps.forEach((nodes, g) => {
    const want = texts[g].join('');
    if (nodes.length) {
      const lead = /^\s/.test(nodes[0].nodeValue) && g > 0 && !/^[;,.:]/.test(want.trim()) ? ' ' : '', tail = /\s$/.test(nodes[nodes.length - 1].nodeValue) && g < items.length ? ' ' : '';
      nodes[0].nodeValue = want.trim() ? lead + want.trim() + tail : (want ? want : nodes.length && /\s/.test(nodes.map(n => n.nodeValue).join('')) && g > 0 && g < items.length ? ' ' : '');
      for (const n of nodes.slice(1)) n.nodeValue = '';
    } else if (want) {
      // Text where the English had none: put it in the right place.
      const node = document.createTextNode(want);
      if (g === 0) el.insertBefore(node, el.firstChild);
      else { const prev = items[g - 1]; if (prev.open) prev.el.insertBefore(node, prev.el.firstChild); else prev.el.after(node); }
    }
  });
  return true;
}
function lookup(key, depth = 0) {
  if (dict[key] !== undefined) return dict[key];
  for (const p of patterns) {
    const m = key.match(p.re); if (!m) continue;
    // Captured pieces are translated too ("3.2 days" inside a longer message), one level deep at a time.
    // A captured piece with words in it must itself be translatable, or the whole entry counts as untranslated.
    const caps = m.slice(1); let k = 0, ok = true;
    const out = p.to.replace(/\{[#*]\}/g, ph => { const v = caps[k++] ?? ''; if (ph === '{#}') return localNum(v); const w = depth < 8 ? lookup(norm(v), depth + 1) : undefined; if (w !== undefined) return w; if (!neutral(v)) ok = false; return localNum(v); });
    if (ok) return out;
  }
  return undefined;
}
export function tr(en) {
  if (lang === 'en') return en;
  // Translated output already has Spanish/Kreyòl numbers; it is remembered so it is never converted a second time.
  const v = lookup(norm(en)); if (v !== undefined) return markLocal(v);
  if (!neutral(en)) missing.add(norm(en));
  return localNum(en);
}
function unit(el) {
  const key = norm(keyOf(el)); if (!key) return;
  if (written.get(el) === el.textContent) return;
  const v = lookup(key);
  if (v !== undefined && fill(el, v)) el.removeAttribute('lang');
  else {
    // Live values and other script text: localise English-style numbers; mark leftover English.
    for (const n of el.childNodes) if (n.nodeType === 3) { const l = localNum(n.nodeValue); if (l !== n.nodeValue) n.nodeValue = l; }
    if (!neutral(key.replace(/\{[\w-]+\}|<\/?[a-z]+>/g, ''))) { el.setAttribute('lang', 'en'); missing.add(key); }
  }
  written.set(el, el.textContent);
}
const settled = el => written.get(el) === el.textContent;
const settledAbove = el => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (written.has(p)) return written.get(p) === p.textContent; return false; };
const wroteAttr = new WeakMap();
function attrs(el) {
  if (el.closest?.(NOI)) return;
  const mine = wroteAttr.get(el) || {};
  for (const a of ATTRS) {
    const v = el.getAttribute?.(a); if (!v || mine[a] === v) continue;
    const w = lookup(norm(v));
    if (w !== undefined) { mine[a] = w; wroteAttr.set(el, mine); if (w !== v) el.setAttribute(a, w); }
    else if (!neutral(v)) missing.add(`@${a}: ${norm(v)}`);
    else { const l = localNum(v); if (l !== v) { mine[a] = l; wroteAttr.set(el, mine); el.setAttribute(a, l); } }
  }
}
// Charts drawn as SVG: translate each text label, title (hover text) and tspan on its own.
function svgText(svg) {
  if (svg.closest(NOI)) return;
  for (const n of svg.querySelectorAll('text, title, tspan, desc')) {
    if (n.children.length || written.get(n) === n.textContent) continue;
    const k = norm(n.textContent); if (!k) continue;
    const v = lookup(k);
    if (v !== undefined) n.textContent = v.replace(/<[^>]+>/g, '');
    else if (neutral(k)) { const l = localNum(n.textContent); if (l !== n.textContent) n.textContent = l; }
    else missing.add(k);
    written.set(n, n.textContent);
  }
}
function apply(root) {
  if (root.nodeType === 1 && root.tagName.toLowerCase() === 'svg') { attrs(root); svgText(root); return; }
  if (root.nodeType !== 1 || SKIP.has(root.tagName) || root.closest(NOI)) return;
  attrs(root);
  if (written.get(root) === root.textContent) { for (const d of root.querySelectorAll('[id]')) apply(d); return; } // already done (linking terms later does not change the words)
  if (isUnit(root)) { unit(root); for (const d of root.querySelectorAll('[id]')) apply(d); return; }
  for (const c of root.children) apply(c);
  loose(root);
}
// Loose text directly inside a non-unit (e.g. text beside a block child): translate each run on its own.
function loose(root) {
  if (written.get(root) === root.textContent) return;
  let changed = false;
  for (const n of root.childNodes) if (n.nodeType === 3 && n.nodeValue.trim()) {
    const v = lookup(norm(n.nodeValue));
    if (v !== undefined) { n.nodeValue = n.nodeValue.replace(/\S[\s\S]*\S|\S/, v); changed = true; }
    else if (!neutral(n.nodeValue)) missing.add(norm(n.nodeValue));
  }
  if (changed) written.set(root, root.textContent);
}

// Language menu (added to the page's navigation if the page has none) and the AI-translation notice.
function menu() {
  let sel = document.getElementById('lang');
  if (!sel) {
    const nav = document.querySelector('nav.site') || document.querySelector('header') || document.body;
    const lab = document.createElement('label'); lab.setAttribute('data-noi18n', ''); lab.style.marginLeft = 'auto';
    sel = document.createElement('select'); sel.id = 'lang'; sel.className = 'btn';
    for (const l of LANGS) { const o = document.createElement('option'); o.value = l; o.textContent = LANG_NAMES[l]; sel.appendChild(o); }
    lab.appendChild(sel); nav.appendChild(lab);
  }
  sel.setAttribute('aria-label', t(lang, 'language')); sel.value = lang;
  sel.addEventListener('change', () => { setLang(sel.value); location.reload(); });
  if (lang !== 'en') {
    const p = document.createElement('p'); p.id = 'tdraft'; p.setAttribute('role', 'note'); p.setAttribute('data-noi18n', '');
    p.style.cssText = 'margin:8px 0;padding:6px 10px;border:1px solid #ffc861;border-radius:8px;font-size:14px';
    p.textContent = t(lang, 'translationDraft');
    const h = document.querySelector('header'); (h || document.body.firstElementChild).insertAdjacentElement('afterend', p);
  }
}

// pages: { es: [[en, es], ...], ht: [[en, ht], ...] } or rows [[en, es, ht], ...].
export function localize(rows, { onReady } = {}) {
  lang = getLang();
  document.documentElement.lang = lang;
  if (lang !== 'en') {
    const col = lang === 'es' ? 1 : 2;
    for (const r of [...COMMON, ...rows]) {
      const en = norm(r[0]), v = r[col];
      if (/\{[#*]\}/.test(en)) {
        const re = new RegExp('^' + en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\{#\\\}/g, `(${NUM})`).replace(/\\\{\\\*\\\}/g, '(.+?)') + '$');
        patterns.push({ re, to: v });
      } else dict[en] = v;
    }
    const tt = lookup(norm(document.title)); if (tt) document.title = tt.replace(/<[^>]+>/g, '');
    apply(document.body);
    new MutationObserver(ms => {
      for (const m of ms) {
        if (m.type === 'attributes') { if (ATTRS.includes(m.attributeName)) attrs(m.target); continue; }
        const el = m.type === 'characterData' ? m.target.parentElement : m.target;
        if (!el || el.closest('#tdraft') || el.closest(NOI)) continue;
        const svg = el.closest('svg'); if (svg) { svgText(svg); continue; }
        if (m.type === 'childList') for (const n of m.addedNodes) if (n.nodeType === 1) apply(n);
        // Text inside a sentence this module has just translated is part of that sentence, not a unit of its own.
        if (settledAbove(el)) continue;
        if (isUnit(el)) unit(el); else if (m.type === 'childList' && !settled(el)) loose(el);
      }
    }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  if (lang !== 'en' && globalThis.CanvasRenderingContext2D) {
    // Words drawn on canvases go through the same phrase list (cached: drawing happens every frame).
    const cache = new Map(), P = CanvasRenderingContext2D.prototype;
    for (const fn of ['fillText', 'strokeText', 'measureText']) {
      const orig = P[fn];
      P[fn] = function (txt, ...rest) { if (typeof txt !== 'string') return orig.call(this, txt, ...rest); const k = txt; let v = cache.get(k); if (v === undefined) { v = /\p{L}|\d/u.test(k) ? tr(k) : k; if (cache.size < 5000) cache.set(k, v); } return orig.call(this, v, ...rest); };
    }
  }
  menu();
  window.__i18nMissing = missing;
  onReady?.(lang);
  return lang;
}
export { lang as currentLang };
