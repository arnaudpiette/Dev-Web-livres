export const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

export const API_ROUTES = {
  SIGN_UP: `${API_URL}/api/auth/signup`,
  SIGN_IN: `${API_URL}/api/auth/login`,
  DEMO: `${API_URL}/api/auth/demo`,
  GRIMOIRE: `${API_URL}/api/grimoire`,
  BOOKS: `${API_URL}/api/books`,
};

export const APP_ROUTES = {
  HOME: '/',
  SIGN_IN: '/connexion',
  SIGN_UP: '/inscription',
  ADD_BOOK: '/ajouter',
  BOOK: '/livre/:id',
  UPDATE_BOOK: '/livre/modifier/:id',
  GRIMOIRE: '/grimoire',
  GRIMOIRE_BOOK: '/grimoire/livre/:id',
};
