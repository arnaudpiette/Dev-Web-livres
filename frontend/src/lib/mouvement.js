// Le mouvement d'ouverture du livre, validé sur prototype.
// Seuls transform et opacity sont animés, avec l'API Web Animations.

export const DUREE_OUVERTURE = 860; // la couverture est à plat à 800 ms, les étoiles finissent juste après
export const DUREE_FERMETURE = 450;
const DUREE_FONDU = 180;

const VOL = 'cubic-bezier(.45, 0, .12, 1)';
const PIVOT = 'cubic-bezier(.46, .03, .22, 1)';
const DOUX = 'cubic-bezier(.2, .6, .3, 1)';

// Une propriété qui va de `de` à `a` entre deux instants (0 à 1) de la durée totale.
function segment(el, propriete, de, a, debut, fin, easing = DOUX) {
  const images = [];
  if (debut > 0) images.push({ offset: 0, [propriete]: de });
  images.push({ offset: debut, [propriete]: de, easing }, { offset: fin, [propriete]: a });
  if (fin < 1) images.push({ offset: 1, [propriete]: a });
  return { el, images };
}

// Transformation qui superpose exactement le volume au livre de la grille.
function versGrille({
  depart, x, y, largeur, glissement, defilement,
}) {
  const echelle = depart.width / largeur;
  const dx = depart.left - x - echelle * glissement;
  const dy = depart.top - (y - defilement);
  return `translate3d(${dx}px, ${dy}px, 0) scale(${echelle})`;
}

const POSE = 'translate3d(0px, 0px, 0) scale(1)';

function pistesOuverture(r, geo) {
  const grille = versGrille(geo);
  const pistes = [
    segment(r.voile, 'opacity', 0, 0.86, 0, 0.5),
    segment(r.volume, 'transform', grille, POSE, 0, 0.58, VOL),
    segment(r.glisse, 'transform', `translate3d(${geo.glissement}px, 0, 0)`, 'translate3d(0px, 0, 0)', 0.32, 0.93, PIVOT),
    segment(r.couverture, 'transform', 'rotateY(0deg)', 'rotateY(-180deg)', 0.32, 0.93, PIVOT),
    segment(r.penombre, 'opacity', 0.5, 0, 0.32, 0.8),
    segment(r.ombreRepos, 'opacity', 1, 0, 0.05, 0.5),
    segment(r.ombreOuverte, 'opacity', 0, 1, 0.05, 0.5),
    segment(r.ombreGauche, 'opacity', 0, 1, 0.66, 0.95),
    segment(r.ombreGauche, 'transform', 'scaleX(.2)', 'scaleX(1)', 0.6, 0.93),
    segment(r.fermer, 'opacity', 0, 1, 0.5, 0.8),
  ];
  // Livre absent de la grille (lien direct) : il apparaît sur place au lieu d'en venir.
  if (geo.sansOrigine) pistes.push(segment(r.volume, 'opacity', 0, 1, 0, 0.25));
  r.entrees.forEach((el, i) => {
    const debut = Math.min(0.56 + i * 0.032, 0.74);
    pistes.push(
      segment(el, 'opacity', 0, 1, debut, debut + 0.2),
      segment(el, 'transform', 'translate3d(0, 10px, 0)', 'translate3d(0, 0px, 0)', debut, debut + 0.24),
    );
  });
  r.etoiles.forEach((el, i) => {
    const debut = 0.72 + i * 0.026;
    pistes.push(
      segment(el, 'opacity', 0, 1, debut, debut + 0.12),
      segment(el, 'transform', 'scale(.6)', 'scale(1)', debut, debut + 0.17),
    );
  });
  if (r.suite) pistes.push(segment(r.suite, 'opacity', 0, 1, 0.66, 0.95));
  if (r.panneau) {
    pistes.push(
      segment(r.panneau, 'opacity', 0, 1, 0.6, 0.86),
      segment(r.panneau, 'transform', 'translate3d(0, -40px, 0)', 'translate3d(0, 0px, 0)', 0.6, 1),
    );
  }
  return pistes;
}

function pistesFermeture(r, geo) {
  const grille = versGrille(geo);
  const pistes = [
    segment(r.voile, 'opacity', 0.86, 0, 0.3, 1),
    segment(r.volume, 'transform', POSE, grille, 0.2, 1, VOL),
    segment(r.glisse, 'transform', 'translate3d(0px, 0, 0)', `translate3d(${geo.glissement}px, 0, 0)`, 0, 0.7, PIVOT),
    segment(r.couverture, 'transform', 'rotateY(-180deg)', 'rotateY(0deg)', 0, 0.7, PIVOT),
    segment(r.penombre, 'opacity', 0, 0.5, 0.1, 0.6),
    segment(r.ombreRepos, 'opacity', 0, 1, 0.5, 1),
    segment(r.ombreOuverte, 'opacity', 1, 0, 0.5, 1),
    segment(r.ombreGauche, 'opacity', 1, 0, 0, 0.3),
    segment(r.fermer, 'opacity', 1, 0, 0, 0.25),
  ];
  if (geo.sansOrigine) pistes.push(segment(r.volume, 'opacity', 1, 0, 0.6, 1));
  [...r.entrees, ...r.etoiles].forEach((el) => pistes.push(segment(el, 'opacity', 1, 0, 0, 0.28)));
  if (r.suite) pistes.push(segment(r.suite, 'opacity', 1, 0, 0, 0.32));
  if (r.panneau) {
    pistes.push(
      segment(r.panneau, 'opacity', 1, 0, 0, 0.32),
      segment(r.panneau, 'transform', 'translate3d(0, 0px, 0)', 'translate3d(0, -40px, 0)', 0, 0.4),
    );
  }
  return pistes;
}

/**
 * Pilote un livre. `mesurer()` rend la géométrie du moment.
 * ouvrir() et fermer() peuvent être appelés à tout instant : si un mouvement est
 * en cours, il repart en sens inverse depuis sa position exacte.
 */
export function creerMouvement({
  refs, mesurer, calme, surFerme,
}) {
  let jeu = null; // { sens, cible, animations }

  function terminer(jeuFini) {
    if (jeu !== jeuFini) return;
    jeu = null;
    if (jeuFini.cible === 'ouvert') {
      jeuFini.animations.forEach((a) => a.cancel()); // le CSS au repos est l'état ouvert
    } else {
      surFerme();
      jeuFini.animations.forEach((a) => a.cancel());
    }
  }

  function jouer(cible) {
    const ouverture = cible === 'ouvert';
    let pistes;
    let duree;
    if (calme()) {
      pistes = [segment(refs.scene, 'opacity', ouverture ? 0 : 1, ouverture ? 1 : 0, 0, 1, 'ease')];
      duree = DUREE_FONDU;
    } else {
      pistes = ouverture ? pistesOuverture(refs, mesurer()) : pistesFermeture(refs, mesurer());
      duree = ouverture ? DUREE_OUVERTURE : DUREE_FERMETURE;
    }
    const animations = pistes.map(({ el, images }) => el.animate(images, { duration: duree, fill: 'both' }));
    jeu = { sens: cible, cible, animations };
    const courant = jeu;
    animations[0].onfinish = () => terminer(courant);
  }

  function aller(cible) {
    if (!jeu) { jouer(cible); return; }
    if (jeu.cible === cible) return;
    jeu.cible = cible;
    // En sens inverse, on garde la vitesse propre à la direction demandée.
    const rapport = DUREE_OUVERTURE / DUREE_FERMETURE;
    let vitesse = 1;
    if (cible !== jeu.sens && !calme()) vitesse = cible === 'ferme' ? rapport : 1 / rapport;
    const signe = cible === jeu.sens ? 1 : -1;
    jeu.animations.forEach((a) => a.updatePlaybackRate(signe * vitesse));
  }

  return {
    ouvrir: () => aller('ouvert'),
    fermer: () => aller('ferme'),
    annuler() {
      jeu?.animations.forEach((a) => a.cancel());
      jeu = null;
    },
    get enCours() { return jeu !== null; },
  };
}
