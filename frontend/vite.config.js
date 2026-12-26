import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

const REQUISES = ['VITE_API_URL', 'VITE_SITE_URL'];

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const absentes = REQUISES.filter((nom) => !env[nom]);
  // Sans ces adresses, le site se construirait mais ne trouverait pas l'API.
  if (command === 'build' && absentes.length) {
    throw new Error(`Variables manquantes pour la construction : ${absentes.join(', ')}. Voir .env.example.`);
  }

  return {
    plugins: [react()],
    server: { port: 5173, strictPort: true },
    preview: { port: 5173, strictPort: true },
    test: {
      environment: 'jsdom',
      setupFiles: './src/test/setup.js',
      env: { VITE_API_URL: 'http://api.test' },
    },
  };
});
