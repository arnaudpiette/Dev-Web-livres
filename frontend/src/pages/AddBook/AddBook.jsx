import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import BookForm from '../../components/Books/BookForm/BookForm';
import ChercherOuvrage from '../../components/ChercherOuvrage/ChercherOuvrage';
import { lireBrouillon, oublierBrouillon } from '../../lib/brouillon';
import styles from './AddBook.module.css';

export default function AddBook() {
  const { pathname } = useLocation();
  const [depart, setDepart] = useState(() => lireBrouillon(pathname));
  useEffect(() => { document.title = 'Ajouter un livre, Mon Vieux Grimoire'; }, []);

  return (
    <main className="content-container">
      <h1 className={styles.titre}>Ajouter un livre</h1>
      {depart ? (
        <>
          <BookForm depart={depart} />
          <button className={`bouton-lien ${styles.retour}`} type="button" onClick={() => { oublierBrouillon(); setDepart(null); }}>Chercher un autre titre</button>
        </>
      ) : (
        <div className={styles.recherche}>
          <ChercherOuvrage onChoix={setDepart} onManuel={(title) => setDepart({ title })} />
        </div>
      )}
    </main>
  );
}
