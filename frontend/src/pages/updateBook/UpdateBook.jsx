import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { Navigate, useParams } from 'react-router-dom';
import BackArrow from '../../components/BackArrow/BackArrow';
import BookForm from '../../components/Books/BookForm/BookForm';
import { lireLivre } from '../../lib/api';
import { APP_ROUTES } from '../../utils/constants';

export default function UpdateBook({ connecte }) {
  const { id } = useParams();
  const [book, setBook] = useState(null);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    const controle = new AbortController();
    lireLivre(id, controle.signal)
      .then(setBook)
      .catch((e) => { if (e.name !== 'AbortError') setErreur(e.message); });
    return () => controle.abort();
  }, [id]);

  if (!connecte) return <Navigate to={APP_ROUTES.SIGN_IN} replace />;

  let contenu = <p role="status">Chargement…</p>;
  if (erreur) contenu = <p role="alert">{erreur}</p>;
  else if (book && !book.isOwner) contenu = <p role="alert">Seule la personne qui a ajouté ce livre peut le modifier.</p>;
  else if (book) contenu = <BookForm book={book} />;

  return (
    <main className="content-container page-courte">
      <BackArrow />
      <h1>Modifier le livre</h1>
      {contenu}
    </main>
  );
}

UpdateBook.propTypes = { connecte: PropTypes.bool.isRequired };
