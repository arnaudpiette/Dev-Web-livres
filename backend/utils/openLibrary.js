const { cleLivre } = require('./cle');
const { ErreurHttp } = require('./erreurs');
const { adresseCouverture } = require('./images');

const FICHES_MAX = 40;
const RESULTATS_MAX = 8;

// Images pour adultes, d'après les sujets de la fiche : photographies, calendriers et bandes dessinées.
const IMAGES_ADULTES = /photograph.*\b(erotic|nude)|\berotic (photograph|comic)|comic.*\berotic|pornograph/i;
// Romans : « Les Liaisons dangereuses » en fait partie. On les garde, sans leur couverture.
const EROTIQUE = /(^|[^\p{L}])[eé]roti/iu;

/** Références qui permettent au navigateur de trouver une couverture à la BnF. */
const lireNotices = (doc) => (Array.isArray(doc.notices) ? doc.notices : []).slice(0, 3).map((n) => ({
  ...(/^cb\d{8}[0-9a-z]$/.test(n?.ark) && { ark: n.ark }),
  ...(/^(\d{9}[\dX]|\d{13})$/.test(n?.isbn) && { isbn: n.isbn }),
})).filter((n) => n.ark || n.isbn);

const sujetsDe = (doc) => (Array.isArray(doc.subject) ? doc.subject.filter((s) => typeof s === 'string') : []);
const pourAdultes = (doc) => sujetsDe(doc).some((s) => IMAGES_ADULTES.test(s));

/** L'édition française, quand elle existe, donne le titre et la couverture ; l'œuvre donne l'année. */
function versSuggestion(doc, sansCouverture) {
  const edition = doc.editions?.docs?.[0];
  const francaise = Array.isArray(edition?.language) && edition.language.includes('fre') ? edition : null;
  const title = francaise?.title ?? doc.title;
  const auteur = doc.author_name?.[0];
  if (typeof title !== 'string' || !title || title.length > 200) return null;
  if (typeof auteur !== 'string' || auteur.length > 120) return null;
  const author = auteur.replace(/\s*\[[^\]]*\]/g, '').trim(); // « Emile [pseud.] Ajar »
  if (!author) return null;
  const coverId = sansCouverture ? null : [francaise?.cover_i, doc.cover_i].find((id) => Number.isSafeInteger(id) && id > 0) ?? null;
  const notices = coverId || sansCouverture ? [] : lireNotices(doc);
  return {
    title: title[0].toUpperCase() + title.slice(1),
    author,
    year: Number.isInteger(doc.first_publish_year) ? doc.first_publish_year : null,
    coverId,
    imageUrl: coverId && adresseCouverture(coverId, 'M'),
    ...(notices.length && { notices }),
  };
}

const lisible = (doc) => doc && typeof doc === 'object' && !Array.isArray(doc);

/**
 * Trie les fiches trouvées par le navigateur. Le serveur ne cherche pas lui-même :
 * Open Library ne répond pas aux appels venant de l'hébergeur gratuit de l'API.
 */
function trierOuvrages(fiches) {
  if (!Array.isArray(fiches)) throw new ErreurHttp(400, 'Demande illisible.');
  const docs = fiches.slice(0, FICHES_MAX).filter(lisible);

  // Toutes les fiches ne sont pas étiquetées : un auteur d'images pour adultes n'a aucune couverture affichée.
  const auteurs = new Set(docs.filter(pourAdultes).map((doc) => doc.author_name?.[0]));
  const suggestions = docs.filter((doc) => !pourAdultes(doc)).map((doc) => versSuggestion(
    doc,
    auteurs.has(doc.author_name?.[0]) || sujetsDe(doc).some((s) => EROTIQUE.test(s)),
  ));

  // Le même livre a souvent plusieurs fiches : seule la plus pertinente est gardée.
  const parCle = new Map();
  suggestions.filter(Boolean).forEach((ouvrage) => {
    const id = cleLivre(ouvrage.title, ouvrage.author);
    if (!parCle.has(id)) parCle.set(id, ouvrage);
  });
  return [...parCle.values()].slice(0, RESULTATS_MAX);
}

module.exports = { trierOuvrages };
