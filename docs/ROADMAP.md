# Integrated Universe Learning Environment — Roadmap

Owner directives: 2026-12-11 "APPROVE_DIRECTION_WITH_EXPANDED_SCOPE" (integrated learning environment) and 2026-12-11 "HyperPhysics-inspired knowledge architecture" (concept registry and hypermedia navigation first, proven on a vertical demo before expansion).
This file is the durable plan. Progress and evidence live in `LEDGER.md`.

## Principles (apply to every phase)

- Preserve working functionality; every phase re-runs the full validation panel.
- Every claim on screen carries an evidence class:
  **Observed** (measured), **Reconstructed** (derived from observations by a published analysis),
  **Model** (our numerical model), **Illustration** (artistic, not to scale or not physical).
- Every source is registered in `concepts/sources.json` with citation, link and licence.
- Learning sequence for investigations: Observe → Predict → Manipulate → Measure → Calculate → Explain → Apply → Recall,
  with Beginner / Intermediate / Advanced depth.
- Epistemic labels kept distinct: scientific evidence, historical record, mythology/sky story, theology, philosophy.
- Cultural content is published only with published sources and attribution; community-restricted or thinly sourced material stays in `docs/HOLD.md` until reviewed.
- No paid services, no build step, no new runtime dependencies beyond three.js (already used) and MathJax (already used).
- Accessibility, responsive layout, Safari (WebKit) and multilingual support are built in each phase, not deferred.

## Architecture

| Piece | Role |
|---|---|
| `shared/physics.js` | One tested source of truth for formulas used by all pages |
| `concepts/registry.json` | Concept registry: ids, titles/aliases (EN/ES), hover text, B/I/A explanations, edges, equations (symbols, units, dimensions, examples, derivations, assumptions), simulations, applications, history, assessment |
| `concepts/sources.json` | Source registry: citation, URL, licence, verification status |
| `shared/kn.js`, `shared/kn.css` | Knowledge components: autolinked terms, tooltip/inspector help, concept cards, maps, search, equation widget, investigation runner, history/bookmarks |
| `shared/sims.js` | Concept simulations: orbit sandbox, light clock, spectrum |
| `shared/shell.js` | Navigation shell injected into each app (concept drawer + inspector drawer + term linking) |
| `learn/` | Concept hub: left navigation, centre content, right inspector; routes `#/c/<id>`, `#/map/<discipline>`, `#/eq/<id>` |
| `shared/i18n.js` | Interface strings (EN, ES; HT pending review); keys validated automatically |
| `tests/physics.test.mjs` | Validation panel (test suite) for every formula and numeric claim |
| `tests/registry.test.mjs` | Registry validation: ids, links, references, equation outputs, dimensions, translation keys |
| `tests/ui.py` | Interface validation in Chromium and WebKit: tooltips (WCAG 1.4.13), touch, inspector, search, deep links, back/forward, bookmarks, equations, investigations, apps, axe WCAG 2.2 AA |

## Phases

| # | Phase | Status |
|---|---|---|
| 0 | Reconcile three apps; shared physics module, source registry, evidence classes, i18n, validation panel | Done (see ledger E1) |
| 0a | Knowledge architecture: concept registry, hyperlinked terms, contextual help (hover/focus/touch), concept cards (levels 0–4), concept maps (master, discipline, local), search, breadcrumbs, back/forward, history, bookmarks, deep links, interactive equations with dimensional analysis, navigation shell in all apps | Done (E2) |
| 0b | Vertical demo: gravity, mass, force, orbital mechanics, energy, time dilation, light — each with simulation, investigation sequence, equations, applications, history, assessment | Done (E2); independent review E3 |
| 1 | Milky Way: dust and molecular gas, star-formation life cycle, Local Group galaxies, sky-from-Earth view with dark constellations, investigation "Weigh the galaxy"; concepts added to registry | Done (E4) |
| 2 | Black Hole Lab: force, momentum and energy overlays; speed vs gravity time slowing split; GPS clock investigation; redshift colouring | Done (E5) |
| 3 | Star stuff: element origins, molecules (inorganic and organic), molecular clouds; scale navigator cosmic → planetary → molecular → cellular → human | Done (E6) |
| 4 | Solar system: Kepler's laws from the same gravity engine, tides, seasons | Done (E7) |
| 5 | Medicine bridges: signal averaging (evoked potentials), limit of detection, PET and MRI physics, radiation dose | Done (E8) |
| 6 | Mathematics lens: logarithms, scientific notation, vectors, numerical integration, folding/Fourier, statistics; global history of each | Done (E9) |
| 7 | History, culture and sky stories layer across all pages (Africa, Asia, Indigenous Americas, Oceania, Middle East), with epistemic labels | Done (E10) |
| 8 | Optional, separate Faith, Hope and Love reflection experience, multiple traditions, opt-in | Done (E11) |
| 9 | Hardening: ES/HT translations (draft, native review pending), offline support, teacher mode, progress saving | Done (E12); AI-checked |
| 10 | Spanish and Haitian Creole drafts for the full demonstration path (lessons, investigations, quizzes, simulation controls) | Done (E13); AI-checked |
| 11 | Spanish and Haitian Creole drafts for the Solar system and Clinic topics (9 concepts) | Done (E14); AI-checked |
| 12 | Translation batch: motion, light and relativity (9 concepts) | Done (E15); AI-checked |
| 13 | Translation batch: matter and the laboratory (10 concepts) | Done (E16); AI-checked |
| 14 | Translation batch: galaxy, sky and maths (12 concepts) | Done (E17) |
| 15 | Concept hub fully translated: history, applications, equation panels, labels | Done (E18) |
| 16 | Stand-alone lab pages translated (Milky Way, Solar system, Clinic, Maths, Black holes, Star stuff, Many hands, Reflection) | Done (E19) |
| 17 | Pale Blue Dot module (owner directive): real NASA pictures, four steps, depth levels, calm view, read aloud, sonification, three languages | Done (E20) |
| 18 | Independent benchmark: links, colour, commercial-grade accessibility, learning design (E21) | Audit done; C1 and I1–I5 fixed (E21–E22) |
| 19 | Milky Way explorer: Sun, solar system and neighbour galaxies findable (audit C1) | Done (E21) |
| 20 | Audit fixes I1–I5: two-way concept–lab links at every level, main landmark and skip link on every page, phone tap targets, keyboard-reachable scroll areas, reduced motion on animated pages | Done (E22) |
| 21 | Audit items I6–I9 and optional items: simpler opt-in first screen on the explorer, self-test questions on every lab, link wording, consistent top menu, shared colour set | Planned |
| 22 | Milky Way Explorer scale ladder: Milky Way → Sun's neighbourhood (every system within 12 ly) → solar system (8 planets, 5 dwarf planets at real positions, belts, Oort Cloud) → one planet (NASA facts, Earth for scale); zoom past a limit to change scale; Hide panels toggle | Done (E24) |
| 23 | Planet gallery with real surface maps (openly licensed), moons, true-size line-up | Planned |

## Open items needing human review (non-blocking)

- Spanish and Haitian Creole text: by owner decision (E18) no person reviews it; every batch is made by AI and checked by a second, independent AI, and the site says so on every translated page. A native-speaker review would still improve it and would allow that notice to change.
- Cultural astronomy content: community or specialist review recommended even where published sources exist.
- Real-device testing on iPhone/iPad (WebKit engine is tested automatically; physical devices are not).
