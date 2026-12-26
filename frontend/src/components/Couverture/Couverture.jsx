import { Link } from 'react-router-dom';
import { useSession } from '../../lib/SessionContext';
import BoutonDemo from '../BoutonDemo';
import { APP_ROUTES } from '../../utils/constants';
import large960a from '../../images/hero/large-960.avif';
import large1280a from '../../images/hero/large-1280.avif';
import large1672a from '../../images/hero/large-1672.avif';
import large960w from '../../images/hero/large-960.webp';
import large1280w from '../../images/hero/large-1280.webp';
import large1672w from '../../images/hero/large-1672.webp';
import mobile480a from '../../images/hero/mobile-480.avif';
import mobile720a from '../../images/hero/mobile-720.avif';
import mobile900a from '../../images/hero/mobile-900.avif';
import mobile480w from '../../images/hero/mobile-480.webp';
import mobile720w from '../../images/hero/mobile-720.webp';
import mobile900w from '../../images/hero/mobile-900.webp';
import styles from './Couverture.module.css';

const MOBILE = '(max-width: 699px)';

export default function Couverture() {
  const { user } = useSession();
  return (
    <header>
      <h1 className="sr-only">Mon Vieux Grimoire, carnet de lecture</h1>
      <picture>
        <source media={MOBILE} type="image/avif" sizes="100vw" srcSet={`${mobile480a} 480w, ${mobile720a} 720w, ${mobile900a} 900w`} />
        <source media={MOBILE} type="image/webp" sizes="100vw" srcSet={`${mobile480w} 480w, ${mobile720w} 720w, ${mobile900w} 900w`} />
        <source type="image/avif" sizes="100vw" srcSet={`${large960a} 960w, ${large1280a} 1280w, ${large1672a} 1672w`} />
        <img
          className={styles.image}
          src={large1280w}
          srcSet={`${large960w} 960w, ${large1280w} 1280w, ${large1672w} 1672w`}
          sizes="100vw"
          width="1672"
          height="941"
          alt="Pile de livres anciens reliés en parchemin, le titre du site gravé en doré sur le dos du premier."
          // eslint-disable-next-line react/no-unknown-property
          fetchpriority="high"
        />
      </picture>
      <div className={styles.invitation}>
        <p>Gardez une trace de ce que vous lisez.</p>
        <div className={styles.actions}>
          <Link className="button" to={APP_ROUTES.GRIMOIRE}>Ouvrir mon grimoire</Link>
          {!user && <BoutonDemo />}
        </div>
      </div>
    </header>
  );
}
