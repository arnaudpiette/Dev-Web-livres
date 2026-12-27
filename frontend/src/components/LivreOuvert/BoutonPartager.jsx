import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { adresseLivre, partagerLivre } from '../../lib/partager';
import styles from './BoutonPartager.module.css';

const DUREE_AVIS = 2500;

export default function BoutonPartager({ book }) {
  const [etat, setEtat] = useState(null);

  useEffect(() => {
    if (etat !== 'copie') return undefined;
    const minuterie = setTimeout(() => setEtat(null), DUREE_AVIS);
    return () => clearTimeout(minuterie);
  }, [etat]);

  // Le navigateur refuse la copie : le lien s'affiche, prêt à être copié à la main.
  if (etat === 'echec') {
    return (
      <input
        className={styles.lien}
        aria-label="Lien du livre, à copier"
        value={adresseLivre(book.id)}
        readOnly
        ref={(champ) => champ?.select()}
      />
    );
  }

  return (
    <>
      <button className={styles.partager} type="button" onClick={async () => setEtat(await partagerLivre(book))}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          {etat === 'copie' ? <path d="M3 8.5l3.2 3.2L13 5" /> : <path d="M8 10V2M5 4.6L8 1.8l3 2.8M3 8v6h10V8" />}
        </svg>
        {etat === 'copie' ? 'Lien copié' : 'Partager'}
      </button>
      <span className="sr-only" role="status">{etat === 'copie' && 'Le lien du livre est copié.'}</span>
    </>
  );
}

BoutonPartager.propTypes = {
  book: PropTypes.shape({
    id: PropTypes.string.isRequired, title: PropTypes.string.isRequired, author: PropTypes.string.isRequired,
  }).isRequired,
};
