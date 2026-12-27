import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { DUREE } from '../Feuillets/scenario';
import { programmer, SIGNATURE } from './phrases';
import styles from './Signature.module.css';

const DEBUT = { tour: 0, rang: 0, temps: programmer(0) };
const REPOS = { mots: SIGNATURE, trait: true };
const calme = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function avancer({ tour, rang, temps }) {
  if (rang + 1 < temps.length) return { tour, rang: rang + 1, temps };
  return { tour: tour + 1, rang: 0, temps: programmer(tour + 1) };
}

/** La signature du site. Ses mots se réécrivent lettre par lettre, puis elle revient, « Partagez » surligné. */
export default function Signature({ active }) {
  const [anime] = useState(() => !calme());
  const [pause, setPause] = useState(false);
  const [moment, setMoment] = useState(DEBUT);
  const enMarche = anime && active && !pause;
  const {
    mots, trait, curseur, attend,
  } = enMarche ? moment.temps[moment.rang] : REPOS;

  useEffect(() => {
    if (!enMarche) { setMoment(DEBUT); return undefined; }
    // La première fois, les pages finissent d'abord de tourner.
    const ouverture = document.documentElement.classList.contains('feuilletage') ? DUREE * 1000 : 0;
    const minuterie = setTimeout(() => setMoment(avancer), moment.temps[moment.rang].duree + ouverture);
    return () => clearTimeout(minuterie);
  }, [enMarche, moment]);

  return (
    <>
      <p className="sr-only">{SIGNATURE.join(' ')}</p>
      <p className={styles.signature} aria-hidden="true">
        {[0, 2].map((debut) => (
          <span key={debut}>
            {[debut, debut + 1].map((place) => (
              <b
                key={place}
                data-trait={(trait && place === 3) || undefined}
                data-curseur={curseur === place ? (attend && 'attend') || 'frappe' : undefined}
              >
                {mots[place]}
              </b>
            ))}
          </span>
        ))}
      </p>
      {anime && (
        <button
          className={styles.pause}
          type="button"
          onClick={() => setPause((p) => !p)}
          aria-label={pause ? 'Relancer l’animation de la signature' : 'Arrêter l’animation de la signature'}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d={pause ? 'M5 3l8 5-8 5z' : 'M4 3h2.6v10H4zM9.4 3H12v10H9.4z'} />
          </svg>
        </button>
      )}
    </>
  );
}

Signature.propTypes = { active: PropTypes.bool.isRequired };
