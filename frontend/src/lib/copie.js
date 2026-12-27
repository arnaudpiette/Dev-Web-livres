// Copie du catalogue public, prise à la construction du site (voir vite.config.js).
// Elle fait patienter pendant que le serveur, gratuit, sort de veille.
const DELAI = 600; // au-delà, le serveur dort sans doute
const TAILLE_PAGE = 24;

let endormi = false; // déjà constaté : inutile d'attendre à nouveau
let lecture = null;

/** La copie, ou null s'il n'y en a pas (en développement, ou si le serveur n'a pas répondu à la construction). */
export function lireCopie() {
  // eslint-disable-next-line import/no-unresolved
  lecture ??= import('virtual:copie-catalogue').then((m) => m.default).catch(() => { lecture = null; return null; });
  return lecture;
}

const simplifier = (texte) => texte.replace(/œ/gi, 'oe').replace(/æ/gi, 'ae').normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/’/g, '\'')
  .replace(/\s+/g, ' ')
  .trim()
  .toLowerCase();

const TRIS = {
  recent: (a, b) => a.rang - b.rang, // place parmi les plus récents, donnée par l'API à la construction
  titre: (a, b) => a.title.localeCompare(b.title, 'fr', { sensitivity: 'base' }),
};

/**
 * Même recherche et même forme de réponse que l'API. Les livres de la copie sont déjà rangés par note.
 * Sans `tri`, rend les rayons de l'accueil.
 */
export function chercherDansCopie({ books, genres, rayons }, {
  q, genre, tri, page,
}) {
  if (!tri) {
    const montres = new Set(rayons.flatMap(({ ids }) => ids));
    return {
      books: books.filter(({ id }) => montres.has(id)).map((b) => ({ ...b, copie: true })),
      rayons,
      total: books.length,
      page: 1,
      pages: 1,
      genres,
    };
  }
  const cherche = simplifier(q);
  const trouves = books.filter((b) => (!genre || b.genre === genre)
    && (simplifier(b.title).includes(cherche) || simplifier(b.author).includes(cherche)));
  if (TRIS[tri]) trouves.sort(TRIS[tri]);
  return {
    books: trouves.slice(0, page * TAILLE_PAGE).map((b) => ({ ...b, copie: true })),
    total: trouves.length,
    page,
    pages: Math.ceil(trouves.length / TAILLE_PAGE),
    genres,
  };
}

/** Rend `demande`. Si elle tarde, `montrer` reçoit la copie en attendant. */
export function patienter(demande, montrer, signal) {
  let finie = false;
  const minuterie = setTimeout(async () => {
    const copie = await lireCopie();
    if (finie || signal.aborted || !copie) return;
    endormi = true;
    montrer(copie);
  }, endormi ? 0 : DELAI);
  const finir = () => { finie = true; clearTimeout(minuterie); };
  demande.then(() => { endormi = false; finir(); }, finir);
  return demande;
}
