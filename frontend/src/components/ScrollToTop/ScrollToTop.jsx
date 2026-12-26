import { useEffect } from 'react';
import { matchPath, useLocation, useNavigationType } from 'react-router-dom';
import { APP_ROUTES } from '../../utils/constants';

/** Remonte en haut à chaque nouvelle page. Ouvrir un livre n'en est pas une. */
export default function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const type = useNavigationType();
  let page = pathname;
  if (matchPath(APP_ROUTES.BOOK, pathname)) page = APP_ROUTES.HOME;
  if (matchPath(APP_ROUTES.GRIMOIRE_BOOK, pathname)) page = APP_ROUTES.GRIMOIRE;

  useEffect(() => {
    if (type === 'POP') return;
    const cible = hash && document.getElementById(hash.slice(1));
    if (cible) cible.scrollIntoView();
    else window.scrollTo(0, 0);
    // Seul le changement de page compte, pas la façon d'y arriver.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  return null;
}
