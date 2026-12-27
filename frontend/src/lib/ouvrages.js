// Recherche d'un livre à ajouter. Le navigateur interroge les catalogues lui-même, car Open Library
// ne répond pas à l'hébergeur de l'API. L'API trie ensuite les fiches et signale les doublons.
import { ErreurApi, trierOuvrages } from './api';

const DELAI = 6000;
const ASSEZ = 3; // en dessous, la BnF complète Open Library
const CHAMPS = 'title,author_name,first_publish_year,cover_i,subject,editions,editions.title,editions.cover_i,editions.language';
const DC = 'http://purl.org/dc/elements/1.1/';
// Seuls les sujets utiles au filtre des images pour adultes sont transmis à l'API.
const SUJETS = /[eé]roti|nude|pornograph/i;

const mots = (texte) => texte.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .split(/[^\p{L}\p{N}]+/u)
  .filter(Boolean);

/** Comme fetch, mais abandonne aussi après le délai. */
async function lire(url, signal, extraire) {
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
  const title = (champs('title')[0] ?? '').split(' / ')[0].replace(/\s*[([].*$/, '').replace(/\s+:\s+/g, ' : ').trim();
  if (!auteur || !title || !champs('type').includes('texte imprimé')) return null;
  const annee = Number(champs('date')[0]?.match(/\d{4}/)?.[0]);
  return { title, author_name: [lireAuteur(auteur)], first_publish_year: annee || null };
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
    return [...xml.getElementsByTagNameNS('*', 'recordData')].map(lireNotice)
      .filter((f) => f && cherches.every((m) => mots(f.title).some((t) => t.startsWith(m))))
      .sort((a, b) => rang(a) - rang(b) || a.title.length - b.title.length);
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

export default async function chercherOuvrages(q, signal) {
  const premieres = await essayer(chercherOpenLibrary, q, signal);
  const complement = (premieres?.length ?? 0) < ASSEZ ? await essayer(chercherBnf, q, signal) : [];
  if (!premieres && !complement) {
    throw new ErreurApi('Les catalogues de livres ne répondent pas. Vous pouvez saisir le livre vous-même.');
  }
  const fiches = [...premieres ?? [], ...complement ?? []];
  return fiches.length ? trierOuvrages(fiches, signal) : [];
}
