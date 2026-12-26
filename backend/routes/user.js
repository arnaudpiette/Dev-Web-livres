const express = require('express');
const userController = require('../controllers/user');
const limites = require('../middleware/limites');

const router = express.Router();

router.post('/signup', limites.inscription, userController.signup);
router.post('/login', limites.connexion, userController.login);
router.post('/demo', limites.demo, userController.demo);

module.exports = router;
