const jwt = require('jsonwebtoken');
const { ErreurHttp } = require('../utils/erreurs');

function lireJeton(req) {
  const [type, token] = req.headers.authorization?.split(' ') ?? [];
  if (type !== 'Bearer' || !token) return null;
  try {
    const { userId } = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    return typeof userId === 'string' ? { userId } : null;
  } catch {
    return null;
  }
}

module.exports = (req, res, next) => {
  req.auth = lireJeton(req);
  if (!req.auth) throw new ErreurHttp(401, 'Votre session a expiré. Reconnectez-vous.');
  next();
};

// Lecture publique : reconnaît la personne si son jeton est valide, sinon continue sans elle.
module.exports.facultative = (req, res, next) => {
  req.auth = lireJeton(req);
  next();
};
