// Shared navigation shell for the simulation apps: a left concept drawer (search, maps, recent, bookmarks),
// a right inspector drawer for concept cards, and hyperlinked terms inside chosen text regions.
// It overlays the app; it never reloads or resets the app's simulation.
import { loadKnowledge, Help, conceptCard, wireCard, hubURL, esc, Prefs, History, Bookmarks } from './kn.js';
import { t, pick } from './i18n.js';

const cssHref = new URL('./kn.css', import.meta.url).href;
if (!document.querySelector(`link[href="${cssHref}"]`)) document.head.insertAdjacentHTML('beforeend', `<link rel="stylesheet" href="${cssHref}">`);

// Wrap the first mention of each registered concept inside text nodes of `root` (skips buttons, links, inputs).
export function autolinkDOM(root, kn, lang) {
  const used = new Set([...root.querySelectorAll('.kterm')].map(b => b.dataset.c));
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.nodeValue.trim() && !n.parentElement.closest('button,a,input,select,textarea,label,.kterm,script,style,mjx-container,svg') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
  const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const term of kn.terms(lang)) {
    if (used.has(term.id)) continue;
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i], m = term.re.exec(n.nodeValue); if (!m) continue;
      const after = n.splitText(m.index), rest = after.splitText(m[0].length);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'kterm'; b.dataset.c = term.id; b.textContent = after.nodeValue;
      after.replaceWith(b); nodes.splice(i, 1, n, rest); used.add(term.id); break;
    }
  }
}

// Offline support: register the site's service worker once (it lives at the site root).
export function registerOffline() { try { if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register(new URL('../sw.js', import.meta.url), { scope: new URL('../', import.meta.url).pathname }).catch(() => {}); } catch (e) {} }
registerOffline();
export async function initShell({ autolink = [], lang: langFn = () => (document.documentElement.lang || 'en').slice(0, 2) } = {}) {
  const kn = await loadKnowledge(); const L = () => (['en', 'es', 'ht'].includes(langFn()) ? langFn() : 'en');
  document.body.insertAdjacentHTML('beforeend', `
    <aside id="knav" aria-label="Concepts" aria-hidden="true" inert>
      <header style="display:flex;gap:8px;align-items:center;padding:10px 12px;border-bottom:1px solid var(--k-line)"><h2 style="font:600 15px Sora,Inter,sans-serif;margin:0;flex:1" data-kt="concepts"></h2><button type="button" class="kbtn" data-kclose aria-label="Close">✕</button></header>
      <div class="kbody" style="overflow:auto;padding:12px 14px;flex:1">
        <label class="k-sr" for="kq" data-kt="search"></label><input id="kq" type="search" class="knum" style="width:100%" autocomplete="off">
        <ul class="klist" id="kres" style="margin-top:8px"></ul>
        <p class="kref" style="margin:12px 0 4px" data-kt="depth"></p><div class="kseg" id="kdepth" role="group"></div>
        <p style="margin:14px 0 6px"><a class="kbtn pri" id="khub" target="_blank" rel="noopener"></a></p>
        <h4 style="font:600 13px Inter;color:var(--k-mute);margin:14px 0 6px" data-kt="recent"></h4><ul class="klist" id="krecent"></ul>
        <h4 style="font:600 13px Inter;color:var(--k-mute);margin:14px 0 6px" data-kt="bookmarks"></h4><ul class="klist" id="kbm"></ul>
      </div></aside>
    <aside id="kdrawer" aria-label="Inspector" aria-hidden="true" inert><header><h2 data-kt="inspector"></h2><button type="button" class="kbtn" data-kclose aria-label="Close">✕</button></header><div class="kbody"></div></aside>`);
  const nav = document.getElementById('knav'), dr = document.getElementById('kdrawer'), body = dr.querySelector('.kbody');
  let opener = null;
  const setOpen = (el, open) => { el.classList.toggle('open', open); el.toggleAttribute('inert', !open); el.setAttribute('aria-hidden', !open); };
  const close = el => { setOpen(el, false); if (opener?.isConnected) opener.focus(); };
  nav.querySelector('[data-kclose]').onclick = () => close(nav); dr.querySelector('[data-kclose]').onclick = () => close(dr);
  addEventListener('keydown', e => { if (e.key !== 'Escape' || e.defaultPrevented) return; if (dr.classList.contains('open')) close(dr); else if (nav.classList.contains('open')) close(nav); });
  // Unknown ids (e.g. an old bookmark, or a link with ?depth= attached) are skipped rather than crashing the drawer.
  const item = id => kn.concept(id) ? `<li><button type="button" class="kterm" data-c="${id}">${esc(pick(kn.concept(id).title, L()))}</button></li>` : '';
  function paintNav() {
    const lang = L(); nav.setAttribute('aria-label', t(lang, 'concepts')); dr.setAttribute('aria-label', t(lang, 'inspector')); document.querySelectorAll('#knav [data-kclose], #kdrawer [data-kclose]').forEach(b => b.setAttribute('aria-label', t(lang, 'close'))); nav.querySelectorAll('[data-kt]').forEach(e => e.textContent = t(lang, e.dataset.kt)); dr.querySelector('[data-kt]').textContent = t(lang, 'inspector');
    nav.querySelector('#kq').placeholder = t(lang, 'searchPh'); nav.querySelector('#khub').href = hubURL('/'); nav.querySelector('#khub').textContent = t(lang, 'masterMap') + ' ↗';
    nav.querySelector('#kdepth').innerHTML = [0, 1, 2, 3].map(d => `<button type="button" data-d="${d}" aria-pressed="${Prefs.depth() === d}">${d} · ${t(lang, 'l' + d)}</button>`).join('');
    nav.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { Prefs.setDepth(+b.dataset.d); document.body.classList.toggle('k-depth-0', Prefs.depth() === 0); paintNav(); });
    const q = nav.querySelector('#kq').value; nav.querySelector('#kres').innerHTML = (q ? kn.search(q, lang) : kn.reg.concepts.filter(c => c.core)).map(c => item(c.id)).join('') || `<li class="kref">${t(lang, 'noResults')}</li>`;
    nav.querySelector('#krecent').innerHTML = History.list().slice(0, 6).map(item).join('') || '<li class="kref">—</li>';
    nav.querySelector('#kbm').innerHTML = Bookmarks.list().map(item).join('') || '<li class="kref">—</li>';
  }
  nav.querySelector('#kq').addEventListener('input', paintNav);
  function open(id, trigger) {
    id = String(id).split(/[?#]/)[0]; if (!kn.concept(id)) return;
    if (!dr.contains(trigger)) opener = trigger || document.activeElement; History.add(id);
    const render = () => { body.innerHTML = conceptCard(kn, id, { lang: L(), depth: Math.max(2, Prefs.depth()), level: Prefs.level(), mapHref: x => hubURL('/c/' + x) }); wireCard(body, render); paintNav(); };
    render(); setOpen(dr, true); const h = body.querySelector('h3'); h.tabIndex = -1; h.focus();
  }
  const help = new Help(kn, { lang: L(), depth: () => Prefs.depth(), onOpen: open, interceptLinksIn: '#kdrawer, #knav' });
  document.body.classList.toggle('k-depth-0', Prefs.depth() === 0);
  document.querySelectorAll('[data-shell="concepts"]').forEach(b => { b.setAttribute('aria-controls', 'knav'); b.onclick = () => { opener = b; paintNav(); setOpen(nav, true); nav.querySelector('#kq').focus(); }; });
  // Hyperlink terminology inside the app's text regions, and keep doing so as the app changes its text.
  const regions = autolink.flatMap(sel => [...document.querySelectorAll(sel)]);
  // Throttled (not debounced): apps that rewrite text every frame must not starve re-linking.
  let pending = 0; const relink = () => { if (pending) return; pending = setTimeout(() => { pending = 0; help.lang = L(); for (const r of regions) autolinkDOM(r, kn, L()); }, 150); };
  for (const r of regions) new MutationObserver(relink).observe(r, { childList: true, subtree: true, characterData: true });
  new MutationObserver(() => { help.lang = L(); paintNav(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  relink(); paintNav();
  window.__shell = { kn, open };
  return { kn, open };
}
