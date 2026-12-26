const CLE = 'session';

/** Une session dont le jeton est périmé est oubliée d'emblée. */
function perimee(token) {
  try {
    const { exp } = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

export function lireSession() {
  try {
    const session = JSON.parse(localStorage.getItem(CLE));
    return session?.token && session.userId && !perimee(session.token) ? session : null;
  } catch {
    return null;
  }
}

export const lireJeton = () => lireSession()?.token ?? null;
export const garderSession = ({ token, userId, demo }) => localStorage
  .setItem(CLE, JSON.stringify({ token, userId, demo }));
export const oublierSession = () => localStorage.removeItem(CLE);
