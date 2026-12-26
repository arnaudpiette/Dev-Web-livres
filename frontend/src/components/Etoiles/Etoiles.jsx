import PropTypes from 'prop-types';
import styles from './Etoiles.module.css';

const TRACE = 'M12 3.2l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 17l-5.4 3 1.1-6.1L3.2 9.6l6.1-.8z';

export function Etoile({ pleine }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={pleine ? styles.pleine : styles.vide}>
      <path d={TRACE} />
    </svg>
  );
}

/** Rangée décorative : la valeur doit aussi être écrite en texte à côté. */
export default function Etoiles({ note }) {
  return (
    <span className={styles.etoiles} aria-hidden="true" data-etoiles>
      {[1, 2, 3, 4, 5].map((n) => <Etoile key={n} pleine={n <= Math.round(note)} />)}
    </span>
  );
}

Etoile.propTypes = { pleine: PropTypes.bool.isRequired };
Etoiles.propTypes = { note: PropTypes.number.isRequired };
