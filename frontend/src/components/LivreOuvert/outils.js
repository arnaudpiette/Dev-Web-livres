/** Place du livre ouvert : `x` est la position de la tranche, `glissement` ramène le livre fermé au centre. */
export function geometrie(vw, vh, enColonne) {
  let largeur;
  let x;
  let y;
  if (enColonne) {
    largeur = Math.min(Math.max(300, Math.min(vh * 0.5, 440)) / 1.5, vw * 0.74);
    y = 64;
    x = vw > largeur * 2 + 40 ? vw / 2 : 20 + largeur;
  } else {
    largeur = Math.min(Math.min(vh * 0.78, 690) / 1.5, (vw - 96) / 2);
    y = (vh - largeur * 1.5) / 2;
    x = vw / 2;
  }
  return {
    largeur, x, y, glissement: (vw - largeur) / 2 - x,
  };
}

/** Garde la tabulation dans le livre ouvert. */
export function pieger(e, scene) {
  if (e.key !== 'Tab') return;
  const cibles = [...scene.querySelectorAll('button, input, textarea, a[href]')].filter((el) => {
    if (el.disabled || !el.getClientRects().length) return false;
    if (el.type !== 'radio') return true;
    const groupe = [...scene.querySelectorAll(`input[name="${el.name}"]`)];
    return el === (groupe.find((r) => r.checked) ?? groupe[0]);
  });
  if (!cibles.length) { e.preventDefault(); return; }
  const courant = document.activeElement;
  if (e.shiftKey && (courant === cibles[0] || courant === scene)) {
    e.preventDefault();
    cibles.at(-1).focus();
  } else if (!e.shiftKey && courant === cibles.at(-1)) {
    e.preventDefault();
    cibles[0].focus();
  }
}
