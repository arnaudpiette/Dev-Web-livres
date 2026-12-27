import { useEffect, useState } from 'react';
import { ATTENTE } from './scenario';

let jouee = false;
const attendre = (s) => new Promise((suite) => { setTimeout(suite, s * 1000); });
const calme = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** L'ouverture se joue une fois par chargement du site. Rend `true` tant que le contenu doit rester caché. */
export default function useOuverture(permise) {
  const [cache, setCache] = useState(() => permise && !jouee && !calme());

  useEffect(() => {
    if (!cache) return undefined;
    let actif = true;
    let arreter = null;
    const montrer = () => { jouee = true; if (actif) setCache(false); };
    Promise.all([
      import('./jouer'),
      attendre(ATTENTE),
      Promise.race([document.fonts.ready, attendre(1.2)]),
    ]).then(([{ default: jouer }]) => {
      if (!actif) return;
      if (window.scrollY > 0) { montrer(); return; }
      const site = [...document.querySelectorAll('[data-page]')];
      jouee = true;
      arreter = jouer({ imprimes: site.filter((e) => e.dataset.page === 'imprimee'), site });
      setCache(false);
    }).catch(montrer);
    return () => { actif = false; arreter?.(); };
    // Une seule fois : la suite est menée par le déroulé lui-même.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return cache;
}
