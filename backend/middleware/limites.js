const { rateLimit } = require('express-rate-limit');

const MINUTE = 60 * 1000;
const limite = (options) => rateLimit({
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Trop de tentatives. Patientez quelques minutes avant de réessayer.' },
  ...options,
});

module.exports = {
  connexion: limite({ windowMs: 15 * MINUTE, limit: 10, skipSuccessfulRequests: true }),
  inscription: limite({ windowMs: 60 * MINUTE, limit: 10 }),
  demo: limite({ windowMs: 15 * MINUTE, limit: 30 }),
  recherche: limite({ windowMs: 5 * MINUTE, limit: 60 }),
};
