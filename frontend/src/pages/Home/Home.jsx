import {
  useCallback, useEffect, useRef, useState,
} from 'react';
import PropTypes from 'prop-types';
import {
  useLocation, useNavigate, useParams, useSearchParams,
} from 'react-router-dom';
import Couverture from '../../components/Couverture/Couverture';
import Filtres, { TRIS } from '../../components/Filtres/Filtres';
import Grille, { GrilleEnAttente } from '../../components/Grille/Grille';
import LivreOuvert from '../../components/LivreOuvert/LivreOuvert';
import { lireGenres, lireLivre } from '../../lib/api';
import useCatalogue from '../../lib/useCatalogue';
import styles from './Home.module.css';

const TITRE = 'Mon Vieux Grimoire, carnet de lecture';
const ATTENTE_LONGUE = 4000;

/** Vrai quand `actif` dure plus longtemps que prévu : l'hébergement gratuit met le serveur en veille. */
function useAttenteLongue(actif) {
  const [longue, setLongue] = useState(false);
  useEffect(() => {
    if (!actif) return undefined;
    const minuterie = setTimeout(() => setLongue(true), ATTENTE_LONGUE);
    return () => { clearTimeout(minuterie); setLongue(false); };
  }, [actif]);
  return longue;
}

export default function Home({ userId = undefined }) {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  const q = params.get('q') ?? '';
  const genre = params.get('genre') ?? '';
  const tri = TRIS.some(([cle]) => cle === params.get('tri')) ? params.get('tri') : TRIS[0][0];
  const {
    books, total, page, pages, statut, suite, recharger, chargerSuite,
  } = useCatalogue({ q, genre, tri }, userId);
  const attenteLongue = useAttenteLongue(statut === 'charge');

  const [genres, setGenres] = useState([]);
  useEffect(() => {
    if (statut !== 'pret') return undefined;
    const controle = new AbortController();
    lireGenres(controle.signal).then(setGenres).catch(() => {}); // le filtre reste sur « Tous genres »
    return () => controle.abort();
  }, [statut]);

  const changer = useCallback((plus) => {
    setParams((avant) => {
      const suivant = new URLSearchParams(avant);
      Object.entries(plus).forEach(([cle, valeur]) => {
        if (valeur && !(cle === 'tri' && valeur === TRIS[0][0])) suivant.set(cle, valeur);
        else suivant.delete(cle);
      });
      return suivant;
    }, { replace: true, preventScrollReset: true });
  }, [setParams]);

  // Livres affichés par-dessus le catalogue : celui de l'adresse, et ceux qui finissent de se refermer.
  const [montes, setMontes] = useState([]);
  const [echec, setEchec] = useState(null); // { id, statut }
  const [essai, setEssai] = useState(0);
  const connus = useRef(books);
  connus.current = books;

  useEffect(() => {
    setEchec(null);
    if (!id) return undefined;
    const monter = (book) => setMontes((m) => (m.some((b) => b.id === id) ? m : [...m, book]));
    const connu = connus.current.find((b) => b.id === id);
    if (connu) { monter(connu); return undefined; }
    const controle = new AbortController();
    lireLivre(id, controle.signal)
      .then(monter)
      .catch((e) => { if (e.name !== 'AbortError') setEchec({ id, statut: e.statut }); });
    return () => controle.abort();
  }, [id, userId, essai]);

  const ouvert = montes.find((b) => b.id === id);
  useEffect(() => {
    document.title = ouvert ? `${ouvert.title}, Mon Vieux Grimoire` : TITRE;
    return () => { document.title = TITRE; };
  }, [ouvert]);

  // Un double appui ne doit pas reculer de deux pages.
  const quitte = useRef(null);
  const fermer = useCallback(() => {
    if (quitte.current === location.key) return;
    quitte.current = location.key;
    if (location.state?.depuisCatalogue) navigate(-1);
    else navigate({ pathname: '/', search: location.search }, { replace: true });
  }, [location, navigate]);
  useEffect(() => { quitte.current = null; }, [location.key]);

  const retirer = useCallback((parti) => setMontes((m) => m.filter((b) => b.id !== parti)), []);
  const surSuppression = (parti) => {
    fermer();
    retirer(parti);
    recharger();
    document.getElementById('catalogue').focus({ preventScroll: true });
  };

  const filtre = !!(q || genre);
  let contenu;
  if (statut === 'erreur') {
    contenu = (
      <div className={styles.message} role="alert">
        <p>Le catalogue n’a pas pu être chargé.</p>
        <button className="button" type="button" onClick={recharger}>Réessayer</button>
      </div>
    );
  } else if (books.length) {
    contenu = <Grille books={books} occupee={statut === 'charge'} />;
  } else if (statut === 'charge') {
    contenu = <GrilleEnAttente />;
  } else {
    contenu = (
      <div className={styles.message}>
        <p>{filtre ? 'Aucun livre ne correspond à cette recherche.' : 'Le catalogue est encore vide.'}</p>
        {filtre && <button className="button" type="button" onClick={() => changer({ q: '', genre: '' })}>Voir tous les livres</button>}
      </div>
    );
  }

  return (
    <main>
      <Couverture />
      <section id="catalogue" className={styles.catalogue} tabIndex={-1} aria-labelledby="titre-catalogue">
        <h2 id="titre-catalogue">Le catalogue</h2>
        <Filtres q={q} genre={genre} tri={tri} genres={genres} onChange={changer} />
        <p className="sr-only" role="status">
          {statut === 'pret' && (total > 1 ? `${total} livres` : `${total} livre`)}
        </p>
        {attenteLongue && <p className={styles.patience} role="status">Le serveur se réveille, cela peut prendre une minute.</p>}
        {contenu}
        {statut === 'pret' && page < pages && (
          <div className={styles.suite}>
            {suite === 'erreur' && <p role="alert">La suite n’a pas pu être chargée.</p>}
            <button className="button button-discret" type="button" disabled={suite === 'charge'} onClick={chargerSuite}>
              {suite === 'charge' ? 'Chargement…' : 'Afficher plus de livres'}
            </button>
          </div>
        )}
      </section>

      {id && echec?.id === id && (
        <div className={styles.avis} role="alert">
          <p>{echec.statut === 404 ? 'Ce livre n’est plus au catalogue.' : 'Ce livre n’a pas pu être ouvert.'}</p>
          {echec.statut !== 404 && <button type="button" onClick={() => setEssai((n) => n + 1)}>Réessayer</button>}
          <button type="button" onClick={fermer}>Fermer</button>
        </div>
      )}
      {id && !ouvert && !echec && <p className={styles.avis} role="status">Ouverture du livre…</p>}

      {montes.map((book) => (
        <LivreOuvert
          key={book.id}
          book={book}
          ouvert={book.id === id}
          onFermer={fermer}
          onFerme={retirer}
          onSupprime={surSuppression}
        />
      ))}
    </main>
  );
}

Home.propTypes = { userId: PropTypes.string };
