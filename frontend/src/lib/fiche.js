// Un livre peut figurer dans plusieurs rayons : il part de celui où on l'a pris, et y retourne.
const choisies = new Map();

export const choisirFiche = (id, element) => { choisies.set(id, element); };

const aLEcran = (element) => {
  const {
    top, bottom, left, right,
  } = element.getBoundingClientRect();
  return bottom > 0 && top < window.innerHeight && right > 0 && left < window.innerWidth;
};

/** La place du livre dans la page : celle choisie, sinon celle qu'on voit, sinon la première. */
export default function fiche(id) {
  if (choisies.get(id)?.isConnected) return choisies.get(id);
  const places = [...document.querySelectorAll(`[data-fiche="${id}"]`)];
  const place = places.find(aLEcran) ?? places[0] ?? null;
  if (place) choisies.set(id, place);
  else choisies.delete(id);
  return place;
}
