import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import CoucheLivre from '../../components/CoucheLivre/CoucheLivre';
import Couverture from '../../components/Couverture/Couverture';
import Filtres, { TRIS } from '../../components/Filtres/Filtres';
import Grille, { GrilleEnAttente } from '../../components/Grille/Grille';
import { lireGenres } from '../../lib/api';
import { useSession } from '../../lib/SessionContext';
import { ACCUEIL } from '../../lib/seo';
import useAttenteLongue from '../../lib/useAttenteLongue';
import useCatalogue from '../../lib/useCatalogue';
import { APP_ROUTES } from '../../utils/constants';
import styles from './Home.module.css';

export default function Home() {
  const { user } = useSession();
  const [params, setParams] = useSearchParams();

  const q = params.get('q') ?? '';
  const genre = params.get('genre') ?? '';
  const tri = TRIS.some(([cle]) => cle === params.get('tri')) ? params.get('tri') : TRIS[0][0];
  const {
    books, total, page, pages, genres: genresCopie, statut, suite, recharger, remplacer, chargerSuite,
  } = useCatalogue({ q, genre, tri }, user?.userId);
  const attenteLongue = useAttenteLongue(statut === 'charge');

  const [genres, setGenres] = useState([]);
  useEffect(() => {
    if (statut !== 'pret') return undefined;
    const controle = new AbortController();
    // En cas d’échec, le filtre reste sur « Tous genres ».
    lireGenres(controle.signal).then((g) => setGenres(g.presents)).catch(() => {});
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

  const affiche = statut === 'pret' || statut === 'copie';
  const filtre = !!(q || genre);
  let contenu;
  if (statut === 'erreur') {
    contenu = (
      <>
        <div className={styles.message} role="alert">
          <p>{books.length ? 'Le serveur ne répond pas. Voici le catalogue tel qu’il était à la dernière mise à jour du site.' : 'Le catalogue n’a pas pu être chargé.'}</p>
          <button className="button" type="button" onClick={recharger}>Réessayer</button>
        </div>
        {books.length > 0 && <Grille books={books} />}
      </>
    );
  } else if (books.length) {
    contenu = <Grille books={books} occupee={statut === 'charge'} />;
  } else if (statut === 'charge') {
    contenu = <GrilleEnAttente />;
  } else {
    contenu = (
      <div className={styles.message}>
        <p>{filtre ? 'Aucun livre ne correspond à cette recherche.' : 'Le catalogue est encore vide.'}</p>
        <div className={styles.liens}>
          {filtre && (
            <button className="button" type="button" onClick={() => changer({ q: '', genre: '' })}>Voir tous les livres</button>
          )}
          <Link to={APP_ROUTES.ADD_BOOK}>Ajouter un livre</Link>
        </div>
      </div>
    );
  }

  return (
    <main>
      <Couverture />
      <section id="catalogue" className={styles.catalogue} tabIndex={-1} data-repli aria-labelledby="titre-catalogue">
        <h2 id="titre-catalogue"><span className="rubrique">Le catalogue</span></h2>
        <Filtres q={q} genre={genre} tri={tri} genres={genres.length ? genres : genresCopie} onChange={changer} />
        <p className="sr-only" role="status">
          {affiche && (total > 1 ? `${total} livres` : `${total} livre`)}
        </p>
        {attenteLongue && <p className={styles.patience} role="status">Le serveur se réveille, cela peut prendre une minute.</p>}
        {contenu}
        {affiche && page < pages && (
          <div className={styles.suite}>
            {suite === 'erreur' && <p role="alert">La suite n’a pas pu être chargée.</p>}
            <button className="button button-discret" type="button" disabled={suite === 'charge'} onClick={chargerSuite}>
              {suite === 'charge' ? 'Chargement…' : 'Afficher plus de livres'}
            </button>
          </div>
        )}
      </section>

      <CoucheLivre
        books={books}
        racine={APP_ROUTES.HOME}
        titre={ACCUEIL.titre}
        reference
        onLivre={remplacer}
        onSupprime={recharger}
      />
    </main>
  );
}
