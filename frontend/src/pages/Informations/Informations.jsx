import { useEffect } from 'react';
import PropTypes from 'prop-types';
import { NavLink } from 'react-router-dom';
import { INFORMATIONS, MISE_A_JOUR } from '../../lib/informations';
import { NOM, decrire } from '../../lib/seo';
import styles from './Informations.module.css';

const morceau = (m) => (typeof m === 'string' ? m : <a key={m.lien} href={m.lien} target="_blank" rel="noreferrer">{m.texte}</a>);

/** Mentions légales, conditions d'utilisation et vie privée. */
export default function Informations({ chemin }) {
  const { titre, parties } = INFORMATIONS.find((page) => page.chemin === chemin);
  useEffect(() => { decrire(`${titre} | ${NOM}`, chemin); }, [titre, chemin]);

  return (
    <main className={`content-container ${styles.page}`}>
      <nav className={styles.onglets} aria-label="Informations sur le site">
        {INFORMATIONS.map((page) => <NavLink key={page.chemin} to={page.chemin}>{page.titre}</NavLink>)}
      </nav>
      <article>
        <h1><span className="rubrique">{titre}</span></h1>
        <p className={styles.date}>{`Mise à jour le ${MISE_A_JOUR}`}</p>
        {parties.map(([sujet, paragraphes]) => (
          <section key={sujet}>
            <h2>{sujet}</h2>
            <div>
              {paragraphes.map((p) => {
                const suite = [p].flat();
                return <p key={suite.map((m) => m.texte ?? m).join('')}>{suite.map(morceau)}</p>;
              })}
            </div>
          </section>
        ))}
      </article>
    </main>
  );
}
Informations.propTypes = { chemin: PropTypes.string.isRequired };
