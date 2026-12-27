const LARGEUR = 2048; // assez pour rester net en gros plan
const POLICE = '"Libre Baskerville", Georgia, serif';

/** Coupe un paragraphe en lignes ; `place(i)` donne le retrait et la largeur de la ligne i. */
export function couper(texte, place, mesurer) {
  const lignes = [];
  let mots = [];
  // Une espace insécable avant la ponctuation haute, comme dans un livre.
  texte.replace(/ ([;:!?»])/g, '\u00a0$1').replace(/([«—]) /g, '$1\u00a0').split(' ').forEach((mot) => {
    if (mots.length && mesurer([...mots, mot].join(' ')) > place(lignes.length).largeur) {
      lignes.push(mots);
      mots = [];
    }
    mots.push(mot);
  });
  return [...lignes, mots];
}

/**
 * Met en page un texte comme dans un livre : blanc sur noir, la clarté est la quantité d'encre.
 * `feuille` : [gauche, haut, largeur, hauteur] de la feuille à l'écran.
 */
export default function composer({
  auteur, livre, titre, page, texte,
}, [, , L, H]) {
  const toile = document.createElement('canvas');
  toile.width = LARGEUR;
  toile.height = Math.round((LARGEUR * H) / L);
  const ctx = toile.getContext('2d', { alpha: false });
  ctx.scale(LARGEUR / L, LARGEUR / L);
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'alphabetic';

  const marge = L * 0.12;
  const bloc = L - 2 * marge;
  const corps = bloc / (L > 700 ? 36 : 21);
  const interligne = corps * (L > 700 ? 1.62 : 1.85);
  const centrer = (mots, y, taille, espace = 0) => {
    ctx.font = `400 ${taille}px ${POLICE}`;
    ctx.letterSpacing = `${espace}px`;
    ctx.fillText(mots, (L - ctx.measureText(mots).width + espace) / 2, y);
    ctx.letterSpacing = '0px';
  };

  // Un chapitre commence plus bas ; une page courante, en haut, sous le titre du livre.
  let y = titre ? H * 0.29 : H * 0.13;
  if (titre) {
    centrer(titre, y, corps * 1.7);
    y += interligne * 2.6;
  } else {
    centrer(`${auteur}, ${livre}`, H * 0.075, corps * 0.62, corps * 0.03);
    centrer(String(page), H * 0.955, corps * 0.7);
  }

  texte.forEach((paragraphe, rang) => {
    const lettrine = Boolean(titre) && rang === 0;
    const taille = corps * 4.45;
    let retrait = 0;
    if (lettrine) {
      ctx.font = `400 ${taille}px ${POLICE}`;
      ctx.fillText(paragraphe[0], marge, y + 2 * interligne);
      retrait = ctx.measureText(paragraphe[0]).width + corps * 0.3;
    }
    ctx.font = `400 ${corps}px ${POLICE}`;
    const place = (i) => {
      let x = 0;
      if (lettrine) x = i < 3 ? retrait : 0;
      else if (i === 0) x = corps * 1.4;
      return { x: marge + x, largeur: bloc - x };
    };
    const mesurer = (mots) => ctx.measureText(mots).width;
    const lignes = couper(lettrine ? paragraphe.slice(1) : paragraphe, place, mesurer);
    lignes.forEach((mots, i) => {
      if (y > H * 0.91) return;
      const { x, largeur } = place(i);
      const derniere = i === lignes.length - 1;
      const libre = largeur - mots.reduce((somme, mot) => somme + mesurer(mot), 0);
      const normale = mesurer(' ');
      // Ligne justifiée, sans laisser de trous entre les mots.
      const espace = derniere || mots.length < 2 ? normale : Math.min(libre / (mots.length - 1), 2.6 * normale);
      mots.reduce((gauche, mot) => {
        ctx.fillText(mot, gauche, y);
        return gauche + mesurer(mot) + espace;
      }, x);
      y += interligne;
    });
  });
  return toile;
}
