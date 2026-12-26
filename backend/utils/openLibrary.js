const { cleLivre } = require('./cle');
const { ErreurHttp } = require('./erreurs');
const { adresseCouverture } = require('./images');

const DELAI = 6000;
const DUREE_CACHE = 3600 * 1000;
const CACHE_MAX = 200;
const CHAMPS = 'key,title,author_name,first_publish_year,cover_i,subject,editions,editions.title,editions.cover_i,editions.language';
const RESULTATS_MAX = 8;
const cache = new Map();

// Images pour adultes, d'après les sujets de la fiche : photographies, calendriers et bandes dessinées.
const IMAGES_ADULTES = /photograph.*\b(erotic|nude)|\berotic (photograph|comic)|comic.*\berotic|pornograph/i;
// Romans : « Les Liaisons dangereuses » en fait partie. On les garde, sans leur couverture.
const EROTIQUE = /(^|[^\p{L}])[eé]roti/iu;

const sujetsDe = (doc) => (Array.isArray(doc.subject) ? doc.subject.filter((s) => typeof s === 'string') : []);
const pourAdultes = (doc) => sujetsDe(doc).some((s) => IMAGES_ADULTES.test(s));

/** L'édition française, quand elle existe, donne le titre et la couverture ; l'œuvre donne l'année. */
function versSuggestion(doc, sansCouverture) {
  const edition = doc.editions?.docs?.[0];
  const francaise = edition?.language?.includes('fre') ? edition : null;
  const title = francaise?.title ?? doc.title;
  const auteur = doc.author_name?.[0];
  if (typeof title !== 'string' || !title || typeof auteur !== 'string') return null;
  const author = auteur.replace(/\s*\[[^\]]*\]/g, '').trim(); // « Emile [pseud.] Ajar »
  if (!author) return null;
  const coverId = sansCouverture ? null : [francaise?.cover_i, doc.cover_i].find((id) => Number.isSafeInteger(id) && id > 0) ?? null;
  return {
    title: title[0].toUpperCase() + title.slice(1),
    author,
    year: Number.isInteger(doc.first_publish_year) ? doc.first_publish_year : null,
    coverId,
    imageUrl: coverId && adresseCouverture(coverId, 'M'),
  };
}

async function chercherOuvrages(q) {
  const cle = q.toLowerCase();
  const garde = cache.get(cle);
  if (garde && garde.expire > Date.now()) return garde.resultats;

  let docs;
  try {
    const params = new URLSearchParams({
      q, lang: 'fr', limit: '14', fields: CHAMPS,
    });
    const reponse = await fetch(`https://openlibrary.org/search.json?${params}`, {
      headers: { 'User-Agent': 'book-catalogue/1.0' }, signal: AbortSignal.timeout(DELAI),
    });
    if (!reponse.ok) throw new Error(`réponse ${reponse.status}`);
    ({ docs } = await reponse.json());
    if (!Array.isArray(docs)) throw new Error('réponse inattendue');
  } catch (error) {
    console.error('Open Library :', error.message);
    throw new ErreurHttp(503, 'Open Library ne répond pas. Vous pouvez saisir le livre vous-même.');
  }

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
  const resultats = [...parCle.values()].slice(0, RESULTATS_MAX);
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
  cache.set(cle, { resultats, expire: Date.now() + DUREE_CACHE });
  return resultats;
}

module.exports = { chercherOuvrages };
