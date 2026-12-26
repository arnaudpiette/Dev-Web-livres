import styles from './Footer.module.css';

export default function Footer() {
  return (
    <footer className={styles.pied}>
      <p>Mon Vieux Grimoire, carnet de lecture</p>
      <p>
        {'Couvertures : '}
        <a href="https://openlibrary.org" target="_blank" rel="noreferrer">Open Library</a>
      </p>
    </footer>
  );
}
