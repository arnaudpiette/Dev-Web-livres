import { Link, useLocation } from 'react-router-dom';
import { useSession } from '../../lib/SessionContext';
import BoutonDemo from '../BoutonDemo';
import Signature from '../Signature/Signature';
import useOuverture from '../Feuillets/useOuverture';
import { APP_ROUTES } from '../../utils/constants';
import logo from '../../images/logo/logo.svg';
import styles from './Couverture.module.css';

export default function Couverture() {
  const { user } = useSession();
  const { pathname } = useLocation();
  const cache = useOuverture(pathname === APP_ROUTES.HOME);
  return (
    <header className={`${styles.couverture} ${cache ? styles.cachee : ''}`} data-page="site" data-attente={cache || undefined}>
      <h1 data-grand-logo><img className={styles.logo} src={logo} width="586" height="166" alt="Mon Vieux Grimoire" /></h1>
      <Signature active={!cache} />
      <div className={styles.actions}>
        <Link className="button" to={APP_ROUTES.GRIMOIRE}>Ouvrir mon grimoire</Link>
        {!user && <BoutonDemo />}
      </div>
    </header>
  );
}
