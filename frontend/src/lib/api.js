import { API_ROUTES } from '../utils/constants';
import { lireJeton } from './session';

export class ErreurApi extends Error {
  constructor(message, statut = 0, corps = null) {
    super(message);
    this.name = 'ErreurApi';
    this.statut = statut; // 0 : le serveur n'a pas répondu
    this.corps = corps;
  }
}

async function appeler(url, options = {}) {
  const token = lireJeton();
  let reponse;
  try {
    reponse = await fetch(url, {
      ...options,
      headers: { ...options.headers, ...(token && { Authorization: `Bearer ${token}` }) },
    });
  } catch (erreur) {
    if (erreur.name === 'AbortError') throw erreur;
    throw new ErreurApi('Le serveur ne répond pas.');
  }
  const corps = await reponse.json().catch(() => null);
  if (!reponse.ok) throw new ErreurApi(corps?.message ?? 'Le serveur a rencontré un problème.', reponse.status, corps);
  return corps;
}

export function chercherLivres({
  q, genre, tri, page,
}, signal) {
  const params = new URLSearchParams({ sort: tri, page });
  if (q) params.set('q', q);
  if (genre) params.set('genre', genre);
  return appeler(`${API_ROUTES.BOOKS}?${params}`, { signal });
}

/** L'accueil : les livres, et l'ordre dans lequel chaque rayon les montre. */
export const lireRayons = (signal) => appeler(`${API_ROUTES.BOOKS}/rayons`, { signal });
export const lireGenres = (signal) => appeler(`${API_ROUTES.BOOKS}/genres`, { signal });
/** Livres dont le titre ou l'auteur contient ce mot. */
export const lireParMot = (mot, signal) => appeler(`${API_ROUTES.BOOKS}?${new URLSearchParams({ q: mot, sort: 'titre', limit: 48 })}`, { signal });
export const lireLivre = (id, signal) => appeler(`${API_ROUTES.BOOKS}/${encodeURIComponent(id)}`, { signal });
export const supprimerLivre = (id) => appeler(`${API_ROUTES.BOOKS}/${encodeURIComponent(id)}`, { method: 'DELETE' });

const envoyerJson = (url, method, corps, options) => appeler(url, {
  ...options, method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps),
});

export const connecter = (identifiants) => envoyerJson(API_ROUTES.SIGN_IN, 'POST', identifiants);
export const inscrire = (identifiants) => envoyerJson(API_ROUTES.SIGN_UP, 'POST', identifiants);
export const ouvrirDemo = () => appeler(API_ROUTES.DEMO, { method: 'POST' });

export const lireGrimoire = (signal) => appeler(API_ROUTES.GRIMOIRE, { signal });
export const lirePage = (id, signal) => appeler(`${API_ROUTES.GRIMOIRE}/${id}`, { signal });
export const retirerPage = (id) => appeler(`${API_ROUTES.GRIMOIRE}/${id}`, { method: 'DELETE' });
export const enregistrerPage = (id, page, options) => envoyerJson(`${API_ROUTES.GRIMOIRE}/${id}`, 'PUT', page, options);
export const enregistrerNote = (id, note, options) => (note
  ? envoyerJson(`${API_ROUTES.BOOKS}/${id}/rating`, 'PUT', { rating: note }, options)
  : appeler(`${API_ROUTES.BOOKS}/${id}/rating`, { method: 'DELETE', ...options }));

export const trierOuvrages = (fiches, signal) => envoyerJson(`${API_ROUTES.BOOKS}/suggestions`, 'POST', { fiches }, { signal });

/** Crée un livre, ou modifie celui dont on donne l'identifiant. */
export function enregistrerLivre({ image, ...livre }, id) {
  const url = id ? `${API_ROUTES.BOOKS}/${encodeURIComponent(id)}` : API_ROUTES.BOOKS;
  const method = id ? 'PUT' : 'POST';
  if (!image) return envoyerJson(url, method, livre);
  const corps = new FormData();
  corps.append('book', JSON.stringify(livre));
  corps.append('image', image);
  return appeler(url, { method, body: corps });
}
