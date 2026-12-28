import {
  useCallback, useEffect, useMemo, useState,
} from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Champ from '../../components/Champ';
import CoucheLivre from '../../components/CoucheLivre/CoucheLivre';
import Etoiles from '../../components/Etoiles/Etoiles';
import Grille, { GrilleEnAttente } from '../../components/Grille/Grille';
import MemeAuteur from '../../components/MemeAuteur/MemeAuteur';
import { lireGrimoire } from '../../lib/api';
import { useSession } from '../../lib/SessionContext';
import trierLectures, { TRIS, repere } from '../../lib/trierLectures';
import useAttenteLongue from '../../lib/useAttenteLongue';
import { APP_ROUTES } from '../../utils/constants';
import styles from './Grimoire.module.css';

const TITRE = 'Mon grimoire, Mon Vieux Grimoire';
const RACINE = '/grimoire/livre';
const PAGE_VIDE = { etat: null, date: null, texte: '' };

function legendeLus(book) {
  if (!book.myRating) return null;
  return (
    <span className={styles.note}>
      <Etoiles note={book.myRating} />
      <span className="sr-only">{`Ma note : ${book.myRating} sur 5`}</span>
    </span>
  );
}

export default function Grimoire() {
  const { user, expirer } = useSession();
  const [lectures, setLectures] = useState([]);
  const [statut, setStatut] = useState('charge'); // charge, pret, erreur
  const [essai, setEssai] = useState(0);
  const [params, setParams] = useSearchParams();
  const tri = TRIS.some(([cle]) => cle === params.get('tri')) ? params.get('tri') : '';
  const trierPar = ({ target: { value } }) => setParams(
    value ? { tri: value } : {},
    { replace: true, preventScrollReset: true },
  );
  const attenteLongue = useAttenteLongue(statut === 'charge');

  useEffect(() => {
    const controle = new AbortController();
    setStatut('charge');
    lireGrimoire(controle.signal)
      .then((l) => { setLectures(l); setStatut('pret'); })
      .catch((e) => {
        if (e.name === 'AbortError') return;
        if (e.statut === 401) expirer();
        else setStatut('erreur');
      });
    return () => controle.abort();
  }, [essai, expirer]);

  // Ce qui change dans le livre ouvert se voit aussitôt ici, sans tout relire.
  const surPage = useCallback((book, changements) => setLectures((avant) => {
    const lecture = avant.find((l) => l.book.id === book.id) ?? { ...PAGE_VIDE, book };
    if (!changements) return avant.filter((l) => l !== lecture);
    const { note, ...page } = changements;
    const suivante = { ...lecture, ...page };
    if (!suivante.etat) return avant;
    if (suivante.etat === lecture.etat) return avant.map((l) => (l === lecture ? suivante : l));
    return [suivante, ...avant.filter((l) => l !== lecture)];
  }), []);
  const surLivre = useCallback((book) => setLectures((avant) => (
    avant.map((l) => (l.book.id === book.id ? { ...l, book } : l))
  )), []);
  const surSuppression = useCallback((id) => surPage({ id }, null), [surPage]);

  const books = useMemo(() => lectures.map((l) => l.book), [lectures]);
  const pages = useMemo(() => new Map(lectures.map(({ book, ...page }) => [book.id, page])), [lectures]);
  const triees = useMemo(() => trierLectures(lectures, tri), [lectures, tri]);
  const par = (etat) => triees.filter((l) => l.etat === etat).map((l) => l.book);
  const [enCours, aLire, lus] = ['en-cours', 'a-lire', 'lu'].map(par);

  const legende = (book) => {
    const lecture = { ...pages.get(book.id), book };
    const texte = repere(lecture, tri);
    return (
      <>
        {texte && <span>{texte}</span>}
        {lecture.etat === 'lu' && legendeLus(book)}
      </>
    );
  };

  let contenu;
  if (statut === 'erreur') {
    contenu = (
      <div className={styles.message} role="alert">
        <p>Votre grimoire n’a pas pu être chargé.</p>
        <button className="button" type="button" onClick={() => setEssai((n) => n + 1)}>Réessayer</button>
      </div>
    );
  } else if (statut === 'charge') {
    contenu = (
      <>
        {attenteLongue && (
          <p className={styles.patience} role="status">Le serveur se réveille, cela peut prendre une minute.</p>
        )}
        <GrilleEnAttente />
      </>
    );
  } else if (!lectures.length) {
    contenu = (
      <div className={styles.message}>
        <p>Votre grimoire est vide.</p>
        <Link className="button" to="/#catalogue">Trouver un premier livre</Link>
      </div>
    );
  } else {
    contenu = (
      <>
        {enCours.length > 0 && (
          <section className={styles.enCours} aria-labelledby="en-cours">
            <h2 id="en-cours">
              <span className="rubrique">{enCours.length > 1 ? 'Lectures en cours' : 'Lecture en cours'}</span>
            </h2>
            <Grille books={enCours} prioritaires={4} racine={RACINE} legende={legende} />
          </section>
        )}
        {aLire.length > 0 && (
          <section aria-labelledby="a-lire">
            <h2 id="a-lire"><span className="rubrique">À lire</span></h2>
            <Grille books={aLire} prioritaires={4} racine={RACINE} legende={legende} />
          </section>
        )}
        {lus.length > 0 && (
          <section aria-labelledby="lus">
            <h2 id="lus"><span className="rubrique">Lus</span></h2>
            <Grille books={lus} racine={RACINE} legende={legende} />
          </section>
        )}
      </>
    );
  }

  return (
    <main className={styles.fond}>
      <div className={`content-container ${styles.page}`} tabIndex={-1} data-repli>
        <div className={styles.tete}>
          <h1><span className="rubrique">Mon grimoire</span></h1>
          {statut === 'pret' && lectures.length > 1 && (
            <div className={styles.tri}>
              <Champ libelle="Trier par" name="tri" value={tri} onChange={trierPar}>
                {TRIS.map(([cle, texte]) => <option key={cle} value={cle}>{texte}</option>)}
              </Champ>
            </div>
          )}
        </div>
        {user?.demo && (
          <p className={styles.demo}>Vous êtes dans le compte démo, partagé et remis en état chaque jour.</p>
        )}
        {contenu}
      </div>
      <CoucheLivre
        books={books}
        pages={pages}
        racine={APP_ROUTES.GRIMOIRE}
        titre={TITRE}
        onLivre={surLivre}
        onPage={surPage}
        onSupprime={surSuppression}
        renderSuite={(book) => <MemeAuteur book={book} pages={pages} racine={RACINE} onPage={surPage} />}
      />
    </main>
  );
}
