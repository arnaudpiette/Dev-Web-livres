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
    plugins: [react(), base !== '/' && pourGithubPages()],
    server: { port: 5173, strictPort: true },
    preview: { port: 5173, strictPort: true },
    test: {
      environment: 'jsdom',
      setupFiles: './src/test/setup.js',
      env: { VITE_API_URL: 'http://api.test' },
    },
  };
});
