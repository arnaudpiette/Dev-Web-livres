import {
  afterEach, beforeEach, describe, expect, it, vi,
} from 'vitest';
import { chercherDansCopie, patienter } from './copie';

const livre = (rang, title, author, genre) => ({
  id: `id${rang}`, title, author, genre, rang,
});
const copie = {
  books: [
    livre(1, 'L’Étranger', 'Albert Camus', 'Roman'),
    livre(3, 'Au cœur des ténèbres', 'Joseph Conrad', 'Roman'),
    livre(2, 'Akira', 'Katsuhiro Ōtomo', 'Manga'),
    ...Array.from({ length: 30 }, (_, i) => livre(10 + i, `Tome ${i}`, 'Anonyme', 'Essai')),
  ],
  genres: ['Roman', 'Essai', 'Manga'],
};
const chercher = (demande) => chercherDansCopie(copie, {
  q: '', genre: '', tri: 'note', page: 1, ...demande,
});
const titres = (demande) => chercher(demande).books.map((b) => b.title);

vi.mock('virtual:copie-catalogue', () => ({ default: { books: [], genres: ['Copie'] } }));

describe('copie du catalogue', () => {
  it('cherche sans tenir compte des accents, des ligatures ni des apostrophes', () => {
    expect(titres({ q: 'l\'etranger' })).toEqual(['L’Étranger']);
    expect(titres({ q: 'COEUR' })).toEqual(['Au cœur des ténèbres']);
    expect(titres({ q: 'camus' })).toEqual(['L’Étranger']);
    expect(titres({ q: 'introuvable' })).toEqual([]);
  });

  it('filtre, trie et garde l’ordre des notes par défaut', () => {
    expect(titres({ genre: 'Roman' })).toEqual(['L’Étranger', 'Au cœur des ténèbres']);
    expect(titres({ genre: 'Roman', tri: 'titre' })).toEqual(['Au cœur des ténèbres', 'L’Étranger']);
    expect(titres({ genre: 'Roman', tri: 'recent' })).toEqual(['L’Étranger', 'Au cœur des ténèbres']);
  });

  it('rend les rayons de l’accueil quand aucun tri n’est demandé', () => {
    const rayons = [{ titre: 'Manga', genre: 'Manga', ids: ['id2'] }, { titre: 'Roman', ids: ['id3', 'id1'] }];
    const rendu = chercherDansCopie({ ...copie, rayons }, {
      q: '', genre: '', tri: '', page: 1,
    });
    expect(rendu).toMatchObject({ rayons, total: 33, pages: 1 });
    expect(rendu.books.map((b) => b.id).sort()).toEqual(['id1', 'id2', 'id3']);
    expect(rendu.books.every((b) => b.copie)).toBe(true);
  });

  it('avance page par page', () => {
    expect(chercher({})).toMatchObject({ total: 33, page: 1, pages: 2 });
    expect(chercher({}).books).toHaveLength(24);
    expect(chercher({ page: 2 }).books).toHaveLength(33);
  });
});

describe('patienter', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });
  const { signal } = new AbortController();

  it('ne montre pas la copie quand le serveur répond vite', async () => {
    const montrer = vi.fn();
    await patienter(Promise.resolve('frais'), montrer, signal);
    await vi.advanceTimersByTimeAsync(5000);
    expect(montrer).not.toHaveBeenCalled();
  });

  it('montre la copie quand il tarde, puis rend sa réponse', async () => {
    const montrer = vi.fn();
    const demande = patienter(new Promise((ok) => { setTimeout(() => ok('frais'), 40000); }), montrer, signal);
    await vi.advanceTimersByTimeAsync(700);
    expect(montrer).toHaveBeenCalledWith(expect.objectContaining({ genres: ['Copie'] }));
    await vi.advanceTimersByTimeAsync(40000);
    expect(await demande).toBe('frais');
    expect(montrer).toHaveBeenCalledTimes(1);
  });

  it('ne montre rien quand la demande a été abandonnée', async () => {
    const montrer = vi.fn();
    const controle = new AbortController();
    patienter(new Promise(() => {}), montrer, controle.signal);
    controle.abort();
    await vi.advanceTimersByTimeAsync(5000);
    expect(montrer).not.toHaveBeenCalled();
  });
});
