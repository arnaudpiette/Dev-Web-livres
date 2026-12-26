// Envoie au serveur ce qui est en attente. Un seul envoi à la fois par livre, dans l'ordre.
import { enregistrerNote, enregistrerPage } from './api';
import * as attente from './attente';

const enCours = new Map();

async function envoyerAttente(bookId, userId, options) {
  const changements = attente.lire(bookId, userId);
  if (!changements) return null;
  const { note, ...page } = changements;
  if (Object.keys(page).length) {
    await enregistrerPage(bookId, page, options);
    attente.acquitter(bookId, page);
  }
  if (note === undefined) return null;
  const book = await enregistrerNote(bookId, note, options);
  attente.acquitter(bookId, { note });
  return book;
}

/** Rend le livre à jour si la note a changé. */
export default function enregistrer(bookId, userId, options) {
  const avant = enCours.get(bookId) ?? Promise.resolve();
  const envoi = avant.catch(() => {}).then(() => envoyerAttente(bookId, userId, options));
  enCours.set(bookId, envoi);
  const finir = () => { if (enCours.get(bookId) === envoi) enCours.delete(bookId); };
  envoi.then(finir, finir);
  return envoi;
}
