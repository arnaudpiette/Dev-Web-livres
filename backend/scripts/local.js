// Lance l'API sur une base MongoDB temporaire, remplie de livres d'exemple.
// Ne lit pas .env : la base réelle n'est jamais jointe. Tout disparaît à l'arrêt.
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../app');
const Book = require('../models/Book');
const User = require('../models/User');
const livres = require('./livres-de-base');

// Compte local, sans valeur ailleurs que dans cette base temporaire.
const COMPTE = { email: 'lecteur@exemple.fr', password: 'lecture-locale' };
const PORT = Number(process.env.PORT) || 4000;

async function demarrer() {
  process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
  delete process.env.CLOUDINARY_URL;
  const base = await MongoMemoryServer.create();
  await mongoose.connect(base.getUri('grimoire-local'));

  const lecteur = await User.create({ email: COMPTE.email, password: await bcrypt.hash(COMPTE.password, 10) });
  await User.create({ email: 'demo@exemple.fr', password: 'connexion-directe-impossible', demo: true });
  const debut = Date.now() - livres.length * 3600000;
  await Book.create(livres.map(({ grades, ...livre }, i) => ({
    ...livre,
    userId: i % 4 === 0 ? lecteur.id : 'autre-lecteur',
    ratings: grades.map((grade, n) => ({ userId: `votant-${n}`, grade })),
    averageRating: grades.length ? grades.reduce((a, b) => a + b, 0) / grades.length : 0,
    createdAt: new Date(debut + i * 3600000),
  })));

  const serveur = app.listen(PORT, '127.0.0.1', (error) => {
    if (error) throw error;
    console.log(`API locale prête : http://localhost:${PORT} (${livres.length} livres, base temporaire)`);
  });

  const arreter = async () => {
    serveur.close();
    await mongoose.disconnect();
    await base.stop();
    process.exit(0);
  };
  process.on('SIGINT', arreter);
  process.on('SIGTERM', arreter);
}

demarrer().catch((error) => {
  console.error('Démarrage local impossible :', error);
  process.exit(1);
});
