import {
  useCallback, useEffect, useMemo, useRef, useState,
} from 'react';
import PropTypes from 'prop-types';
import { FONTES } from '../Livre/composerEclat';
import fontes from '../Livre/fontes.module.css';
import {
  CORPS, composer, estVive, raccourcir,
} from './composer';
import styles from './Composition.module.css';

const LARGEUR = 0.75; // part de la page que le texte peut occuper
const calme = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Mesure les lettres, et ramène les huit typographies à la même hauteur apparente. */
function creerMesure() {
  const ctx = document.createElement('canvas').getContext('2d');
  const connues = {};
  const reglages = {};
  const police = (fonte) => { ctx.font = `100px "Lettre ${fonte}", "Young Serif", serif`; };
  FONTES.forEach((fonte) => {
    police(fonte);
    const H = ctx.measureText('H');
    const capitale = H.actualBoundingBoxAscent / 100;
    const minuscule = ctx.measureText('x').actualBoundingBoxAscent / 100;
    const taille = Math.sqrt((0.7 / capitale) * (0.5 / minuscule));
    const base = (1 + (H.fontBoundingBoxAscent - H.fontBoundingBoxDescent) / 100) / 2;
    reglages[fonte] = { taille, base: base * taille };
  });
  return (lettre, fonte) => {
    const cle = fonte + lettre;
    if (!connues[cle]) {
      police(fonte);
      const { taille, base } = reglages[fonte];
      connues[cle] = { taille, base, avance: (ctx.measureText(lettre).width / 100) * taille + 0.012 };
    }
    return connues[cle];
  };
}

/**
 * Un texte composé en très grand, une typographie par lettre. Les lettres arrivent de partout,
 * se rangent, et se réarrangent quand le texte change. Purement décoratif.
 */
export default function Composition({ texte }) {
  const cadre = useRef(null);
  const survolee = useRef(null);
  const [mesurer, setMesurer] = useState(null);
  const [taille, setTaille] = useState(null);
  const [tirages, setTirages] = useState({});
  const propre = raccourcir(texte);

  useEffect(() => {
    let actif = true;
    Promise.allSettled(FONTES.map((f) => document.fonts.load(`100px "Lettre ${f}"`)))
      .then(() => { if (actif) setMesurer(() => creerMesure()); });
    const observateur = new ResizeObserver(([{ contentRect: r }]) => {
      setTaille({ largeur: r.width * LARGEUR, hauteur: r.height });
    });
    observateur.observe(cadre.current);
    return () => { actif = false; observateur.disconnect(); };
  }, []);

  // Une lettre pivote et revient dans une autre typographie ; ses voisines lui font de la place.
  const changer = useCallback((i) => {
    setTirages((t) => ({ ...t, [i]: (t[i] ?? 0) + 1 }));
    if (calme()) return;
    cadre.current?.querySelector(`[data-i="${i}"] > span`)?.animate(
      [{ transform: 'rotateX(90deg)' }, { transform: 'rotateX(0deg)' }],
      { duration: 420, easing: 'cubic-bezier(.2, .8, .2, 1)' },
    );
  }, []);

  // Quelques changements juste après l'arrivée, puis tout s'arrête : rien ne bouge plus de cinq secondes.
  const pret = !!(mesurer && taille);
  useEffect(() => {
    if (!pret || calme()) return undefined;
    const minuteries = [3, 9, 0, 12, 5].map((i, rang) => setTimeout(() => changer(i), 1700 + rang * 560));
    return () => minuteries.forEach(clearTimeout);
  }, [pret, changer]);

  const suivre = (e) => {
    const i = e.target.closest('[data-i]')?.dataset.i ?? null;
    // Une lettre qui glisse sous une souris immobile ne compte pas.
    if (e.type === 'pointermove' && !e.movementX && !e.movementY) return;
    if (i !== null && (i !== survolee.current || e.type === 'pointerdown')) changer(i);
    survolee.current = i;
  };

  const lettres = useMemo(
    () => (pret ? composer({
      texte: propre, ...taille, mesurer, tirages,
    }) : []),
    [pret, propre, taille, mesurer, tirages],
  );

  return (
    <div ref={cadre} className={styles.cadre} aria-hidden="true" onPointerMove={suivre} onPointerDown={suivre} data-composition>
      {lettres.map(({
        cle, lettre, fonte, x, y, echelle, taille: corps,
      }) => {
        // Point de départ : tout autour, réparti sans hasard pour que l'arrivée soit toujours belle.
        const angle = cle * 2.4;
        return (
          <span
            key={cle}
            data-i={cle}
            className={`${styles.lettre} ${fontes[fonte]} ${estVive(cle, tirages) ? styles.vive : ''}`}
            style={{
              fontSize: `${CORPS * corps}px`,
              '--pose': `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${echelle.toFixed(4)})`,
              '--dx': `${Math.round(Math.cos(angle) * 460)}px`,
              '--dy': `${Math.round(Math.sin(angle) * 260)}px`,
              '--r': `${Math.round(Math.sin(cle * 1.7) * 150)}deg`,
              '--d': `${(cle % 7) * 45}ms`,
            }}
          >
            <span>{lettre}</span>
          </span>
        );
      })}
    </div>
  );
}

Composition.propTypes = { texte: PropTypes.string.isRequired };
