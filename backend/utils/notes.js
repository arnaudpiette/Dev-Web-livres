// Notes d'un livre. Chaque changement et sa moyenne sont calculés par la base en une seule
// opération : deux notes simultanées ne peuvent pas s'écraser.
const Book = require('../models/Book');
const { visible } = require('./catalogue');

const autresNotes = (userId) => ({
  $filter: { input: { $ifNull: ['$ratings', []] }, as: 'n', cond: { $ne: ['$$n.userId', userId] } },
});

async function appliquer(bookId, userId, ratings) {
  const { matchedCount } = await Book.updateOne(
    { _id: bookId, ...visible(userId) },
    [
      { $set: { ratings } },
      { $set: { averageRating: { $ifNull: [{ $avg: '$ratings.grade' }, 0] } } },
    ],
    { updatePipeline: true, timestamps: false },
  );
  return matchedCount === 1;
}

const noter = (bookId, userId, grade) => appliquer(bookId, userId, {
  $concatArrays: [autresNotes(userId), [{ userId: { $literal: userId }, grade }]],
});
const retirerNote = (bookId, userId) => appliquer(bookId, userId, autresNotes(userId));

module.exports = { noter, retirerNote };
