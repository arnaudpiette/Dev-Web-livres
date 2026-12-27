import {
  afterEach, describe, expect, it, vi,
} from 'vitest';
import { decrire, descriptionLivre, titreLivre } from './seo';

const livre = {
  title: 'Akira', author: 'Katsuhiro Ōtomo', genre: 'Manga', year: 1984,
};
const officielle = () => document.querySelector('link[rel="canonical"]')?.href;
const robots = () => document.querySelector('meta[name="robots"]')?.content;

describe('référencement', () => {
  afterEach(() => { vi.unstubAllEnvs(); document.head.innerHTML = ''; });

  it('présente un livre par son titre, son auteur, son genre et son année', () => {
    expect(titreLivre(livre)).toBe('Akira, Katsuhiro Ōtomo | Mon Vieux Grimoire');
    expect(descriptionLivre(livre)).toMatch(/^Akira, par Katsuhiro Ōtomo\. Manga, 1984\./);
  });

  it('donne l’adresse officielle, et écarte les pages privées', () => {
    vi.stubEnv('VITE_CANONICAL_URL', 'https://officiel.test/');
    vi.stubEnv('VITE_SITE_URL', 'https://copie.test');
    decrire('Akira', '/livre/1');
    expect([document.title, officielle(), robots()]).toEqual(['Akira', 'https://officiel.test/livre/1', undefined]);
    decrire('Connexion');
    expect([officielle(), robots()]).toEqual([undefined, 'noindex']);
    decrire('Accueil', '/');
    expect([officielle(), robots()]).toEqual(['https://officiel.test/', undefined]);
  });
});
