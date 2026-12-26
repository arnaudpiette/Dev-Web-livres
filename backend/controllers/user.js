const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { ouvrirDemo } = require('../utils/demo');
const { ErreurHttp, estDoublon } = require('../utils/erreurs');
const { lireIdentifiants } = require('../utils/validation');

// Comparé quand l'adresse est inconnue, pour que la réponse prenne le même temps.
const LEURRE = bcrypt.hashSync('leurre', 10);

const session = (user) => ({
  userId: user.id,
  token: jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '24h' }),
  demo: user.demo === true,
});

exports.signup = async (req, res) => {
  const { email, password } = lireIdentifiants(req.body, true);
  try {
    const user = await User.create({ email, password: await bcrypt.hash(password, 10) });
    res.status(201).json(session(user));
  } catch (error) {
    if (estDoublon(error)) throw new ErreurHttp(409, 'Un compte existe déjà avec cette adresse.');
    throw error;
  }
};

exports.login = async (req, res) => {
  const { email, password } = lireIdentifiants(req.body);
  const user = await User.findOne({ email });
  const valide = await bcrypt.compare(password, user?.password ?? LEURRE);
  if (!user || !valide) throw new ErreurHttp(401, 'Adresse e-mail ou mot de passe incorrect.');
  res.json(session(user));
};

exports.demo = async (req, res) => {
  res.json(session(await ouvrirDemo()));
};
