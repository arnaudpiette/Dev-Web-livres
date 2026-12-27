import {
  afterEach, beforeEach, expect, it, vi,
} from 'vitest';
import chercherOuvrages from './ouvrages';

const notice = (titre, auteur, date, type = 'texte imprimé', plus = '') => `<srw:record><srw:recordData><oai_dc:dc>
  <dc:title>${titre}</dc:title><dc:creator>${auteur}</dc:creator><dc:date>${date}</dc:date><dc:type>${type}</dc:type>${plus}
</oai_dc:dc></srw:recordData></srw:record>`;
const BNF = `<?xml version="1.0"?><srw:searchRetrieveResponse xmlns:srw="http://www.loc.gov/zing/srw/"
  xmlns:oai_dc="http://www.openarchives.org/OAI/2.0/oai_dc/" xmlns:dc="http://purl.org/dc/elements/1.1/"><srw:records>
  ${notice('Autour de Violette Hurlevent / Untel', 'Untel, Anne. Auteur du texte', '2022')}
  ${notice('Violette Hurlevent : et le jardin sauvage / Paul Martin', 'Martin, Paul (1968-.... ; auteur). Auteur du texte', '2021', 'texte imprimé', '<dc:identifier>http://catalogue.bnf.fr/ark:/12148/cb457197460</dc:identifier><dc:identifier>ISBN 978-2-37731-224-5</dc:identifier>')}
  ${notice('Violette Hurlevent et le jardin sauvage / P. Martin', 'Martin, Paul. Auteur du texte', '2019')}
  ${notice('Bulletin sans rapport', 'Martin, Paul. Auteur du texte', '1990')}
  ${notice('Violette Hurlevent, le disque', 'Martin, Paul. Auteur du texte', '2020', 'son')}
  </srw:records></srw:searchRetrieveResponse>`;
const dune = { title: 'Dune', author_name: ['Frank Herbert'], subject: ['Deserts', 'Erotica'] };

let appels;
let reponses;
beforeEach(() => {
  appels = [];
  reponses = { ol: () => Response.json({ docs: [] }), bnf: () => new Response(BNF) };
  vi.stubGlobal('fetch', vi.fn(async (adresse, options) => {
    const url = String(adresse);
    const nom = (url.includes('openlibrary.org') && 'ol') || (url.includes('bnf.fr') && 'bnf') || 'api';
    appels.push({ nom, url, options });
    return nom === 'api' ? Response.json(JSON.parse(options.body).fiches) : reponses[nom]();
  }));
});
afterEach(() => vi.unstubAllGlobals());
const noms = () => appels.map((a) => a.nom);

it('s’en tient à Open Library quand il trouve assez de livres', async () => {
  reponses.ol = () => Response.json({ docs: [dune, dune, dune] });
  const fiches = await chercherOuvrages('dune');
  expect(noms()).toEqual(['ol', 'api']);
  expect(fiches[0].subject).toEqual(['Erotica']);
});

it('complète avec la BnF, même quand le dernier mot n’est pas fini', async () => {
  const fiches = await chercherOuvrages('Violette hur');
  expect(fiches).toEqual([
    {
      title: 'Violette Hurlevent et le jardin sauvage', author_name: ['Paul Martin'], first_publish_year: 2019, notices: [{ ark: 'cb457197460', isbn: '9782377312245' }],
    },
    {
      title: 'Autour de Violette Hurlevent', author_name: ['Anne Untel'], first_publish_year: 2022, notices: [],
    },
  ]);
  expect(new URL(appels[1].url).searchParams.get('query')).toBe('bib.title all "violette hur*" and bib.doctype any "a"');
});

it('met les bons titres devant, quand Open Library trouve surtout autre chose', async () => {
  const autre = { title: 'La bâtarde', author_name: ['Violette Leduc'] };
  reponses.ol = () => Response.json({ docs: [autre, autre, autre, { title: 'Le roman de Violette', author_name: ['X'] }] });
  const titres = (await chercherOuvrages('violette')).map((f) => f.title);
  expect(titres).toEqual([
    'Le roman de Violette', 'Violette Hurlevent et le jardin sauvage', 'Autour de Violette Hurlevent', 'La bâtarde', 'La bâtarde', 'La bâtarde',
  ]);
});

it('ne dit pas « aucun livre » quand c’est la BnF qui ne répond pas', async () => {
  reponses.bnf = () => { throw new TypeError('coupé'); };
  await expect(chercherOuvrages('violette hurle')).rejects.toThrow(/BnF ne répond pas/);
});

it('ne redemande pas une recherche déjà faite', async () => {
  await chercherOuvrages('autour violette');
  await chercherOuvrages('Autour  Violette ');
  expect(noms()).toEqual(['ol', 'bnf', 'api', 'api']);
});

it('continue avec la BnF quand Open Library ne répond pas', async () => {
  reponses.ol = () => { throw new TypeError('fetch failed'); };
  expect(await chercherOuvrages('violette h')).toHaveLength(2);
});

it('l’explique quand aucun catalogue ne répond', async () => {
  reponses.ol = () => new Response('', { status: 500 });
  reponses.bnf = () => new Response('<html>');
  await expect(chercherOuvrages('violette hu')).rejects.toThrow(/saisissez le livre vous-même/);
  expect(noms()).toEqual(['ol', 'bnf']);
});

it('n’appelle rien d’autre une fois la recherche abandonnée', async () => {
  const controle = new AbortController();
  reponses.ol = () => { controle.abort(); throw new DOMException('', 'AbortError'); };
  await expect(chercherOuvrages('violette hurl', controle.signal)).rejects.toMatchObject({ name: 'AbortError' });
  expect(noms()).toEqual(['ol']);
});
