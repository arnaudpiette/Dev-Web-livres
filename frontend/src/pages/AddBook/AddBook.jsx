import PropTypes from 'prop-types';
import { Navigate } from 'react-router-dom';
import BackArrow from '../../components/BackArrow/BackArrow';
import BookForm from '../../components/Books/BookForm/BookForm';
import { APP_ROUTES } from '../../utils/constants';

export default function AddBook({ connecte }) {
  if (!connecte) return <Navigate to={APP_ROUTES.SIGN_IN} replace />;
  return (
    <main className="content-container page-courte">
      <BackArrow />
      <h1>Ajouter un livre</h1>
      <BookForm />
    </main>
  );
}

AddBook.propTypes = { connecte: PropTypes.bool.isRequired };
