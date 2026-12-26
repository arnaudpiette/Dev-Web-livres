import { Link } from 'react-router-dom';

export default function Introuvable() {
  return (
    <main className="content-container page-courte">
      <h1>Cette page n’existe pas.</h1>
      <Link className="button" to="/">Retour au catalogue</Link>
    </main>
  );
}
