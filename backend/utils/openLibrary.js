const { cleLivre } = require('./cle');
const { ErreurHttp } = require('./erreurs');
const { adresseCouverture } = require('./images');

const DELAI = 6000;
const DUREE_CACHE = 3600 * 1000;
const CACHE_MAX = 200;
const CHAMPS = 'key,title,author_name,first_publish_year,cover_i,editions,editions.title,editions.cover_i,editions.language';
const cache = new Map();

/** L'édition française, quand elle existe, donne le titre et la couverture ; l'œuvre donne l'année. */
function versSuggestion(doc) {
  const edition = doc.editions?.docs?.[0];
  const francaise = edition?.language?.includes('fre') ? edition : null;
  const title = francaise?.title ?? doc.title;
  const auteur = doc.author_name?.[0];
  if (typeof title !== 'string' || !title || typeof auteur !== 'string') return null;
  const author = auteur.replace(/\s*\[[^\]]*\]/g, '').trim(); // « Emile [pseud.] Ajar »
  if (!author) return null;
  const coverId = [francaise?.cover_i, doc.cover_i].find((id) => Number.isSafeInteger(id) && id > 0) ?? null;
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
      q, lang: 'fr', limit: '8', fields: CHAMPS,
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

  // Le même livre a souvent plusieurs fiches : seule la plus pertinente est gardée.
  const parCle = new Map();
  docs.map(versSuggestion).filter(Boolean).forEach((ouvrage) => {
    const id = cleLivre(ouvrage.title, ouvrage.author);
    if (!parCle.has(id)) parCle.set(id, ouvrage);
  });
  const resultats = [...parCle.values()];
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
  cache.set(cle, { resultats, expire: Date.now() + DUREE_CACHE });
  return resultats;
}

module.exports = { chercherOuvrages };
