import PropTypes from 'prop-types';
import {
  Link, NavLink, matchPath, useLocation, useNavigate,
} from 'react-router-dom';
import { APP_ROUTES } from '../../utils/constants';
import styles from './Header.module.css';

export default function Header({ connecte, onDeconnexion }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // Sur l'accueil, le titre est déjà dans l'image.
  const accueil = pathname === APP_ROUTES.HOME || matchPath(APP_ROUTES.BOOK, pathname);

  return (
    <header className={styles.entete}>
      {!accueil && <Link to={APP_ROUTES.HOME} className={styles.marque}>Mon Vieux Grimoire</Link>}
      <nav aria-label="Navigation principale">
        <NavLink to={APP_ROUTES.GRIMOIRE}>Mon grimoire</NavLink>
        {connecte && <NavLink to={APP_ROUTES.ADD_BOOK}>Ajouter</NavLink>}
        {connecte
          ? <button type="button" onClick={() => { onDeconnexion(); navigate(APP_ROUTES.HOME); }}>Se déconnecter</button>
          : <NavLink to={APP_ROUTES.SIGN_IN}>Se connecter</NavLink>}
      </nav>
    </header>
  );
}

Header.propTypes = { connecte: PropTypes.bool.isRequired, onDeconnexion: PropTypes.func.isRequired };
