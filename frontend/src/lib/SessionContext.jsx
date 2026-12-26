import {
  createContext, useCallback, useContext, useMemo, useState,
} from 'react';
import PropTypes from 'prop-types';
import * as attente from './attente';
import { garderSession, lireSession, oublierSession } from './session';

const Contexte = createContext(null);
export const useSession = () => useContext(Contexte);

export function SessionProvider({ children }) {
  const [user, setUser] = useState(lireSession);

  const connecter = useCallback((session) => {
    garderSession(session);
    attente.adopter(session.userId); // ce qui a été commencé sans compte devient à cette personne
    setUser(session);
  }, []);
  const deconnecter = useCallback(() => {
    oublierSession();
    attente.vider();
    setUser(null);
  }, []);
  // Session expirée : ce qui n'a pas pu être enregistré attend la reconnexion.
  const expirer = useCallback(() => {
    oublierSession();
    setUser(null);
  }, []);

  const valeur = useMemo(() => ({
    user, connecter, deconnecter, expirer,
  }), [user, connecter, deconnecter, expirer]);
  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}

SessionProvider.propTypes = { children: PropTypes.node.isRequired };
