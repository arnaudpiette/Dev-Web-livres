import { useEffect, useState } from 'react';
import { ATTENTE } from './scenario';

let jouee = false;
const attendre = (s) => new Promise((suite) => { setTimeout(suite, s * 1000); });
/** Attend `s` secondes ; rend le temps habituel entre deux images : 16 ms, ou 33 en économie d'énergie. */
const ecouterEcran = (s) => new Promise((suite) => {
  const ecarts = [];
  let debut = 0;
  let avant = 0;
  const image = (maintenant) => {
    if (avant) ecarts.push(maintenant - avant);
    debut = debut || maintenant;
    avant = maintenant;
    if (maintenant - debut < s * 1000) { requestAnimationFrame(image); return; }
    suite(ecarts.sort((a, b) => a - b)[Math.floor(ecarts.length / 2)] || 16);
  };
  requestAnimationFrame(image);
});
const calme = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** L'ouverture se joue une fois par chargement du site. Rend `true` tant que le contenu doit rester caché. */
export default function useOuverture(permise) {
  const [cache, setCache] = useState(() => permise && !jouee && !calme());

  useEffect(() => {
    if (!cache) return undefined;
    let actif = true;
    let arreter = null;
    const montrer = () => { if (actif) { jouee = true; setCache(false); } };
    const pages = () => [...document.querySelectorAll('[data-page]')];
    const preparation = Promise.all([
      import('./jouer'),
      Promise.race([document.fonts.ready, attendre(1.2)]),
    ]).then(([{ default: preparer }]) => (
      actif ? preparer(pages().filter((e) => e.dataset.page === 'imprimee')) : null
    ));
    Promise.all([preparation, ecouterEcran(ATTENTE)]).then(([ouverture, rythme]) => {
      if (!actif || !ouverture || window.scrollY > 0 || !ouverture.valable()) {
        ouverture?.detruire();
        montrer();
        return;
      }
      jouee = true;
      arreter = ouverture.jouer({ site: pages(), rythme });
      setCache(false);
    }).catch(montrer);
    return () => { actif = false; arreter?.(); };
    // Une seule fois : la suite est menée par le déroulé lui-même.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return cache;
}
