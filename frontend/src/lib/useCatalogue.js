import {
  useCallback, useEffect, useRef, useState,
} from 'react';
import { chercherLivres, lireRayons } from './api';
import { chercherDansCopie, lireCopie, patienter } from './copie';

const VIDE = {
  books: [], total: 0, page: 0, pages: 0, genres: [],
};

/**
 * Catalogue filtré, ou rangé en rayons quand aucun `tri` n'est demandé.
 * `cleUtilisateur` relance la lecture quand la personne connectée change.
 */
export default function useCatalogue({ q, genre, tri }, cleUtilisateur) {
  const [donnees, setDonnees] = useState(VIDE);
  const [statut, setStatut] = useState('charge'); // charge, copie (en attendant le serveur), pret, erreur
  const [suite, setSuite] = useState('repos'); // repos, charge, erreur
  const [essai, setEssai] = useState(0);

  useEffect(() => {
    const controle = new AbortController();
    setStatut('charge');
    setSuite('repos');
    const demande = {
      q, genre, tri, page: 1,
    };
    let attendu = false; // la copie est à l'écran
    const montrer = (copie) => {
      attendu = true;
      setDonnees(chercherDansCopie(copie, demande));
      setStatut('copie');
    };
    patienter(tri ? chercherLivres(demande, controle.signal) : lireRayons(controle.signal), montrer, controle.signal)
      .then((d) => {
        setDonnees((avant) => {
          const { genres } = avant;
          if (!attendu || avant.page < 2) return { ...d, genres };
          // La suite a déjà été demandée dans la copie : elle reste affichée.
          const frais = new Set(d.books.map((b) => b.id));
          return {
            ...d, genres, page: avant.page, books: [...d.books, ...avant.books.filter((b) => !frais.has(b.id))],
          };
        });
        setStatut('pret');
      })
      .catch(async (e) => {
        if (e.name === 'AbortError') return;
        const copie = attendu ? null : await lireCopie();
        if (controle.signal.aborted) return;
        if (!attendu) setDonnees(copie ? chercherDansCopie(copie, demande) : VIDE);
        setStatut('erreur');
      });
    return () => controle.abort();
  }, [q, genre, tri, cleUtilisateur, essai]);

  const cle = useRef('');
  cle.current = [q, genre, tri, cleUtilisateur, essai].join('|');

  const recharger = useCallback(() => setEssai((n) => n + 1), []);

  const remplacer = useCallback((book) => setDonnees((d) => ({
    ...d, books: d.books.map((b) => (b.id === book.id ? book : b)),
  })), []);

  const chargerSuite = async () => {
    const origine = donnees;
    const demande = cle.current;
    if (statut === 'copie') {
      const copie = await lireCopie();
      setDonnees((actuel) => (actuel === origine ? chercherDansCopie(copie, {
        q, genre, tri, page: origine.page + 1,
      }) : actuel));
      return;
    }
    setSuite('charge');
    try {
      const d = await chercherLivres({
        q, genre, tri, page: origine.page + 1,
      });
      setDonnees((actuel) => {
        // Les filtres ont changé entre-temps.
        if (actuel.page !== origine.page || cle.current !== demande) return actuel;
        const connus = new Set(actuel.books.map((b) => b.id));
        return { ...actuel, ...d, books: [...actuel.books, ...d.books.filter((b) => !connus.has(b.id))] };
      });
      setSuite('repos');
    } catch {
      setSuite('erreur');
    }
  };

  return {
    ...donnees, statut, suite, recharger, remplacer, chargerSuite,
  };
}
