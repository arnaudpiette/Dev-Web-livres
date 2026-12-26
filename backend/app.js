const path = require('path');
const cors = require('cors');
const express = require('express');
const { originesAutorisees } = require('./config/reglages');
const bookRoutes = require('./routes/book');
const grimoireRoutes = require('./routes/grimoire');
const userRoutes = require('./routes/user');

const app = express();

app.disable('x-powered-by');
// Render place un seul relais devant l'API : sans ce réglage, tous les visiteurs
// partageraient la même limite de tentatives.
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);

app.use(cors({ origin: originesAutorisees() }));
app.use(express.json({ limit: '50kb' }));

app.use('/images', express.static(path.join(__dirname, 'images'), {
  setHeaders: (res) => res.set('X-Content-Type-Options', 'nosniff'),
}));

// Render vérifie ici que le serveur répond.
app.get('/api/sante', (req, res) => res.json({ ok: true }));
app.use('/api/auth', userRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/grimoire', grimoireRoutes);
app.use((req, res) => res.status(404).json({ message: 'Adresse inconnue.' }));

// Express reconnaît ce gestionnaire à ses quatre paramètres.
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.statut) return res.status(error.statut).json({ message: error.message, ...error.details });
  if (error.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ message: 'L’image dépasse 5 Mo.' });
  if (error.type === 'entity.too.large') return res.status(413).json({ message: 'Ce texte est trop long.' });
  if (error.name === 'MulterError' || error.type === 'entity.parse.failed') return res.status(400).json({ message: 'Demande illisible.' });

  console.error(error);
  return res.status(500).json({ message: 'Le serveur a rencontré un problème.' });
});

module.exports = app;
