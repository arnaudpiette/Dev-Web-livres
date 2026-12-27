import { describe, expect, it } from 'vitest';
import {
  ATTENTE, DUREE, FEUILLES, avancement, camera,
} from './scenario';

describe('ouverture', () => {
  it('part du site de face et y revient exactement', () => {
    [0, DUREE].forEach((t) => {
      const {
        vie, zoom, bascule, roulis, lacet, glisse, lumiere,
      } = camera(t);
      [vie, zoom - 1, bascule, roulis, lacet, glisse, lumiere].forEach((n) => expect(n).toBeCloseTo(0, 6));
    });
    expect(camera(2).vie).toBeGreaterThan(0.95);
  });

  it('commence sur une feuille à plat et finit quand toutes ont tourné', () => {
    expect(FEUILLES.every((f) => avancement(f, 0) === 0)).toBe(true);
    expect(FEUILLES.every((f) => avancement(f, DUREE - 0.2) === 1)).toBe(true);
  });

  it('dure moins de cinq secondes, attente comprise', () => expect(ATTENTE + DUREE).toBeLessThan(5));
});
