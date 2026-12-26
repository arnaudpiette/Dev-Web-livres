// Compose l'explosion : quelles lettres, dans quelle typographie, et où elles s'arrêtent.
// Tout est exprimé en centièmes de la largeur du livre, qui mesure donc 100 × 150.

export const FONTES = ['didot', 'affiche', 'egyptienne', 'anglaise', 'machine', 'garalde', 'geometrique', 'filaire'];
const NOMBRE = 32;
const LARGEUR = 100;
const HAUTEUR = 150;

// Hasard reproductible : un même livre explose toujours de la même façon.
/* eslint-disable no-bitwise, operator-assignment */
function hasard(graine) {
  let etat = 0;
  for (let i = 0; i < graine.length; i += 1) etat = (Math.imul(etat, 31) + graine.charCodeAt(i)) >>> 0;
  return () => {
    etat = (etat + 0x6D2B79F5) >>> 0;
    let t = Math.imul(etat ^ (etat >>> 15), 1 | etat);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/* eslint-enable no-bitwise, operator-assignment */

const lettresDe = (texte) => texte
  .replace(/œ/gi, 'oe').replace(/æ/gi, 'ae')
  .normalize('NFD')
  .replace(/[^A-Za-z0-9]/g, '');

// Point du contour à la distance `p`, avec la direction qui s'éloigne du livre.
function contour(p) {
  if (p < LARGEUR) {
    return {
      cote: 'haut', x: p, y: 0, nx: (p - 50) / 90, ny: -1,
    };
  }
  if (p < LARGEUR + HAUTEUR) {
    return {
      cote: 'droite', x: LARGEUR, y: p - LARGEUR, nx: 1, ny: (p - LARGEUR - 75) / 130,
    };
  }
  if (p < 2 * LARGEUR + HAUTEUR) {
    return {
      cote: 'bas', x: 2 * LARGEUR + HAUTEUR - p, y: HAUTEUR, nx: 0, ny: 1,
    };
  }
  return {
    cote: 'gauche', x: 0, y: 2 * (LARGEUR + HAUTEUR) - p, nx: -1, ny: (2 * (LARGEUR + HAUTEUR) - p - 75) / 130,
  };
}

const arrondi = (n) => Math.round(n * 10) / 10;

export function composerEclat({ title, author }) {
  const alea = hasard(title + author);
  const entre = (min, max) => min + alea() * (max - min);
  const source = lettresDe(title) || lettresDe(author);
  if (!source) return [];
  const pas = (2 * (LARGEUR + HAUTEUR)) / NOMBRE;
  const depart = Math.floor(alea() * FONTES.length);

  return Array.from({ length: NOMBRE }, (_, i) => {
    const {
      cote, x, y, nx, ny,
    } = contour((i + entre(0.2, 0.8)) * pas);
    // Trois plans : de grandes lettres à demi cachées, des moyennes, de petites qui filent plus loin.
    const plan = i % 3;
    let taille = [entre(25, 34), entre(15, 20), entre(8, 12)][plan];
    let distance = [entre(1, 5), entre(6, 11), entre(15, 21)][plan];
    if (cote === 'bas') { // sous le livre, elles s'arrêtent avant le titre
      taille = [entre(20, 25), entre(12, 15), entre(8, 10)][plan];
      distance = [entre(-6, -4), entre(-2, 0), entre(1, 3)][plan];
    }
    const signe = source[i % source.length];
    return {
      cle: i,
      lettre: alea() < 0.5 ? signe.toUpperCase() : signe.toLowerCase(),
      fonte: FONTES[(depart + i * 3) % FONTES.length],
      cote,
      x: arrondi(x + nx * distance),
      y: arrondi(y + ny * distance),
      taille: arrondi(taille),
      rotation: Math.round(entre(-48, 48)),
      delai: Math.round(entre(0, 90)),
    };
  });
}
