import { useEffect, useState } from 'react';

const SEUIL = 4000;

/** Vrai quand `actif` dure plus longtemps que prévu : l'hébergement gratuit met le serveur en veille. */
export default function useAttenteLongue(actif) {
  const [longue, setLongue] = useState(false);
  useEffect(() => {
    if (!actif) return undefined;
    const minuterie = setTimeout(() => setLongue(true), SEUIL);
    return () => { clearTimeout(minuterie); setLongue(false); };
  }, [actif]);
  return longue;
}
