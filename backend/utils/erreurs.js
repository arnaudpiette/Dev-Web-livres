/** Erreur attendue : son message, en français simple, est montré tel quel. */
class ErreurHttp extends Error {
  constructor(statut, message, details = {}) {
    super(message);
    this.statut = statut;
    this.details = details;
  }
}

const estDoublon = (error) => error?.code === 11000;

module.exports = { ErreurHttp, estDoublon };
