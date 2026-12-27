const COPIE = 'virtual:copie-catalogue';

/**
 * Le catalogue public, lu une seule fois à la construction. Lu sans compte : il ne contient
 * que ce que tout le monde voit déjà. Rend null si l'API ne répond pas.
 */
export function lecteurDeCatalogue(api) {
  const lire = async (chemin) => {
    const reponse = await fetch(`${api}/api/books${chemin}`, { signal: AbortSignal.timeout(100000) }); // le temps d'un réveil
    if (!reponse.ok) throw new Error(`réponse ${reponse.status}`);
    return reponse.json();
  };
  const lireTout = async (tri) => {
    const { books, pages } = await lire(`?sort=${tri}&limit=48&page=1`);
    const suite = await Promise.all(Array.from({ length: pages - 1 }, (_, i) => lire(`?sort=${tri}&limit=48&page=${i + 2}`)));
    return [...books, ...suite.flatMap((lot) => lot.books)];
  };
  const composer = async () => {
    const [{ presents }, { rayons }] = await Promise.all([lire('/genres'), lire('/rayons')]);
    const rangs = new Map((await lireTout('recent')).map(({ id }, rang) => [id, rang]));
    const books = (await lireTout('note')).map((b) => ({ ...b, rang: rangs.get(b.id) ?? -1 }));
    return { books, genres: presents, rayons };
  };
  let lecture = null;
  return () => {
    lecture ??= composer().catch((erreur) => {
      // eslint-disable-next-line no-console
      console.warn(`Site construit sans catalogue : l'API n'a pas répondu (${erreur.message}).`);
      return null;
    });
    return lecture;
  };
}

/** Joint au site une copie du catalogue, montrée pendant que l'API gratuite sort de veille. */
export const copieDuCatalogue = (lireCatalogue) => ({
  name: 'copie-du-catalogue',
  resolveId: (id) => (id === COPIE ? `\0${COPIE}` : null),
  async load(id) {
    if (id !== `\0${COPIE}`) return null;
    const catalogue = await lireCatalogue();
    return `export default JSON.parse(${JSON.stringify(JSON.stringify(catalogue))})`;
  },
});
