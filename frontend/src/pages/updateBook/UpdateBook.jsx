import { useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import BookForm from '../../components/Books/BookForm/BookForm';
import { lireLivre } from '../../lib/api';
import { lireBrouillon } from '../../lib/brouillon';
import { decrire } from '../../lib/seo';
import styles from '../AddBook/AddBook.module.css';

export default function UpdateBook() {
  const { id } = useParams();
  const { pathname } = useLocation();
  const [book, setBook] = useState(null);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    decrire('Modifier le livre, Mon Vieux Grimoire');
    const controle = new AbortController();
    lireLivre(id, controle.signal)
      .then((lu) => setBook({ ...lu, ...lireBrouillon(pathname) }))
      .catch((e) => { if (e.name !== 'AbortError') setErreur(e.message); });
    return () => controle.abort();
  }, [id, pathname]);

  let contenu = <p role="status">Chargement…</p>;
  if (erreur) contenu = <p role="alert">{erreur}</p>;
  else if (book && !book.isOwner) contenu = <p role="alert">Seule la personne qui a ajouté ce livre peut le modifier.</p>;
  else if (book) contenu = <BookForm book={book} />;

  return (
    <main className="content-container">
      <h1 className={styles.titre}><span className="rubrique">Modifier le livre</span></h1>
      {contenu}
    </main>
  );
}
