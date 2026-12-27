import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

const REQUISES = ['VITE_API_URL', 'VITE_SITE_URL'];

/**
 * GitHub Pages ne sait ni renvoyer les adresses du site vers index.html, ni envoyer d'en-têtes :
 * 404.html est une copie de l'accueil, et la politique de sécurité de vercel.json est écrite dans la page.
 */
const pourGithubPages = () => {
  let dossier = '';
  return {
    name: 'github-pages',
    configResolved(config) { dossier = resolve(config.root, config.build.outDir); },
    transformIndexHtml() {
      const { headers } = JSON.parse(readFileSync('vercel.json', 'utf8'));
      const { value } = headers.flatMap((h) => h.headers).find((h) => h.key === 'Content-Security-Policy');
      const content = value.replace(/; frame-ancestors [^;]*/, ''); // refusé hors des en-têtes
      return [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content }, injectTo: 'head-prepend' }];
    },
    closeBundle() {
      copyFileSync(join(dossier, 'index.html'), join(dossier, '404.html'));
      writeFileSync(join(dossier, '.nojekyll'), '');
    },
  };
};

/**
 * Joint au site une copie du catalogue public, montrée pendant que l'API gratuite sort de veille.
 * Lue sans compte : elle ne contient que ce que tout le monde voit déjà.
 */
const COPIE = 'virtual:copie-catalogue';
const copieDuCatalogue = (api, active) => {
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
  return {
    name: 'copie-du-catalogue',
    resolveId: (id) => (id === COPIE ? `\0${COPIE}` : null),
    async load(id) {
      if (id !== `\0${COPIE}`) return null;
      if (!active) return 'export default null';
      try {
        const { presents } = await lire('/genres');
        const rangs = new Map((await lireTout('recent')).map(({ id: livre }, rang) => [livre, rang]));
        const books = (await lireTout('note')).map((b) => ({ ...b, rang: rangs.get(b.id) ?? -1 }));
        return `export default JSON.parse(${JSON.stringify(JSON.stringify({ books, genres: presents }))})`;
      } catch (erreur) {
        this.warn(`Site construit sans copie du catalogue, l'API n'a pas répondu (${erreur.message}).`);
        return 'export default null';
      }
    },
  };
};

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const absentes = REQUISES.filter((nom) => !env[nom]);
  // Sans ces adresses, le site se construirait mais ne trouverait pas l'API.
  if (command === 'build' && absentes.length) {
    throw new Error(`Variables manquantes pour la construction : ${absentes.join(', ')}. Voir .env.example.`);
  }

  // Le site peut vivre dans un sous-dossier, comme sur GitHub Pages.
  const base = command === 'build' ? `${new URL(env.VITE_SITE_URL).pathname.replace(/\/$/, '')}/` : '/';

  return {
    base,
    plugins: [react(), copieDuCatalogue((env.VITE_API_URL ?? '').replace(/\/$/, ''), command === 'build'), base !== '/' && pourGithubPages()],
    server: { port: 5173, strictPort: true },
    preview: { port: 5173, strictPort: true },
    test: {
      environment: 'jsdom',
      setupFiles: './src/test/setup.js',
      env: { VITE_API_URL: 'http://api.test' },
    },
  };
});
