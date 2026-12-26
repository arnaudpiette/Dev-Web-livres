const mongoose = require('mongoose');
const GENRES = require('../utils/genres');
const { cleLivre } = require('../utils/cle');

const ratingSchema = mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
    },
    grade: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
  },
  { _id: false },
);

const bookSchema = mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    author: {
      type: String,
      required: true,
      trim: true,
    },
    // Vide pour un livre sans couverture : l'interface dessine alors un livre uni.
    imageUrl: {
      type: String,
      default: null,
    },
    imageId: {
      type: String, // où l'image est rangée, pour pouvoir la supprimer
    },
    // Livre ajouté par le compte démo : visible par lui seul.
    visiblePour: {
      type: String,
      default: null,
    },
    cle: {
      type: String,
    },
    coverColor: {
      type: String,
      match: /^#[0-9a-f]{6}$/i,
    },
    year: {
      type: Number,
      required: true,
    },
    genre: {
      type: String,
      required: true,
      enum: GENRES,
    },
    ratings: {
      type: [ratingSchema],
      default: [],
    },
    averageRating: {
      type: Number,
      min: 0,
      max: 5,
      default: 0,
    },
  },
  { timestamps: true },
);

bookSchema.pre('validate', function preparerCle() {
  this.cle = cleLivre(this.title, this.author);
});

// Pas deux fois le même livre, même si deux personnes l'ajoutent au même instant.
bookSchema.index({ cle: 1, visiblePour: 1 }, { unique: true, partialFilterExpression: { cle: { $type: 'string' } } });

module.exports = mongoose.model('Book', bookSchema);
