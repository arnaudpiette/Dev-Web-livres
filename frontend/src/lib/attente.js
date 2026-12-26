// Ce qui a été écrit sur une page et pas encore enregistré, livre par livre.
// Copié dans sessionStorage : survit à la connexion, à un rechargement et à une panne.
const CLE = 'pages-en-attente';

function relire() {
  try {
    return new Map(Object.entries(JSON.parse(sessionStorage.getItem(CLE)) ?? {}));
  } catch {
    return new Map();
  }
}
const pages = relire();

function copier() {
  try {
    if (pages.size) sessionStorage.setItem(CLE, JSON.stringify(Object.fromEntries(pages)));
    else sessionStorage.removeItem(CLE);
  } catch {
    // Stockage refusé par le navigateur : la mémoire suffit tant que l'onglet reste ouvert.
  }
}

/** Sans compte (ou session expirée), l'onglet garde ce qu'il a ; connecté, chacun ne voit que le sien. */
const permise = (entree, userId) => entree && (!entree.userId || !userId || entree.userId === userId);

export function ajouter(book, userId, changements) {
  const avant = pages.get(book.id);
  pages.set(book.id, {
    userId: userId ?? avant?.userId ?? null, // session expirée : la page reste à son auteur
    title: book.title,
    changements: { ...(permise(avant, userId) ? avant.changements : {}), ...changements },
  });
  copier();
}

export function lire(bookId, userId) {
  const entree = pages.get(bookId);
  return permise(entree, userId) ? entree.changements : null;
}

/** Oublie ce qui vient d'être enregistré, sauf ce qui a encore changé depuis. */
export function acquitter(bookId, envoyes) {
  const entree = pages.get(bookId);
  if (!entree) return;
  const reste = Object.entries(entree.changements).filter(([cle, valeur]) => envoyes[cle] !== valeur);
  if (reste.length) entree.changements = Object.fromEntries(reste);
  else pages.delete(bookId);
  copier();
}

export function oublier(bookId) {
  pages.delete(bookId);
  copier();
}

export function adopter(userId) {
  pages.forEach((entree, id) => {
    if (permise(entree, userId)) pages.set(id, { ...entree, userId });
    else pages.delete(id);
  });
  copier();
}

export function vider() {
  pages.clear();
  copier();
}

/** Dernier livre commencé sans avoir pu être enregistré. */
export function derniere() {
  const [id, entree] = [...pages].at(-1) ?? [];
  return id ? { id, title: entree.title } : null;
}
