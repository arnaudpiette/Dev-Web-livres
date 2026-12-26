import {
  useCallback, useEffect, useRef, useState,
} from 'react';
import { chercherLivres } from './api';

const VIDE = {
  books: [], total: 0, page: 0, pages: 0,
};

/** Catalogue filtré. `cleUtilisateur` relance la lecture quand la personne connectée change. */
export default function useCatalogue({ q, genre, tri }, cleUtilisateur) {
  const [donnees, setDonnees] = useState(VIDE);
  const [statut, setStatut] = useState('charge'); // charge, pret, erreur
  const [suite, setSuite] = useState('repos'); // repos, charge, erreur
  const [essai, setEssai] = useState(0);

  useEffect(() => {
    const controle = new AbortController();
    setStatut('charge');
    setSuite('repos');
    chercherLivres({
      q, genre, tri, page: 1,
    }, controle.signal)
      .then((d) => { setDonnees(d); setStatut('pret'); })
      .catch((e) => { if (e.name !== 'AbortError') { setDonnees(VIDE); setStatut('erreur'); } });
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
    setSuite('charge');
    try {
      const d = await chercherLivres({
        q, genre, tri, page: origine.page + 1,
      });
      setDonnees((actuel) => {
        // Les filtres ont changé entre-temps.
        if (actuel.page !== origine.page || cle.current !== demande) return actuel;
        const connus = new Set(actuel.books.map((b) => b.id));
        return { ...d, books: [...actuel.books, ...d.books.filter((b) => !connus.has(b.id))] };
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
