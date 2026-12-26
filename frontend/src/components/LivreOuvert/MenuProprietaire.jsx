import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { supprimerLivre } from '../../lib/api';
import { useSession } from '../../lib/SessionContext';
import styles from './MenuProprietaire.module.css';

/** Modifier et supprimer, réservés à la personne qui a ajouté le livre. */
export default function MenuProprietaire({ book, onSupprime }) {
  const [vue, setVue] = useState('ferme'); // ferme, menu, confirmer, envoi
  const [erreur, setErreur] = useState('');
  const { expirer } = useSession();
  const racine = useRef(null);
  const bouton = useRef(null);

  // Le focus suit ce qui vient d'apparaître.
  useEffect(() => {
    if (vue === 'menu' || vue === 'confirmer') racine.current.querySelector('[data-premier]')?.focus();
  }, [vue]);

  const fermer = () => { setVue('ferme'); setErreur(''); bouton.current?.focus(); };
  const supprimer = async () => {
    setVue('envoi');
    setErreur('');
    try {
      await supprimerLivre(book.id);
      onSupprime();
    } catch (e) {
      if (e.statut === 401) { expirer(); return; }
      setErreur(e.message);
      setVue('confirmer');
    }
  };

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      ref={racine}
      className={styles.racine}
      data-entree
      onKeyDown={(e) => { if (e.key === 'Escape' && vue !== 'ferme') { e.preventDefault(); fermer(); } }}
    >
      <button ref={bouton} className={styles.points} type="button" aria-expanded={vue !== 'ferme'} aria-label="Gérer ce livre" onClick={() => (vue === 'ferme' ? setVue('menu') : fermer())}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="4" cy="10" r="1.6" />
          <circle cx="10" cy="10" r="1.6" />
          <circle cx="16" cy="10" r="1.6" />
        </svg>
      </button>
      {vue === 'menu' && (
        <div className={styles.menu}>
          <Link data-premier to={`/livre/modifier/${book.id}`}>Modifier</Link>
          <button type="button" onClick={() => setVue('confirmer')}>Supprimer</button>
        </div>
      )}
      {(vue === 'confirmer' || vue === 'envoi') && (
        <div className={`${styles.menu} ${styles.confirmer}`} role="group" aria-label="Confirmer la suppression">
          <p>Supprimer ce livre du catalogue ?</p>
          {erreur && <p className={styles.erreur} role="alert">{erreur}</p>}
          <button type="button" className={styles.danger} disabled={vue === 'envoi'} onClick={supprimer}>{vue === 'envoi' ? 'Suppression…' : 'Supprimer'}</button>
          <button type="button" data-premier onClick={fermer}>Garder</button>
        </div>
      )}
    </div>
  );
}

MenuProprietaire.propTypes = {
  book: PropTypes.shape({ id: PropTypes.string.isRequired }).isRequired,
  onSupprime: PropTypes.func.isRequired,
};
