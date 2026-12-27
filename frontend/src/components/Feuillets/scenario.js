// Le déroulé de l'ouverture, en secondes : quand chaque feuille tourne, et où se place la caméra.

export const ATTENTE = 0.65; // le site, blanc et immobile, avant que la page se soulève
export const DUREE = 4.2;
export const LUEUR = 3.1; // le faisceau de lumière du site prend le relais

// La première se décolle lentement, les suivantes s'enchaînent, la dernière se pose en douceur.
export const FEUILLES = [
  [0, 1.8, 0.5, 3.6],
  [0.78, 1.35, 0.2, 3.2],
  [1.12, 1.2, 0.3, 3.5],
  [1.44, 1.2, 0.14, 3.0],
  [1.78, 1.3, 0.26, 3.4],
  [2.2, 1.75, 0.42, 3.6],
].map(([debut, duree, biais, courbe]) => ({
  debut, duree, biais, courbe,
}));

const borner = (n) => Math.min(1, Math.max(0, n));
const doux = (n) => { const x = borner(n); return x * x * x * (x * (x * 6 - 15) + 10); };

export const avancement = ({ debut, duree }, t) => borner((t - debut) / duree);

/** À 0 et à la fin, la caméra est exactement de face : la feuille et le site se confondent. */
export function camera(t) {
  const entree = doux(t / 1.5);
  const sortie = 1 - doux((t - 2.45) / (DUREE - 2.45));
  const vie = entree * sortie;
  return {
    vie,
    lumiere: borner(t / 0.5) * sortie,
    zoom: 1 + 0.2 * vie,
    glisse: 0.13 * vie, // vers la reliure, là où les feuilles se dressent
    bascule: 38 * vie,
    roulis: -10 * vie,
    lacet: -7 * vie + 3 * vie * borner(t / DUREE),
  };
}
