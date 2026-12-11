# Milky Way Edge Explorer

Interactive, real-time 3D teaching models joined by a shared concept layer. Static HTML, no build step.

- **Concepts hub** (`learn/`): every concept in `concepts/registry.json` with hover definitions, concept cards, concept maps, interactive equations with dimensional checks, simulations and guided investigations. The same help appears inside each app ("Concept help").

- **Milky Way Edge Explorer** (`index.html`): stars orbit at realistic speeds; switch dark matter off to watch the outer galaxy slow; live rotation-curve and stellar-age charts; guided tour and quiz. The star-forming edge follows Fiteni et al., *Astronomy & Astrophysics* (2026), arXiv:2603.18737. Phase 1 adds dust lanes and molecular clouds, a star life cycle, the Local Group (catalogue directions and distances), a sky-from-Earth chart with dark constellations from Aboriginal Australian and Quechua sky knowledge (published sources, attributed), and a "Weigh the galaxy" investigation.
- **Black Hole Lab** (`black-hole/`): guided lessons (event horizon, bending light, slowed clocks, last stable orbit, spin and frame dragging, spaghettification, falling in, Hawking radiation), free flight with thrusters, and a four-mission piloting game. Simplified physics: a pseudo-Newtonian potential tuned to Kerr's last stable orbit, real horizon, photon-orbit and tidal formulas.
- **Dark Matter Clock Lab** (`dark-matter/`): an ultralight dark-matter signal hidden in noisy clock readings, recovered live by averaging. English, Spanish, Haitian Creole (Creole is a draft translation).

Teaching models, simplified for learning; not fits to data or real detection limits.

Served with GitHub Pages from the `main` branch root.

## Validation

`node --test tests/*.test.mjs` (physics, registry, equations, translations) and `python3 tests/ui.py` (Chromium and WebKit, accessibility). `tests/release.sh` pushes only if both pass. Plans and results: `docs/ROADMAP.md`, `docs/LEDGER.md`.
