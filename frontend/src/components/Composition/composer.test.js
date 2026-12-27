import { describe, expect, it } from 'vitest';
import {
  composer, estOrange, fonteDe, raccourcir,
} from './composer';

const mesurer = () => ({ avance: 0.5, base: 0.8, taille: 1 });
const cadre = { largeur: 1200, hauteur: 400, mesurer };

describe('composer', () => {
  it('garde toutes les lettres, dans l’ordre, avec leurs accents', () => {
    const lettres = composer({ ...cadre, texte: 'Les Années' });
    expect(lettres.map((l) => l.lettre).join('')).toBe('LesAnnées');
  });

  it('tient toujours dans la largeur, du téléphone à l’ordinateur', () => {
    ['D', 'Dune', 'Anticonstitutionnellement', 'La Vie devant soi et beaucoup d’autres mots encore'].forEach((texte) => {
      [280, 700, 1240].forEach((largeur) => {
        composer({ ...cadre, largeur, texte }).forEach((l) => {
          expect(l.x + l.avance * l.echelle * 200).toBeLessThanOrEqual(largeur + 0.5);
        });
      });
    });
  });

  it('ne donne jamais la même typographie à deux voisines', () => {
    for (let i = 0; i < 40; i += 1) expect(fonteDe(i)).not.toBe(fonteDe(i + 1));
  });

  it('garde l’orange en petites touches, jamais côte à côte', () => {
    const orange = Array.from({ length: 42 }, (_, i) => i).filter((i) => estOrange(i));
    expect(orange[0]).toBe(2);
    expect(orange).toHaveLength(6);
    expect(estOrange(3, { 3: 6 })).toBe(true);
  });

  it('ne rend rien sans texte', () => expect(composer({ ...cadre, texte: '  ' })).toEqual([]));

  it('coupe un titre trop long entre deux mots', () => {
    const court = raccourcir('mot '.repeat(60));
    expect(court.length).toBeLessThanOrEqual(91);
    expect(court.endsWith('mot…')).toBe(true);
  });
});
