import { describe, expect, it } from 'vitest';
import { couper } from './composer';
import TEXTES from './textes';

const place = () => ({ x: 0, largeur: 30 });

describe('mise en page', () => {
  it('coupe entre les mots, sans rien perdre ni dépasser', () => {
    const { texte: [texte] } = TEXTES[0];
    const lignes = couper(texte, place, (mots) => mots.length).map((mots) => mots.join(' '));
    expect(lignes.join(' ').replaceAll('\u00a0', ' ')).toBe(texte);
    expect(lignes.every((ligne) => ligne.length <= 30)).toBe(true);
  });

  it('ne laisse jamais un point-virgule ou un guillemet fermant seul en début de ligne', () => {
    TEXTES.flatMap(({ texte }) => texte).forEach((texte) => {
      couper(texte, place, (mots) => mots.length).forEach(([premier]) => expect(premier).not.toMatch(/^[;:!?»]/));
    });
  });
});
