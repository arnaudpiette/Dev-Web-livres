// L'accueil range le catalogue en rayons : deux sélections, puis un rayon par genre.
const { PUBLIC, calculs, TRIS, visible } = require('./catalogue');

const PAR_RAYON = 12;
const GENRE_MIN = 6; // en dessous, un genre rejoint le dernier rayon
const DERNIER_MAX = 36;
const FRANCAIS = { locale: 'fr', strength: 1 };

/** `books` : chaque livre une seule fois. `rayons` : titre, réglage du catalogue complet, et livres dans l'ordre. */
async function composerRayons(Book, userId) {
  const lire = (filtre, tri, limite) => Book.aggregate([
    { $match: { ...filtre, ...visible(userId) } },
    { $set: calculs(userId) },
    { $sort: tri },
    { $limit: limite },
    { $project: PUBLIC },
  ]).collation(FRANCAIS);

  const comptes = await Book.aggregate([
    { $match: visible(userId) },
    { $group: { _id: '$genre', total: { $sum: 1 } } },
    { $sort: { total: -1, _id: 1 } },
  ]).collation(FRANCAIS);
  const grands = comptes.filter(({ total }) => total >= GENRE_MIN);
  const petits = comptes.filter(({ total }) => total < GENRE_MIN).map(({ _id }) => _id);

  const [recents, notes, autres, ...genres] = await Promise.all([
    lire({}, TRIS.recent, PAR_RAYON),
    lire({ averageRating: { $gt: 0 } }, TRIS.note, 2 * PAR_RAYON),
    lire({ genre: { $in: petits } }, TRIS.note, DERNIER_MAX),
    ...grands.map(({ _id }) => lire({ genre: _id }, TRIS.note, PAR_RAYON)),
  ]);

  // Un livre n'est pas montré deux fois de suite, dans les deux premiers rayons.
  const dejaVus = new Set(recents.map(({ id }) => id));
  const rayons = [
    { titre: 'Ajouts récents', tri: 'recent', livres: recents },
    { titre: 'Les mieux notés', tri: 'note', livres: notes.filter(({ id }) => !dejaVus.has(id)).slice(0, PAR_RAYON) },
    ...grands.map(({ _id, total }, i) => ({
      titre: _id, genre: _id, total, livres: genres[i],
    })),
    { titre: grands.length ? 'À découvrir aussi' : 'À découvrir', livres: autres },
  ].filter(({ livres }) => livres.length);

  return {
    books: [...new Map(rayons.flatMap(({ livres }) => livres).map((livre) => [livre.id, livre])).values()],
    rayons: rayons.map(({ livres, ...rayon }) => ({ ...rayon, ids: livres.map(({ id }) => id) })),
    total: comptes.reduce((somme, { total }) => somme + total, 0),
    page: 1,
    pages: 1,
  };
}

module.exports = { composerRayons };
