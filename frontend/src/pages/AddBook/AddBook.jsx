import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import BookForm from '../../components/Books/BookForm/BookForm';
import ChercherOuvrage from '../../components/ChercherOuvrage/ChercherOuvrage';
import Composition from '../../components/Composition/Composition';
import { lireBrouillon, oublierBrouillon } from '../../lib/brouillon';
import { decrire } from '../../lib/seo';
import styles from './AddBook.module.css';

const TITRE = 'Ajouter un livre';

export default function AddBook() {
  const { pathname } = useLocation();
  const [depart, setDepart] = useState(() => lireBrouillon(pathname));
  const [titre, setTitre] = useState(depart?.title ?? '');
  useEffect(() => { decrire(`${TITRE}, Mon Vieux Grimoire`); }, []);

  const passer = (suivant) => {
    setDepart(suivant);
    setTitre(suivant?.title ?? '');
    window.scrollTo(0, 0);
  };

  return (
    <main className={`content-container ${styles.page}`}>
      <h1 className="sr-only">{TITRE}</h1>
      <Composition texte={titre.trim() || TITRE} />
      {depart ? (
        <div className={styles.fiche}>
          <BookForm depart={depart} onTitre={setTitre} />
          <button className={`bouton-lien ${styles.retour}`} type="button" onClick={() => { oublierBrouillon(); passer(null); }}>Chercher un autre titre</button>
        </div>
      ) : (
        <div className={styles.recherche}>
          <ChercherOuvrage onChoix={passer} onManuel={(title) => passer({ title })} onSaisie={setTitre} />
        </div>
      )}
    </main>
  );
}
