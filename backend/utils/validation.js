const GENRES = require('./genres');
const { ErreurHttp } = require('./erreurs');

const ETATS = ['a-lire', 'en-cours', 'lu'];
const TEXTE_MAX = 5000;

const refuser = (message) => { throw new ErreurHttp(400, message); };
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

function texteCourt(valeur, libelle, max) {
  const propre = typeof valeur === 'string' ? valeur.replace(/\s+/g, ' ').trim() : '';
  if (!propre) refuser(`${libelle} : ce champ est nécessaire.`);
  if (propre.length > max) refuser(`${libelle} : ${max} caractères au maximum.`);
  return propre;
}

function lireLivreEnvoye(corps) {
  const { title, author, year, genre } = objet(corps);
  const annee = typeof year === 'string' && year.trim() ? Number(year) : year;
  if (!Number.isInteger(annee) || annee < -3000 || annee > new Date().getFullYear() + 1) {
    refuser('Année : vérifiez la valeur.');
  }
  if (!GENRES.includes(genre)) refuser('Genre : choisissez-le dans la liste.');
  return {
    title: texteCourt(title, 'Titre', 200),
    author: texteCourt(author, 'Auteur', 120),
    year: annee,
    genre,
  };
}

/** Numéro de couverture Open Library : le client n'envoie jamais d'adresse d'image. */
function lireCoverId(valeur) {
  if (valeur === undefined || valeur === null || valeur === '') return null;
  const id = Number(valeur);
  if (!Number.isSafeInteger(id) || id < 1) refuser('Couverture : numéro invalide.');
  return id;
}

function dateValide(valeur) {
  if (typeof valeur !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valeur)) return false;
  const date = new Date(`${valeur}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== valeur) return false;
  // Un jour de marge : il peut déjà être demain chez la personne qui lit.
  return date.getTime() <= Date.now() + 24 * 3600 * 1000;
}

/** Ne garde que les champs envoyés : l'enregistrement automatique n'envoie que ce qui change. */
function lireLecture(corps) {
  const { etat, date, texte } = objet(corps);
  const lecture = {};
  if (etat !== undefined) {
    if (!ETATS.includes(etat)) refuser('État de lecture inconnu.');
    lecture.etat = etat;
  }
  if (date !== undefined) {
    if (date !== null && date !== '' && !dateValide(date)) refuser('Date de lecture : vérifiez la valeur.');
    lecture.date = date || null;
  }
  if (texte !== undefined) {
    if (typeof texte !== 'string') refuser('Texte invalide.');
    if (texte.length > TEXTE_MAX) refuser(`Votre texte dépasse ${TEXTE_MAX} caractères.`);
    lecture.texte = texte;
  }
  if (!Object.keys(lecture).length) refuser('Rien à enregistrer.');
  return lecture;
}

function lireNote(corps) {
  const { rating } = objet(corps);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) refuser('La note va de 1 à 5.');
  return rating;
}

function lireIdentifiants(corps, inscription = false) {
  const { email, password } = objet(corps);
  const adresse = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adresse) || adresse.length > 254) refuser('Vérifiez l’adresse e-mail.');
  if (typeof password !== 'string' || !password) refuser('Le mot de passe est nécessaire.');
  if (inscription && password.length < 8) refuser('Le mot de passe doit avoir au moins 8 caractères.');
  // bcrypt ignore silencieusement tout ce qui dépasse 72 octets.
  if (inscription && Buffer.byteLength(password) > 72) refuser('Le mot de passe est trop long.');
  return { email: adresse, password };
}

module.exports = {
  ETATS, TEXTE_MAX, lireLivreEnvoye, lireCoverId, lireLecture, lireNote, lireIdentifiants,
};
