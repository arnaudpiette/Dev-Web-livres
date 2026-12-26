// Compte démo : partagé par tous les visiteurs, remis en état au plus une fois par jour,
// au moment où quelqu'un s'y connecte.
const Book = require('../models/Book');
const Lecture = require('../models/Lecture');
const User = require('../models/User');
const { ErreurHttp } = require('./erreurs');
const { noter, retirerNote } = require('./notes');
const { supprimerImage } = require('./images');
const { cleLivre } = require('./cle');
const LECTURES = require('./lectures-demo');

const PERIODE = 24 * 3600 * 1000;
const AJOUTS_MAX = 10;

async function restaurer(userId) {
  const ajouts = await Book.find({ visiblePour: userId }, 'imageId').lean();
  await Lecture.deleteMany({ userId });
  await Book.deleteMany({ visiblePour: userId });
  await Promise.all(ajouts.map(({ imageId }) => supprimerImage(imageId)));

  const voulues = await Promise.all(LECTURES.map(async ({ title, author, ...lecture }) => {
    const livre = await Book.findOne({ cle: cleLivre(title, author), visiblePour: null }, '_id').lean();
    return livre && { ...lecture, bookId: livre._id };
  }));
  const presentes = voulues.filter(Boolean);
  const notes = new Map(presentes.map((l) => [String(l.bookId), l.note]));
  const dejaNotes = await Book.find({ 'ratings.userId': userId }, '_id').lean();
  await Promise.all(dejaNotes.filter(({ _id }) => !notes.get(String(_id))).map(({ _id }) => retirerNote(_id, userId)));
  await Promise.all(presentes.filter((l) => l.note).map((l) => noter(l.bookId, userId, l.note)));
  await Lecture.insertMany(presentes.map(({ bookId, etat, date, texte }) => ({
    userId, bookId, etat, date, texte,
  })));
}

/** Rend le compte démo, remis en état s'il ne l'a pas été depuis un jour. */
async function ouvrirDemo() {
  const limite = new Date(Date.now() - PERIODE);
  // Réservé d'un seul geste : deux visiteurs simultanés ne lancent pas deux remises en état.
  const aRestaurer = await User.findOneAndUpdate(
    { demo: true, $or: [{ demoRestaureLe: null }, { demoRestaureLe: { $lt: limite } }] },
    { demoRestaureLe: new Date() },
  );
  if (aRestaurer) {
    try {
      await restaurer(aRestaurer.id);
    } catch (error) {
      await User.updateOne({ _id: aRestaurer._id }, { $unset: { demoRestaureLe: 1 } });
      throw error;
    }
  }
  const compte = aRestaurer ?? await User.findOne({ demo: true });
  if (!compte) throw new ErreurHttp(503, 'Le compte démo n’est pas disponible pour le moment.');
  return compte;
}

module.exports = { AJOUTS_MAX, ouvrirDemo, restaurer };
