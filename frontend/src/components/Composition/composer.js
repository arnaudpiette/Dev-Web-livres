// Met un texte en page avec une typographie différente par lettre, le plus grand possible.
import { FONTES } from '../Livre/composerEclat';

export const CORPS = 200; // taille de dessin des lettres, ramenée ensuite à la bonne échelle
const INTERLIGNE = 0.98;
const ESPACE = 0.24;
const LONGUEUR_MAX = 90;

/** Coupe un titre trop long entre deux mots. */
export function raccourcir(texte) {
  const propre = texte.trim().replace(/\s+/g, ' ');
  if (propre.length <= LONGUEUR_MAX) return propre;
  const debut = propre.slice(0, LONGUEUR_MAX);
  return `${debut.slice(0, debut.lastIndexOf(' ') > 40 ? debut.lastIndexOf(' ') : undefined)}…`;
}

/** Deux voisines n'ont jamais la même typographie. `tirages` : changements demandés, par lettre. */
export function fonteDe(i, tirages = {}, lettre = '') {
  const fonte = FONTES[(i * 3 + (tirages[i] ?? 0)) % FONTES.length];
  // En anglaise, les longues boucles de ces lettres débordent sur les voisines et hors de l'écran.
  return fonte === 'anglaise' && /[^a-eg-ik-z]/.test(lettre) ? 'garalde' : fonte;
}

/** Une lettre sur sept est orange, dès la troisième ; changer de typographie peut changer la couleur. */
export const estOrange = (i, tirages = {}) => (i + (tirages[i] ?? 0)) % 7 === 2;

function enLignes(mots, largeur) {
  const lignes = [];
  let ligne = null;
  mots.forEach((mot) => {
    if (ligne && ligne.largeur + ESPACE + mot.largeur <= largeur + 1e-6) {
      ligne.mots.push(mot);
      ligne.largeur += ESPACE + mot.largeur;
    } else {
      ligne = { mots: [mot], largeur: mot.largeur };
      lignes.push(ligne);
    }
  });
  return lignes;
}

// Largeur la plus étroite qui tient en `nombre` lignes : les lignes sont donc équilibrées.
function equilibrer(mots, nombre) {
  let bas = Math.max(...mots.map((m) => m.largeur));
  let haut = mots.reduce((s, m) => s + m.largeur + ESPACE, 0);
  if (enLignes(mots, bas).length <= nombre) haut = bas;
  for (let i = 0; i < 24 && haut - bas > 0.001; i += 1) {
    const milieu = (bas + haut) / 2;
    if (enLignes(mots, milieu).length <= nombre) haut = milieu; else bas = milieu;
  }
  return { largeur: haut, lignes: enLignes(mots, haut) };
}

/**
 * `mesurer(lettre, fonte)` rend la largeur de la lettre et la hauteur de sa ligne de base,
 * pour un corps de 1. Le texte est posé en bas à gauche du cadre.
 */
export function composer({
  texte, largeur, hauteur, mesurer, tirages = {},
}) {
  let i = 0;
  const mots = texte.split(' ').filter(Boolean).map((mot) => {
    const lettres = Array.from(mot, (lettre) => {
      const fonte = fonteDe(i, tirages, lettre);
      const signe = {
        cle: i, lettre, fonte, ...mesurer(lettre, fonte),
      };
      i += 1;
      return signe;
    });
    return { lettres, largeur: lettres.reduce((s, l) => s + l.avance, 0) };
  });
  if (!mots.length) return [];

  let choix = null;
  for (let n = 1; n <= mots.length; n += 1) {
    const essai = equilibrer(mots, n);
    const corps = Math.min(
      largeur / essai.largeur,
      hauteur / (essai.lignes.length * INTERLIGNE + 0.12),
      hauteur * 0.8,
    );
    if (!choix || corps > choix.corps) choix = { ...essai, corps };
  }

  const { lignes, corps } = choix;
  const haut = hauteur - lignes.length * INTERLIGNE * corps;
  return lignes.flatMap((ligne, rang) => {
    let x = 0;
    const base = haut + (rang * INTERLIGNE + 0.74) * corps;
    return ligne.mots.flatMap((mot) => {
      const poses = mot.lettres.map((l) => {
        const pose = {
          ...l, x: x * corps, y: base - l.base * corps, echelle: corps / CORPS,
        };
        x += l.avance;
        return pose;
      });
      x += ESPACE;
      return poses;
    });
  });
}
