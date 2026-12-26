const CLES = ['token', 'userId'];

export function lireSession() {
  const [token, userId] = CLES.map((cle) => localStorage.getItem(cle));
  return token && userId ? { token, userId } : null;
}

export function garderSession({ token, userId }) {
  localStorage.setItem('token', token);
  localStorage.setItem('userId', userId);
}

export function oublierSession() {
  CLES.forEach((cle) => localStorage.removeItem(cle));
}
