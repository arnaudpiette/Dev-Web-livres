// Livre en cours de saisie quand la session expire : repris après la reconnexion.
const CLE = 'livre-en-cours';

export function garderBrouillon(page, livre) {
  try { sessionStorage.setItem(CLE, JSON.stringify({ page, livre })); } catch { /* stockage refusé */ }
}
export function lireBrouillon(page) {
  try {
    const garde = JSON.parse(sessionStorage.getItem(CLE));
    return garde?.page === page ? garde.livre : null;
  } catch {
    return null;
  }
}
export const oublierBrouillon = () => { try { sessionStorage.removeItem(CLE); } catch { /* stockage refusé */ } };
