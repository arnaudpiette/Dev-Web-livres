/* eslint-disable react/jsx-props-no-spreading */
import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation } from 'react-router-dom';
import BoutonDemo from '../../components/BoutonDemo';
import Champ from '../../components/Champ';
import { connecter as demanderSession, inscrire } from '../../lib/api';
import { derniere } from '../../lib/attente';
import { useSession } from '../../lib/SessionContext';
import useAttenteLongue from '../../lib/useAttenteLongue';
import { decrire } from '../../lib/seo';
import { APP_ROUTES } from '../../utils/constants';

const REGLES = {
  email: {
    required: 'Indiquez votre adresse e-mail.',
    pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Vérifiez l’adresse, par exemple nom@exemple.fr.' },
  },
  connexion: { required: 'Indiquez votre mot de passe.' },
  inscription: { required: 'Choisissez un mot de passe.', minLength: { value: 8, message: 'Il faut au moins 8 caractères.' } },
};

export default function SignIn({ inscription = false }) {
  const { user, connecter } = useSession();
  const { state } = useLocation();
  const [attendue] = useState(derniere);
  const [erreur, setErreur] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();
  const longue = useAttenteLongue(isSubmitting);
  const titre = inscription ? 'Créer un compte' : 'Se connecter';

  useEffect(() => { decrire(`${titre}, Mon Vieux Grimoire`); }, [titre]);

  if (user) {
    const suite = state?.retour ?? (attendue ? `/livre/${attendue.id}` : APP_ROUTES.GRIMOIRE);
    return <Navigate to={suite} replace />;
  }

  const envoyer = async (identifiants) => {
    setErreur('');
    try {
      connecter(await (inscription ? inscrire : demanderSession)(identifiants));
    } catch (e) {
      setErreur(e.message);
    }
  };

  return (
    <main className="content-container page-courte">
      <h1><span className="rubrique">{titre}</span></h1>
      {attendue && <p>{`Votre page sur « ${attendue.title} » vous attend. Elle sera enregistrée juste après.`}</p>}
      <form className="formulaire" onSubmit={handleSubmit(envoyer)} noValidate>
        <Champ libelle="Adresse e-mail" type="email" autoComplete="email" erreur={errors.email} {...register('email', REGLES.email)} />
        <Champ
          libelle={inscription ? 'Mot de passe, 8 caractères au moins' : 'Mot de passe'}
          type="password"
          autoComplete={inscription ? 'new-password' : 'current-password'}
          erreur={errors.password}
          {...register('password', inscription ? REGLES.inscription : REGLES.connexion)}
        />
        {erreur && <p className="erreur" role="alert">{erreur}</p>}
        <button className="button" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Un instant…' : titre}</button>
        {longue && <p className="note-discrete" role="status">Le serveur se réveille, cela peut prendre une minute.</p>}
      </form>
      <p>
        {inscription ? 'Déjà un compte ? ' : 'Pas encore de compte ? '}
        <Link to={inscription ? APP_ROUTES.SIGN_IN : APP_ROUTES.SIGN_UP} state={state} replace>
          {inscription ? 'Se connecter' : 'Créer un compte'}
        </Link>
      </p>
      {!inscription && !attendue && <BoutonDemo />}
    </main>
  );
}

SignIn.propTypes = { inscription: PropTypes.bool };
