import creerFeuillets from './feuillets';
import { DUREE, LUEUR } from './scenario';

/** Recopie le texte du site, au même endroit, pour l'imprimer sur la première feuille. */
function imprimer(largeur, hauteur, morceaux) {
  const finesse = Math.min(window.devicePixelRatio || 1, 2);
  const encre = document.createElement('canvas');
  encre.width = Math.round(largeur * finesse);
  encre.height = Math.round(hauteur * finesse);
  const ctx = encre.getContext('2d');
  ctx.scale(finesse, finesse);
  morceaux.forEach((morceau) => {
    const textes = document.createTreeWalker(morceau, NodeFilter.SHOW_TEXT);
    while (textes.nextNode()) {
      const style = getComputedStyle(textes.currentNode.parentElement);
      const zone = document.createRange();
      zone.selectNodeContents(textes.currentNode);
      const { left, top } = zone.getBoundingClientRect();
      ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      ctx.fillStyle = style.color;
      const mesure = ctx.measureText(textes.currentNode.data);
      ctx.fillText(textes.currentNode.data, left, top + mesure.fontBoundingBoxAscent);
    }
  });
  return encre;
}

/**
 * La page blanche du site se soulève, d'autres suivent, et la dernière est le site lui-même.
 * `imprimes` : visibles sur la première feuille. `site` : ce qui apparaît sur la dernière page.
 * `rythme` : temps habituel entre deux images sur cet écran, en millisecondes.
 * Rend une fonction qui arrête tout.
 */
export default function jouer({ imprimes, site, rythme }) {
  const racine = document.documentElement;
  const largeur = racine.clientWidth;
  const hauteur = window.innerHeight;
  const feuillets = creerFeuillets({ largeur, hauteur, encre: imprimer(largeur, hauteur, imprimes) });
  if (!feuillets) return () => {};

  const { canvas } = feuillets;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.dataset.feuillets = '';
  canvas.style.width = `${largeur}px`;
  canvas.style.height = `${hauteur}px`;
  const places = site.map((element) => {
    const { left, top } = element.getBoundingClientRect();
    return { style: element.style, left, top };
  });

  let image = 0;
  let avant = 0;
  let t = 0;
  let vitesse = 1;
  let lentes = 0;
  let finesse = Math.min(window.devicePixelRatio || 1, 1.5); // assez net pour des pages en mouvement
  feuillets.regler(finesse);
  const ecoute = new AbortController();
  const presser = () => { vitesse = 6; }; // un geste, et l'on arrive tout de suite au site

  const arreter = () => {
    cancelAnimationFrame(image);
    ecoute.abort();
    racine.classList.remove('feuilletage', 'penombre');
    places.forEach(({ style }) => Object.assign(style, { transform: '', transformOrigin: '' }));
    feuillets.detruire();
  };

  const dessiner = () => {
    feuillets.rendre(t);
    places.forEach(({ style, left, top }) => Object.assign(style, {
      transform: feuillets.transformer(t, left, top), transformOrigin: '0 0',
    }));
  };
  const avancer = (maintenant) => {
    const ecart = avant ? maintenant - avant : 0;
    avant = maintenant;
    t += (Math.min(ecart, 100) / 1000) * vitesse;
    if (t >= DUREE) { arreter(); return; }
    if (t >= LUEUR) racine.classList.remove('penombre');
    // Appareil trop lent : des feuilles un peu moins fines plutôt qu'un mouvement haché.
    // Les premières images, ralenties par la préparation, ne comptent pas ; le texte doit rester lisible.
    lentes += t > 0.25 && ecart > 1.6 * rythme && ecart < 400 ? 1 : 0;
    if (lentes >= 5 && finesse > 1) {
      lentes = 0;
      finesse = Math.max(1, finesse * 0.75);
      feuillets.regler(finesse);
    }
    dessiner();
    image = requestAnimationFrame(avancer);
  };

  racine.classList.add('feuilletage', 'penombre');
  ['pointerdown', 'wheel', 'touchmove', 'keydown'].forEach((geste) => {
    window.addEventListener(geste, presser, { passive: true, signal: ecoute.signal });
  });
  window.addEventListener('resize', arreter, { signal: ecoute.signal });
  dessiner();
  document.body.append(canvas);
  image = requestAnimationFrame(avancer);
  return arreter;
}
