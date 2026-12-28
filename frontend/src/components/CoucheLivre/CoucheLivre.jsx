import {
  useCallback, useEffect, useRef, useState,
} from 'react';
import PropTypes from 'prop-types';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { livrePropType } from '../Livre/Livre';
import LivreOuvert from '../LivreOuvert/LivreOuvert';
import { lireLivre } from '../../lib/api';
import { patienter } from '../../lib/copie';
import { decrire, titreLivre } from '../../lib/seo';
import { useSession } from '../../lib/SessionContext';
import styles from './CoucheLivre.module.css';

/**
 * Le livre de l'adresse, ouvert par-dessus la page. `books` : ceux que la page affiche déjà.
 * `reference` : la page est publique, à proposer aux moteurs de recherche.
 * `renderSuite(book)` : ce qui se place sous le livre ouvert.
 * `racine` : l'adresse de la page une fois le livre refermé.
 */
export default function CoucheLivre({
  books, racine, titre, onLivre, onSupprime, pages = undefined, onPage = undefined, reference = false,
  renderSuite = undefined,
}) {
  const { id } = useParams();
  const { user } = useSession();
  const location = useLocation();
  const navigate = useNavigate();
  const userId = user?.userId;

  // Celui de l'adresse, et ceux qui finissent de se refermer.
  const [montes, setMontes] = useState([]);
  const [echec, setEchec] = useState(null); // { id, statut }
  const [essai, setEssai] = useState(0);
  const connus = useRef(books);
  connus.current = books;

  const remplacer = useCallback((book) => setMontes((m) => m.map((b) => (b.id === book.id ? book : b))), []);

  useEffect(() => {
    setEchec(null);
    if (!id) return undefined;
    const monter = (book) => setMontes((m) => (
      m.some((b) => b.id === id) ? m.map((b) => (b.id === id ? book : b)) : [...m, book]
    ));
    const connu = connus.current.find((b) => b.id === id);
    if (connu && !connu.copie) { monter(connu); return undefined; }
    // La copie ne connaît ni ma note ni mes livres : connecté, on attend la réponse du serveur.
    let copie = false;
    const ouvrirCopie = (book) => { if (book && !userId) { copie = true; monter(book); } };
    ouvrirCopie(connu);
    const controle = new AbortController();
    patienter(
      lireLivre(id, controle.signal),
      ({ books: tous }) => { if (!copie) ouvrirCopie(tous.find((b) => b.id === id)); },
      controle.signal,
    )
      .then(monter)
      .catch((e) => { if (e.name !== 'AbortError' && !copie) setEchec({ id, statut: e.statut }); });
    return () => controle.abort();
  }, [id, userId, essai]);

  const ouvert = montes.find((b) => b.id === id);
  useEffect(() => {
    if (id && !ouvert && !echec) return; // le livre arrive : la page garde le titre qu'elle a
    const chemin = id ? `/livre/${id}` : '/';
    decrire(ouvert ? titreLivre(ouvert) : titre, reference && !(id && echec) ? chemin : undefined);
  }, [id, echec, ouvert, titre, reference]);

  // Un double appui ne doit pas reculer de deux pages.
  const quitte = useRef(null);
  const fermer = useCallback(() => {
    if (quitte.current === location.key) return;
    quitte.current = location.key;
    if (location.state?.depuisCatalogue) navigate(-1);
    else navigate({ pathname: racine, search: location.search }, { replace: true });
  }, [location, navigate, racine]);
  useEffect(() => { quitte.current = null; }, [location.key]);

  const retirer = useCallback((parti) => setMontes((m) => m.filter((b) => b.id !== parti)), []);
  const surLivre = useCallback((book) => { remplacer(book); onLivre(book); }, [remplacer, onLivre]);
  const surSuppression = (parti) => {
    fermer();
    retirer(parti);
    onSupprime(parti);
    document.querySelector('[data-repli]')?.focus({ preventScroll: true });
  };

  return (
    <>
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
          pageInitiale={pages?.get(book.id)}
          onFermer={fermer}
          onFerme={retirer}
          onSupprime={surSuppression}
          onLivre={surLivre}
          onPage={onPage}
          suite={renderSuite?.(book)}
        />
      ))}
    </>
  );
}

CoucheLivre.propTypes = {
  books: PropTypes.arrayOf(livrePropType).isRequired,
  racine: PropTypes.string.isRequired,
  titre: PropTypes.string.isRequired,
  onLivre: PropTypes.func.isRequired,
  onSupprime: PropTypes.func.isRequired,
  pages: PropTypes.instanceOf(Map),
  onPage: PropTypes.func,
  reference: PropTypes.bool,
  renderSuite: PropTypes.func,
};
