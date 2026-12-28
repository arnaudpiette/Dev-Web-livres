// Recherche d'un livre à ajouter. Le navigateur interroge les catalogues lui-même, car Open Library
// ne répond pas à l'hébergeur de l'API. L'API trie ensuite les fiches et signale les doublons.
import { ErreurApi, trierOuvrages } from './api';

const DELAI = 6000;
const ASSEZ = 3; // en dessous, la BnF complète Open Library
const ATTENTE_BNF = 500;
// Sans `key`, Open Library ne joint plus l'édition française.
const CHAMPS = 'key,title,author_name,first_publish_year,cover_i,subject,editions,editions.title,editions.cover_i,editions.language';
const NOTICES_MAX = 3;
const DC = 'http://purl.org/dc/elements/1.1/';
// Seuls les sujets utiles au filtre des images pour adultes sont transmis à l'API.
export const SUJETS = /[eé]roti|nude|pornograph/i;

export const mots = (texte) => texte.replace(/œ/gi, 'oe').replace(/æ/gi, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .split(/[^\p{L}\p{N}]+/u)
  .filter(Boolean);

/** Vrai si chaque mot cherché commence un mot du titre, ou du titre de l'édition française. */
function titreCorrespond(fiche, cherches) {
  const titres = [fiche.title, fiche.editions?.docs?.[0]?.title].filter(Boolean).map(mots);
  return titres.some((titre) => cherches.every((m) => titre.some((t) => t.startsWith(m))));
}

/** Comme fetch, mais abandonne aussi après le délai. */
export async function lire(url, signal, extraire) {
  const controle = new AbortController();
  const arreter = () => controle.abort();
  const minuterie = setTimeout(arreter, DELAI);
  signal?.addEventListener('abort', arreter);
  try {
    signal?.throwIfAborted();
    const reponse = await fetch(url, { signal: controle.signal });
    if (!reponse.ok) throw new Error(`réponse ${reponse.status}`);
    return await extraire(reponse);
  } finally {
    clearTimeout(minuterie);
    signal?.removeEventListener('abort', arreter);
  }
}

function chercherOpenLibrary(q, signal) {
  const params = new URLSearchParams({
    q, lang: 'fr', limit: '14', fields: CHAMPS,
  });
  return lire(`https://openlibrary.org/search.json?${params}`, signal, async (reponse) => {
    const { docs } = await reponse.json();
    return docs.map((doc) => ({ ...doc, subject: doc.subject?.filter((s) => SUJETS.test(s)) }));
  });
}

/** « Martin, Paul (1968-.... ; auteur). Auteur du texte » devient « Paul Martin ». */
function lireAuteur(texte) {
  const [nom, prenom] = texte.replace(/\s*\(.*$/, '').replace(/\.\s*(Auteur|Autrice) du texte.*$/, '').split(/,\s*/);
  return [prenom, nom].filter(Boolean).join(' ').trim();
}

/** Une notice de la BnF, sous la forme d'une fiche Open Library. */
function lireNotice(notice) {
  const champs = (nom) => [...notice.getElementsByTagNameNS(DC, nom)].map((n) => n.textContent.trim());
  const auteur = champs('creator').find((c) => /(Auteur|Autrice) du texte/.test(c));
  const title = (champs('title')[0] ?? '').split(' / ')[0].replace(/\s*[([].*$/, '').replace(/\s+:\s+et /g, ' et ')
    .replace(/\s+:\s+/g, '\u00a0: ')
    .trim();
  if (!auteur || !title || !champs('type').includes('texte imprimé')) return null;
  const annee = Number(champs('date')[0]?.match(/\d{4}/)?.[0]);
  const identifiants = champs('identifier').join(' ');
  const ark = identifiants.match(/ark:\/12148\/(cb\w+)/)?.[1];
  const isbn = identifiants.match(/ISBN ([\dX-]+)/)?.[1].replaceAll('-', '');
  return {
    title,
    author_name: [lireAuteur(auteur)],
    first_publish_year: annee || null,
    notices: ark || isbn ? [{ ark, isbn }] : [],
  };
}

/** Réunit les éditions d'un même livre : la plus ancienne année, et plusieurs chances de trouver une couverture. */
function reunir(fiches) {
  const livres = new Map();
  fiches.forEach((fiche) => {
    const cle = [fiche.title, fiche.author_name[0]].map((t) => mots(t).join(' ')).join('|');
    const connu = livres.get(cle);
    if (!connu) { livres.set(cle, fiche); return; }
    const annees = [connu.first_publish_year, fiche.first_publish_year].filter(Boolean);
    connu.first_publish_year = annees.length ? Math.min(...annees) : null;
    connu.notices = [...connu.notices, ...fiche.notices].slice(0, NOTICES_MAX);
  });
  return [...livres.values()];
}

function chercherBnf(q, signal) {
  const cherches = mots(q);
  if (!cherches.length) return [];
  const params = new URLSearchParams({
    version: '1.2',
    operation: 'searchRetrieve',
    recordSchema: 'dublincore',
    maximumRecords: '30',
    query: `bib.title all "${cherches.join(' ')}*" and bib.doctype any "a"`,
  });
  return lire(`https://catalogue.bnf.fr/api/SRU?${params}`, signal, async (reponse) => {
    const xml = new DOMParser().parseFromString(await reponse.text(), 'application/xml');
    if (xml.querySelector('parsererror')) throw new Error('réponse illisible');
    // La BnF cherche aussi dans les titres secondaires : seuls les titres qui correspondent sont gardés.
    const debut = cherches.join(' ');
    const rang = ({ title }) => (mots(title).join(' ').startsWith(debut) ? 0 : 1);
    // Sans ISBN, une notice décrit souvent une série entière, qui n'a pas de couverture.
    const sansIsbn = ({ notices }) => (notices[0]?.isbn ? 0 : 1);
    return reunir([...xml.getElementsByTagNameNS('*', 'recordData')].map(lireNotice)
      .filter((f) => f && titreCorrespond(f, cherches))
      .sort((a, b) => rang(a) - rang(b) || sansIsbn(a) - sansIsbn(b) || a.title.length - b.title.length));
  });
}

/** Rend null quand le catalogue ne répond pas. Une recherche abandonnée s'arrête là. */
async function essayer(chercher, q, signal) {
  try {
    return await chercher(q, signal);
  } catch {
    signal?.throwIfAborted();
    return null;
  }
}

const pause = (duree, signal) => new Promise((suite, refus) => {
  const minuterie = setTimeout(suite, duree);
  signal?.addEventListener('abort', () => { clearTimeout(minuterie); refus(signal.reason); }, { once: true });
});

const dejaCherches = new Map();

export default async function chercherOuvrages(q, signal) {
  const cherches = mots(q);
  const cle = cherches.join(' ');
  if (dejaCherches.has(cle)) return trierOuvrages(dejaCherches.get(cle), signal);

  const openLibrary = await essayer(chercherOpenLibrary, q, signal);
  // Open Library cherche partout, même dans les noms d'auteurs : les bons titres passent devant.
  const bons = (openLibrary ?? []).filter((f) => titreCorrespond(f, cherches));
  const autres = (openLibrary ?? []).filter((f) => !bons.includes(f));
  let bnf = [];
  if (bons.length < ASSEZ) {
    // La BnF bloque les demandes trop rapprochées : on attend que la frappe s'arrête vraiment.
    await pause(ATTENTE_BNF, signal);
    bnf = await essayer(chercherBnf, q, signal);
  }
  const fiches = [...bons, ...bnf ?? [], ...autres];
  if (fiches.length) {
    if (openLibrary && bnf) dejaCherches.set(cle, fiches);
    return trierOuvrages(fiches, signal);
  }
  if (!openLibrary || !bnf) {
    throw new ErreurApi(`${bnf ? 'Open Library' : 'Le catalogue de la BnF'} ne répond pas pour le moment. Réessayez plus tard, ou saisissez le livre vous-même.`);
  }
  return [];
}
