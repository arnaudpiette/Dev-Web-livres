export const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

export const API_ROUTES = {
  SIGN_UP: `${API_URL}/api/auth/signup`,
  SIGN_IN: `${API_URL}/api/auth/login`,
  BOOKS: `${API_URL}/api/books`,
};

export const APP_ROUTES = {
  HOME: '/',
  SIGN_IN: '/connexion',
  ADD_BOOK: '/ajouter',
  BOOK: '/livre/:id',
  UPDATE_BOOK: '/livre/modifier/:id',
  GRIMOIRE: '/grimoire',
};
