const express = require('express');
const bookController = require('../controllers/book');
const auth = require('../middleware/auth');
const limites = require('../middleware/limites');
const image = require('../middleware/multer-config');

const router = express.Router();

router.get('/genres', auth.facultative, bookController.getGenres);
router.get('/suggestions', auth, limites.recherche, bookController.chercherSuggestions);
router.get('/', auth.facultative, bookController.getAllBooks);
router.get('/:id', auth.facultative, bookController.getOneBook);

router.post('/', auth, image, bookController.createBook);
router.put('/:id', auth, image, bookController.updateBook);
router.delete('/:id', auth, bookController.deleteBook);

router.put('/:id/rating', auth, bookController.rateBook);
router.delete('/:id/rating', auth, bookController.unrateBook);

module.exports = router;
