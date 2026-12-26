// Couvertures : optimisées ici, puis gardées sur Cloudinary. Sans Cloudinary, en local
// seulement, elles vont dans le dossier images/.
const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');
const sharp = require('sharp');
const { ErreurHttp } = require('./erreurs');

const DOSSIER = path.join(__dirname, '..', 'images');
const POIDS_MAX = 5 * 1024 * 1024;
const DELAI_ENVOI = 20000;
const DELAI_COUVERTURE = 8000;

/** cloudinary://CLE:SECRET@NOM */
function lireCloudinary(adresse = process.env.CLOUDINARY_URL) {
  if (!adresse) return null;
  const { protocol, username, password, hostname } = new URL(adresse);
  if (protocol !== 'cloudinary:' || !username || !password || !hostname) {
    throw new Error('CLOUDINARY_URL doit avoir la forme cloudinary://CLE:SECRET@NOM');
  }
  return { cle: decodeURIComponent(username), secret: decodeURIComponent(password), nom: hostname };
}

function signer(params, secret) {
  const texte = Object.keys(params).sort().map((cle) => `${cle}=${params[cle]}`).join('&');
  return crypto.createHash('sha1').update(texte + secret).digest('hex');
}

async function appelerCloudinary(compte, action, params, fichier) {
  const signes = { ...params, timestamp: Math.floor(Date.now() / 1000) };
  const corps = new FormData();
  Object.entries(signes).forEach(([cle, valeur]) => corps.append(cle, String(valeur)));
  corps.append('api_key', compte.cle);
  corps.append('signature', signer(signes, compte.secret));
  if (fichier) corps.append('file', new Blob([fichier], { type: 'image/webp' }), 'couverture.webp');
  const reponse = await fetch(`https://api.cloudinary.com/v1_1/${compte.nom}/image/${action}`, {
    method: 'POST', body: corps, signal: AbortSignal.timeout(DELAI_ENVOI),
  });
  if (!reponse.ok) throw new Error(`Cloudinary a répondu ${reponse.status}`);
  return reponse.json();
}

async function optimiser(contenu) {
  try {
    const { data } = await sharp(contenu, { limitInputPixels: 50e6 })
      .rotate()
      .resize({ width: 800, height: 1200, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer({ resolveWithObject: true });
    const { dominant: { r, g, b } } = await sharp(data).stats();
    const coverColor = `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
    return { data, coverColor };
  } catch {
    throw new ErreurHttp(400, 'Cette image n’a pas pu être lue.');
  }
}

/** Rend les champs à mettre dans le livre. */
async function enregistrerImage(contenu, base) {
  const { data, coverColor } = await optimiser(contenu);
  const compte = lireCloudinary();
  if (compte) {
    try {
      const { secure_url: imageUrl, public_id: id } = await appelerCloudinary(compte, 'upload', { folder: 'grimoire' }, data);
      return { imageUrl, imageId: `cloudinary:${id}`, coverColor };
    } catch (error) {
      console.error('Envoi de la couverture impossible :', error.message);
      throw new ErreurHttp(503, 'La couverture n’a pas pu être envoyée. Réessayez dans un instant.');
    }
  }
  if (process.env.NODE_ENV === 'production') throw new Error('CLOUDINARY_URL est absente');
  const nom = `${crypto.randomUUID()}.webp`;
  await fs.writeFile(path.join(DOSSIER, nom), data);
  return { imageUrl: `${base}/images/${nom}`, imageId: `local:${nom}`, coverColor };
}

/** Une image restée en trop n'empêche pas de continuer : on le note seulement. */
async function supprimerImage(imageId) {
  if (!imageId) return;
  const [lieu, ...reste] = imageId.split(':');
  const id = reste.join(':');
  try {
    if (lieu === 'local') await fs.unlink(path.join(DOSSIER, path.basename(id)));
    else if (lireCloudinary()) await appelerCloudinary(lireCloudinary(), 'destroy', { public_id: id });
  } catch (error) {
    if (error.code !== 'ENOENT') console.error('Couverture non supprimée :', error.message);
  }
}

const adresseCouverture = (coverId, taille = 'L') => `https://covers.openlibrary.org/b/id/${coverId}-${taille}.jpg`;

/** Open Library redirige vers archive.org : aucun autre domaine n'est suivi. */
function domaineAutorise({ protocol, hostname, port }) {
  return protocol === 'https:' && port === ''
    && ['openlibrary.org', 'archive.org'].some((d) => hostname === d || hostname.endsWith(`.${d}`));
}

async function lireBorne(reponse) {
  const morceaux = [];
  let poids = 0;
  for await (const morceau of reponse.body) {
    poids += morceau.length;
    if (poids > POIDS_MAX) throw new Error('image trop lourde');
    morceaux.push(morceau);
  }
  return Buffer.concat(morceaux);
}

async function telechargerCouverture(coverId) {
  const signal = AbortSignal.timeout(DELAI_COUVERTURE);
  let adresse = new URL(`${adresseCouverture(coverId)}?default=false`);
  for (let saut = 0; saut < 5; saut += 1) {
    if (!domaineAutorise(adresse)) throw new Error(`domaine refusé : ${adresse.hostname}`);
    // Les redirections se suivent une par une, pour contrôler chaque domaine.
    // eslint-disable-next-line no-await-in-loop
    const reponse = await fetch(adresse, { redirect: 'manual', signal });
    if (reponse.status >= 300 && reponse.status < 400) {
      adresse = new URL(reponse.headers.get('location'), adresse);
    } else {
      if (!reponse.ok) throw new Error(`réponse ${reponse.status}`);
      return lireBorne(reponse);
    }
  }
  throw new Error('trop de redirections');
}

/** Copie une couverture Open Library. Si elle ne répond pas, le livre est créé sans couverture copiée. */
async function enregistrerCouverture(coverId, base) {
  let contenu;
  try {
    contenu = await telechargerCouverture(coverId);
  } catch (error) {
    console.error('Couverture Open Library non copiée :', error.message);
    return { imageUrl: adresseCouverture(coverId) };
  }
  return enregistrerImage(contenu, base);
}

module.exports = {
  POIDS_MAX, adresseCouverture, enregistrerCouverture, enregistrerImage, lireCloudinary, signer, supprimerImage,
};
