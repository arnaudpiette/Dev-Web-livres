import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useSession } from '../../lib/SessionContext';
import { APP_ROUTES } from '../../utils/constants';
import logo from '../../images/logo/logo.svg';
import styles from './Header.module.css';

export default function Header() {
  const { user, deconnecter } = useSession();
  const navigate = useNavigate();

  return (
    <header className={styles.entete}>
      <Link to={APP_ROUTES.HOME} className={styles.marque}>
        <img src={logo} width="586" height="166" alt="Mon Vieux Grimoire, accueil" />
      </Link>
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
