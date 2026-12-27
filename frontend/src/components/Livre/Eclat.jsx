import PropTypes from 'prop-types';
import { composerEclat } from './composerEclat';
import styles from './Eclat.module.css';
import fontes from './fontes.module.css';

/** Lettres noires, et quelques-unes citron, qui jaillissent de derrière le livre au survol. Purement décoratif. */
export default function Eclat({ book }) {
  return (
    <span className={styles.eclat} data-eclat>
      {composerEclat(book).map(({
        cle, lettre, fonte, x, y, taille, rotation, delai,
      }) => (
        <span
          key={cle}
          className={`${styles.lettre} ${fontes[fonte]}`}
          style={{
            '--x': `${x}cqw`, '--y': `${y}cqw`, '--r': `${rotation}deg`, '--d': `${delai}ms`, fontSize: `${taille}cqw`,
          }}
        >
          {lettre}
        </span>
      ))}
    </span>
  );
}

Eclat.propTypes = {
  book: PropTypes.shape({ title: PropTypes.string.isRequired, author: PropTypes.string.isRequired }).isRequired,
};
