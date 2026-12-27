/** Adresse publique d'un livre, même ouvert depuis « Mon grimoire » : ni notes ni textes personnels n'y figurent. */
export const adresseLivre = (id) => new URL(`${import.meta.env.BASE_URL}livre/${id}`, window.location.origin).href;

/**
 * Sur un écran tactile, ouvre le partage de l'appareil ; ailleurs, copie le lien.
 * Rend 'partage', 'copie', 'annule' ou 'echec'.
 */
export async function partagerLivre({ id, title, author }) {
  const url = adresseLivre(id);
  if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ title, text: `${title}, ${author}`, url });
      return 'partage';
    } catch (e) {
      if (e.name === 'AbortError') return 'annule';
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return 'copie';
  } catch {
    return 'echec';
  }
}
