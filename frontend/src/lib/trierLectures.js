/** Classements du grimoire. Le premier garde l'ordre du serveur. */
export const TRIS = [
  ['', 'Modifiés récemment'],
  ['date', 'Date de lecture'],
  ['auteur', 'Auteur'],
  ['parution', 'Année de parution'],
  ['genre', 'Genre'],
  ['etoiles', 'Étoiles'],
];

const { compare } = new Intl.Collator('fr', { sensitivity: 'base', numeric: true });
const PARTICULES = /^(Le|La|Du|Des|Van|Von)$/;
const majuscule = (mot) => /^\p{Lu}/u.test(mot);

// Une virgule suivie d'une minuscule annonce un titre, pas un second auteur : « Sophie, comtesse de Ségur ».
export const premierAuteur = (auteur) => auteur.trim().split(/,\s+(?=\p{Lu})|\s+(?:&|et)\s+/u)[0];

/** « Ursula K. Le Guin » se range à Le Guin, « Simone de Beauvoir » à Beauvoir. */
export function nomDeFamille(auteur) {
  const mots = premierAuteur(auteur).split(/\s+/);
  let debut = mots.findLastIndex(majuscule);
  if (debut < 0) debut = mots.length - 1;
  if (debut > 1 && PARTICULES.test(mots[debut - 1])) debut -= 1;
  return mots.slice(debut).join(' ');
}

const parAuteur = (a, b) => compare(nomDeFamille(a.book.author), nomDeFamille(b.book.author))
  || compare(a.book.author, b.book.author)
  || compare(a.book.title, b.book.title);

// La date et la note ne se voient que sur un livre lu : ailleurs, elles ne comptent pas.
const dateLue = ({ etat, date }) => (etat === 'lu' && date) || '';
const maNote = ({ etat, book }) => (etat === 'lu' && book.myRating) || 0;

const ORDRES = {
  date: (a, b) => compare(dateLue(b), dateLue(a)),
  auteur: parAuteur,
  parution: (a, b) => (b.book.year ?? -Infinity) - (a.book.year ?? -Infinity) || parAuteur(a, b),
  genre: (a, b) => compare(a.book.genre, b.book.genre) || parAuteur(a, b),
  etoiles: (a, b) => maNote(b) - maNote(a),
};

/** Nouvelle liste triée. À égalité, ou sans date ni note, les livres gardent leur ordre. */
export default function trierLectures(lectures, tri) {
  return Object.hasOwn(ORDRES, tri) ? [...lectures].sort(ORDRES[tri]) : lectures;
}

const jour = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' });

/** Ce qui explique la place d'un livre et que sa légende ne dit pas déjà. */
export function repere(lecture, tri) {
  if (tri === 'date') return dateLue(lecture) && `Lu le ${jour.format(new Date(lecture.date))}`;
  if (tri === 'parution') return lecture.book.year ? String(lecture.book.year) : '';
  if (tri === 'genre') return lecture.book.genre;
  return '';
}
