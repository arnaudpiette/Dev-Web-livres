// Plats des livres sans couverture. Le texte clair y reste lisible (AA, vérifié par test).
export const TEXTE_PLAT = '#FBF6EC';
export const PLATS = ['#1F4E5F', '#7A2E2A', '#22304F', '#2F5D43', '#6A4A5E', '#7A4A1F', '#3F4A3C', '#4A4458'];

/** Couleur du plat : celle du livre si elle est connue, sinon toujours la même pour un même titre. */
export function couleurPlat({ title, coverColor }) {
  if (/^#[0-9a-f]{6}$/i.test(coverColor ?? '')) return coverColor;
  let somme = 0;
  for (let i = 0; i < title.length; i += 1) somme = (somme * 31 + title.charCodeAt(i)) % 9973;
  return PLATS[somme % PLATS.length];
}
