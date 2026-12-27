// Lecture publique des livres. Les identifiants des votants et du propriétaire
// sont transformés dans la base et n'en sortent jamais.
const mongoose = require('mongoose');
const { cleLivre } = require('./cle');

const TAILLE_PAGE = 24;
const TAILLE_MAX = 48;

const TRIS = {
  note: { averageRating: -1, ratingsCount: -1, _id: -1 },
  recent: { createdAt: -1, _id: -1 },
  titre: { title: 1, _id: 1 },
};

const VARIANTES = {
  a: 'aàáâãäå', c: 'cç', e: 'eèéêë', i: 'iìíîï', n: 'nñ', o: 'oòóôõö', u: 'uùúûü', y: 'yýÿ',
};

/** Les livres de tous, plus ceux que cette personne est seule à voir. */
const visible = (userId) => ({ visiblePour: { $in: userId ? [null, userId] : [null] } });

/** Expression qui ignore la casse, les accents, les ligatures et le type d'apostrophe. */
function versExpression(texte) {
  const simple = texte
    .replace(/œ/gi, 'oe')
    .replace(/æ/gi, 'ae')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  const motif = simple
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/oe|ae|['’]|\s+|[aceinouy]/g, (c) => {
      if (c === 'oe') return `(?:œ|[${VARIANTES.o}][${VARIANTES.e}])`;
      if (c === 'ae') return `(?:æ|[${VARIANTES.a}][${VARIANTES.e}])`;
      if (c === '\'' || c === '’') return '[\'’]';
      if (/\s/.test(c)) return '\\s+';
      return `[${VARIANTES[c]}]`;
    });
  return new RegExp(motif, 'i');
}

const texte = (valeur, max) => (typeof valeur === 'string' ? valeur.trim().slice(0, max) : '');
const entier = (valeur, defaut, max) => {
  const n = Number.parseInt(valeur, 10);
  return Number.isInteger(n) && n >= 1 ? Math.min(n, max) : defaut;
};

function lireRequete(query) {
  const q = texte(query.q, 100);
  const genre = texte(query.genre, 60);
  const filtre = {};
  if (q) {
    const expression = versExpression(q);
    filtre.$or = [{ title: expression }, { author: expression }];
  }
  if (genre) filtre.genre = genre;

  return {
    filtre,
    tri: Object.hasOwn(TRIS, query.sort) ? TRIS[query.sort] : TRIS.note,
    page: entier(query.page, 1, 10000),
    limite: entier(query.limit, TAILLE_PAGE, TAILLE_MAX),
  };
}

const notes = { $ifNull: ['$ratings', []] };

function calculs(userId) {
  return {
    ratingsCount: { $size: notes },
    isOwner: userId ? { $eq: ['$userId', userId] } : { $literal: false },
    myRating: userId
      ? {
        $ifNull: [{
          $let: {
            vars: { mien: { $first: { $filter: { input: notes, as: 'n', cond: { $eq: ['$$n.userId', userId] } } } } },
            in: '$$mien.grade',
          },
        }, null],
      }
      : { $literal: null },
  };
}

const PUBLIC = {
  _id: 0,
  id: { $toString: '$_id' },
  title: 1,
  author: 1,
  year: 1,
  genre: 1,
  imageUrl: 1,
  coverColor: 1,
  averageRating: 1,
  ratingsCount: 1,
  myRating: 1,
  isOwner: 1,
};

async function listerLivres(Book, query, userId) {
  const {
    filtre, tri, page, limite,
  } = lireRequete(query);
  Object.assign(filtre, visible(userId));
  const [books, total] = await Promise.all([
    Book.aggregate([
      { $match: filtre },
      { $set: calculs(userId) },
      { $sort: tri },
      { $skip: (page - 1) * limite },
      { $limit: limite },
      { $project: PUBLIC },
    ]).collation({ locale: 'fr', strength: 1 }),
    Book.countDocuments(filtre).collation({ locale: 'fr', strength: 1 }),
  ]);
  return {
    books, total, page, pages: Math.ceil(total / limite),
  };
}

async function lireLivre(Book, id, userId) {
  if (!mongoose.isObjectIdOrHexString(id)) return null;
  const [book] = await Book.aggregate([
    { $match: { _id: new mongoose.Types.ObjectId(String(id)), ...visible(userId) } },
    { $set: calculs(userId) },
    { $project: PUBLIC },
  ]);
  return book ?? null;
}

/** Livre déjà au catalogue sous le même titre et le même auteur. */
async function trouverDoublon(Book, { title, author }, userId, saufId) {
  const filtre = { cle: cleLivre(title, author), ...visible(userId) };
  if (saufId) filtre._id = { $ne: saufId };
  const trouve = await Book.findOne(filtre, '_id').lean();
  return trouve ? lireLivre(Book, trouve._id, userId) : null;
}

module.exports = {
  PUBLIC, TRIS, calculs, listerLivres, lireLivre, trouverDoublon, versExpression, visible,
};
