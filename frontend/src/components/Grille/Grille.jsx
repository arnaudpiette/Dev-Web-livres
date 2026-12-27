import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { Link, useLocation } from 'react-router-dom';
import Livre, { livrePropType } from '../Livre/Livre';
import { FONTES } from '../Livre/composerEclat';
import { choisirFiche } from '../../lib/fiche';
import { moyenneCourte } from '../../lib/textes';
import styles from './Grille.module.css';

const SURVOL = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)';
const survolPossible = () => window.matchMedia?.(SURVOL).matches ?? false;

/**
 * Livres posés sur la surface. `prioritaires` : combien sont visibles dès l'arrivée sur la page.
 * Chaque lien ouvre le livre par-dessus la page courante. `rangee` : sur une seule ligne, dans un rayon.
 */
export default function Grille({
  books, occupee = false, racine = '/livre', legende = undefined, prioritaires = 0, rangee = false,
}) {
  const { search } = useLocation();
  // Les lettres d'un livre ne sont créées qu'à son premier survol.
  const [eveilles, setEveilles] = useState(() => new Set());
  const eveiller = (id) => {
    if (survolPossible()) setEveilles((s) => (s.has(id) ? s : new Set(s).add(id)));
  };

  // Typographies chargées d'avance, pour que la première explosion parte sans attendre.
  useEffect(() => {
    if (!survolPossible() || !document.fonts) return undefined;
    const charger = () => FONTES.forEach((f) => document.fonts.load(`20px "Lettre ${f}"`));
    const attendre = window.requestIdleCallback ?? ((f) => setTimeout(f, 600));
    const annuler = window.cancelIdleCallback ?? clearTimeout;
    const tache = attendre(charger);
    return () => annuler(tache);
  }, []);

  return (
    <ul className={rangee ? styles.rangee : styles.grille} aria-busy={occupee}>
      {books.map((book, i) => (
        <li key={book.id}>
          <Link
            className={styles.fiche}
            to={{ pathname: `${racine}/${book.id}`, search }}
            state={{ depuisCatalogue: true }}
            data-fiche={book.id}
            onClick={(e) => choisirFiche(book.id, e.currentTarget)}
            onPointerEnter={() => eveiller(book.id)}
            onFocus={() => eveiller(book.id)}
          >
            <Livre book={book} prioritaire={i < prioritaires} eclat={eveilles.has(book.id)} />
            <span className={styles.legende} data-legende>
              <b>{book.title}</b>
              <span>{book.author}</span>
              {legende ? legende(book) : <span>{moyenneCourte(book)}</span>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function GrilleEnAttente({ rangee = false }) {
  return (
    <ul className={rangee ? styles.rangee : styles.grille} aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => <li key={i}><span className={styles.attente} /></li>)}
    </ul>
  );
}

Grille.propTypes = {
  books: PropTypes.arrayOf(livrePropType).isRequired,
  occupee: PropTypes.bool,
  racine: PropTypes.string,
  legende: PropTypes.func,
  prioritaires: PropTypes.number,
  rangee: PropTypes.bool,
};
GrilleEnAttente.propTypes = { rangee: PropTypes.bool };
