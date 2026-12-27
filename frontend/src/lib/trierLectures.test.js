import { describe, expect, it } from 'vitest';
import trierLectures, { TRIS, nomDeFamille, repere } from './trierLectures';

const lecture = (title, author, year, genre, etat, date, myRating) => ({
  etat,
  date,
  texte: '',
  book: {
    id: title, title, author, year, genre, myRating,
  },
});
const LECTURES = [
  lecture('Dune', 'Frank Herbert', 1965, 'Science-fiction', 'lu', '2026-03-02', 4),
  lecture('Germinal', 'Émile Zola', 1885, 'Roman', 'lu', null, null),
  lecture('La Peste', 'Albert Camus', 1947, 'Roman', 'lu', '2026-11-20', 5),
  lecture('L’Étranger', 'Albert Camus', 1942, 'Roman', 'lu', '2025-12-31', 4),
  lecture('Le Deuxième Sexe', 'Simone de Beauvoir', 1949, 'Essai', 'en-cours', '2026-12-01', 5),
];
const titres = (tri) => trierLectures(LECTURES, tri).map((l) => l.book.title);

describe('tri du grimoire', () => {
  it.each([
    ['', ['Dune', 'Germinal', 'La Peste', 'L’Étranger', 'Le Deuxième Sexe']],
    ['date', ['La Peste', 'Dune', 'L’Étranger', 'Germinal', 'Le Deuxième Sexe']],
    ['auteur', ['Le Deuxième Sexe', 'L’Étranger', 'La Peste', 'Dune', 'Germinal']],
    ['parution', ['Dune', 'Le Deuxième Sexe', 'La Peste', 'L’Étranger', 'Germinal']],
    ['genre', ['Le Deuxième Sexe', 'L’Étranger', 'La Peste', 'Germinal', 'Dune']],
    ['etoiles', ['La Peste', 'Dune', 'L’Étranger', 'Germinal', 'Le Deuxième Sexe']],
  ])('%s', (tri, attendu) => {
    expect(titres(tri)).toEqual(attendu);
  });

  it('ignore un tri inconnu et ne modifie jamais la liste reçue', () => {
    expect(titres('constructor')).toEqual(titres(''));
    const avant = [...LECTURES];
    TRIS.forEach(([tri]) => trierLectures(LECTURES, tri));
    expect(LECTURES).toEqual(avant);
  });

  it.each([
    ['Simone de Beauvoir', 'Beauvoir'],
    ['Ursula K. Le Guin', 'Le Guin'],
    ['Sophie, comtesse de Ségur', 'Ségur'],
    ['Antoine de Saint-Exupéry', 'Saint-Exupéry'],
    ['René Goscinny, Albert Uderzo', 'Goscinny'],
    ['Émile Zola et Paul Alexis', 'Zola'],
    ['Alexandre Dumas fils', 'Dumas fils'],
    ['Hergé', 'Hergé'],
    ['bell hooks', 'hooks'],
  ])('range %s à %s', (auteur, nom) => {
    expect(nomDeFamille(auteur)).toBe(nom);
  });

  it('montre ce qui a servi à trier, sans révéler une date cachée', () => {
    const [dune, germinal, , , essai] = LECTURES;
    expect(repere(dune, 'date')).toBe('Lu le 2 mars 2026');
    expect(repere(germinal, 'date')).toBe('');
    expect(repere(essai, 'date')).toBe('');
    expect(repere(dune, 'parution')).toBe('1965');
    expect(repere(dune, 'genre')).toBe('Science-fiction');
    expect(repere(dune, 'auteur')).toBe('');
  });
});
