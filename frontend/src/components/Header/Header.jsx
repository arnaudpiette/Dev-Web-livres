import {
  Link, NavLink, matchPath, useLocation, useNavigate,
} from 'react-router-dom';
import { useSession } from '../../lib/SessionContext';
import { APP_ROUTES } from '../../utils/constants';
import logo from '../../images/logo/logo.svg';
import styles from './Header.module.css';

export default function Header() {
  const { user, deconnecter } = useSession();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // Sur l'accueil, le logo est déjà au milieu de la page.
  const accueil = pathname === APP_ROUTES.HOME || matchPath(APP_ROUTES.BOOK, pathname);

  return (
    <header className={styles.entete} data-page="imprimee">
      {!accueil && (
        <Link to={APP_ROUTES.HOME} className={styles.marque}>
          <img src={logo} width="590" height="169" alt="Mon Vieux Grimoire, accueil" />
        </Link>
      )}
      <nav aria-label="Navigation principale">
        <NavLink to={APP_ROUTES.GRIMOIRE}>Mon grimoire</NavLink>
        {user && <NavLink to={APP_ROUTES.ADD_BOOK}>Ajouter</NavLink>}
        {user
          ? <button type="button" onClick={() => { navigate(APP_ROUTES.HOME); deconnecter(); }}>Se déconnecter</button>
          : <NavLink to={APP_ROUTES.SIGN_IN}>Se connecter</NavLink>}
      </nav>
    </header>
  );
}
