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
const PASSAGES = 2; // phrases écrites avant le retour
const FRAPPE = [76, 48, 60, 40, 68, 44, 56]; // d'une lettre à la suivante : une main n'est jamais régulière
const EFFACE = [70, 44, 32, 24]; // la touche reste enfoncée, et accélère
const VIDE = 100; // le temps de trouver le mot
const MOT_LU = 200;
const PHRASE_LUE = 1050;
const PREMIERE_LUE = 1800; // au chargement, la signature s'écrit, puis laisse vite la place

/**
 * Un tour : ce qui est écrit, si le dernier mot est surligné, où est le curseur, et combien de temps.
 * Chaque mot s'efface lettre par lettre, puis le suivant s'écrit à sa place.
 * Le premier tour, au chargement, commence par écrire la signature elle-même.
 * Chaque tour reprend les listes là où le précédent les a laissées : tous les mots finissent par passer.
 */
export function programmer(tour = 0) {
  const temps = [];
  const mots = tour ? [...SIGNATURE] : SIGNATURE.map(() => '');
  const ecrire = (place, texte, duree) => {
    mots[place] = texte;
    temps.push({
      mots: [...mots], trait: false, curseur: place, attend: duree >= MOT_LU, duree,
    });
  };

  const taper = (place, mot, lu) => {
    for (let n = 1; n <= mot.length; n += 1) {
      ecrire(place, mot.slice(0, n), n < mot.length ? FRAPPE[(n + place) % FRAPPE.length] : lu);
    }
  };

  if (!tour) {
    ecrire(0, '', VIDE);
    SIGNATURE.forEach((mot, place) => taper(place, mot, FRAPPE[0]));
  } else temps.push({ mots: SIGNATURE, trait: false, duree: AVANT_TRAIT });
  temps.push({ mots: SIGNATURE, trait: true, duree: tour ? PAUSE - AVANT_TRAIT : PREMIERE_LUE });

  for (let passage = 0; passage <= PASSAGES; passage += 1) {
    MOTS.forEach((liste, place) => {
      const mot = passage < PASSAGES ? liste[(tour * PASSAGES + passage) % liste.length] : SIGNATURE[place];
      const avant = mots[place];
      for (let n = avant.length - 1; n >= 0; n -= 1) {
        ecrire(place, avant.slice(0, n), n ? EFFACE[Math.min(avant.length - 1 - n, EFFACE.length - 1)] : VIDE);
      }
      taper(place, mot, place === MOTS.length - 1 ? PHRASE_LUE : MOT_LU);
    });
  }
  return temps.slice(0, -1); // la dernière lettre est le début du tour suivant
}
