import { describe, expect, it } from 'vitest';
import { MOTS, programmer, SIGNATURE } from './phrases';

describe('signature', () => {
  it('reste sept secondes sur la phrase d’origine à chaque retour', () => {
    [1, 2, 5].forEach((tour) => {
      const seule = programmer(tour).filter(({ mots }) => mots.join() === SIGNATURE.join());
      expect(seule.reduce((s, { duree }) => s + duree, 0)).toBe(7000);
    });
  });

  it('surligne « Partagez. » une fois par tour, et rien d’autre', () => {
    const traits = programmer(3).filter(({ trait }) => trait);
    expect(traits).toHaveLength(1);
    expect(traits[0].mots.at(-1)).toBe('Partagez.');
  });

  it('écrit ou efface une seule lettre à la fois, d’un tour à l’autre compris', () => {
    const suite = [...programmer(0), ...programmer(1), ...programmer(2)];
    suite.slice(1).forEach(({ mots, trait }, i) => {
      const avant = suite[i].mots;
      const changes = mots.map((mot, k) => [avant[k], mot]).filter(([x, y]) => x !== y);
      expect(changes).toHaveLength(trait ? 0 : 1);
      changes.forEach(([x, y]) => {
        expect(Math.abs(x.length - y.length)).toBe(1);
        expect(x.startsWith(y) || y.startsWith(x)).toBe(true);
      });
    });
  });

  it('commence, au chargement, par écrire la signature depuis rien', () => {
    const [debut, ...suite] = programmer(0);
    expect(debut.mots.join('')).toBe('');
    const attente = suite.slice(0, suite.findIndex(({ trait }) => trait)).reduce((s, { duree }) => s + duree, 0);
    expect(attente).toBeLessThan(2500);
  });

  it('place le curseur sur le mot qui change, et l’enlève au repos', () => {
    const [seule, surlignee, ...frappe] = programmer(1);
    expect([seule.curseur, surlignee.curseur]).toEqual([undefined, undefined]);
    frappe.forEach(({ mots, curseur }, i) => {
      const avant = i ? frappe[i - 1].mots : SIGNATURE;
      expect(mots[curseur]).not.toBe(avant[curseur]);
    });
  });

  it('finit par montrer tous les mots, chacun à sa place', () => {
    const vus = MOTS.map(() => new Set());
    for (let tour = 0; tour < 8; tour += 1) {
      programmer(tour).forEach(({ mots }) => mots.filter((mot) => mot.endsWith('.')).forEach((mot) => vus[mots.indexOf(mot)].add(mot)));
    }
    MOTS.forEach((liste, i) => expect([...vus[i]].sort()).toEqual([...liste, SIGNATURE[i]].sort()));
  });
});
