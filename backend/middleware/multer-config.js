const multer = require('multer');
const { ErreurHttp } = require('../utils/erreurs');
const { POIDS_MAX } = require('../utils/images');

const FORMATS = ['image/jpeg', 'image/png', 'image/webp'];

module.exports = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: POIDS_MAX, files: 1, fields: 5, fieldSize: 20 * 1024 },
  fileFilter: (req, file, callback) => (FORMATS.includes(file.mimetype)
    ? callback(null, true)
    : callback(new ErreurHttp(400, 'Utilisez une image JPEG, PNG ou WebP.'))),
}).single('image');
