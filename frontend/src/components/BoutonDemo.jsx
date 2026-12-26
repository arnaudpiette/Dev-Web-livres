import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ouvrirDemo } from '../lib/api';
import { useSession } from '../lib/SessionContext';
import useAttenteLongue from '../lib/useAttenteLongue';
import { APP_ROUTES } from '../utils/constants';

/** Entre dans le compte démo en un geste, sans mot de passe à recopier. */
export default function BoutonDemo() {
  const { connecter } = useSession();
  const navigate = useNavigate();
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  const longue = useAttenteLongue(envoi);

  const ouvrir = async () => {
    setEnvoi(true);
    setErreur('');
    try {
      connecter(await ouvrirDemo());
      navigate(APP_ROUTES.GRIMOIRE);
    } catch (e) {
      setErreur(e.message);
      setEnvoi(false);
    }
  };

  return (
    <>
      <button className="bouton-lien" type="button" disabled={envoi} onClick={ouvrir}>
        {envoi ? 'Ouverture du compte démo…' : 'Essayer avec le compte démo'}
      </button>
      {longue && <p className="note-discrete" role="status">Le serveur se réveille, cela peut prendre une minute.</p>}
      {erreur && <p className="note-discrete erreur" role="alert">{erreur}</p>}
    </>
  );
}
