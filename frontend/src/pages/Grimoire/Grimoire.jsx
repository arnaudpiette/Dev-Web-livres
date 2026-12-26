import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '../../utils/constants';

/** Page provisoire : le grimoire arrive à l'étape 6. */
export default function Grimoire({ connecte }) {
  return (
    <main className="content-container page-courte">
      <h1>Mon grimoire</h1>
      <p>Vos lectures s’afficheront ici. Cette page est en construction.</p>
      {connecte
        ? <Link className="button" to={APP_ROUTES.HOME}>Parcourir le catalogue</Link>
        : <Link className="button" to={APP_ROUTES.SIGN_IN}>Se connecter</Link>}
    </main>
  );
}

Grimoire.propTypes = { connecte: PropTypes.bool.isRequired };
