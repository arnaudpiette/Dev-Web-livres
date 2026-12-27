import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { decrire } from '../lib/seo';

export default function Introuvable() {
  useEffect(() => { decrire('Page introuvable, Mon Vieux Grimoire'); }, []);
  return (
    <main className="content-container page-courte">
      <h1>Cette page n’existe pas.</h1>
      <Link className="button" to="/">Retour au catalogue</Link>
    </main>
  );
}
