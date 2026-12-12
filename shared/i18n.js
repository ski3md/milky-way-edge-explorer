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
,
    tapMore: 'Tap again for details', clickMore: 'Click or Enter for more · Esc to close', localMap: 'Local concept map for', masterMapLong: 'Master concept map',
    outOfRange: "outside this formula's range", recordReading: 'Record a reading', enterNumber: 'Enter a number, e.g. 687 or 6.87e2.', useWorked: 'Use the worked example above to see the step-by-step substitution.', slowerFar: 'slower than far away',
    inspEmpty: 'Select any underlined term to inspect it here without leaving the page.', homeTitle: 'A connected map of ideas',
    homeIntro: 'Every underlined term shows a definition on hover or focus, and opens a card when activated. Start with the demonstration path: gravity, mass, force, orbital mechanics, energy, time dilation and light.', guided: 'Guided investigation',
    progress: 'Your progress', progressNote: 'Saved only in this browser. Nothing is sent anywhere.', investigationsDone: 'investigations completed', answered: 'questions answered correctly',
    exportProgress: 'Save progress to a file', importProgress: 'Load progress from a file', resetProgress: 'Clear my progress', progressLoaded: 'Progress loaded.', progressBad: 'That file is not a progress file from this site.', progressCleared: 'Progress cleared.',
    teacher: 'Teacher view', teacherIntro: 'Every guided investigation on one page, with the learning sequence, links to each simulation and an answer key. Answers stay hidden until you choose to show them.', showAnswers: 'Show answers', hideAnswers: 'Hide answers', print: 'Print', answerKey: 'Answer key', openInvestigation: 'Open the investigation',
    englishOnly: 'English text; translation pending', pageEnglish: 'page in English', usPerDay: 'µs/day', dimensionless: 'dimensionless', breadcrumb: 'Breadcrumb', printNote: 'Printing while answers are hidden gives a clean student sheet.', translationDraft: 'This translation was made by AI and checked by a second, independent AI. It has not been reviewed by a native speaker. Any text still in English is marked.', done: 'done'
  },
  es: {
    concepts: 'Conceptos', search: 'Buscar conceptos', searchPh: 'Busca, p. ej. órbita, gravedad, VSG', home: 'Inicio', map: 'Mapa de conceptos', masterMap: 'Mapa general',
    recent: 'Vistos recientemente', bookmarks: 'Marcadores', bookmark: 'Marcar', bookmarked: 'Marcado', back: 'Atrás', forward: 'Adelante', close: 'Cerrar',
    openConcept: 'Abrir concepto', openFull: 'Abrir la página completa', inspector: 'Inspector', depth: 'Nivel de detalle', learner: 'Nivel del estudiante',
    l0: 'Apagado', l1: 'Definiciones', l2: 'Tarjetas', l3: 'Detalles', l4: 'Clase magistral',
    beginner: 'Principiante', intermediate: 'Intermedio', advanced: 'Avanzado',
    mechanism: 'Cómo funciona', equations: 'Ecuaciones', simulations: 'Pruébalo', applications: 'Aplicaciones', history: 'Historia y cultura', related: 'Conexiones', references: 'Referencias',
    assumptions: 'Supuestos', derivation: 'Derivación', worked: 'Ejemplo resuelto', dims: 'Comprobación dimensional', units: 'Unidades', result: 'Resultado', constant: 'constante',
    observe: 'Observar', predict: 'Predecir', manipulate: 'Manipular', measure: 'Medir', calculate: 'Calcular', explain: 'Explicar', apply: 'Aplicar', recall: 'Recordar',
    check: 'Comprobar', correct: 'Correcto.', notQuite: 'No del todo.', yourAnswer: 'Tu respuesta', next: 'Siguiente', prev: 'Anterior',
    noResults: 'Ningún concepto coincide', evidence: 'Evidencia', source: 'Fuente', unverifiedLink: 'enlace aún no verificado', discipline: 'Disciplina',
    simState: 'Enlace a esta vista exacta', copied: 'Copiado', copy: 'Copiar enlace', reset: 'Reiniciar', play: 'Reproducir', pause: 'Pausa', language: 'Idioma',
    help: 'Pulsa Escape para cerrar. Tab para moverte entre términos.', skip: 'Saltar al contenido', resultsFor: 'resultados',
    tapMore: 'Toca otra vez para más detalle', clickMore: 'Clic o Intro para más · Esc para cerrar', localMap: 'Mapa local de', masterMapLong: 'Mapa general de conceptos',
    outOfRange: 'fuera del rango de esta fórmula', recordReading: 'Registrar lectura', enterNumber: 'Escribe un número, p. ej. 687, 687,4 o 6.87e2.', useWorked: 'Usa el ejemplo resuelto de arriba para ver la sustitución paso a paso.', slowerFar: 'más lento que lejos de la masa',
    inspEmpty: 'Selecciona cualquier término subrayado para examinarlo aquí sin salir de la página.', homeTitle: 'Un mapa conectado de ideas',
    homeIntro: 'Cada término subrayado muestra una definición al pasar el cursor o enfocarlo, y abre una tarjeta al activarlo. Empieza con la demostración: gravedad, masa, fuerza, mecánica orbital, energía, dilatación del tiempo y luz.', guided: 'Investigación guiada',
    progress: 'Tu progreso', progressNote: 'Se guarda solo en este navegador. No se envía nada.', investigationsDone: 'investigaciones completadas', answered: 'preguntas respondidas correctamente',
    exportProgress: 'Guardar el progreso en un archivo', importProgress: 'Cargar el progreso desde un archivo', resetProgress: 'Borrar mi progreso', progressLoaded: 'Progreso cargado.', progressBad: 'Ese archivo no es un archivo de progreso de este sitio.', progressCleared: 'Progreso borrado.',
    teacher: 'Vista para docentes', teacherIntro: 'Todas las investigaciones guiadas en una página, con la secuencia de aprendizaje, enlaces a cada simulación y una clave de respuestas. Las respuestas quedan ocultas hasta que decidas mostrarlas.', showAnswers: 'Mostrar respuestas', hideAnswers: 'Ocultar respuestas', print: 'Imprimir', answerKey: 'Clave de respuestas', openInvestigation: 'Abrir la investigación',
    englishOnly: 'Texto en inglés; traducción pendiente', pageEnglish: 'página en inglés', usPerDay: 'µs/día', dimensionless: 'adimensional', breadcrumb: 'Ruta de navegación', printNote: 'Si imprimes con las respuestas ocultas, obtienes una hoja limpia para estudiantes.', translationDraft: 'Esta traducción la hizo una IA y la comprobó una segunda IA independiente. No la ha revisado un hablante nativo. El texto que sigue en inglés está señalado.', done: 'completada'
  },
  ht: {
    concepts: 'Konsèp', search: 'Chèche konsèp', searchPh: 'Chèche, pa egzanp òbit, gravite', home: 'Akèy', map: 'Kat konsèp', masterMap: 'Gwo kat',
    recent: 'Sa ou te gade dènyèman', bookmarks: 'Favori', bookmark: 'Mete nan favori', bookmarked: 'Nan favori', back: 'Retounen', forward: 'Pi devan', close: 'Fèmen',
    openConcept: 'Louvri konsèp la', openFull: 'Louvri tout paj konsèp la', inspector: 'Enspektè', depth: 'Nivo detay', learner: 'Nivo elèv la',
    l0: 'Etenn', l1: 'Definisyon', l2: 'Fich', l3: 'Detay', l4: 'Gwo leson',
    beginner: 'Debitan', intermediate: 'Mwayen', advanced: 'Avanse',
    mechanism: 'Kijan sa mache', equations: 'Ekwasyon', simulations: 'Eseye li', applications: 'Itilizasyon', history: 'Istwa ak kilti', related: 'Koneksyon', references: 'Referans',
    assumptions: 'Sipozisyon', derivation: 'Kijan nou jwenn li', worked: 'Egzanp ki rezoud', dims: 'Verifikasyon inite', units: 'Inite', result: 'Rezilta', constant: 'konstan',
    observe: 'Obsève', predict: 'Prevwa', manipulate: 'Manipile', measure: 'Mezire', calculate: 'Kalkile', explain: 'Eksplike', apply: 'Aplike', recall: 'Sonje',
    check: 'Verifye', correct: 'Se sa.', notQuite: 'Pa egzakteman.', yourAnswer: 'Repons ou', next: 'Swivan', prev: 'Anvan',
    noResults: 'Pa gen konsèp ki koresponn', evidence: 'Prèv', source: 'Sous', unverifiedLink: 'lyen an poko verifye', discipline: 'Disiplin',
    simState: 'Lyen pou menm vi sa a', copied: 'Kopye', copy: 'Kopye lyen an', reset: 'Rekòmanse', play: 'Jwe', pause: 'Poz', language: 'Lang',
    help: 'Peze Escape pou fèmen. Peze Tab pou pase de yon mo a yon lòt.', skip: 'Ale dirèkteman nan kontni an', resultsFor: 'rezilta',
    tapMore: 'Touche ankò pou plis detay', clickMore: 'Klike oswa peze Enter pou plis · Esc pou fèmen', localMap: 'Ti kat konsèp pou', masterMapLong: 'Gwo kat tout konsèp yo',
    outOfRange: 'andeyò limit fòmil sa a', recordReading: 'Anrejistre yon mezi', enterNumber: 'Ekri yon nonb, pa egzanp 687, 687,4 oswa 6.87e2.', useWorked: 'Gade egzanp ki rezoud anwo a pou wè chak etap.', slowerFar: 'pi dousman pase byen lwen',
    inspEmpty: 'Chwazi nenpòt mo ki souliye pou egzamine l isit la san ou pa kite paj la.', homeTitle: 'Yon kat lide ki konekte',
    homeIntro: 'Chak mo ki souliye montre yon definisyon lè ou pase sou li oswa lè ou mete fokis sou li, epi li louvri yon kat lè ou aktive l. Kòmanse ak chemen demonstrasyon an: gravite, mas, fòs, mekanik òbit, enèji, dilatasyon tan ak limyè.', guided: 'Envestigasyon gide',
    progress: 'Pwogrè ou', progressNote: 'Li anrejistre sèlman nan navigatè sa a. Nou pa voye anyen okenn kote.', investigationsDone: 'envestigasyon fini', answered: 'kesyon ou reponn kòrèkteman',
    exportProgress: 'Anrejistre pwogrè a nan yon fichye', importProgress: 'Chaje pwogrè a soti nan yon fichye', resetProgress: 'Efase pwogrè mwen', progressLoaded: 'Pwogrè a chaje.', progressBad: 'Fichye sa a pa yon fichye pwogrè sit sa a.', progressCleared: 'Pwogrè a efase.',
    teacher: 'Paj pou pwofesè', teacherIntro: 'Tout envestigasyon gide yo sou yon sèl paj, ak etap aprantisaj yo, lyen pou chak simulasyon ak yon kle repons. Repons yo rete kache jiskaske ou chwazi montre yo.', showAnswers: 'Montre repons yo', hideAnswers: 'Kache repons yo', print: 'Enprime', answerKey: 'Kle repons', openInvestigation: 'Louvri envestigasyon an',
    englishOnly: 'Tèks an angle; tradiksyon an poko fèt', pageEnglish: 'paj an angle', usPerDay: 'µs/jou', dimensionless: 'san dimansyon', breadcrumb: 'Chemen navigasyon', printNote: 'Si ou enprime pandan repons yo kache, ou jwenn yon fèy pwòp pou elèv yo.', translationDraft: 'Se yon IA ki fè tradiksyon sa a, e yon dezyèm IA endepandan verifye l. Okenn moun ki pale lang lan natifnatal pa revize l. Tèks ki toujou an angle make.', done: 'fini'
  }
};
export const LANGS = ['en', 'es', 'ht'];
// Review status of each translation; shown on screen until a native speaker signs it off.
// Translation status: made by AI, checked by a second independent AI, not reviewed by a native speaker.
export const REVIEW = { es: 'ai-checked', ht: 'ai-checked' };
export const LANG_NAMES = { en: 'English', es: 'Español', ht: 'Kreyòl ayisyen' };
export function getLang() { try { const l = localStorage.getItem('ule.lang'); if (LANGS.includes(l)) return l; } catch (e) {} const n = (navigator.language || 'en').slice(0, 2); return LANGS.includes(n) ? n : 'en'; }
export function setLang(l) { try { localStorage.setItem('ule.lang', l); } catch (e) {} }
export const pick = (obj, lang) => obj ? (obj[lang] ?? obj.en) : '';
export const t = (lang, k) => UI[lang]?.[k] ?? UI.en[k] ?? k;
