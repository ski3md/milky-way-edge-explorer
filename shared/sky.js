// Catalogue positions (J2000 right ascension / declination) used to place real objects on the galaxy and sky views.
// Evidence class: Observed (catalogue). Values entered by hand from standard catalogues; tests/physics.test.mjs cross-checks
// each converted galactic position against independently known values.
import { hms, dms, equatorialToGalactic } from './physics.js';
const S = (id, name, ra, dec, extra = {}) => ({ id, name, ...equatorialToGalactic(ra, dec), ra, dec, ...extra });
export const STARS = [
  S('acrux', 'Acrux (α Crucis)', hms(12, 26, 35.9), dms(-63, 5, 56)),
  S('mimosa', 'Mimosa (β Crucis)', hms(12, 47, 43.3), dms(-59, 41, 19)),
  S('gacrux', 'Gacrux (γ Crucis)', hms(12, 31, 10.0), dms(-57, 6, 48)),
  S('delta-cru', 'δ Crucis', hms(12, 15, 8.7), dms(-58, 44, 56)),
  S('alpha-cen', 'α Centauri', hms(14, 39, 36.5), dms(-60, 50, 2)),
  S('beta-cen', 'β Centauri', hms(14, 3, 49.4), dms(-60, 22, 23)),
  S('antares', 'Antares (α Scorpii)', hms(16, 29, 24.5), dms(-26, 25, 55)),
  S('eps-sco', 'ε Scorpii', hms(16, 50, 9.8), dms(-34, 17, 36)),
  S('shaula', 'Shaula (λ Scorpii)', hms(17, 33, 36.5), dms(-37, 6, 14)),
  S('kaus-aus', 'Kaus Australis (ε Sagittarii)', hms(18, 24, 10.3), dms(-34, 23, 5)),
  S('adhara', 'Adhara (ε Canis Majoris)', hms(6, 58, 37.5), dms(-28, 58, 20)),
  S('sgr-a', 'Sagittarius A* (galactic center)', hms(17, 45, 40.0), dms(-29, 0, 28)),
];
// The Coalsack is a dark cloud, not a point: centre and approximate angular size.
export const COALSACK = S('coalsack', 'Coalsack (dark nebula)', hms(12, 50, 0), dms(-62, 30, 0), { w: 7, h: 5 });
// Local Group galaxies: distances in thousands of light-years (rounded); sizes are illustrative diameters (kly) of the bright body only.
// LMC distance: Pietrzyński et al. 2019 (49.59 kpc). Others: McConnachie 2012 catalogue, rounded.
export const GALAXIES = [
  S('lmc', 'Large Magellanic Cloud', hms(5, 23, 34.5), dms(-69, 45, 22), { dKly: 161.7, size: 16, src: 'pietrzynski-2019' }),
  S('smc', 'Small Magellanic Cloud', hms(0, 52, 44.8), dms(-72, 49, 43), { dKly: 209, size: 8, src: 'mcconnachie-2012' }),
  S('sgr-dsph', 'Sagittarius dwarf galaxy', hms(18, 55, 19.5), dms(-30, 32, 43), { dKly: 85, size: 10, src: 'mcconnachie-2012' }),
  S('m31', 'Andromeda (M31)', hms(0, 42, 44.3), dms(41, 16, 9), { dKly: 2500, size: 200, src: 'mcconnachie-2012' }),
  S('m33', 'Triangulum (M33)', hms(1, 33, 50.9), dms(30, 39, 37), { dKly: 2640, size: 60, src: 'mcconnachie-2012' }),
];
// Dark constellations: outlines traced through catalogue anchor points, following published descriptions.
// Evidence class: cultural knowledge, reported from published sources with attribution; outlines are approximate.
const at = id => [...STARS, COALSACK].find(s => s.id === id);
export const DARK_CONSTELLATIONS = [
  { id: 'emu', culture: 'Aboriginal Australian (many nations; described in detail by Kamilaroi and Euahlayi knowledge holders)', name: 'Emu in the Sky (Gawarrgay in Kamilaroi and Euahlayi)',
    // head in the Coalsack; neck along the dark lane past α and β Centauri; body in the dark clouds of Scorpius; legs toward Sagittarius
    head: at('coalsack'), path: [at('coalsack'), { l: 310, b: -0.5 }, { l: 322, b: 0 }, { l: 336, b: 1.5 }, { l: 343, b: 3 }],
    body: { l: 352, b: 4, w: 18, h: 9, tilt: -0.1 }, legs: [[{ l: 354, b: 0 }, { l: 2, b: -4 }, { l: 8, b: -6 }], [{ l: 358, b: 1 }, { l: 7, b: -1 }, { l: 13, b: -3 }]],
    label: { l: 318, b: 10 }, sources: ['norris-2016', 'fuller-2014', 'gullberg-2020'] },
  { id: 'yacana', culture: 'Quechua (Andes)', name: 'Yacana, the celestial llama',
    // lies between Centaurus and Scorpius; α and β Centauri are the llama's eyes (the Coalsack is a separate animal, Yutu)
    path: [at('beta-cen'), at('alpha-cen'), { l: 322, b: -2 }, { l: 330, b: -2.5 }, { l: 340, b: -1.5 }], eyes: [at('alpha-cen'), at('beta-cen')],
    label: { l: 318, b: -7 }, sources: ['urton-1981', 'gullberg-2020'] },
  { id: 'yutu', culture: 'Quechua (Andes)', name: 'Yutu, the tinamou',
    // the Coalsack itself, a partridge-like bird
    path: [at('coalsack')], head: at('coalsack'), label: { l: 300, b: -6 }, sources: ['urton-1981', 'gullberg-2020'] },
  { id: 'machacuay', culture: 'Quechua (Andes)', name: "Mach'acuay, the serpent",
    // a wavy dark ribbon between Adhara (in Canis Major) and the Southern Cross
    path: [at('adhara'), { l: 252, b: -6 }, { l: 265, b: -3 }, { l: 280, b: -1 }, { l: 292, b: 0 }, at('delta-cru')], label: { l: 258, b: -10 }, sources: ['urton-1981', 'gullberg-2020'] },
];
export { at as skyObject };
