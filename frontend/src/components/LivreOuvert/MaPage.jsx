import PropTypes from 'prop-types';
import { Etoile } from '../Etoiles/Etoiles';
import styles from './MaPage.module.css';

const ETATS = [['a-lire', 'À lire'], ['en-cours', 'En cours'], ['lu', 'Lu']];
const aujourdhui = () => new Date().toLocaleDateString('sv-SE'); // AAAA-MM-JJ, heure locale

/** Ma page. Étape 4 : l'écran seul. L'enregistrement arrive avec le grimoire, à l'étape 5. */
export default function MaPage({ valeur, onChange }) {
  const {
    etat, note = 0, date = '', texte = '',
  } = valeur;

  return (
    <section className={styles.page} aria-label="Ma page">
      <h3 data-entree>Ma page</h3>
      <fieldset data-entree>
        <legend className="sr-only">État de lecture</legend>
        <div className={styles.etats}>
          {ETATS.map(([cle, libelle]) => (
            <label key={cle}>
              <input
                type="radio"
                name="etat"
                value={cle}
                checked={etat === cle}
                onChange={() => onChange({ etat: cle, ...(cle === 'lu' && !date && { date: aujourdhui() }) })}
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
                  <input type="radio" name="note" value={n} aria-label={`${n} sur 5`} checked={note === n} onChange={() => onChange({ note: n })} />
                  <Etoile pleine={n <= note} />
                </label>
              ))}
            </div>
          </fieldset>
          <label className={styles.champ}>
            <span>Lu le</span>
            <input type="date" name="date" max={aujourdhui()} value={date} onChange={(e) => onChange({ date: e.target.value })} />
          </label>
          <label className={`${styles.champ} ${styles.lignes}`}>
            <span>Quelques lignes</span>
            <textarea name="texte" value={texte} onChange={(e) => onChange({ texte: e.target.value })} />
          </label>
        </div>
      )}
      {etat && <p className={styles.statut} role="status">Aperçu : cette page n’est pas encore enregistrée.</p>}
    </section>
  );
}

MaPage.propTypes = {
  valeur: PropTypes.shape({
    etat: PropTypes.string, note: PropTypes.number, date: PropTypes.string, texte: PropTypes.string,
  }).isRequired,
  onChange: PropTypes.func.isRequired,
};
