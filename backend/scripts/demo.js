// npm run demo : remplit la base de DATABASE_URI avec le catalogue de départ et le compte démo.
// Peut être relancé sans risque : les livres présents sont gardés, seul le compte démo est remis en état.
require('dotenv').config({ quiet: true });

const crypto = require('crypto');
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const connectDatabase = require('../config/db');
const { verifierReglages } = require('../config/reglages');
const Book = require('../models/Book');
const Lecture = require('../models/Lecture');
const User = require('../models/User');
const { cleLivre } = require('../utils/cle');
const { ouvrirDemo } = require('../utils/demo');
const { enregistrerCouverture, lireCloudinary } = require('../utils/images');
const livres = require('./livres-de-base');

const COMPTE = 'demo@exemple.fr';
const PROPRIETAIRE = 'catalogue'; // n'est le compte de personne : nul ne peut modifier ces livres
const PAR_LOT = 4;

function verifierImages() {
  const { hostname } = new URL(process.env.DATABASE_URI.replace(/^mongodb(\+srv)?:/, 'http:').split(',')[0]);
  const local = ['localhost', '127.0.0.1'].includes(hostname);
  if (!local && !lireCloudinary()) {
    throw new Error('CLOUDINARY_URL manque : sans elle, les couvertures resteraient sur cet ordinateur, invisibles en ligne.');
  }
}

/** Ajoute le livre, ou seulement sa couverture si elle n'avait pas pu être copiée. */
async function ajouter({ grades, imageUrl, ...livre }) {
  const present = await Book.findOne({ cle: cleLivre(livre.title, livre.author), visiblePour: null });
  if (present && (present.imageId || !imageUrl || present.userId !== PROPRIETAIRE)) return 'garde';
  const book = present ?? new Book({ ...livre, userId: PROPRIETAIRE });
  if (imageUrl) {
    const [, coverId] = imageUrl.match(/\/id\/(\d+)-/);
    const image = await enregistrerCouverture(coverId, `http://localhost:${process.env.PORT || 4000}`);
    book.set({ ...image, coverColor: livre.coverColor ?? image.coverColor });
  }
  await book.save();
  return imageUrl && !book.imageId ? 'sansCopie' : 'ajoute';
}

async function remplir() {
  verifierReglages();
  verifierImages();
  await connectDatabase();
  await Promise.all([Book.init(), Lecture.init(), User.init()]);

  const bilan = { ajoute: 0, garde: 0, sansCopie: 0 };
  for (let i = 0; i < livres.length; i += PAR_LOT) {
    // Par petits lots, pour ne pas surcharger Open Library.
    // eslint-disable-next-line no-await-in-loop
    const lot = await Promise.all(livres.slice(i, i + PAR_LOT).map(ajouter));
    lot.forEach((etat) => { bilan[etat] += 1; });
  }

  // Mot de passe que personne ne connaît : on n'entre dans ce compte que par le bouton du site.
  const password = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
  await User.updateOne(
    { email: COMPTE },
    { $setOnInsert: { password, demo: true }, $unset: { demoRestaureLe: 1 } },
    { upsert: true },
  );
  const { id } = await ouvrirDemo();
  const lectures = await Lecture.countDocuments({ userId: id });

  console.log(`Livres ajoutés ou complétés : ${bilan.ajoute + bilan.sansCopie}, déjà présents : ${bilan.garde}.`);
  if (bilan.sansCopie) console.log(`${bilan.sansCopie} couverture(s) non copiée(s) : relancez la commande plus tard.`);
  console.log(`Compte démo prêt, avec ${lectures} lectures.`);
}

remplir()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
