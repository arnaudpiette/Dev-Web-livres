// La signature, et pour chacune de ses quatre places, les mots qui la prennent un instant.
export const SIGNATURE = ['Lisez.', 'Vibrez.', 'Rêvez.', 'Partagez.'];
export const MOTS = [
  // Réfléchir
  ['Apprenez.', 'Réfléchissez.', 'Questionnez.', 'Osez.', 'Évoluez.', 'Pensez.', 'Méditez.'],
  // Ressentir
  ['Frissonnez.', 'Tremblez.', 'Pleurez.', 'Riez.', 'Souriez.', 'Aimez.', 'Haïssez.', 'Espérez.'],
  // S'évader
  ['Voyagez.', 'Explorez.', 'Imaginez.', 'Découvrez.'],
  // Partager
  ['Échangez.', 'Racontez.', 'Transmettez.', 'Inspirez.', 'Recommandez.', 'Débattez.', 'Rencontrez.'],
];

const PAUSE = 7000; // la signature reste seule à l'écran
const AVANT_TRAIT = 600; // puis « Partagez. » est surligné
const ECART = 650; // d'une coupe à la suivante
const PASSAGES = 3; // mots montrés à chaque place avant le retour
const ORDRE = [0, 2, 1, 3]; // les places changent chacune à leur tour, jamais ensemble

/**
 * Un tour : ce qui est écrit, si le dernier mot est surligné, et combien de temps.
 * Chaque tour reprend les listes là où le précédent les a laissées : tous les mots finissent par passer.
 */
export function programmer(tour = 0) {
  const temps = [
    { mots: SIGNATURE, trait: false, duree: AVANT_TRAIT },
    { mots: SIGNATURE, trait: true, duree: PAUSE - AVANT_TRAIT },
  ];
  const mots = [...SIGNATURE];
  for (let coupe = 0; coupe < (PASSAGES + 1) * ORDRE.length; coupe += 1) {
    const passage = Math.floor(coupe / ORDRE.length);
    const place = ORDRE[coupe % ORDRE.length];
    const liste = MOTS[place];
    mots[place] = passage < PASSAGES ? liste[(tour * PASSAGES + passage) % liste.length] : SIGNATURE[place];
    temps.push({ mots: [...mots], trait: false, duree: ECART });
  }
  return temps.slice(0, -1); // la dernière coupe est le début du tour suivant
}
