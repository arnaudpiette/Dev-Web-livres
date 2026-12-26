const simplifier = (texte) => String(texte ?? '')
  .replace(/œ/gi, 'oe')
  .replace(/æ/gi, 'ae')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, ' ')
  .trim();

/** Même livre malgré les accents, la casse ou la ponctuation. */
const cleLivre = (title, author) => `${simplifier(title)}|${simplifier(author)}`;

module.exports = { cleLivre };
