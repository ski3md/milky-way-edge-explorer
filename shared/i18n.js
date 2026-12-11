// Interface strings shared by every page. Content strings live in concepts/registry.json.
// Every key in UI.en must exist in every language (enforced by tests/registry.test.mjs).
export const UI = {
  en: {
    concepts: 'Concepts', search: 'Search concepts', searchPh: 'Search, e.g. orbit, gravity, ESR', home: 'Home', map: 'Concept map', masterMap: 'Master map',
    recent: 'Recently viewed', bookmarks: 'Bookmarks', bookmark: 'Bookmark', bookmarked: 'Bookmarked', back: 'Back', forward: 'Forward', close: 'Close',
    openConcept: 'Open concept', openFull: 'Open full concept page', inspector: 'Inspector', depth: 'Detail level', learner: 'Learner level',
    l0: 'Off', l1: 'Definitions', l2: 'Cards', l3: 'Details', l4: 'Masterclass',
    beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced',
    mechanism: 'How it works', equations: 'Equations', simulations: 'Try it', applications: 'Applications', history: 'History and culture', related: 'Connections', references: 'References',
    assumptions: 'Assumptions', derivation: 'Derivation', worked: 'Worked example', dims: 'Dimensional check', units: 'Units', result: 'Result', constant: 'constant',
    observe: 'Observe', predict: 'Predict', manipulate: 'Manipulate', measure: 'Measure', calculate: 'Calculate', explain: 'Explain', apply: 'Apply', recall: 'Recall',
    check: 'Check', correct: 'Correct.', notQuite: 'Not quite.', yourAnswer: 'Your answer', next: 'Next', prev: 'Previous',
    noResults: 'No matching concepts', evidence: 'Evidence', source: 'Source', unverifiedLink: 'link not yet verified', discipline: 'Discipline',
    simState: 'Link to this exact view', copied: 'Copied', copy: 'Copy link', reset: 'Reset', play: 'Play', pause: 'Pause', language: 'Language',
    help: 'Press Escape to close. Tab to move between terms.', skip: 'Skip to content', resultsFor: 'results'
  },
  es: {
    concepts: 'Conceptos', search: 'Buscar conceptos', searchPh: 'Busca, p. ej. órbita, gravedad, VSG', home: 'Inicio', map: 'Mapa de conceptos', masterMap: 'Mapa general',
    recent: 'Vistos recientemente', bookmarks: 'Marcadores', bookmark: 'Marcar', bookmarked: 'Marcado', back: 'Atrás', forward: 'Adelante', close: 'Cerrar',
    openConcept: 'Abrir concepto', openFull: 'Abrir la página completa', inspector: 'Inspector', depth: 'Nivel de detalle', learner: 'Nivel del estudiante',
    l0: 'Apagado', l1: 'Definiciones', l2: 'Tarjetas', l3: 'Detalles', l4: 'Clase magistral',
    beginner: 'Inicial', intermediate: 'Intermedio', advanced: 'Avanzado',
    mechanism: 'Cómo funciona', equations: 'Ecuaciones', simulations: 'Pruébalo', applications: 'Aplicaciones', history: 'Historia y cultura', related: 'Conexiones', references: 'Referencias',
    assumptions: 'Supuestos', derivation: 'Derivación', worked: 'Ejemplo resuelto', dims: 'Comprobación dimensional', units: 'Unidades', result: 'Resultado', constant: 'constante',
    observe: 'Observar', predict: 'Predecir', manipulate: 'Manipular', measure: 'Medir', calculate: 'Calcular', explain: 'Explicar', apply: 'Aplicar', recall: 'Recordar',
    check: 'Comprobar', correct: 'Correcto.', notQuite: 'No del todo.', yourAnswer: 'Tu respuesta', next: 'Siguiente', prev: 'Anterior',
    noResults: 'No hay conceptos', evidence: 'Evidencia', source: 'Fuente', unverifiedLink: 'enlace aún no verificado', discipline: 'Disciplina',
    simState: 'Enlace a esta vista exacta', copied: 'Copiado', copy: 'Copiar enlace', reset: 'Reiniciar', play: 'Reproducir', pause: 'Pausa', language: 'Idioma',
    help: 'Pulsa Escape para cerrar. Tab para moverte entre términos.', skip: 'Saltar al contenido', resultsFor: 'resultados'
  }
};
export const LANGS = ['en', 'es'];
export function getLang() { try { const l = localStorage.getItem('ule.lang'); if (LANGS.includes(l)) return l; } catch (e) {} const n = (navigator.language || 'en').slice(0, 2); return LANGS.includes(n) ? n : 'en'; }
export function setLang(l) { try { localStorage.setItem('ule.lang', l); } catch (e) {} }
export const pick = (obj, lang) => obj ? (obj[lang] ?? obj.en) : '';
export const t = (lang, k) => UI[lang]?.[k] ?? UI.en[k] ?? k;
