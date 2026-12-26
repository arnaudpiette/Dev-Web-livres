// Grimoire : toutes les requêtes sont limitées à req.auth.userId. L'identité vient du jeton,
// jamais de l'adresse ni du corps de la demande.
const Book = require('../models/Book');
const Lecture = require('../models/Lecture');
const { PUBLIC, calculs, lireLivre } = require('../utils/catalogue');
const { ErreurHttp, estDoublon } = require('../utils/erreurs');
const { retirerNote } = require('../utils/notes');
const { lireLecture } = require('../utils/validation');

const VIDE = { etat: null, date: null, texte: '' };
const versPage = (l) => (l ? { etat: l.etat, date: l.date, texte: l.texte } : VIDE);

async function trouverLivre(req) {
  const book = await lireLivre(Book, req.params.bookId, req.auth.userId);
  if (!book) throw new ErreurHttp(404, 'Ce livre n’est plus au catalogue.');
  return book;
}

exports.lister = async (req, res) => {
  const { userId } = req.auth;
  res.json(await Lecture.aggregate([
    { $match: { userId } },
    { $sort: { updatedAt: -1, _id: -1 } },
    {
      $lookup: {
        from: Book.collection.name,
        localField: 'bookId',
        foreignField: '_id',
        pipeline: [{ $set: calculs(userId) }, { $project: PUBLIC }],
        as: 'book',
      },
    },
    { $unwind: '$book' },
    {
      $project: {
        _id: 0, etat: 1, date: 1, texte: 1, book: 1,
      },
    },
  ]));
};

exports.lire = async (req, res) => {
  const { id } = await trouverLivre(req);
  res.json(versPage(await Lecture.findOne({ userId: req.auth.userId, bookId: id }).lean()));
};

exports.enregistrer = async (req, res) => {
  const { userId } = req.auth;
  const changements = lireLecture(req.body);
  const { id: bookId } = await trouverLivre(req);
  const page = { userId, bookId };

  let lecture = await Lecture.findOneAndUpdate(page, { $set: changements }, { returnDocument: 'after', runValidators: true });
  if (!lecture) {
    if (!changements.etat) throw new ErreurHttp(400, 'Choisissez d’abord un état de lecture.');
    try {
      lecture = await Lecture.create({ ...page, ...changements });
    } catch (error) {
      if (!estDoublon(error)) throw error;
      // La page vient d'être créée par une autre demande : on la complète.
      lecture = await Lecture.findOneAndUpdate(page, { $set: changements }, { returnDocument: 'after', runValidators: true });
    }
    // Le livre a pu être supprimé entre-temps : pas de page orpheline.
    if (!await Book.exists({ _id: bookId })) {
      await Lecture.deleteOne(page);
      await trouverLivre(req);
    }
  }
  res.json(versPage(lecture));
};

/** Retire le livre du grimoire, avec la note, qui n'aurait plus d'endroit où être vue. */
exports.retirer = async (req, res) => {
  const { userId } = req.auth;
  const { id } = await trouverLivre(req);
  await retirerNote(id, userId);
  await Lecture.deleteOne({ userId, bookId: id });
  res.json(await lireLivre(Book, id, userId));
};
