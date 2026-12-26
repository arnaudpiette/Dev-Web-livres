const Book = require('../models/Book');
const Lecture = require('../models/Lecture');
const User = require('../models/User');
const { listerLivres, lireLivre, trouverDoublon, visible } = require('../utils/catalogue');
const { AJOUTS_MAX } = require('../utils/demo');
const { ErreurHttp, estDoublon } = require('../utils/erreurs');
const GENRES = require('../utils/genres');
const { enregistrerCouverture, enregistrerImage, supprimerImage } = require('../utils/images');
const { noter, retirerNote } = require('../utils/notes');
const { chercherOuvrages } = require('../utils/openLibrary');
const { lireCoverId, lireLivreEnvoye, lireNote } = require('../utils/validation');

const introuvable = () => new ErreurHttp(404, 'Ce livre n’est plus au catalogue.');
const base = (req) => `${req.protocol}://${req.get('host')}`;

/** Avec une image, le livre arrive en texte JSON dans un formulaire. */
function lireCorps(req) {
  if (typeof req.body?.book !== 'string') return req.body;
  try {
    return JSON.parse(req.body.book);
  } catch {
    throw new ErreurHttp(400, 'Demande illisible.');
  }
}

async function lireImage(req, corps) {
  const coverId = lireCoverId(corps?.coverId);
  if (req.file) return enregistrerImage(req.file.buffer, base(req));
  return coverId ? enregistrerCouverture(coverId, base(req)) : null;
}

async function refuserDoublon(livre, userId, saufId) {
  const book = await trouverDoublon(Book, livre, userId, saufId);
  if (book) throw new ErreurHttp(409, 'Ce livre est déjà au catalogue.', { book });
}

async function enregistrer(book, livre, image, userId) {
  try {
    await book.save();
  } catch (error) {
    await supprimerImage(image?.imageId);
    if (estDoublon(error)) await refuserDoublon(livre, userId, book._id);
    throw error;
  }
}

/** Le livre, seulement si cette personne l'a ajouté. */
async function lireMien(id, userId) {
  const vu = await lireLivre(Book, id, userId);
  if (!vu) throw introuvable();
  if (!vu.isOwner) throw new ErreurHttp(403, 'Seule la personne qui a ajouté ce livre peut le modifier.');
  return Book.findById(id);
}

exports.getAllBooks = async (req, res) => {
  res.json(await listerLivres(Book, req.query, req.auth?.userId));
};

exports.getGenres = async (req, res) => {
  const presents = await Book.distinct('genre', visible(req.auth?.userId));
  res.json({ presents: GENRES.filter((g) => presents.includes(g)), tous: GENRES });
};

exports.getOneBook = async (req, res) => {
  const book = await lireLivre(Book, req.params.id, req.auth?.userId);
  if (!book) throw introuvable();
  res.json(book);
};

exports.chercherSuggestions = async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
  if (q.length < 3) throw new ErreurHttp(400, 'Tapez au moins trois lettres.');
  const ouvrages = await chercherOuvrages(q);
  res.json(await Promise.all(ouvrages.map(async (ouvrage) => ({
    ...ouvrage,
    book: await trouverDoublon(Book, ouvrage, req.auth.userId),
  }))));
};

exports.createBook = async (req, res) => {
  const { userId } = req.auth;
  const corps = lireCorps(req);
  const livre = lireLivreEnvoye(corps);
  await refuserDoublon(livre, userId);

  const demo = await User.exists({ _id: userId, demo: true });
  if (demo && await Book.countDocuments({ visiblePour: userId }) >= AJOUTS_MAX) {
    throw new ErreurHttp(403, `Le compte démo est limité à ${AJOUTS_MAX} ajouts.`);
  }

  const image = await lireImage(req, corps);
  const book = new Book({
    ...livre, ...image, userId, visiblePour: demo ? userId : null,
  });
  await enregistrer(book, livre, image, userId);
  res.status(201).json(await lireLivre(Book, book._id, userId));
};

exports.updateBook = async (req, res) => {
  const { userId } = req.auth;
  const book = await lireMien(req.params.id, userId);
  const corps = lireCorps(req);
  const livre = lireLivreEnvoye(corps);
  await refuserDoublon(livre, userId, book._id);

  const ancienne = book.imageId;
  const image = await lireImage(req, corps);
  book.set({ ...livre, ...(image && { imageId: undefined, ...image }) });
  await enregistrer(book, livre, image, userId);
  if (image) await supprimerImage(ancienne);
  res.json(await lireLivre(Book, book._id, userId));
};

exports.deleteBook = async (req, res) => {
  const { userId } = req.auth;
  const book = await lireMien(req.params.id, userId);
  if (await Lecture.exists({ bookId: book._id, userId: { $ne: userId } })) {
    throw new ErreurHttp(409, 'Ce livre est dans le grimoire d’une autre personne. Il ne peut pas être supprimé.');
  }
  await Book.deleteOne({ _id: book._id });
  await Lecture.deleteMany({ bookId: book._id });
  await supprimerImage(book.imageId);
  res.json({ message: 'Livre supprimé.' });
};

exports.rateBook = async (req, res) => {
  const { userId } = req.auth;
  const grade = lireNote(req.body);
  const book = await lireLivre(Book, req.params.id, userId);
  if (!book || !await noter(book.id, userId, grade)) throw introuvable();
  res.json(await lireLivre(Book, book.id, userId));
};

exports.unrateBook = async (req, res) => {
  const { userId } = req.auth;
  const book = await lireLivre(Book, req.params.id, userId);
  if (!book || !await retirerNote(book.id, userId)) throw introuvable();
  res.json(await lireLivre(Book, book.id, userId));
};
