// Couverture d'un livre trouvé à la BnF. Le navigateur la télécharge, puis l'envoie avec le livre.
// https://api.bnf.fr/fr/api-service-couvertures-du-catalogue-general
import { useEffect, useState } from 'react';

const DELAI = 8000;
const POIDS_MIN = 1000; // en dessous, ce n'est pas une vraie couverture
const A_LA_FOIS = 2; // la BnF coupe la connexion quand les demandes sont trop rapprochées
const trouvees = new Map();
const attente = [];
let enCours = 0;

const cleDe = (notices) => notices.map(({ ark, isbn }) => ark ?? isbn).join();

function adresses(notices) {
  const bnf = notices.filter((n) => n.ark).map(({ ark }) => `https://openapi.bnf.fr/couverture/image/image/recupererImage?${new URLSearchParams({
    idArk: `ark:/12148/${ark}`, couverture: 1, taille: 'originale', largeur: 800, hauteur: 1200,
  })}`);
  const openLibrary = notices.filter((n) => n.isbn)
    .map(({ isbn }) => `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`);
  return [...bnf, ...openLibrary];
}

async function aSonTour(tache) {
  if (enCours >= A_LA_FOIS) await new Promise((suite) => { attente.push(suite); });
  else enCours += 1;
  try {
    return await tache();
  } finally {
    // La place passe directement au suivant, sinon elle se libère.
    if (attente.length) attente.shift()();
    else enCours -= 1;
  }
}

/** Rend l'image, null s'il n'y en a pas, ou undefined si la réponse n'est pas sûre. */
async function telecharger(url, signal) {
  const controle = new AbortController();
  const arreter = () => controle.abort();
  const minuterie = setTimeout(arreter, DELAI);
  signal.addEventListener('abort', arreter);
  try {
    // Sans couverture, la BnF répond 500 et Open Library 404.
    const reponse = await fetch(url, { signal: controle.signal });
    if (!reponse.ok) return null;
    const image = await reponse.blob();
    return image.type === 'image/jpeg' && image.size > POIDS_MIN ? image : null;
  } catch {
    return undefined;
  } finally {
    clearTimeout(minuterie);
    signal.removeEventListener('abort', arreter);
  }
}

export function chercherCouverture(notices, signal) {
  const cle = cleDe(notices);
  if (trouvees.has(cle)) return trouvees.get(cle);
  return aSonTour(async () => {
    const liste = adresses(notices);
    let certain = true;
    for (let i = 0; i < liste.length && !signal.aborted; i += 1) {
      // Une adresse après l'autre : la première couverture suffit.
      // eslint-disable-next-line no-await-in-loop
      const image = await telecharger(liste[i], signal);
      if (image) {
        const couverture = { image, imageUrl: URL.createObjectURL(image) };
        trouvees.set(cle, couverture);
        return couverture;
      }
      if (image === undefined) certain = false;
    }
    if (certain && !signal.aborted) trouvees.set(cle, null);
    return null;
  });
}

/** Complète un livre sans couverture : { imageUrl, image }, une fois l'image trouvée. */
export function useCouverture(ouvrage) {
  const notices = ouvrage?.imageUrl ? undefined : ouvrage?.notices;
  const [couverture, setCouverture] = useState(null);
  const cle = notices ? cleDe(notices) : '';
  useEffect(() => {
    setCouverture(null);
    if (!cle) return undefined;
    const controle = new AbortController();
    Promise.resolve(chercherCouverture(notices, controle.signal))
      .then((c) => { if (!controle.signal.aborted) setCouverture(c); });
    return () => controle.abort();
    // `cle` résume le contenu de `notices`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle]);
  return couverture;
}
