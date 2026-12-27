import { useState } from 'react';
import PropTypes from 'prop-types';
import { Link, useLocation } from 'react-router-dom';
import { Etoile } from '../Etoiles/Etoiles';
import { APP_ROUTES } from '../../utils/constants';
import styles from './MaPage.module.css';

const ETATS = [['a-lire', 'À lire'], ['en-cours', 'En cours'], ['lu', 'Lu']];
const STATUTS = { attente: 'Enregistrement…', envoi: 'Enregistrement…', enregistre: 'Enregistré' };
const TEXTE_MAX = 5000;
const aujourdhui = () => new Date().toLocaleDateString('sv-SE'); // AAAA-MM-JJ, heure locale

/** Ma page : état, puis note, date et quelques lignes une fois le livre lu. */
export default function MaPage({ maPage }) {
  const {
    page: {
      etat, note, date, texte,
    }, statut, message, expiree, connecte, changer, retirer, envoyer, relire,
  } = maPage;
  const { pathname, search } = useLocation();
  const [confirmer, setConfirmer] = useState(false);

  if (statut === 'illisible') {
    return (
      <section className={styles.page} aria-label="Ma page">
        <h3><span className="rubrique">Ma page</span></h3>
        <p role="alert">Votre page n’a pas pu être chargée.</p>
        <p><button className={styles.lien} type="button" onClick={relire}>Réessayer</button></p>
      </section>
    );
  }

  const demanderRetrait = () => (note || texte ? setConfirmer(true) : retirer());

  return (
    <section className={styles.page} aria-label="Ma page">
      <h3 data-entree><span className="rubrique">Ma page</span></h3>
      <fieldset data-entree disabled={statut === 'charge'}>
        <legend className="sr-only">État de lecture</legend>
        <div className={styles.etats}>
          {ETATS.map(([cle, libelle]) => (
            <label key={cle}>
              <input
                type="radio"
                name="etat"
                value={cle}
                checked={etat === cle}
                onChange={() => changer({ etat: cle, ...(cle === 'lu' && !date && { date: aujourdhui() }) })}
              />
              <span>{libelle}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {etat === 'lu' && (
        <div className={styles.lecture} data-entree>
          <fieldset>
            <legend>Ma note</legend>
            <div className={styles.note}>
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n}>
                  <input
                    type="radio"
                    name="note"
                    value={n}
                    aria-label={`${n} sur 5`}
                    checked={note === n}
                    onChange={() => changer({ note: n })}
                  />
                  <Etoile pleine={n <= note} />
                </label>
              ))}
              {note > 0 && <button className={styles.lien} type="button" onClick={() => changer({ note: 0 })}>Retirer</button>}
            </div>
          </fieldset>
          <label className={styles.champ}>
            <span>Lu le</span>
            <input type="date" name="date" max={aujourdhui()} value={date ?? ''} onChange={(e) => changer({ date: e.target.value || null })} />
          </label>
          <label className={`${styles.champ} ${styles.lignes}`}>
            <span>Quelques lignes</span>
            <textarea name="texte" maxLength={TEXTE_MAX} value={texte} onChange={(e) => changer({ texte: e.target.value })} />
          </label>
        </div>
      )}

      {etat && !connecte && (
        <div className={styles.invite} role="status">
          <p>{expiree ? 'Votre session a expiré. Votre page est gardée ici.' : 'Connectez-vous pour garder cette page.'}</p>
          <Link className="button" to={APP_ROUTES.SIGN_IN} state={{ retour: `${pathname}${search}` }}>Se connecter</Link>
        </div>
      )}
      {etat && connecte && !confirmer && (
        <div className={styles.bas}>
          <p role="status" className={statut === 'erreur' ? 'erreur' : undefined}>
            {statut === 'erreur' ? `Non enregistré. ${message}` : STATUTS[statut]}
          </p>
          {statut === 'erreur'
            ? <button className={styles.lien} type="button" onClick={() => envoyer()}>Réessayer</button>
            : <button className={styles.lien} type="button" onClick={demanderRetrait}>Retirer de mon grimoire</button>}
        </div>
      )}
      {confirmer && (
        <div className={styles.confirmer} role="group" aria-label="Confirmer le retrait">
          <p>Votre note et votre texte seront effacés.</p>
          <button className={`${styles.lien} erreur`} type="button" onClick={() => { setConfirmer(false); retirer(); }}>Retirer</button>
          {/* Le focus suit la question qui vient d'apparaître, sur le choix sans risque. */}
          {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
          <button className={styles.lien} type="button" autoFocus onClick={() => setConfirmer(false)}>Garder</button>
        </div>
      )}
    </section>
  );
}

MaPage.propTypes = {
  maPage: PropTypes.shape({
    page: PropTypes.shape({
      etat: PropTypes.string, note: PropTypes.number, date: PropTypes.string, texte: PropTypes.string,
    }).isRequired,
    statut: PropTypes.string.isRequired,
    message: PropTypes.string,
    expiree: PropTypes.bool,
    connecte: PropTypes.bool,
    changer: PropTypes.func.isRequired,
    retirer: PropTypes.func.isRequired,
    envoyer: PropTypes.func.isRequired,
    relire: PropTypes.func.isRequired,
  }).isRequired,
};
