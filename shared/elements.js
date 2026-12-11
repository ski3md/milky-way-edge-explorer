// Elements 1–92 with their main cosmic origin, simplified for teaching.
// Origins follow J. A. Johnson, "Populating the periodic table: Nucleosynthesis of the elements", Science 363, 474 (2019),
// as drawn in NASA Goddard's "Origins of the Elements" table (svs.gsfc.nasa.gov/13873). Only the main source(s) are given;
// most elements have several. Elements whose mix is not summarised here are marked 'mixed'.
// Evidence class: Reconstructed (published analysis of observations and models).
export const ORIGINS = {
  bigbang: { en: 'Big Bang', es: 'Big Bang', col: '#7cc4ff', text: 'Made in the first few minutes after the Big Bang.' },
  cosmic: { en: 'Cosmic rays splitting atoms', es: 'Rayos cósmicos que rompen átomos', col: '#ff9db8', text: 'Fast particles in space (cosmic rays) smash heavier atoms such as carbon and oxygen into these light pieces.' },
  lowmass: { en: 'Dying low-mass stars', es: 'Estrellas de poca masa al morir', col: '#ffc861', text: 'Made in Sun-like stars late in life and blown off as they swell and shed their outer layers.' },
  massive: { en: 'Exploding massive stars', es: 'Estrellas masivas que explotan', col: '#4ff0d2', text: 'Made by fusion inside stars more than about 8 times the Sun\'s mass and thrown out when they explode as supernovae.' },
  wd: { en: 'Exploding white dwarfs', es: 'Enanas blancas que explotan', col: '#b794ff', text: 'Made when a white dwarf (the dense leftover core of a Sun-like star) is pushed over its mass limit and explodes.' },
  ns: { en: 'Merging neutron stars', es: 'Fusión de estrellas de neutrones', col: '#ff8a5c', text: 'Made by rapid neutron capture when neutron stars collide (and possibly in some rare exploding stars).' },
  none: { en: 'No stable form (only traces in nature)', es: 'Sin forma estable (solo trazas naturales)', col: '#4b4e70', text: 'Every form is radioactive. Tiny traces occur in uranium ores from fission; almost all we use is made in reactors.' },
  decay: { en: 'Radioactive decay of uranium and thorium', es: 'Desintegración del uranio y el torio', col: '#d9a47e', text: 'Short-lived; on Earth it exists only because uranium and thorium keep decaying into it.' },
  mixed: { en: 'Mixed sources (not summarised here)', es: 'Fuentes mixtas', col: '#3a3d5c', text: 'Several sources contribute; see the cited table for details.' },
};
const N = `H Hydrogen|He Helium|Li Lithium|Be Beryllium|B Boron|C Carbon|N Nitrogen|O Oxygen|F Fluorine|Ne Neon|Na Sodium|Mg Magnesium|Al Aluminium|Si Silicon|P Phosphorus|S Sulfur|Cl Chlorine|Ar Argon|K Potassium|Ca Calcium|Sc Scandium|Ti Titanium|V Vanadium|Cr Chromium|Mn Manganese|Fe Iron|Co Cobalt|Ni Nickel|Cu Copper|Zn Zinc|Ga Gallium|Ge Germanium|As Arsenic|Se Selenium|Br Bromine|Kr Krypton|Rb Rubidium|Sr Strontium|Y Yttrium|Zr Zirconium|Nb Niobium|Mo Molybdenum|Tc Technetium|Ru Ruthenium|Rh Rhodium|Pd Palladium|Ag Silver|Cd Cadmium|In Indium|Sn Tin|Sb Antimony|Te Tellurium|I Iodine|Xe Xenon|Cs Caesium|Ba Barium|La Lanthanum|Ce Cerium|Pr Praseodymium|Nd Neodymium|Pm Promethium|Sm Samarium|Eu Europium|Gd Gadolinium|Tb Terbium|Dy Dysprosium|Ho Holmium|Er Erbium|Tm Thulium|Yb Ytterbium|Lu Lutetium|Hf Hafnium|Ta Tantalum|W Tungsten|Re Rhenium|Os Osmium|Ir Iridium|Pt Platinum|Au Gold|Hg Mercury|Tl Thallium|Pb Lead|Bi Bismuth|Po Polonium|At Astatine|Rn Radon|Fr Francium|Ra Radium|Ac Actinium|Th Thorium|Pa Protactinium|U Uranium`.split('|').map(s => s.split(' '));
// Main origin(s) for the elements this site summarises; everything else is 'mixed'.
const O = {
  H: ['bigbang'], He: ['bigbang'], Li: ['bigbang', 'cosmic', 'lowmass'], Be: ['cosmic'], B: ['cosmic'],
  C: ['lowmass', 'massive'], N: ['lowmass'], O: ['massive'], Ne: ['massive'], Na: ['massive'], Mg: ['massive'], Al: ['massive'], Si: ['massive', 'wd'], P: ['massive'], S: ['massive', 'wd'], Cl: ['massive'], Ar: ['massive', 'wd'], K: ['massive'], Ca: ['massive', 'wd'],
  Ti: ['massive', 'wd'], Cr: ['wd', 'massive'], Mn: ['wd', 'massive'], Fe: ['wd', 'massive'], Co: ['massive', 'wd'], Ni: ['wd', 'massive'], Cu: ['massive'], Zn: ['massive'],
  Sr: ['lowmass'], Y: ['lowmass'], Zr: ['lowmass'], Ba: ['lowmass'], Pb: ['lowmass'],
  Eu: ['ns'], Os: ['ns'], Ir: ['ns'], Pt: ['ns'], Au: ['ns'], Th: ['ns'], U: ['ns'], I: ['ns'], Xe: ['ns', 'lowmass'],
  Tc: ['none'], Pm: ['none'], Po: ['decay'], At: ['decay'], Rn: ['decay'], Fr: ['decay'], Ra: ['decay'], Ac: ['decay'], Pa: ['decay'],
};
// Where some of these atoms are in your body (well-established physiology; no doses or medical advice).
// Extra notes for a few elements.
export const NOTE = {
  Tc: 'In 1952 Paul Merrill found technetium in the light of red giant stars. Because every form of it decays within a few million years, it must have been made inside those stars: the first direct proof that stars make new elements.',
  Fe: 'Fusion in stars stops around iron: building heavier nuclei costs energy instead of releasing it.',
};
export const IN_YOU = {
  H: 'In water and almost every molecule in you.', C: 'The backbone of proteins, fats, sugars and DNA.', N: 'In every amino acid and in DNA and RNA bases.',
  O: 'About two-thirds of your mass, mostly in water.', Na: 'Carries the electrical signals of nerves, with potassium.', Mg: 'Helps hundreds of enzymes work, including those that use ATP.',
  P: 'In DNA\'s backbone, in ATP, and in bone mineral.', S: 'In the amino acids cysteine and methionine; links protein chains together.', Cl: 'The main negative ion in blood and stomach acid.',
  K: 'The main positive ion inside cells.', Ca: 'Bone and teeth mineral; triggers muscle contraction.', Fe: 'Carries oxygen in haemoglobin, at the centre of each haem group.',
  Cu: 'Needed by enzymes that use oxygen, such as cytochrome c oxidase.', Zn: 'Holds the shape of many proteins (zinc fingers) and enzymes.', I: 'Built into thyroid hormones (T4 has four iodine atoms, T3 has three).',
  Co: 'At the centre of vitamin B12.',
};
// 18-column layout (period, group); lanthanides and actinides drawn in rows 8 and 9.
function pos(z) {
  if (z === 1) return [1, 1]; if (z === 2) return [1, 18];
  const P = [[3, 10, 2], [11, 18, 3], [19, 36, 4], [37, 54, 5], [55, 86, 6], [87, 92, 7]];
  for (const [a, b, p] of P) if (z >= a && z <= b) {
    const i = z - a;
    if (p <= 3) return [p, i < 2 ? i + 1 : i + 11];
    if (p <= 5) return [p, i + 1];
    if (z >= 57 && z <= 71) return [8, z - 57 + 3];
    if (z >= 89) return [9, z - 89 + 3];
    if (p === 6) return [6, z <= 56 ? i + 1 : z - 72 + 4];
    return [7, i + 1];
  }
}
export const ELEMENTS = N.map(([sym, name], i) => { const z = i + 1, [row, col] = pos(z); return { z, sym, name, row, col, origins: O[sym] || ['mixed'] }; });
// Body composition by mass (percent, rounded; textbook values differ by a few tenths).
export const BODY = [['O', 65], ['C', 18.5], ['H', 9.5], ['N', 3.2], ['Ca', 1.5], ['P', 1.0], ['K', 0.4], ['S', 0.3], ['Na', 0.2], ['Cl', 0.2], ['Mg', 0.1]];
