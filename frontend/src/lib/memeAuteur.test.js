import { describe, expect, it } from 'vitest';
import { clesTitre, reunir } from './memeAuteur';

const livre = (id, title, author, year) => ({
  id, title, author, year, genre: 'Science-fiction', imageUrl: `${id}.jpg`,
});
const wd = (o, titre, serie, n, an, en) => ({
  o, s: serie, t_fr: titre, s_fr: serie, ...(n && { n }), ...(an && { an: String(an) }), ...(en && { t_en: en }),
});
const ol = (title, francais, annee, plus = {}) => ({
  title,
  author_name: ['Frank Herbert'],
  first_publish_year: annee,
  cover_i: 7,
  editions: { docs: [{ title: francais, language: ['fre'], cover_i: 8 }] },
  ...plus,
});
const DUNE = livre('1', 'Dune', 'Frank Herbert', 1965);
const MESSIE = livre('2', 'Dune - Le Messie de Dune (poche)', 'Frank Herbert', 1969);
const SERIE = [
  wd('a', 'Les Enfants de Dune', 'Dune', '3', 1976, 'Children of Dune'),
  wd('b', 'Dune', 'Dune', '1', 1965, 'Dune'),
  wd('c', 'Le Messie de Dune', 'Dune', '2', 1969, 'Dune Messiah'),
];
const titres = (liste) => liste.map((t) => t.title);

describe('titres du même auteur', () => {
  it('sépare le nom de la série du titre', () => {
    expect(clesTitre('Dune - Le Messie de Dune (poche)')).toEqual({ entier: 'dune le messie de dune', fin: 'messie de dune', debut: 'dune' });
    expect(clesTitre('Naruto, tome 2').entier).toBe('naruto');
    expect(clesTitre('Vol 714 pour Sydney').entier).toBe('vol 714 pour sydney');
  });

  it('met la même série d’abord, dans l’ordre des tomes, sans le livre ouvert', () => {
    const { memeSerie, autres } = reunir(DUNE, {
      catalogue: [DUNE, MESSIE],
      wikidata: SERIE,
      openLibrary: [ol('Children of Dune', 'Les enfants de Dune', 1976), ol('The Dosadi Experiment', 'Dosadi', 1977)],
    });
    expect(titres(memeSerie)).toEqual(['Dune - Le Messie de Dune (poche)', 'Les Enfants de Dune']);
    expect(memeSerie.map((t) => t.tome)).toEqual(['2', '3']);
    expect(memeSerie[0].book).toBe(MESSIE);
    expect(memeSerie[1]).toMatchObject({ book: null, coverId: 8, year: 1976 });
    expect(titres(autres)).toEqual(['Dosadi']);
  });

  it('se contente du catalogue quand les autres sources ne répondent pas', () => {
    const { memeSerie, autres } = reunir(DUNE, { catalogue: [DUNE, MESSIE, livre('3', 'Germinal', 'Émile Zola', 1885)] });
    expect(memeSerie).toEqual([]);
    expect(titres(autres)).toEqual(['Dune - Le Messie de Dune (poche)']);
  });

  it('écarte les recueils, les éditions étrangères, les images pour adultes et les autres auteurs', () => {
    const { autres } = reunir(DUNE, {
      catalogue: [],
      openLibrary: [
        ol('Dune box set', 'Coffret Dune', 1990),
        ol('Dune 1-2', 'Dune, tomes 1 et 2 suivi de Le Messie', 2001),
        ol('Eye', 'Eye', 1985, { editions: { docs: [{ title: 'Eye', language: ['eng'] }] } }),
        ol('Nus', 'Nus', 1980, { subject: ['Photography of the nude'] }),
        ol('Autre', 'Autre', 1980, { author_name: ['Brian Herbert'] }),
        ol('Soul Catcher', 'Le Preneur d’âmes', 1972),
      ],
    });
    expect(titres(autres)).toEqual(['Le Preneur d’âmes']);
  });

  it('garde les tomes sans titre d’une même série', () => {
    const naruto = livre('9', 'Naruto', 'Frank Herbert', 2000);
    const { memeSerie } = reunir(naruto, {
      catalogue: [],
      openLibrary: [ol('Naruto 3', 'Naruto - T.3', 2001), ol('Naruto 1', 'Naruto, tome 1', 2000), ol('Naruto 2', 'Naruto, tome 2', 2000)],
    });
    expect(memeSerie.map((t) => [t.title, t.tome])).toEqual([['Naruto, tome 2', '2'], ['Naruto, tome 3', '3']]);
  });

  it('reconnaît une série dont le premier tome porte le nom', () => {
    const { memeSerie } = reunir(livre('9', 'One Piece', 'Frank Herbert', 1997), {
      catalogue: [],
      wikidata: [wd('x', 'À l’aube d’une grande aventure', 'One Piece', '1', 1997), wd('y', 'Aux prises avec Baggy', 'One Piece', '2', 1998)],
    });
    expect(titres(memeSerie)).toEqual(['Aux prises avec Baggy']);
  });

  it('n’attribue pas à un auteur une date aberrante', () => {
    const { autres } = reunir(DUNE, { catalogue: [], openLibrary: [ol('The Dragon in the Sea', 'Le Dragon sous la mer', 1654)] });
    expect(autres).toEqual([]);
  });
});
