import { describe, expect, it } from 'vitest';
import { composerEclat, FONTES } from './composerEclat';

const book = { title: 'L’Écume des jours', author: 'Boris Vian' };

describe('explosion de lettres', () => {
  it('utilise les lettres du titre, sans accent ni ponctuation', () => {
    const permises = new Set('lecumedesjours');
    composerEclat(book).forEach(({ lettre }) => expect(permises).toContain(lettre.toLowerCase()));
    expect(composerEclat({ title: '1984', author: 'George Orwell' }).every(({ lettre }) => '1984'.includes(lettre))).toBe(true);
  });

  it('sort des quatre côtés et mêle toutes les typographies', () => {
    const lettres = composerEclat(book);
    expect(new Set(lettres.map((l) => l.cote))).toEqual(new Set(['haut', 'droite', 'bas', 'gauche']));
    expect(new Set(lettres.map((l) => l.fonte)).size).toBe(FONTES.length);
  });

  it('est identique à chaque survol, différente d’un livre à l’autre', () => {
    expect(composerEclat(book)).toEqual(composerEclat({ ...book }));
    expect(composerEclat(book)).not.toEqual(composerEclat({ ...book, title: 'Dune' }));
  });

  it('ne descend pas sur le titre et ne touche pas les livres voisins', () => {
    ['L’Étranger', 'Dune', '1984', 'Le Vieux qui lisait des romans d’amour'].forEach((title) => {
      composerEclat({ title, author: 'x' }).forEach((l) => {
        if (l.cote === 'bas') expect(l.y + l.taille / 2 - 150).toBeLessThan(10);
        if (l.cote === 'droite') expect(l.x + l.taille / 2 - 100).toBeLessThan(30);
        if (l.cote === 'gauche') expect(-l.x + l.taille / 2).toBeLessThan(30);
      });
    });
  });

  it('ne casse pas sur un titre sans lettre latine', () => {
    expect(composerEclat({ title: '…', author: '?' })).toEqual([]);
  });
});
