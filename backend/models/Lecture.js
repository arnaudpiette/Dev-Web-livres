const mongoose = require('mongoose');
const { ETATS, TEXTE_MAX } = require('../utils/validation');

// Une page du grimoire : privée, lisible par son seul auteur. La note n'est pas ici,
// elle reste dans Book.ratings.
const lectureSchema = mongoose.Schema(
  {
    userId: { type: String, required: true },
    bookId: { type: mongoose.Schema.Types.ObjectId, ref: 'Book', required: true },
    etat: { type: String, enum: ETATS, required: true },
    date: { type: String, default: null }, // AAAA-MM-JJ : un jour, sans fuseau horaire
    texte: { type: String, default: '', maxlength: TEXTE_MAX },
  },
  { timestamps: true },
);

lectureSchema.index({ userId: 1, bookId: 1 }, { unique: true });
lectureSchema.index({ bookId: 1 });

module.exports = mongoose.model('Lecture', lectureSchema);
