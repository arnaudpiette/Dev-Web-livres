// Les autres titres d'un auteur, ceux de la même série d'abord. Trois sources : le catalogue du site,
// Wikidata pour les séries et les titres français, Open Library pour les couvertures et le reste.
import { lireParMot } from './api';
import { SUJETS, lire, mots } from './ouvrages';
import { premierAuteur } from './trierLectures';

const CHAMPS = 'key,title,author_name,first_publish_year,cover_i,subject,series_name,series_position,'
  + 'editions,editions.title,editions.cover_i,editions.language';
const AUTRES_MAX = 24;
const SERIE_MAX = 40;
const ECART_MAX = 100; // en années, avec le livre ouvert : au-delà, la date est une erreur de saisie
const RECUEIL = /coffret|int[ée]grale|box(ed)? ?set|collection set|\/.*\/|\s;\s|suivi de|tomes \d|\bcycle d/i;
const TOME = /[\s,.:]*(?:\b(?:tome|volume)\s*|\b(?:vol|t)\.\s*)(\d+)/i;
const ARTICLES = /^(le|la|les|l|un|une|the|a|an) (?=.)/;

const cleTitre = (titre) => mots(titre).join(' ').replace(ARTICLES, '');
const cleNom = (auteur) => mots(premierAuteur(auteur)).join('');
const croise = (a, b) => a.some((cle) => cle && b.includes(cle));

/** « Dune - Le Messie de Dune (poche) » : le titre entier, puis ce qui suit le nom de la série, puis ce nom. */
export function clesTitre(titre) {
  const propre = titre.replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(new RegExp(TOME, 'gi'), ' : ');
  const parties = propre.split(/\s+[-–]\s+|\s*:[\s,.:]+/).map(cleTitre).filter(Boolean);
  return { entier: cleTitre(propre), fin: parties.at(-1), debut: parties[0] };
}

/** « J. K. Rowling » s'écrit aussi « J.K. Rowling ». */
function variantes(auteur) {
  const nom = premierAuteur(auteur).replace(/["\\\n]/g, '');
  return [...new Set([nom, nom.replace(/\.\s+(?=\p{Lu}\.)/gu, '.'), nom.replace(/\.(?=\p{Lu})/gu, '. ')])];
}

function chercherWikidata(auteur, signal) {
  const noms = variantes(auteur).flatMap((nom) => ['fr', 'en', 'mul'].map((langue) => `"${nom}"@${langue}`)).join(' ');
  const titre = (sujet, nom) => ['fr', 'mul', 'en']
    .map((l) => [`?${nom}_${l}`, l])
    .map(([v, l]) => `OPTIONAL { ${sujet} rdfs:label ${v} FILTER(LANG(${v}) = "${l}") }`)
    .join(' ');
  const noms6 = '?t_fr ?t_mul ?t_en ?s_fr ?s_mul ?s_en';
  const query = `SELECT ?o ?s ?n ${noms6} (MIN(YEAR(?d)) AS ?an) WHERE {
    VALUES ?nom { ${noms} } ?a rdfs:label ?nom; wdt:P31 wd:Q5. ?o wdt:P50 ?a; p:P179 ?lien. ?lien ps:P179 ?s.
    OPTIONAL { ?lien pq:P1545 ?n } OPTIONAL { ?o wdt:P577 ?d } ${titre('?o', 't')} ${titre('?s', 's')}
  } GROUP BY ?o ?s ?n ${noms6} LIMIT 400`;
  return lire(`https://query.wikidata.org/sparql?${new URLSearchParams({ query, format: 'json' })}`, signal, async (reponse) => {
    const { results } = await reponse.json();
    return results.bindings
      .map((ligne) => Object.fromEntries(Object.entries(ligne).map(([cle, { value }]) => [cle, value])));
  });
}

function chercherOpenLibrary(auteur, signal) {
  const noms = variantes(auteur).map((nom) => `"${nom}"`).join(' OR ');
  const params = new URLSearchParams({
    q: `author:(${noms}) language:fre`, lang: 'fr', limit: '60', fields: CHAMPS,
  });
  return lire(`https://openlibrary.org/search.json?${params}`, signal, async (reponse) => (await reponse.json()).docs);
}

/** Sans « (version 1) » ni « = » à la fin, et avec une majuscule. */
function nettoyer(titre) {
  const propre = titre.replace(/\s*\([^)]*\)\s*$/, '').replace(/[\s=:,;]+$/, '').trim();
  return propre && propre[0].toUpperCase() + propre.slice(1);
}

/** Les œuvres en série connues de Wikidata, avec un titre français. */
function lireWikidata(lignes) {
  const oeuvres = new Map();
  lignes.forEach((l) => {
    const title = nettoyer(l.t_fr ?? l.t_mul ?? '');
    const serie = l.s_fr ?? l.s_mul ?? l.s_en;
    if (!title || !serie) return;
    const { entier, fin } = clesTitre(title);
    const cles = [entier, fin, cleTitre(l.t_en ?? '')].filter(Boolean);
    const connue = oeuvres.get(l.o) ?? {
      title, cles, annees: l.an ? [Number(l.an)] : [], series: new Map(),
    };
    if (!connue.series.get(serie)) connue.series.set(serie, l.n ?? null);
    oeuvres.set(l.o, connue);
  });
  return [...oeuvres.values()];
}

/** Une fiche d'Open Library, si elle a une édition française et rien pour adultes. */
function lireFiche(doc) {
  const edition = doc.editions?.docs?.[0];
  if (!edition?.language?.includes('fre') || !edition.title || edition.title.length > 200) return null;
  const position = doc.series_position?.[0];
  if (doc.subject?.some((s) => SUJETS.test(s)) || RECUEIL.test(`${doc.title} ${edition.title}`) || /-/.test(position)) return null;
  const title = nettoyer(edition.title);
  if (!title) return null;
  // « Naruto, tome 2 » n'a pas de titre à lui : seul son numéro le distingue du premier.
  const { entier, fin, debut } = clesTitre(title);
  const numero = Number(edition.title.match(TOME)?.[1] ?? 1);
  const suite = numero > 1 && fin === debut;
  return {
    title: suite ? `${title.slice(0, title.search(TOME)).replace(/[\s–-]+$/, '')}, tome ${numero}` : title,
    cles: suite ? [`${entier} ${numero}`] : [entier, fin, cleTitre(doc.title)],
    ...(suite && { suiteDe: debut, numero }),
    original: cleTitre(doc.title),
    annees: doc.first_publish_year ? [doc.first_publish_year] : [],
    coverId: [edition.cover_i, doc.cover_i].find((id) => id > 0) ?? null,
    series: new Map(doc.series_name?.[0] ? [[doc.series_name[0], position ?? null]] : []),
  };
}

/** Sans numéro, ou avec un numéro inférieur à 1 (un prologue), le titre passe après les tomes. */
const rang = (tome) => (Number(tome) >= 1 ? Number(tome) : Infinity);

/** La série du livre ouvert : de préférence celle où il est numéroté, puis la plus fournie. */
function choisirSerie(oeuvre, oeuvres) {
  const taille = (nom) => oeuvres.filter((o) => o.series.has(nom)).length;
  return [...oeuvre?.series ?? []]
    .filter(([nom]) => taille(nom) > 1)
    .sort(([a, m], [b, n]) => (m === null) - (n === null) || taille(b) - taille(a))[0]?.[0] ?? null;
}

/** Réunit les trois sources. `possede(id)` : ce livre est déjà dans mon grimoire. */
export function reunir(livre, { catalogue, wikidata = null, openLibrary = null }, possede = () => false) {
  const oeuvres = lireWikidata(wikidata ?? []);
  const trouver = (...essais) => essais
    .reduce((trouvee, cles) => trouvee ?? oeuvres.find((o) => croise(cles, o.cles)), undefined);

  const memeNom = (nom) => cleNom(nom) === cleNom(livre.author);
  (openLibrary ?? []).filter((doc) => doc.author_name?.some(memeNom)).map(lireFiche).filter(Boolean)
    .forEach((fiche) => {
      // Le titre d'origine d'abord : les trois « Hunger Games » portent le même titre français.
      const connue = trouver([fiche.original], fiche.cles);
      if (!connue) { oeuvres.push({ ...fiche, ol: true }); return; }
      if (connue.coverId && connue.original !== fiche.original) return;
      connue.coverId ??= fiche.coverId;
      connue.original = fiche.original;
      connue.ol = true;
      connue.annees.push(...fiche.annees);
      if (!connue.series.size) connue.series = fiche.series;
    });

  const situer = (title) => {
    const { entier, fin, debut } = clesTitre(title);
    return trouver([entier], [fin], [debut]);
  };
  const actuelle = situer(livre.title);
  const tetes = [cleTitre(livre.title), ...actuelle?.cles ?? []];
  catalogue.filter((b) => b.id !== livre.id && memeNom(b.author))
    .sort((a, b) => possede(b.id) - possede(a.id))
    .forEach((book) => {
      const { entier, fin } = clesTitre(book.title);
      const oeuvre = trouver([entier], [fin]);
      if (!oeuvre) {
        oeuvres.push({
          title: book.title, cles: [entier], annees: [book.year], series: new Map(), book,
        });
      } else if (!oeuvre.book) oeuvre.book = book;
    });

  // « One Piece » est le nom d'une série dont chaque tome a son titre : le livre ouvert en est le premier.
  const series = [...new Set(oeuvres.flatMap((o) => [...o.series.keys()]))];
  const connue = choisirSerie(actuelle, oeuvres);
  const eponyme = connue ? undefined : series.find((nom) => tetes.includes(cleTitre(nom)));
  const serie = connue ?? eponyme ?? null;
  const vues = new Set();
  const suit = (o) => !!o.suiteDe && tetes.includes(o.suiteDe);
  const restantes = oeuvres.filter((o) => {
    if (o === actuelle || (!o.book && croise(o.cles, tetes))) return false;
    if (eponyme && !o.book && Number(o.series.get(eponyme)) === 1) return false;
    if (vues.has(o.cles[0]) && !o.book) return false;
    vues.add(o.cles[0]);
    return true;
  }).map((o) => {
    const annees = o.annees.filter((an) => Math.abs(an - livre.year) <= ECART_MAX);
    return {
      cle: o.book?.id ?? o.cles.join('|'),
      title: o.book?.title ?? o.title,
      author: o.book?.author ?? livre.author,
      year: o.book?.year ?? (annees.length ? Math.min(...annees) : null),
      tome: suit(o) ? String(o.numero) : o.series.get(serie) ?? null,
      coverId: o.coverId ?? null,
      imageUrl: o.book ? o.book.imageUrl : o.coverId && `https://covers.openlibrary.org/b/id/${o.coverId}-M.jpg`,
      coverColor: o.book?.coverColor,
      book: o.book ?? null,
      dansSerie: suit(o) || (!!serie && o.series.has(serie)),
      ol: !!o.ol,
    };
  }).filter((o) => o.book || o.year); // sans année, le livre ne pourrait pas être ajouté

  return {
    serie,
    memeSerie: restantes.filter((o) => o.dansSerie)
      .sort((a, b) => rang(a.tome) - rang(b.tome) || a.year - b.year)
      .slice(0, SERIE_MAX),
    autres: restantes.filter((o) => !o.dansSerie && (o.book || (o.ol && o.coverId)))
      .sort((a, b) => !!b.book - !!a.book)
      .slice(0, AUTRES_MAX),
  };
}

const dejaLus = new Map();
async function lireAuteur(auteur, signal) {
  const cle = cleNom(auteur);
  if (dejaLus.has(cle)) return dejaLus.get(cle);
  // L'une des deux sources peut manquer : l'autre et le catalogue suffisent.
  const essayer = (promesse) => promesse.catch(() => null);
  const [wikidata, openLibrary] = await Promise.all([
    essayer(chercherWikidata(auteur, signal)), essayer(chercherOpenLibrary(auteur, signal)),
  ]);
  signal?.throwIfAborted();
  if (wikidata && openLibrary) dejaLus.set(cle, { wikidata, openLibrary });
  return { wikidata, openLibrary };
}

/** Le mot le plus sûr pour retrouver l'auteur : la recherche du site ne connaît pas « ō ». */
const motCherche = (auteur) => premierAuteur(auteur).split(/[\s.]+/)
  .sort((a, b) => /[āēīōū]/i.test(a) - /[āēīōū]/i.test(b) || b.length - a.length)[0];

export default async function chercherMemeAuteur(livre, possede, signal) {
  const [{ books }, ailleurs] = await Promise.all([
    lireParMot(motCherche(livre.author), signal), lireAuteur(livre.author, signal),
  ]);
  return {
    ...reunir(livre, { catalogue: books, ...ailleurs }, possede),
    complet: !!(ailleurs.wikidata && ailleurs.openLibrary),
  };
}
