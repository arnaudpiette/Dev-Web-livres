import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import Livre, { livrePropType } from '../Livre/Livre';
import chercherOuvrages from '../../lib/ouvrages';
import { useCouverture } from '../../lib/couvertures';
import { useSession } from '../../lib/SessionContext';
import styles from './ChercherOuvrage.module.css';

const VIDE = { statut: 'repos', ouvrages: [], message: '' };

function LivreTrouve({ ouvrage }) {
  const couverture = useCouverture(ouvrage);
  return <Livre book={{ ...ouvrage, imageUrl: ouvrage.imageUrl ?? couverture?.imageUrl }} />;
}
LivreTrouve.propTypes = { ouvrage: livrePropType.isRequired };

/** Cherche un titre dans Open Library, puis à la BnF. La saisie à la main reste toujours proposée. */
export default function ChercherOuvrage({ onChoix, onManuel, onSaisie }) {
  const { expirer } = useSession();
  const [q, setQ] = useState('');
  const [recherche, setRecherche] = useState(VIDE);
  const propre = q.trim();

  useEffect(() => {
    if (propre.length < 3) { setRecherche(VIDE); return undefined; }
    const controle = new AbortController();
    const minuterie = setTimeout(() => {
      setRecherche((r) => ({ ...r, statut: 'charge' }));
      chercherOuvrages(propre, controle.signal)
        .then((ouvrages) => setRecherche({ statut: 'pret', ouvrages, message: '' }))
        .catch((e) => {
          if (e.name === 'AbortError') return;
          if (e.statut === 401) expirer();
          else setRecherche({ statut: 'erreur', ouvrages: [], message: e.message });
        });
    }, 400);
    return () => { clearTimeout(minuterie); controle.abort(); };
  }, [propre, expirer]);

  const { statut, ouvrages, message } = recherche;
  const annonce = {
    charge: 'Recherche…',
    pret: ouvrages.length ? `${ouvrages.length} ${ouvrages.length > 1 ? 'livres trouvés' : 'livre trouvé'}` : 'Aucun livre trouvé sous ce titre.',
  }[statut];

  return (
    <div className={styles.recherche}>
      <div className="champ-texte">
        <label htmlFor="recherche-ouvrage">Titre du livre</label>
        <input id="recherche-ouvrage" type="search" value={q} onChange={(e) => { setQ(e.target.value); onSaisie(e.target.value); }} autoComplete="off" maxLength={100} />
      </div>
      {annonce && <p className="note-discrete" role="status">{annonce}</p>}
      {statut === 'erreur' && <p className="erreur" role="alert">{message}</p>}
      {ouvrages.length > 0 && (
        <ul className={styles.liste}>
          {ouvrages.map((ouvrage) => {
            const contenu = (
              <>
                <span><LivreTrouve ouvrage={ouvrage} /></span>
                <span>
                  <b>{ouvrage.title}</b>
                  <span>{[ouvrage.author, ouvrage.year].filter(Boolean).join(', ')}</span>
                  {ouvrage.book && <span className={styles.deja}>Déjà au catalogue, ouvrir</span>}
                </span>
              </>
            );
            return (
              <li key={`${ouvrage.title}|${ouvrage.author}|${ouvrage.coverId}`}>
                {ouvrage.book
                  ? <Link to={`/livre/${ouvrage.book.id}`}>{contenu}</Link>
                  : <button type="button" onClick={() => onChoix(ouvrage)}>{contenu}</button>}
              </li>
            );
          })}
        </ul>
      )}
      <button className="bouton-lien" type="button" onClick={() => onManuel(propre)}>Saisir le livre à la main</button>
    </div>
  );
}

ChercherOuvrage.propTypes = {
  onChoix: PropTypes.func.isRequired,
  onManuel: PropTypes.func.isRequired,
  onSaisie: PropTypes.func.isRequired,
};
