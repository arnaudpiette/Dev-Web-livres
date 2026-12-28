import {
  useCallback, useEffect, useLayoutEffect, useRef, useState,
} from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';
import { Face, livrePropType } from '../Livre/Livre';
import livreStyles from '../Livre/Livre.module.css';
import { couleurPlat } from '../Livre/couleurs';
import Etoiles from '../Etoiles/Etoiles';
import { moyenneLongue } from '../../lib/textes';
import fiche from '../../lib/fiche';
import { creerMouvement } from '../../lib/mouvement';
import { useSession } from '../../lib/SessionContext';
import useMaPage from '../../lib/useMaPage';
import BoutonPartager from './BoutonPartager';
import MaPage from './MaPage';
import MenuProprietaire from './MenuProprietaire';
import { geometrie, pieger } from './outils';
import styles from './LivreOuvert.module.css';

const COLONNE = '(max-width: 699px), (max-height: 519px)';
const calme = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Plusieurs livres peuvent coexister un instant : l'un se referme pendant que l'autre s'ouvre.
const presents = new Set();
const ouverts = new Set();
function majPage() {
  document.documentElement.classList.toggle('verrou', presents.size > 0);
  document.getElementById('root').inert = ouverts.size > 0;
}

export default function LivreOuvert({
  book, ouvert, onFermer, onFerme, onSupprime, pageInitiale = undefined, onPage = undefined, onLivre = undefined,
  suite = undefined,
}) {
  const { user } = useSession();
  const scene = useRef(null);
  const mouvement = useRef(null);
  const geo = useRef(null);
  const onFermeRef = useRef(onFerme);
  onFermeRef.current = onFerme;
  const [enColonne, setEnColonne] = useState(() => window.matchMedia(COLONNE).matches);
  const gestion = useMaPage(book, { initiale: pageInitiale, onPage, onLivre });

  const aSuite = !!suite;
  const placer = useCallback(() => {
    const el = scene.current;
    const colonne = window.matchMedia(COLONNE).matches;
    geo.current = geometrie(el.clientWidth, window.innerHeight, colonne, aSuite);
    el.style.setProperty('--l', `${geo.current.largeur}px`);
    el.style.setProperty('--x', `${geo.current.x}px`);
    el.style.setProperty('--y', `${geo.current.y}px`);
    setEnColonne(colonne);
  }, [aSuite]);

  // Création du mouvement, puis nettoyage complet au retrait.
  useLayoutEffect(() => {
    const el = scene.current;
    const un = (nom) => el.querySelector(`[data-r="${nom}"]`);
    presents.add(el);
    placer();
    const refs = {
      scene: el,
      ...Object.fromEntries(['voile', 'volume', 'glisse', 'couverture', 'penombre', 'fermer', 'ombreRepos', 'ombreOuverte', 'ombreGauche']
        .map((nom) => [nom, un(nom)])),
      get panneau() { return un('panneau'); },
      get suite() { return un('suite'); },
      get etoiles() { return [...el.querySelectorAll('[data-r="infos"] [data-etoiles] svg')]; },
      get entrees() {
        const racine = un('panneau') ? un('infos') : un('volume');
        return [...racine.querySelectorAll('[data-entree]')];
      },
    };
    mouvement.current = creerMouvement({
      refs,
      calme,
      mesurer() {
        const origine = fiche(book.id);
        const livre = origine?.querySelector(origine.hasAttribute('data-absent') ? '[data-livre]' : '[data-leve]');
        const depart = livre?.getBoundingClientRect() ?? {
          width: geo.current.largeur * 0.88,
          left: (el.clientWidth - geo.current.largeur * 0.88) / 2,
          top: geo.current.y + geo.current.largeur * 0.09,
        };
        return {
          ...geo.current, depart, sansOrigine: !livre, defilement: el.scrollTop,
        };
      },
      surFerme() {
        fiche(book.id)?.removeAttribute('data-absent');
        el.style.visibility = 'hidden';
        onFermeRef.current(book.id);
      },
    });

    // Sur mobile, la barre d'adresse change la hauteur au défilement : on ne suit que la largeur.
    let largeur = window.innerWidth;
    const suivre = () => {
      if (window.matchMedia(COLONNE).matches && window.innerWidth === largeur) return;
      largeur = window.innerWidth;
      placer();
    };
    window.addEventListener('resize', suivre);
    return () => {
      window.removeEventListener('resize', suivre);
      mouvement.current.annuler();
      fiche(book.id)?.removeAttribute('data-absent');
      presents.delete(el);
      ouverts.delete(el);
      majPage();
    };
  }, [book.id, placer]);

  useLayoutEffect(() => {
    const el = scene.current;
    if (ouvert) {
      ouverts.add(el);
      el.style.visibility = '';
      mouvement.current.ouvrir(); // mesure le livre là où il est, survol compris
      if (!calme()) fiche(book.id)?.setAttribute('data-absent', '');
      majPage();
      el.focus({ preventScroll: true });
    } else {
      ouverts.delete(el);
      if (mouvement.current.enCours) el.scrollTop = 0;
      // Livre ouvert par un lien direct : on retrouve sa place dans la grille pour l'y reposer.
      const place = fiche(book.id);
      if (place) {
        const {
          top, bottom, left, right,
        } = place.getBoundingClientRect();
        const horsEcran = bottom < 0 || top > window.innerHeight || right < 0 || left > window.innerWidth;
        if (horsEcran) place.scrollIntoView({ block: 'center' });
        if (!calme()) place.setAttribute('data-absent', '');
      }
      mouvement.current.fermer();
      majPage();
      if (!ouverts.size) (fiche(book.id) ?? document.querySelector('[data-repli]'))?.focus({ preventScroll: true });
    }
  }, [ouvert, book.id]);

  useEffect(() => {
    if (!ouvert) return undefined;
    const surTouche = (e) => { if (e.key === 'Escape' && !e.defaultPrevented) onFermer(); };
    document.addEventListener('keydown', surTouche);
    return () => document.removeEventListener('keydown', surTouche);
  }, [ouvert, onFermer]);

  const maPage = <MaPage maPage={gestion} />;
  const classes = [styles.scene, enColonne && styles.colonne, !ouvert && styles.ferme].filter(Boolean).join(' ');

  return createPortal(
    // Le clic hors du livre double le bouton Fermer et la touche Échap.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <div
      ref={scene}
      className={classes}
      style={{ '--plat': couleurPlat(book) }}
      role="dialog"
      aria-modal="true"
      aria-label={`${book.title}, livre ouvert`}
      tabIndex={-1}
      onKeyDown={(e) => pieger(e, scene.current)}
      onClick={(e) => { if (!e.target.closest('[data-r="volume"], [data-r="panneau"] > *, [data-r="suite"]')) onFermer(); }}
    >
      <div className={styles.voile} data-r="voile" />
      <button className={styles.fermer} data-r="fermer" type="button">
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" /></svg>
        Fermer
      </button>
      <div className={styles.plateau}>
        <div className={styles.volume} data-r="volume">
          <div className={styles.glisse} data-r="glisse">
            <div className={`${livreStyles.ombre} ${livreStyles.ombreRepos} ${styles.cachee}`} data-r="ombreRepos" />
            <div className={`${livreStyles.ombre} ${styles.ombreOuverte}`} data-r="ombreOuverte" />
            <div className={styles.ombreGauche} data-r="ombreGauche" />
            <div className={styles.dos} />
            <div className={styles.feuille}>
              <div className={styles.penombre} data-r="penombre" />
              {!enColonne && maPage}
            </div>
            <div className={styles.couverture} data-r="couverture">
              <div className={styles.plat} aria-hidden="true"><Face book={book} prioritaire /></div>
              <div className={styles.garde}>
                <div className={styles.gardePapier}>
                  <div className={styles.infos} data-r="infos">
                    <h2 data-entree>{book.title}</h2>
                    <p className={styles.auteur} data-entree>{book.author}</p>
                    <p className={styles.detail} data-entree>{`${book.year}, ${book.genre.toLocaleLowerCase('fr')}`}</p>
                    <div className={styles.pied}>
                      <div>
                        <Etoiles note={book.averageRating} />
                        <p data-entree>{moyenneLongue(book)}</p>
                      </div>
                      {/* Un livre ajouté par le compte démo n'est visible que par lui : pas de lien à partager. */}
                      <div className={styles.actions}>
                        {!(user?.demo && book.isOwner) && <BoutonPartager book={book} />}
                        {book.isOwner && <MenuProprietaire book={book} onSupprime={() => onSupprime(book.id)} />}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        {enColonne && <div className={styles.panneau} data-r="panneau">{maPage}</div>}
        {suite && <div className={styles.suite} data-r="suite">{suite}</div>}
      </div>
    </div>,
    document.body,
  );
}

LivreOuvert.propTypes = {
  book: livrePropType.isRequired,
  ouvert: PropTypes.bool.isRequired,
  onFermer: PropTypes.func.isRequired,
  onFerme: PropTypes.func.isRequired,
  onSupprime: PropTypes.func.isRequired,
  pageInitiale: PropTypes.shape({ etat: PropTypes.string }),
  onPage: PropTypes.func,
  onLivre: PropTypes.func,
  suite: PropTypes.node,
};
