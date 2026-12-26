const { lireCloudinary } = require('../utils/images');

const LOCALES = ['http://localhost:5173', 'http://127.0.0.1:5173'];

/** Sites autorisés à appeler l'API. */
function originesAutorisees() {
  const { CORS_ORIGINS, NODE_ENV } = process.env;
  const liste = (CORS_ORIGINS ?? '').split(',').map((o) => o.trim().replace(/\/$/, '')).filter(Boolean);
  if (liste.length) return liste;
  return NODE_ENV === 'production' ? [] : LOCALES;
}

/** Serveurs et nom de base d'une adresse MongoDB, ou null si elle est illisible. */
function lireAdresse(uri) {
  const [, hotes, base] = (uri ?? '').match(/^mongodb(?:\+srv)?:\/\/(?:[^@/]*@)?([^/?]+)\/?([^?]*)/) ?? [];
  return hotes ? { hotes: hotes.toLowerCase().split(',').sort(), base } : null;
}

function memeBase(uri, autre) {
  const [a, b] = [uri, autre].map(lireAdresse);
  return Boolean(a && b) && a.base === (b.base || 'test') && a.hotes.join() === b.hotes.join();
}

/** Arrête le serveur tout de suite, avec une raison claire, plutôt que plus tard sur une demande. */
function verifierReglages() {
  const {
    DATABASE_URI, JWT_SECRET, MONGODB_URI, NODE_ENV,
  } = process.env;
  const manques = [];
  if (!DATABASE_URI) manques.push('DATABASE_URI : adresse de la nouvelle base. MONGODB_URI, celle de la première version, n’est plus lue pour ne pas la modifier.');
  // Sans nom, MongoDB écrirait dans la base « test », qui peut déjà servir à autre chose.
  else if (!lireAdresse(DATABASE_URI)?.base) manques.push('DATABASE_URI : ajoutez le nom de la base après l’adresse du serveur, par exemple /grimoire-refonte.');
  else if (memeBase(DATABASE_URI, MONGODB_URI)) manques.push('DATABASE_URI : c’est la base de la première version. Indiquez une base neuve.');
  if (!JWT_SECRET || JWT_SECRET.length < 32) manques.push('JWT_SECRET : au moins 32 caractères au hasard.');
  if (NODE_ENV === 'production') {
    if (!originesAutorisees().length) manques.push('CORS_ORIGINS : adresse du site.');
    if (!lireCloudinary()) manques.push('CLOUDINARY_URL : sans elle, les couvertures seraient perdues à chaque redémarrage.');
  }
  if (manques.length) throw new Error(`Réglages à compléter (backend/.env, ou Environment sur Render) :\n- ${manques.join('\n- ')}`);
}

module.exports = { lireAdresse, originesAutorisees, verifierReglages };
