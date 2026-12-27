import { describe, expect, it } from 'vitest';
import { MOTS, programmer, SIGNATURE } from './phrases';

describe('signature', () => {
  it('reste sept secondes sur la phrase d’origine à chaque tour', () => {
    [0, 1, 5].forEach((tour) => {
      const seule = programmer(tour).filter(({ mots }) => mots.join() === SIGNATURE.join());
      expect(seule.reduce((s, { duree }) => s + duree, 0)).toBe(7000);
    });
  });

  it('surligne « Partagez. » une fois par tour, et rien d’autre', () => {
    const traits = programmer(3).filter(({ trait }) => trait);
    expect(traits).toHaveLength(1);
    expect(traits[0].mots.at(-1)).toBe('Partagez.');
  });

  it('change un seul mot à chaque coupe, d’un tour à l’autre compris', () => {
    const suite = [...programmer(0), ...programmer(1), ...programmer(2)];
    suite.slice(1).forEach(({ mots, trait }, i) => {
      const changes = mots.filter((mot, k) => mot !== suite[i].mots[k]).length;
      expect(changes).toBe(trait ? 0 : 1);
    });
  });

  it('finit par montrer tous les mots, chacun à sa place', () => {
    const vus = MOTS.map(() => new Set());
    for (let tour = 0; tour < 8; tour += 1) {
      programmer(tour).forEach(({ mots }) => mots.forEach((mot, i) => vus[i].add(mot)));
    }
    MOTS.forEach((liste, i) => expect([...vus[i]].sort()).toEqual([...liste, SIGNATURE[i]].sort()));
  });
});
