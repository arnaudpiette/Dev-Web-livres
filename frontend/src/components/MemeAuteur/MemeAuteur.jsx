import {
  useCallback, useEffect, useId, useRef, useState,
} from 'react';
import PropTypes from 'prop-types';
import { Link, useLocation } from 'react-router-dom';
import { GrilleEnAttente } from '../Grille/Grille';
import Livre, { livrePropType } from '../Livre/Livre';
import { Ligne } from '../Rayons/Rayons';
import { enregistrerLivre, enregistrerPage, lireGenres } from '../../lib/api';
import chercherMemeAuteur from '../../lib/memeAuteur';
import { useSession } from '../../lib/SessionContext';
import styles from './MemeAuteur.module.css';

const ETATS = { 'a-lire': 'À lire', 'en-cours': 'En cours', lu: 'Lu' };

/** Rend le livre du catalogue, créé au besoin. S'il vient d'y être ajouté par quelqu'un, c'est celui-là. */
async function auCatalogue({
  book, title, author, year, coverId,
}, genre) {
  if (book) return book;
  try {
    return await enregistrerLivre({
      title, author, year, genre, ...(coverId && { coverId }),
    });
  } catch (e) {
    if (e.statut === 409 && e.corps?.book) return e.corps.book;
    throw e;
  }
}

function Titre({
  titre, genre, racine, onAjoute, etat = undefined,
}) {
  const { expirer } = useSession();
  const location = useLocation();
  const id = useId();
  const [genres, setGenres] = useState(null); // la liste, quand le genre est à confirmer
  const [choix, setChoix] = useState(genre);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  const range = useRef(null);
  const vientDici = useRef(false);

  useEffect(() => { if (etat && vientDici.current) range.current?.focus(); }, [etat]);

  const tenter = async (action) => {
    if (envoi) return;
    setErreur('');
    setEnvoi(true);
    try {
      await action();
    } catch (e) {
      if (e.statut === 401) expirer();
      else setErreur(e.message);
    }
    setEnvoi(false);
  };
  const ajouter = () => tenter(async () => {
    // Une même série garde son genre. Pour un autre titre, absent du catalogue, on le demande.
    if (!titre.book && !titre.dansSerie && !genres) {
      setGenres((await lireGenres()).tous);
      return;
    }
    const book = await auCatalogue(titre, choix);
    await enregistrerPage(book.id, { etat: 'a-lire' });
    vientDici.current = true;
    onAjoute(titre, book);
  });

  const tome = titre.tome && /^\d+$/.test(titre.tome) ? `Tome ${titre.tome}, ${titre.year}` : titre.year;
  const contenu = (
    <>
      <Livre book={titre} />
      <span className={styles.legende}>
        <b>{titre.title}</b>
        <span>{tome}</span>
      </span>
    </>
  );
  return (
    <li className={styles.titre}>
      {titre.book ? (
        <Link to={{ pathname: `${racine}/${titre.book.id}`, search: location.search }} state={location.state} replace>{contenu}</Link>
      ) : <div>{contenu}</div>}
      {etat ? (
        <p className={styles.range} ref={range} tabIndex={-1}>
          <span className="sr-only">{`${titre.title}, dans mon grimoire : `}</span>
          {ETATS[etat]}
        </p>
      ) : (
        <div className={styles.ajout}>
          {genres && (
            <>
              <label htmlFor={id}>Son genre</label>
              {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
              <select id={id} value={choix} onChange={(e) => setChoix(e.target.value)} autoFocus>
                {genres.map((g) => <option key={g}>{g}</option>)}
              </select>
            </>
          )}
          <button type="button" aria-disabled={envoi} aria-label={`Ajouter ${titre.title} à mon grimoire`} onClick={ajouter}>
            {envoi ? 'Ajout…' : 'Ajouter'}
          </button>
          {erreur && <p className="erreur" role="alert">{erreur}</p>}
        </div>
      )}
    </li>
  );
}

/** Sous un livre du grimoire : les titres du même auteur, ceux de la même série d'abord. */
export default function MemeAuteur({
  book, pages, racine, onPage,
}) {
  const [resultat, setResultat] = useState(null); // null : en cours
  const [essai, setEssai] = useState(0);
  const [crees, setCrees] = useState(() => new Map()); // titres mis au catalogue d'ici
  const suivi = useRef(null);
  suivi.current = { book, pages };

  useEffect(() => {
    const controle = new AbortController();
    setResultat(null);
    chercherMemeAuteur(suivi.current.book, (id) => suivi.current.pages.has(id), controle.signal)
      .then(setResultat)
      .catch(() => { if (!controle.signal.aborted) setResultat({ memeSerie: [], autres: [], complet: false }); });
    return () => controle.abort();
  }, [book.id, essai]);

  const surAjout = useCallback((titre, ajoute) => {
    setCrees((m) => new Map(m).set(titre.cle, ajoute));
    onPage(ajoute, { etat: 'a-lire' });
  }, [onPage]);

  const ligne = (titre, titres) => titres.length > 0 && (
    <Ligne titre={titre} compte={titres.length}>
      <ul className={styles.rangee}>
        {titres.map((t) => {
          const connu = t.book ?? crees.get(t.cle) ?? null;
          return (
            <Titre
              key={t.cle}
              titre={{ ...t, book: connu }}
              genre={book.genre}
              etat={connu ? pages.get(connu.id)?.etat : undefined}
              racine={racine}
              onAjoute={surAjout}
            />
          );
        })}
      </ul>
    </Ligne>
  );

  if (!resultat) {
    return (
      <div className={styles.cadre}>
        <p className="sr-only" role="status">Recherche des titres du même auteur…</p>
        <Ligne titre="Du même auteur" compte={0}><GrilleEnAttente rangee /></Ligne>
      </div>
    );
  }
  const { memeSerie, autres, complet } = resultat;
  if (!memeSerie.length && !autres.length) {
    return (
      <div className={styles.cadre}>
        <Ligne titre="Du même auteur" compte={0}>
          <p>{complet ? 'Aucun autre titre trouvé.' : 'Les autres titres n’ont pas pu être cherchés.'}</p>
          {!complet && <button className={`button ${styles.relance}`} type="button" onClick={() => setEssai((n) => n + 1)}>Réessayer</button>}
        </Ligne>
      </div>
    );
  }
  return (
    <div className={styles.cadre}>
      {ligne('Dans la même série', memeSerie)}
      {ligne('Du même auteur', autres)}
    </div>
  );
}

const titrePropType = PropTypes.shape({
  cle: PropTypes.string.isRequired,
  title: PropTypes.string.isRequired,
  author: PropTypes.string.isRequired,
  year: PropTypes.number,
  tome: PropTypes.string,
  coverId: PropTypes.number,
  dansSerie: PropTypes.bool.isRequired,
  book: livrePropType,
});
Titre.propTypes = {
  titre: titrePropType.isRequired,
  genre: PropTypes.string.isRequired,
  etat: PropTypes.string,
  racine: PropTypes.string.isRequired,
  onAjoute: PropTypes.func.isRequired,
};
MemeAuteur.propTypes = {
  book: livrePropType.isRequired,
  pages: PropTypes.instanceOf(Map).isRequired,
  racine: PropTypes.string.isRequired,
  onPage: PropTypes.func.isRequired,
};
