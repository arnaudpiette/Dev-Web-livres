import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import styles from './Filtres.module.css';

/** Sans recherche, sans genre et sans tri, l'accueil est rangé en rayons. */
export const RAYONS = ['', 'Par rayon'];
export const TRIS = [['note', 'Mieux notés'], ['recent', 'Plus récents'], ['titre', 'Titre']];

export default function Filtres({
  q, genre, tri, genres, onChange,
}) {
  const [saisie, setSaisie] = useState(q);
  const envoye = useRef(q);

  // L'URL a changé d'ailleurs (Retour, réinitialisation) : le champ suit.
  useEffect(() => {
    if (q !== envoye.current) { envoye.current = q; setSaisie(q); }
  }, [q]);

  useEffect(() => {
    const propre = saisie.trim();
    if (propre === envoye.current) return undefined;
    const minuterie = setTimeout(() => { envoye.current = propre; onChange({ q: propre }); }, 250);
    return () => clearTimeout(minuterie);
  }, [saisie, onChange]);

  const options = genre && !genres.includes(genre) ? [genre, ...genres] : genres;

  const tris = q || genre ? TRIS : [RAYONS, ...TRIS];

  return (
    <form className={styles.filtres} role="search" onSubmit={(e) => e.preventDefault()}>
      <label className={styles.recherche}>
        <span className="sr-only">Chercher un titre ou un auteur</span>
        <input type="search" name="q" value={saisie} onChange={(e) => setSaisie(e.target.value)} placeholder="Titre ou auteur" autoComplete="off" maxLength={100} />
      </label>
      <label>
        <span className="sr-only">Genre</span>
        <select name="genre" value={genre} onChange={(e) => onChange({ genre: e.target.value })}>
          <option value="">Tous genres</option>
          {options.map((g) => <option key={g}>{g}</option>)}
        </select>
      </label>
      <label>
        <span className="sr-only">Trier par</span>
        <select name="tri" value={tri} onChange={(e) => onChange({ tri: e.target.value })}>
          {tris.map(([valeur, texte]) => <option key={valeur} value={valeur}>{texte}</option>)}
        </select>
      </label>
    </form>
  );
}

Filtres.propTypes = {
  q: PropTypes.string.isRequired,
  genre: PropTypes.string.isRequired,
  tri: PropTypes.string.isRequired,
  genres: PropTypes.arrayOf(PropTypes.string).isRequired,
  onChange: PropTypes.func.isRequired,
};
