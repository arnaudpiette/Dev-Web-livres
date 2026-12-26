import {
  useCallback, useEffect, useRef, useState,
} from 'react';
import { lirePage, retirerPage } from './api';
import * as attente from './attente';
import enregistrer from './enregistreur';
import { useSession } from './SessionContext';

const VIDE = {
  etat: null, date: null, texte: '', note: 0,
};
const DELAI_SAISIE = 600;

/**
 * Ma page d'un livre, enregistrée toute seule.
 * statut : charge, illisible, repos, attente, envoi, enregistre, erreur.
 */
export default function useMaPage(book, { initiale, onPage, onLivre }) {
  const { user, expirer } = useSession();
  const userId = user?.userId ?? null;
  const [page, setPage] = useState(VIDE);
  const [statut, setStatut] = useState('charge');
  const [message, setMessage] = useState('');
  const [expiree, setExpiree] = useState(false);
  const [essai, setEssai] = useState(0);
  const minuterie = useRef(null);
  const perdue = useRef(false); // session expirée pendant que le livre était ouvert
  const suivi = useRef({});
  suivi.current = {
    book, initiale, onPage, onLivre,
  };

  const echouer = useCallback((e) => {
    if (e.statut === 401) {
      perdue.current = true;
      setExpiree(true);
      expirer();
      return;
    }
    setMessage(e.message);
    setStatut('erreur');
  }, [expirer]);

  const envoyer = useCallback(async (options) => {
    clearTimeout(minuterie.current);
    const { id } = suivi.current.book;
    if (!userId || !attente.lire(id, userId)) return;
    setStatut('envoi');
    try {
      const aJour = await enregistrer(id, userId, options);
      if (aJour) suivi.current.onLivre?.(aJour);
      if (!attente.lire(id, userId)) setStatut('enregistre');
    } catch (e) {
      echouer(e);
    }
  }, [userId, echouer]);

  useEffect(() => {
    const { book: { id, myRating }, initiale: connue } = suivi.current;
    const poser = (lue) => {
      const enAttente = attente.lire(id, userId);
      setPage({
        ...VIDE, ...lue, note: myRating ?? 0, ...enAttente,
      });
      setStatut('repos');
      if (enAttente && userId) envoyer();
    };
    if (!userId) {
      if (!perdue.current) poser(VIDE);
      return undefined;
    }
    perdue.current = false;
    setExpiree(false);
    if (connue) { poser(connue); return undefined; }
    const controle = new AbortController();
    setStatut('charge');
    lirePage(id, controle.signal).then(poser).catch((e) => {
      if (e.name === 'AbortError') return;
      if (e.statut === 401) echouer(e);
      else setStatut('illisible');
    });
    return () => controle.abort();
  }, [userId, essai, envoyer, echouer]);

  // Rien ne reste en suspens quand le livre se ferme ou que l'onglet passe à l'arrière-plan.
  useEffect(() => {
    const vider = () => { if (document.visibilityState === 'hidden') envoyer({ keepalive: true }); };
    document.addEventListener('visibilitychange', vider);
    return () => {
      document.removeEventListener('visibilitychange', vider);
      envoyer({ keepalive: true });
    };
  }, [envoyer]);

  const changer = useCallback((changements) => {
    attente.ajouter(suivi.current.book, userId, changements);
    setPage((p) => ({ ...p, ...changements }));
    suivi.current.onPage?.(suivi.current.book, changements);
    if (!userId) return;
    setStatut('attente');
    clearTimeout(minuterie.current);
    const saisie = 'texte' in changements || ('date' in changements && !('etat' in changements));
    if (saisie) minuterie.current = setTimeout(() => envoyer(), DELAI_SAISIE);
    else envoyer();
  }, [userId, envoyer]);

  const retirer = useCallback(async () => {
    const { id } = suivi.current.book;
    clearTimeout(minuterie.current);
    try {
      if (userId) {
        setStatut('envoi');
        attente.oublier(id);
        await enregistrer(id, userId).catch(() => {}); // laisse finir un envoi déjà parti
        suivi.current.onLivre?.(await retirerPage(id));
      }
      attente.oublier(id);
      setPage(VIDE);
      setStatut('repos');
      suivi.current.onPage?.(suivi.current.book, null);
    } catch (e) {
      echouer(e);
    }
  }, [userId, echouer]);

  return {
    page, statut, message, expiree, connecte: !!userId, changer, retirer, envoyer, relire: () => setEssai((n) => n + 1),
  };
}
