// Base temporaire en mémoire : aucun test ne joint une base réelle.
process.env.JWT_SECRET = 'secret-de-test-sans-valeur-ailleurs';
delete process.env.CLOUDINARY_URL;

const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../app');

let base;

exports.app = app;
exports.jetonDe = (userId, options) => `Bearer ${jwt.sign({ userId }, process.env.JWT_SECRET, options)}`;
exports.ouvrirBase = async () => {
  base = await MongoMemoryServer.create();
  await mongoose.connect(base.getUri('tests'));
  await Promise.all(Object.values(mongoose.models).map((m) => m.init())); // index uniques prêts
};
exports.fermerBase = async () => {
  await mongoose.disconnect();
  await base.stop();
};
/** Remplace les appels vers l'extérieur, et rend la liste des adresses demandées. */
exports.simulerReseau = (t, repondre) => {
  const adresses = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    adresses.push(String(url));
    return repondre(new URL(url), options);
  });
  t.mock.method(console, 'error', () => {});
  return adresses;
};
