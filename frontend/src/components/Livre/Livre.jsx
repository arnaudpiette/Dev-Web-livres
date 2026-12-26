import { useState } from 'react';
import PropTypes from 'prop-types';
import Eclat from './Eclat';
import { couleurPlat } from './couleurs';
import styles from './Livre.module.css';

export const livrePropType = PropTypes.shape({
  title: PropTypes.string.isRequired,
  author: PropTypes.string.isRequired,
  imageUrl: PropTypes.string,
  coverColor: PropTypes.string,
});

// Une couverture presque au format 2:3 est ajustée sans rien rogner : l'écart ne se voit pas,
// alors qu'un titre coupé se voit. Les autres formats sont recadrés.
const TOLERANCE = 0.14;
function ajuster(e) {
  const img = e.currentTarget;
  const ecart = Math.abs(img.naturalWidth / img.naturalHeight / (2 / 3) - 1);
  img.style.objectFit = ecart <= TOLERANCE ? 'fill' : '';
}

/** Cloudinary rend l'image à la bonne taille, dans le format le plus léger que le navigateur accepte. */
export const alleger = (url) => url.replace(
  /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?=v\d)/,
  '$1f_auto,q_auto,c_limit,w_600/',
);

/** Le plat du livre. Décoratif : le titre et l'auteur sont toujours écrits à côté. */
export function Face({ book, prioritaire = false }) {
  const [enPanne, setEnPanne] = useState(null);
  const image = book.imageUrl && enPanne !== book.imageUrl ? book.imageUrl : null;
  const longueur = book.title.length;
  let taille = styles.court;
  if (longueur > 60) taille = styles.long;
  else if (longueur > 28 || book.title.split(/\s+/).some((mot) => mot.length > 10)) taille = styles.moyen;

  return (
    <span className={styles.face} data-face>
      {image ? (
        <img
          src={alleger(image)}
          alt=""
          width="400"
          height="600"
          loading={prioritaire ? 'eager' : 'lazy'}
          decoding={prioritaire ? 'sync' : 'async'}
          onLoad={ajuster}
          onError={() => setEnPanne(image)}
        />
      ) : (
        <span className={`${styles.uni} ${taille}`}>
          <b>{book.title}</b>
          <i>{book.author}</i>
        </span>
      )}
    </span>
  );
}

/**
 * Livre vu de haut, dessiné en CSS à partir de la seule couverture. Occupe la largeur disponible.
 * `eclat` prépare les lettres du survol.
 */
export default function Livre({ book, prioritaire = false, eclat = false }) {
  return (
    <span className={styles.objet} style={{ '--plat': couleurPlat(book) }} aria-hidden="true" data-livre>
      {eclat && <Eclat book={book} />}
      <span className={styles.leve} data-leve>
        <span className={`${styles.ombre} ${styles.ombreRepos}`} />
        <span className={`${styles.ombre} ${styles.ombreHaute}`} />
        <Face book={book} prioritaire={prioritaire} />
      </span>
    </span>
  );
}

Face.propTypes = { book: livrePropType.isRequired, prioritaire: PropTypes.bool };
Livre.propTypes = { book: livrePropType.isRequired, prioritaire: PropTypes.bool, eclat: PropTypes.bool };
