import { Link } from 'react-router-dom';
import { CONTACT, EDITEUR, INFORMATIONS } from '../../lib/informations';
import { useSession } from '../../lib/SessionContext';
import { APP_ROUTES } from '../../utils/constants';
import logo from '../../images/logo/logo-clair.svg';
import styles from './Footer.module.css';

// Depuis l'accueil, la page ne change pas : on y va directement.
const versCatalogue = () => document.getElementById('catalogue')?.scrollIntoView();

export default function Footer() {
  const { user } = useSession();
  return (
    <footer className={styles.pied}>
      <div className={styles.colonnes}>
        <div className={styles.marque}>
          <img src={logo} width="586" height="166" alt="Mon Vieux Grimoire" loading="lazy" />
          <p>Le carnet de vos lectures. Vos textes restent à vous.</p>
        </div>
        <nav aria-label="Le site">
          <h2>Le site</h2>
          <ul>
            <li><Link to={`${APP_ROUTES.HOME}#catalogue`} onClick={versCatalogue}>Le catalogue</Link></li>
            <li><Link to={APP_ROUTES.GRIMOIRE}>Mon grimoire</Link></li>
            <li><Link to={user ? APP_ROUTES.ADD_BOOK : APP_ROUTES.SIGN_UP}>{user ? 'Ajouter un livre' : 'Créer un compte'}</Link></li>
          </ul>
        </nav>
        <nav aria-label="Informations">
          <h2>Informations</h2>
          <ul>
            {INFORMATIONS.map(({ chemin, titre }) => <li key={chemin}><Link to={chemin}>{titre}</Link></li>)}
            <li><a href={CONTACT} target="_blank" rel="noreferrer">Contact</a></li>
          </ul>
        </nav>
        <nav aria-label="Sources">
          <h2>Livres et couvertures</h2>
          <ul>
            <li><a href="https://openlibrary.org" target="_blank" rel="noreferrer">Open Library</a></li>
            <li><a href="https://catalogue.bnf.fr" target="_blank" rel="noreferrer">BnF</a></li>
          </ul>
        </nav>
      </div>
      <div className={styles.bas}>
        <p>{`© ${new Date().getFullYear()} ${EDITEUR}`}</p>
        <p>Sans publicité, sans cookie</p>
        <a href="https://github.com/arnaudpiette/Dev-Web-livres" target="_blank" rel="noreferrer">Code du site sur GitHub</a>
      </div>
    </footer>
  );
}
