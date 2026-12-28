import {
  useCallback, useEffect, useId, useRef, useState,
} from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import Grille, { GrilleEnAttente } from '../Grille/Grille';
import { livrePropType } from '../Livre/Livre';
import styles from './Rayons.module.css';

const calme = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Une ligne de livres qui défile, avec ses flèches. `tete` : son titre, s'il est plus qu'un simple texte. */
export function Ligne({
  titre, compte, children, tete = undefined,
}) {
  const id = useId();
  const piste = useRef(null);
  const [bouts, setBouts] = useState({ debut: true, fin: true });

  const mesurer = useCallback(() => {
    if (!piste.current) return; // la fenêtre change de taille pendant que la page s'en va
    const { scrollLeft, scrollWidth, clientWidth } = piste.current;
    const suivant = { debut: scrollLeft < 8, fin: scrollLeft + clientWidth > scrollWidth - 8 };
    setBouts((avant) => (avant.debut === suivant.debut && avant.fin === suivant.fin ? avant : suivant));
  }, []);
  useEffect(() => {
    mesurer();
    window.addEventListener('resize', mesurer);
    return () => window.removeEventListener('resize', mesurer);
  }, [mesurer, compte]);

  const avancer = (sens) => piste.current.scrollBy({
    left: sens * piste.current.clientWidth * 0.75, behavior: calme() ? 'auto' : 'smooth',
  });

  return (
    <section className={styles.rayon} aria-labelledby={id}>
      <div className={styles.tete}>
        <h3 id={id}>{tete ?? <span className="rubrique">{titre}</span>}</h3>
        {!(bouts.debut && bouts.fin) && (
          <div className={styles.fleches}>
            <button type="button" aria-label={`${titre} : livres précédents`} aria-disabled={bouts.debut} onClick={() => avancer(-1)} />
            <button type="button" aria-label={`${titre} : livres suivants`} aria-disabled={bouts.fin} onClick={() => avancer(1)} />
          </div>
        )}
      </div>
      <div className={styles.piste} ref={piste} onScroll={mesurer}>{children}</div>
    </section>
  );
}

function Rayon({
  rayon: {
    titre, genre, tri, total,
  }, books, occupee, onQuitte,
}) {
  const reglage = new URLSearchParams(genre ? { genre } : { tri: tri ?? '' });
  const tete = (genre || tri) && (
    <Link to={{ search: `?${reglage}` }} preventScrollReset onClick={onQuitte}>
      <span className="rubrique">{titre}</span>
      {' '}
      <span className={styles.tout}>{total ? `${total} livres` : 'Tout voir'}</span>
    </Link>
  );
  return (
    <Ligne titre={titre} compte={books.length} tete={tete || undefined}>
      <Grille books={books} occupee={occupee} rangee />
    </Ligne>
  );
}

/** L'accueil du catalogue : une ligne de livres par rayon. `onQuitte` : un lien va montrer une grille à la place. */
export default function Rayons({
  books, rayons, onQuitte, occupee = false,
}) {
  const par = new Map(books.map((book) => [book.id, book]));
  const livres = ({ ids }) => ids.map((id) => par.get(id)).filter(Boolean);
  return (
    <div className={styles.rayons} data-large>
      {rayons.map((rayon) => (
        <Rayon key={rayon.titre} rayon={rayon} books={livres(rayon)} occupee={occupee} onQuitte={onQuitte} />
      ))}
      <p className={styles.fin}>
        <Link className="button button-discret" to={{ search: '?tri=note' }} preventScrollReset onClick={onQuitte}>Voir tous les livres</Link>
      </p>
    </div>
  );
}

export function RayonsEnAttente() {
  return (
    <div className={styles.rayons} data-large aria-hidden="true">
      {[0, 1].map((i) => (
        <div key={i} className={styles.rayon}>
          <div className={styles.tete} />
          <div className={styles.piste}><GrilleEnAttente rangee /></div>
        </div>
      ))}
    </div>
  );
}

const rayonPropType = PropTypes.shape({
  titre: PropTypes.string.isRequired,
  genre: PropTypes.string,
  tri: PropTypes.string,
  total: PropTypes.number,
  ids: PropTypes.arrayOf(PropTypes.string).isRequired,
});
Ligne.propTypes = {
  titre: PropTypes.string.isRequired,
  compte: PropTypes.number.isRequired,
  children: PropTypes.node.isRequired,
  tete: PropTypes.node,
};
Rayon.propTypes = {
  rayon: rayonPropType.isRequired,
  books: PropTypes.arrayOf(livrePropType).isRequired,
  occupee: PropTypes.bool.isRequired,
  onQuitte: PropTypes.func.isRequired,
};
Rayons.propTypes = {
  books: PropTypes.arrayOf(livrePropType).isRequired,
  rayons: PropTypes.arrayOf(rayonPropType).isRequired,
  onQuitte: PropTypes.func.isRequired,
  occupee: PropTypes.bool,
};
