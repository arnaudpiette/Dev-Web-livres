import styles from './Footer.module.css';

export default function Footer() {
  return (
    <footer className={styles.pied}>
      <p>Mon Vieux Grimoire, carnet de lecture</p>
      <p>
        {'Livres et couvertures : '}
        <a href="https://openlibrary.org" target="_blank" rel="noreferrer">Open Library</a>
        {', '}
        <a href="https://catalogue.bnf.fr" target="_blank" rel="noreferrer">BnF</a>
      </p>
    </footer>
  );
}
