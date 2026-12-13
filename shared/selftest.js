// "Check yourself": a few predict-then-check questions at the end of a lab (retrieval practice).
// Questions live in shared/quizzes.js with all three languages side by side; this file only draws them.
// Nothing is recorded or sent anywhere. The container is excluded from the page translator (it renders its own language).
import { getLang } from './i18n.js';
import QUIZZES from './quizzes.js';

const UI = {
  en: { title: 'Check yourself', intro: 'Predict the answer before you check. Nothing is recorded.', right: 'Right.', wrong: 'Not quite.', answer: 'The answer:', score: (n, of) => `You answered ${n} of ${of} correctly so far.`, group: n => `Choices for question ${n}` },
  es: { title: 'Ponte a prueba', intro: 'Predice la respuesta antes de comprobarla. No se guarda nada.', right: 'Correcto.', wrong: 'No exactamente.', answer: 'La respuesta:', score: (n, of) => `Llevas ${n} de ${of} respuestas correctas.`, group: n => `Opciones de la pregunta ${n}` },
  ht: { title: 'Teste tèt ou', intro: 'Devine repons lan anvan ou verifye. Nou pa anrejistre anyen.', right: 'Se sa.', wrong: 'Pa egzakteman.', answer: 'Repons lan:', score: (n, of) => `Ou jwenn ${n} sou ${of} bon repons pou kounye a.`, group: n => `Chwa pou kesyon ${n}` }
};
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CSS = `.st{list-style:none;padding:0;margin:10px 0;counter-reset:q}.st>li{counter-increment:q;margin:0 0 18px}
.st .stq{font-weight:600;margin:0 0 8px}.st .stq::before{content:counter(q) ". "}
.st .stopts{display:flex;flex-direction:column;gap:8px;max-width:62ch}
.st .stopts button{text-align:left;min-height:44px;padding:8px 12px;border-radius:10px;border:1px solid var(--line,rgba(255,255,255,.2));background:rgba(255,255,255,.04);color:inherit;font:inherit;cursor:pointer}
.st .stopts button[data-r=ok]{border-color:#9be7a6;box-shadow:inset 4px 0 0 #9be7a6}.st .stopts button[data-r=no]{border-color:#ff9db8;box-shadow:inset 4px 0 0 #ff9db8}
.st .stfb{margin:8px 0 0;max-width:62ch}.st .stfb b{margin-right:4px}`;

export function selfTest(root, name) {
  const lang = ['es', 'ht'].includes(getLang()) ? getLang() : 'en', T = UI[lang], Q = QUIZZES[name];
  if (!root || !Q) return;
  if (!document.getElementById('st-css')) { const s = document.createElement('style'); s.id = 'st-css'; s.textContent = CSS; document.head.appendChild(s); }
  const L = o => o[lang] || o.en;
  root.setAttribute('data-noi18n', ''); root.lang = lang;
  root.innerHTML = `<h2 id="${name}-st-h">${T.title}</h2><p class="note">${T.intro}</p><ol class="st">${Q.map((q, i) => `<li data-i="${i}"><p class="stq" id="${name}-q${i}">${esc(L(q.q))}</p>
    <div class="stopts" role="group" aria-labelledby="${name}-q${i}">${q.a.map((a, j) => `<button type="button" data-j="${j}" aria-pressed="false">${esc(L(a))}</button>`).join('')}</div>
    <p class="stfb" aria-live="polite"></p></li>`).join('')}</ol><p class="note stscore" aria-live="polite"></p>`;
  root.setAttribute('aria-labelledby', `${name}-st-h`);
  let right = 0, done = 0;
  root.querySelectorAll('.st > li').forEach(li => {
    const q = Q[+li.dataset.i];
    li.querySelectorAll('button').forEach(b => b.onclick = () => {
      if (li.dataset.done) return; // first answer counts: the point is to predict, then check
      li.dataset.done = '1'; done++; const j = +b.dataset.j, ok = j === q.k; if (ok) right++;
      b.setAttribute('aria-pressed', 'true'); b.dataset.r = ok ? 'ok' : 'no'; li.querySelector(`[data-j="${q.k}"]`).dataset.r = 'ok';
      li.querySelector('.stfb').innerHTML = `<b>${ok ? T.right : T.wrong}</b>${ok ? '' : ` ${T.answer} <i>${esc(L(q.a[q.k]))}</i>.`} ${esc(L(q.why))}`;
      root.querySelector('.stscore').textContent = T.score(right, done);
      li.querySelectorAll('button').forEach(o => { if (o !== b) o.setAttribute('aria-disabled', 'true'); });
      const fb = li.querySelector('.stfb'); if (fb.scrollIntoView) fb.scrollIntoView({ block: 'nearest' });
    });
  });
}
