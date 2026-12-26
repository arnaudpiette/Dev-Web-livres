import { useEffect } from 'react';
import { matchPath, useLocation, useNavigationType } from 'react-router-dom';
import { APP_ROUTES } from '../../utils/constants';

/** Remonte en haut à chaque nouvelle page. Ouvrir un livre n'en est pas une. */
export default function ScrollToTop() {
  const { pathname } = useLocation();
  const type = useNavigationType();
  const page = matchPath(APP_ROUTES.BOOK, pathname) ? APP_ROUTES.HOME : pathname;

  useEffect(() => {
    if (type !== 'POP') window.scrollTo(0, 0);
    // Seul le changement de page compte, pas la façon d'y arriver.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  return null;
}
