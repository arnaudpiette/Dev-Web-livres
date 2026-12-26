const express = require('express');
const grimoire = require('../controllers/grimoire');
const auth = require('../middleware/auth');

const router = express.Router();

router.use(auth, (req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
});
router.get('/', grimoire.lister);
router.get('/:bookId', grimoire.lire);
router.put('/:bookId', grimoire.enregistrer);
router.delete('/:bookId', grimoire.retirer);

module.exports = router;
