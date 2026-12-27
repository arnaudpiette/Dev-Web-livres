import { useEffect, useState } from 'react';

const HAUTEUR = 60; // celle de l'en-tête

/** `defile` : la page n'est plus tout en haut. `logoParti` : le grand logo de l'accueil est passé sous l'en-tête. */
export default function useDefilement(accueil) {
  const [defile, setDefile] = useState(false);
  const [logoParti, setLogoParti] = useState(false);

  useEffect(() => {
    const suivre = () => setDefile(window.scrollY > 8);
    suivre();
    window.addEventListener('scroll', suivre, { passive: true });
    return () => window.removeEventListener('scroll', suivre);
  }, []);

  useEffect(() => {
    const logo = accueil && document.querySelector('[data-grand-logo]');
    setLogoParti(false);
    if (!logo || !window.IntersectionObserver) return undefined;
    const observateur = new IntersectionObserver(([{ isIntersecting, boundingClientRect }]) => {
      setLogoParti(!isIntersecting && boundingClientRect.top < HAUTEUR);
    }, { rootMargin: `-${HAUTEUR}px 0px 0px` });
    observateur.observe(logo);
    return () => observateur.disconnect();
  }, [accueil]);

  return { defile, logoParti };
}
