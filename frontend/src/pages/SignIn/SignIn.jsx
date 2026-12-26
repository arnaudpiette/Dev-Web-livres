import { useState } from 'react';
import PropTypes from 'prop-types';
import { Navigate } from 'react-router-dom';
import { connecter, inscrire } from '../../lib/api';
import { APP_ROUTES } from '../../utils/constants';

/** Connexion et inscription. La mise en page en deux modes arrive à l'étape 6. */
export default function SignIn({ connecte, onConnexion }) {
  const [message, setMessage] = useState('');
  const [envoi, setEnvoi] = useState(false);
  if (connecte) return <Navigate to={APP_ROUTES.GRIMOIRE} replace />;

  const envoyer = async (e) => {
    e.preventDefault();
    const { email, password } = Object.fromEntries(new FormData(e.currentTarget));
    const inscription = e.nativeEvent.submitter?.value === 'inscription';
    setEnvoi(true);
    setMessage('');
    try {
      if (inscription) await inscrire({ email, password });
      onConnexion(await connecter({ email, password }));
    } catch (erreur) {
      setMessage(inscription && erreur.statut === 400
        ? 'Ce compte n’a pas pu être créé. Cette adresse est peut-être déjà utilisée.'
        : erreur.message);
      setEnvoi(false);
    }
  };

  return (
    <main className="content-container page-courte">
      <h1>Se connecter</h1>
      <form className="formulaire" onSubmit={envoyer}>
        <label htmlFor="email">
          Adresse e-mail
          <input id="email" name="email" type="email" autoComplete="email" required />
        </label>
        <label htmlFor="password">
          Mot de passe
          <input id="password" name="password" type="password" autoComplete="current-password" required />
        </label>
        {message && <p className="erreur" role="alert">{message}</p>}
        <div className="actions">
          <button className="button" type="submit" value="connexion" disabled={envoi}>Se connecter</button>
          <button className="button button-discret" type="submit" value="inscription" disabled={envoi}>Créer un compte</button>
        </div>
      </form>
    </main>
  );
}

SignIn.propTypes = { connecte: PropTypes.bool.isRequired, onConnexion: PropTypes.func.isRequired };
